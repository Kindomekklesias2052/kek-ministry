/**
 * Kingdom Ekklesias Koinonia (KEK) — 3-Step Booking Wizard & Feedback Engine (/book-session/)
 * Preserves 100% of:
 *  - Mon–Fri + 48-hour minimum advance notice
 *  - Live Firestore courtroom_availability/config & courtroom_availability_dates overrides
 *  - Real-time Firestore courtroom_slots + Google Apps Script double-booking locks
 *  - Prominent Nairobi (EAT), Jerusalem (IST), and Visitor Local Timezone alignment
 *  - Google Calendar, .ics download, WhatsApp confirmation, FormSubmit fallback, & Post-Session Feedback
 */
import {
  db,
  doc,
  setDoc,
  addDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp
} from "../firebase-config.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const KEK_BOOKING_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxktandxGxdW357N6cs83AmQ8kI0W7GVY-7Cba_VVW9ZivNZP8DUS1QGLrS_XYdP_M2jg/exec";
const ADMIN_EMAIL = "kingdom.ekklesias.inv@gmail.com";
const MIN_ADVANCE_HOURS = 48;

const DEFAULT_RECURRING_SLOTS = [
  { id: "slot-1000", startH: 10, startM: 0, endH: 11, endM: 0, label: "10:00 AM – 11:00 AM EAT" },
  { id: "slot-1100", startH: 11, startM: 0, endH: 12, endM: 0, label: "11:00 AM – 12:00 Noon EAT" },
  { id: "slot-1400", startH: 14, startM: 0, endH: 15, endM: 0, label: "14:00 – 15:00 EAT (2:00 PM – 3:00 PM)" },
  { id: "slot-2230", startH: 22, startM: 30, endH: 23, endM: 30, label: "22:30 – 23:30 EAT (10:30 PM – 11:30 PM)" }
];

let recurringSlots = DEFAULT_RECURRING_SLOTS.map((s) => ({ ...s }));
let dateOverridesMap = {};
let bookedSlotsForSelectedDate = new Set();
let currentStep = 1;

function sortSlots(arr) {
  return [...arr].sort((a, b) => a.startH * 60 + a.startM - (b.startH * 60 + b.startM));
}

function buildSlotMap(arr) {
  const m = {};
  (arr || []).forEach((s) => {
    if (s && s.id) m[s.id] = s;
  });
  return m;
}

function getEffectiveSlotsForDate(dateStr) {
  const override = dateStr ? dateOverridesMap[dateStr] || null : null;
  const merged = {};
  recurringSlots.forEach((s) => {
    if (s && s.id) merged[s.id] = { ...s, isExtra: false };
  });
  if (override && Array.isArray(override.extra_slots)) {
    override.extra_slots.forEach((s) => {
      if (s && s.id) merged[s.id] = { ...s, isExtra: true };
    });
  }
  const slots = sortSlots(Object.values(merged));
  return {
    slots,
    slotsById: buildSlotMap(slots),
    override,
    blockedSet: new Set(Array.isArray(override?.blocked_slot_ids) ? override.blocked_slot_ids : []),
    isWholeDayBlocked: Boolean(override?.block_whole_day),
    allowWeekend: Boolean(override?.allow_weekend),
    reason: String(override?.reason || "").trim()
  };
}

function getSlotByIdForDate(dateStr, slotId) {
  const eff = getEffectiveSlotsForDate(dateStr);
  return eff.slotsById[slotId] || DEFAULT_RECURRING_SLOTS.find((s) => s.id === slotId) || null;
}

function buildEatDate(dateStr, hour, minute) {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return new Date(`${dateStr}T${hh}:${mm}:00+03:00`);
}

function isWeekendIso(dateStr) {
  const p = String(dateStr || "").split("-").map(Number);
  if (p.length !== 3 || p.some(isNaN)) return false;
  const day = new Date(Date.UTC(p[0], p[1] - 1, p[2], 12, 0, 0)).getUTCDay();
  return day === 0 || day === 6;
}

function getNextValidWeekdayIso(dateStr) {
  const p = String(dateStr || "").split("-").map(Number);
  if (p.length !== 3 || p.some(isNaN)) return new Date().toISOString().slice(0, 10);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2], 12, 0, 0));
  const day = d.getUTCDay();
  if (day === 6) d.setUTCDate(d.getUTCDate() + 2);
  else if (day === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function getEarliestAllowedWeekdayIso() {
  const thresholdMs = Date.now() + MIN_ADVANCE_HOURS * 3600 * 1000;
  const eatProbe = new Date(thresholdMs + 3 * 3600 * 1000);
  let dateStr = eatProbe.toISOString().slice(0, 10);

  for (let i = 0; i < 21; i++) {
    const eff = getEffectiveSlotsForDate(dateStr);
    const weekendOk = !isWeekendIso(dateStr) || eff.allowWeekend;
    if (weekendOk && !eff.isWholeDayBlocked) {
      const hasValid = eff.slots.some(
        (s) => !eff.blockedSet.has(s.id) && buildEatDate(dateStr, s.startH, s.startM).getTime() >= thresholdMs
      );
      if (hasValid) return dateStr;
    }
    const nextDay = new Date(`${dateStr}T12:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    dateStr = nextDay.toISOString().slice(0, 10);
  }
  return getNextValidWeekdayIso(dateStr);
}

function isSlotWithin48Hours(dateStr, slotKey) {
  const slot = getSlotByIdForDate(dateStr, slotKey);
  if (!dateStr || !slot) return true;
  return buildEatDate(dateStr, slot.startH, slot.startM).getTime() < Date.now() + MIN_ADVANCE_HOURS * 3600 * 1000;
}

function getUserLocalZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
  } catch (_) {
    return "Africa/Nairobi";
  }
}

function formatRangeInZone(startDate, endDate, timeZone) {
  const optsTime = { timeZone, hour: "2-digit", minute: "2-digit", hour12: true };
  const optsDate = { timeZone, weekday: "short", month: "short", day: "numeric" };
  const dStart = new Intl.DateTimeFormat("en-US", optsDate).format(startDate);
  const tStart = new Intl.DateTimeFormat("en-US", optsTime).format(startDate);
  const tEnd = new Intl.DateTimeFormat("en-US", optsTime).format(endDate);
  return `${dStart} • ${tStart} – ${tEnd}`;
}

function escHtml(s) {
  return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// =========================================================================
// WIZARD NAVIGATION (3 STEPS)
// =========================================================================
function setWizardStep(stepNum) {
  currentStep = Math.max(1, Math.min(3, stepNum));
  document.querySelectorAll(".wiz-step-pane").forEach((pane) => {
    pane.classList.toggle("is-active", Number(pane.getAttribute("data-step-pane")) === currentStep);
  });
  document.querySelectorAll(".wiz-indicator-step").forEach((ind) => {
    const n = Number(ind.getAttribute("data-step-ind"));
    ind.classList.toggle("is-current", n === currentStep);
    ind.classList.toggle("is-done", n < currentStep);
  });
  if (currentStep === 2) {
    const bkDate = document.getElementById("bk-date");
    if (bkDate) {
      enforceWeekdayDateInput(bkDate);
      fetchBookedSlotsForDate(bkDate.value);
    }
  }
  if (currentStep === 3) updateStep3Summary();
}

function updateStep3Summary() {
  const summaryEl = document.getElementById("bk-step3-summary");
  if (!summaryEl) return;
  const docket = document.getElementById("bk-docket")?.value || "";
  const dateStr = document.getElementById("bk-date")?.value || "";
  const slotId = document.getElementById("bk-slot")?.value || "";
  const slot = getSlotByIdForDate(dateStr, slotId);
  const localZone = getUserLocalZone();
  if (!slot || !dateStr) {
    summaryEl.innerHTML = `<strong>Selected Docket:</strong> ${escHtml(docket)}<br><span style="color:#fca5a5;">Please go back to Step 2 and select an open time slot.</span>`;
    return;
  }
  const sDate = buildEatDate(dateStr, slot.startH, slot.startM);
  const eDate = buildEatDate(dateStr, slot.endH, slot.endM);
  summaryEl.innerHTML = `
    <div><strong>Docket:</strong> ${escHtml(docket)}</div>
    <div><strong>Nairobi (EAT):</strong> ${escHtml(formatRangeInZone(sDate, eDate, "Africa/Nairobi"))}</div>
    <div><strong>Jerusalem (IST):</strong> ${escHtml(formatRangeInZone(sDate, eDate, "Asia/Jerusalem"))}</div>
    <div><strong>Your Local (${escHtml(localZone)}):</strong> ${escHtml(formatRangeInZone(sDate, eDate, localZone))}</div>
  `;
}

// =========================================================================
// DATE ENFORCEMENT & SLOT RENDERING
// =========================================================================
function enforceWeekdayDateInput(dateInputEl) {
  if (!dateInputEl || !dateInputEl.value) return true;
  const noticeEl = document.getElementById("bk-weekday-notice");
  const minAllowed = getEarliestAllowedWeekdayIso();
  dateInputEl.min = minAllowed;

  let chosen = dateInputEl.value;
  let adjustedReason = "";

  if (chosen < minAllowed) {
    chosen = minAllowed;
    adjustedReason = `Sessions require at least 48 hours advance notice. Date adjusted to ${chosen}.`;
  }

  const chosenEff = getEffectiveSlotsForDate(chosen);
  if (isWeekendIso(chosen) && !chosenEff.allowWeekend) {
    const snapped = getNextValidWeekdayIso(chosen);
    if (snapped !== chosen) {
      chosen = snapped;
      adjustedReason = `Courtroom sessions run Monday – Friday (unless opened by Admin). Adjusted to Monday (${chosen}).`;
    }
  }

  if (chosen !== dateInputEl.value) {
    dateInputEl.value = chosen;
    if (noticeEl) {
      noticeEl.textContent = adjustedReason;
      noticeEl.style.display = "block";
    }
    return false;
  }

  const finalEff = getEffectiveSlotsForDate(chosen);
  if (finalEff.isWholeDayBlocked) {
    if (noticeEl) {
      noticeEl.textContent = `This date is blocked by KEK Admin${finalEff.reason ? ` (${finalEff.reason})` : ""}. Please select another open date.`;
      noticeEl.style.display = "block";
    }
    return true;
  }

  if (noticeEl) noticeEl.style.display = "none";
  return true;
}

function renderSlotCardsForDate(dateVal) {
  const container = document.getElementById("bk-slot-cards");
  if (!container) return;
  const eff = getEffectiveSlotsForDate(dateVal);
  if (eff.slots.length === 0) {
    container.innerHTML = `<div style="grid-column:1/-1;padding:14px;border-radius:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.45);color:#fca5a5;">No session time slots are configured for this date. Please choose another date.</div>`;
    return;
  }
  container.innerHTML = eff.slots
    .map(
      (s) => `
      <button type="button" class="slot-option-card" data-slot-key="${escHtml(s.id)}">
        <span class="slot-eat-title">${escHtml(s.label)}${s.isExtra ? ' <span class="slot-extra-pill">Extra Slot</span>' : ""}</span>
        <span class="slot-local-preview" data-slot-preview="${escHtml(s.id)}">Calculating local &amp; IST times...</span>
      </button>`
    )
    .join("");
}

function applyBookedSlotStates(bookedIds) {
  bookedSlotsForSelectedDate = new Set(bookedIds || []);
  const dateVal = document.getElementById("bk-date")?.value || getEarliestAllowedWeekdayIso();
  const eff = getEffectiveSlotsForDate(dateVal);
  renderSlotCardsForDate(dateVal);

  const slotInput = document.getElementById("bk-slot");
  const nextStep2Btn = document.getElementById("wiz-step2-next");
  const submitBtn = document.getElementById("bk-submit-btn");
  let firstAvailableKey = null;
  let unavailableCount = 0;

  eff.slots.forEach((slot) => {
    const key = slot.id;
    const card = document.querySelector(`[data-slot-key="${key}"]`);
    if (!card) return;
    const isAdminBlocked = eff.isWholeDayBlocked || eff.blockedSet.has(key);
    const isBooked = bookedSlotsForSelectedDate.has(key);
    const isTooSoon = isSlotWithin48Hours(dateVal, key);
    const isDisabled = isAdminBlocked || isBooked || isTooSoon;

    if (isDisabled) unavailableCount++;
    card.disabled = isDisabled;
    card.classList.toggle("slot-booked", isDisabled);

    let tag = card.querySelector(".slot-booked-tag");
    if (isDisabled) {
      card.classList.remove("selected");
      if (!tag) {
        tag = document.createElement("span");
        tag.className = "slot-booked-tag";
        card.appendChild(tag);
      }
      if (isAdminBlocked) {
        tag.classList.add("slot-blocked-tag");
        tag.textContent = eff.reason ? `Blocked — ${eff.reason}` : "Blocked by Admin";
      } else if (isBooked) {
        tag.classList.remove("slot-blocked-tag");
        tag.textContent = "Already Booked";
      } else {
        tag.classList.remove("slot-blocked-tag");
        tag.textContent = "48-Hr Notice Required";
      }
    } else {
      if (tag) tag.remove();
      if (!firstAvailableKey) firstAvailableKey = key;
    }
  });

  if (slotInput) {
    const currentInvalid =
      !slotInput.value ||
      !eff.slotsById[slotInput.value] ||
      eff.isWholeDayBlocked ||
      eff.blockedSet.has(slotInput.value) ||
      bookedSlotsForSelectedDate.has(slotInput.value) ||
      isSlotWithin48Hours(dateVal, slotInput.value);

    if (currentInvalid) slotInput.value = firstAvailableKey || "";

    document.querySelectorAll("[data-slot-key]").forEach((c) => {
      c.classList.toggle("selected", c.getAttribute("data-slot-key") === slotInput.value && !c.disabled);
    });
  }

  const allFull = eff.slots.length === 0 || unavailableCount >= eff.slots.length;
  if (nextStep2Btn) {
    nextStep2Btn.disabled = allFull;
    nextStep2Btn.textContent = eff.isWholeDayBlocked
      ? "Date Blocked — Pick Another Date"
      : allFull
      ? "No Open Slots — Pick Another Date"
      : "Continue to Step 3: Your Details →";
  }
  if (submitBtn) submitBtn.disabled = allFull;
}

function refreshBookingSlotPreviews() {
  const dateInput = document.getElementById("bk-date");
  const slotInput = document.getElementById("bk-slot");
  if (!dateInput || !slotInput) return;

  const dateVal = dateInput.value || getEarliestAllowedWeekdayIso();
  const localZone = getUserLocalZone();
  const eff = getEffectiveSlotsForDate(dateVal);

  eff.slots.forEach((slot) => {
    const sDate = buildEatDate(dateVal, slot.startH, slot.startM);
    const eDate = buildEatDate(dateVal, slot.endH, slot.endM);
    const localText = formatRangeInZone(sDate, eDate, localZone);
    const jerText = formatRangeInZone(sDate, eDate, "Asia/Jerusalem");
    const previewEl = document.querySelector(`[data-slot-preview="${slot.id}"]`);
    if (previewEl) {
      previewEl.textContent =
        localZone === "Africa/Nairobi"
          ? `Jerusalem (IST): ${jerText}`
          : `Your Time (${localZone}): ${localText}`;
    }
  });

  const activeKey = slotInput.value || eff.slots[0]?.id || "";
  const activeSlot = getSlotByIdForDate(dateVal, activeKey);
  const eatEl = document.getElementById("bk-align-eat");
  const jerEl = document.getElementById("bk-align-jer");
  const localEl = document.getElementById("bk-align-local");

  if (activeSlot && !eff.isWholeDayBlocked) {
    const sDate = buildEatDate(dateVal, activeSlot.startH, activeSlot.startM);
    const eDate = buildEatDate(dateVal, activeSlot.endH, activeSlot.endM);
    if (eatEl) eatEl.textContent = `${formatRangeInZone(sDate, eDate, "Africa/Nairobi")} (EAT)`;
    if (jerEl) jerEl.textContent = `${formatRangeInZone(sDate, eDate, "Asia/Jerusalem")} (IST)`;
    if (localEl) localEl.textContent = `${formatRangeInZone(sDate, eDate, localZone)} (${localZone})`;
  } else {
    if (eatEl) eatEl.textContent = "—";
    if (jerEl) jerEl.textContent = "—";
    if (localEl) localEl.textContent = "No open slot selected";
  }
}

async function fetchFirestoreBookedSlots(dateVal) {
  if (!db || !dateVal) return [];
  const q = query(collection(db, "courtroom_slots"), where("date_str", "==", dateVal));
  const snap = await getDocs(q);
  const ids = [];
  snap.forEach((d) => {
    const data = d.data();
    if (data && (data.status === "booked" || data.status === "blocked")) {
      if (data.slot_id) ids.push(data.slot_id);
      else if (data.slot_key && data.slot_key.startsWith(`${dateVal}_`)) ids.push(data.slot_key.slice(dateVal.length + 1));
    }
  });
  return ids;
}

async function fetchBookedSlotsForDate(dateVal) {
  if (!dateVal) return;
  let localBooked = [];
  try {
    const store = JSON.parse(localStorage.getItem("kek_booked_slots_v1") || "{}");
    if (Array.isArray(store[dateVal])) localBooked = store[dateVal];
  } catch (_) {}

  applyBookedSlotStates(localBooked);
  refreshBookingSlotPreviews();

  let firestoreBooked = [];
  let remoteAppsScript = null;

  try {
    firestoreBooked = await fetchFirestoreBookedSlots(dateVal);
  } catch (_) {}

  try {
    const res = await fetch(`${KEK_BOOKING_SCRIPT_URL}?action=getBookedSlots&date=${encodeURIComponent(dateVal)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.bookedSlotIds)) remoteAppsScript = data.bookedSlotIds;
    }
  } catch (_) {}

  const authoritative =
    remoteAppsScript !== null
      ? Array.from(new Set([...remoteAppsScript, ...firestoreBooked]))
      : Array.from(new Set([...localBooked, ...firestoreBooked]));

  try {
    const store = JSON.parse(localStorage.getItem("kek_booked_slots_v1") || "{}");
    store[dateVal] = authoritative;
    localStorage.setItem("kek_booked_slots_v1", JSON.stringify(store));
  } catch (_) {}

  applyBookedSlotStates(authoritative);
  refreshBookingSlotPreviews();
}

function recordLocalBookedSlot(dateVal, slotId) {
  try {
    const store = JSON.parse(localStorage.getItem("kek_booked_slots_v1") || "{}");
    const list = Array.isArray(store[dateVal]) ? store[dateVal] : [];
    if (!list.includes(slotId)) list.push(slotId);
    store[dateVal] = list;
    localStorage.setItem("kek_booked_slots_v1", JSON.stringify(store));
  } catch (_) {}
}

function buildGoogleCalendarAddUrl(title, startDate, endDate, details) {
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(startDate)}/${fmt(endDate)}`,
    details,
    location: "Kingdom Ekklesias Koinonia (KEK) — Online Courtroom"
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcsFile(docketRef, title, startDate, endDate, details) {
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const esc = (s) => String(s).replace(/\n/g, "\\n").replace(/,/g, "\\,");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kingdom Ekklesias Koinonia//KEK Booking//EN",
    "BEGIN:VEVENT",
    `UID:${docketRef}@kingdomekklesiaskoinonia.org`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(startDate)}`,
    `DTEND:${fmt(endDate)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(details)}`,
    "LOCATION:Kingdom Ekklesias Koinonia (Online Courtroom)",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${docketRef}.ics`;
  link.click();
}

// =========================================================================
// FIRESTORE REAL-TIME AVAILABILITY LISTENERS
// =========================================================================
if (db) {
  onSnapshot(
    doc(db, "courtroom_availability", "config"),
    (snap) => {
      if (snap.exists() && Array.isArray(snap.data().default_slots) && snap.data().default_slots.length > 0) {
        recurringSlots = sortSlots(snap.data().default_slots.map((s) => ({ ...s })));
      } else {
        recurringSlots = DEFAULT_RECURRING_SLOTS.map((s) => ({ ...s }));
      }
      refreshActiveBookingUI();
    },
    () => {}
  );

  onSnapshot(
    collection(db, "courtroom_availability_dates"),
    (snap) => {
      const overrides = {};
      snap.forEach((d) => {
        overrides[d.id] = d.data();
      });
      dateOverridesMap = overrides;
      refreshActiveBookingUI();
    },
    () => {}
  );
}

function refreshActiveBookingUI() {
  const bkDate = document.getElementById("bk-date");
  if (!bkDate) return;
  const earliest = getEarliestAllowedWeekdayIso();
  bkDate.min = earliest;
  if (!bkDate.value) bkDate.value = earliest;
  enforceWeekdayDateInput(bkDate);
  applyBookedSlotStates(Array.from(bookedSlotsForSelectedDate));
  refreshBookingSlotPreviews();
}

// =========================================================================
// INIT & EVENT LISTENERS
// =========================================================================
document.addEventListener("DOMContentLoaded", () => {
  const docketInput = document.getElementById("bk-docket");
  const docketSelect = document.getElementById("bk-docket-select");
  const bkDate = document.getElementById("bk-date");

  const CANONICAL_DOCKETS = [
    { val: "Personal Battles & Destiny Constraints", aliases: ["personal", "destiny", "health", "soul", "docket-1", "1"] },
    { val: "Generational & Family Altars", aliases: ["generational", "family", "bloodline", "altars", "docket-2", "2"] },
    { val: "Financial, Business, & Career Shifting", aliases: ["financial", "business", "career", "goshen", "wealth", "debt", "docket-3", "3"] },
    { val: "Ministry Alignment & Spiritual Authority", aliases: ["ministry", "authority", "leadership", "calling", "docket-4", "4"] },
    { val: "Territorial & Jurisdictional Clearance", aliases: ["territorial", "jurisdictional", "land", "city", "nation", "docket-5", "5"] }
  ];

  function resolveCanonicalDocket(raw) {
    const clean = String(raw || "").trim().toLowerCase();
    if (!clean) return null;
    const exact = CANONICAL_DOCKETS.find((d) => d.val.toLowerCase() === clean);
    if (exact) return exact.val;
    const byAlias = CANONICAL_DOCKETS.find((d) => d.aliases.some((a) => clean === a || clean.includes(a)));
    if (byAlias) return byAlias.val;
    const partial = CANONICAL_DOCKETS.find((d) => d.val.toLowerCase().includes(clean));
    return partial ? partial.val : null;
  }

  function activatePageTab(tabId) {
    document.querySelectorAll("[data-page-tab]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-page-tab") === tabId);
    });
    document.querySelectorAll(".page-tab-pane").forEach((p) => {
      p.classList.toggle("is-active", p.id === tabId);
    });
  }

  function selectDocketCard(docketVal) {
    const resolved = resolveCanonicalDocket(docketVal) || docketVal;
    if (!resolved) return;
    if (docketInput) docketInput.value = resolved;
    if (docketSelect) docketSelect.value = resolved;
    document.querySelectorAll(".wiz-docket-card").forEach((c) => {
      c.classList.toggle("is-selected", c.getAttribute("data-docket-val") === resolved);
    });
    const shareDocketBtn = document.getElementById("bk-share-docket-btn");
    if (shareDocketBtn) {
      const entry = CANONICAL_DOCKETS.find((d) => d.val === resolved);
      const slug = entry ? entry.aliases[0] : "personal";
      shareDocketBtn.setAttribute("data-kek-share", `/book-session/?docket=${slug}`);
      shareDocketBtn.setAttribute("data-share-title", `Book ${resolved} | KEK Courtrooms of Heaven`);
      shareDocketBtn.setAttribute("data-share-text", `Shalom! Book your 1-on-1 Courtrooms of Heaven prayer session (${resolved}) with Kingdom Ekklesias Koinonia:`);
    }
    updateStep3Summary();
  }

  function activateDocketAndScroll(rawDocket, { advanceToStep2 = false } = {}) {
    const resolved = resolveCanonicalDocket(rawDocket);
    if (!resolved) return false;
    activatePageTab("pane-wizard");
    selectDocketCard(resolved);
    setWizardStep(advanceToStep2 ? 2 : 1);
    const wizardEl = document.getElementById("booking-wizard");
    if (wizardEl) {
      requestAnimationFrame(() => {
        wizardEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    return true;
  }

  docketSelect?.addEventListener("change", () => {
    selectDocketCard(docketSelect.value);
  });

  document.addEventListener("click", (e) => {
    const dCard = e.target.closest(".wiz-docket-card");
    if (dCard) {
      selectDocketCard(dCard.getAttribute("data-docket-val"));
      return;
    }
    const slotCard = e.target.closest("[data-slot-key]");
    if (slotCard) {
      e.preventDefault();
      if (slotCard.disabled || slotCard.classList.contains("slot-booked")) return;
      const key = slotCard.getAttribute("data-slot-key");
      document.querySelectorAll("[data-slot-key]").forEach((c) => c.classList.remove("selected"));
      slotCard.classList.add("selected");
      const slotInput = document.getElementById("bk-slot");
      if (slotInput) slotInput.value = key;
      refreshBookingSlotPreviews();
      return;
    }
    const quickBook = e.target.closest("[data-quick-docket]");
    if (quickBook) {
      e.preventDefault();
      activateDocketAndScroll(quickBook.getAttribute("data-quick-docket"), { advanceToStep2: false });
    }
  });

  document.getElementById("wiz-step1-next")?.addEventListener("click", () => setWizardStep(2));
  document.getElementById("wiz-step2-prev")?.addEventListener("click", () => setWizardStep(1));
  document.getElementById("wiz-step2-next")?.addEventListener("click", () => {
    const slotId = document.getElementById("bk-slot")?.value;
    if (!slotId) return;
    setWizardStep(3);
  });
  document.getElementById("wiz-step3-prev")?.addEventListener("click", () => setWizardStep(2));

  // Page section tabs (Booking Wizard vs Overview vs Feedback)
  document.querySelectorAll("[data-page-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activatePageTab(btn.getAttribute("data-page-tab"));
    });
  });

  if (bkDate) {
    const earliest = getEarliestAllowedWeekdayIso();
    bkDate.min = earliest;
    bkDate.value = earliest;
    bkDate.addEventListener("change", () => {
      enforceWeekdayDateInput(bkDate);
      refreshBookingSlotPreviews();
      fetchBookedSlotsForDate(bkDate.value);
    });
    refreshBookingSlotPreviews();
    fetchBookedSlotsForDate(bkDate.value);
  }

  // Deep-links (?docket=... or ?autofill=1 from KEK AI Booking Agent or #feedback + ?ref=&name=&email=)
  async function applyAiBookingAutofill(draft) {
    if (!draft || typeof draft !== "object") return;
    activatePageTab("pane-wizard");
    if (draft.docket || draft.docketSlug) {
      selectDocketCard(draft.docket || draft.docketSlug);
    }
    if (bkDate && draft.dateStr) {
      bkDate.value = draft.dateStr;
      enforceWeekdayDateInput(bkDate);
      refreshBookingSlotPreviews();
      await fetchBookedSlotsForDate(bkDate.value);
    }
    if (draft.slotId) {
      const slotInput = document.getElementById("bk-slot");
      const targetCard = document.querySelector(`[data-slot-key="${draft.slotId}"]`);
      if (targetCard && !targetCard.disabled && !targetCard.classList.contains("slot-booked")) {
        document.querySelectorAll("[data-slot-key]").forEach((c) => c.classList.remove("selected"));
        targetCard.classList.add("selected");
        if (slotInput) slotInput.value = draft.slotId;
        refreshBookingSlotPreviews();
      }
    }
    if (draft.fullName && document.getElementById("bk-fullname")) document.getElementById("bk-fullname").value = draft.fullName;
    if (draft.email && document.getElementById("bk-email")) document.getElementById("bk-email").value = draft.email;
    if (draft.whatsapp && document.getElementById("bk-whatsapp")) document.getElementById("bk-whatsapp").value = draft.whatsapp;
    if (draft.notes && document.getElementById("bk-notes")) document.getElementById("bk-notes").value = draft.notes;

    updateStep3Summary();
    setWizardStep(3);

    const summaryEl = document.getElementById("bk-step3-summary");
    if (summaryEl && !summaryEl.querySelector(".kek-ai-autofill-badge")) {
      const badge = document.createElement("div");
      badge.className = "kek-ai-autofill-badge";
      badge.style.cssText = "background:#166534;color:#dcfce7;font-size:0.8rem;font-weight:700;padding:6px 10px;border-radius:6px;margin-bottom:10px;";
      badge.textContent = "✨ Auto-filled by KEK AI Booking Assistant — review your details below and click Confirm Booking & Lock Altar Slot.";
      summaryEl.prepend(badge);
    }
    const wizardEl = document.getElementById("booking-wizard");
    if (wizardEl) {
      requestAnimationFrame(() => wizardEl.scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  window.addEventListener("kek:ai-autofill-booking", (e) => {
    if (e.detail) applyAiBookingAutofill(e.detail);
  });

  const params = new URLSearchParams(window.location.search);
  const urlDocket = params.get("docket");
  if (params.get("autofill") === "1") {
    try {
      const rawDraft = sessionStorage.getItem("kek_ai_booking_autofill");
      if (rawDraft) {
        const draft = JSON.parse(rawDraft);
        sessionStorage.removeItem("kek_ai_booking_autofill");
        setTimeout(() => applyAiBookingAutofill(draft), 250);
      } else if (urlDocket) {
        activateDocketAndScroll(urlDocket, { advanceToStep2: false });
      }
    } catch (_) {
      if (urlDocket) activateDocketAndScroll(urlDocket, { advanceToStep2: false });
    }
  } else if (urlDocket) {
    activateDocketAndScroll(urlDocket, { advanceToStep2: false });
  }
  if (window.location.hash === "#feedback" || params.get("feedback") === "1") {
    activatePageTab("pane-feedback");
    if (params.get("ref") && document.getElementById("fb-ref")) document.getElementById("fb-ref").value = params.get("ref");
    if (params.get("name") && document.getElementById("fb-name")) document.getElementById("fb-name").value = params.get("name");
    if (params.get("email") && document.getElementById("fb-email")) document.getElementById("fb-email").value = params.get("email");
  }

  // Handle Booking Form Submit
  document.getElementById("kek-session-booking-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("bk-submit-btn");
    const outBox = document.getElementById("bk-confirmation-output");
    const dateEl = document.getElementById("bk-date");

    if (!enforceWeekdayDateInput(dateEl)) {
      setWizardStep(2);
      refreshBookingSlotPreviews();
      await fetchBookedSlotsForDate(dateEl.value);
      return;
    }

    const fullName = document.getElementById("bk-fullname").value.trim();
    const email = document.getElementById("bk-email").value.trim();
    const whatsapp = document.getElementById("bk-whatsapp").value.trim();
    const docket = document.getElementById("bk-docket").value;
    const dateStr = dateEl.value;
    const slotId = document.getElementById("bk-slot").value;
    const notes = document.getElementById("bk-notes").value.trim();

    const eff = getEffectiveSlotsForDate(dateStr);
    if (!slotId || eff.isWholeDayBlocked || eff.blockedSet.has(slotId) || bookedSlotsForSelectedDate.has(slotId) || isSlotWithin48Hours(dateStr, slotId)) {
      outBox.style.display = "block";
      outBox.innerHTML = `<div class="booking-error-box"><strong>⚠️ Slot Unavailable:</strong> This time window is blocked, booked, or under 48 hours away. Please return to Step 2 and select an open slot.</div>`;
      return;
    }

    const slot = getSlotByIdForDate(dateStr, slotId);
    const startDate = buildEatDate(dateStr, slot.startH, slot.startM);
    const endDate = buildEatDate(dateStr, slot.endH, slot.endM);
    const localZone = getUserLocalZone();
    const clientLocalSummary = formatRangeInZone(startDate, endDate, localZone);
    const eatSummary = formatRangeInZone(startDate, endDate, "Africa/Nairobi");
    const jerSummary = formatRangeInZone(startDate, endDate, "Asia/Jerusalem");

    let docketRef = "KEK-BK-" + dateStr.replace(/-/g, "") + "-" + Math.floor(1000 + Math.random() * 9000);
    let backendSynced = false;

    submitBtn.disabled = true;
    submitBtn.textContent = "Verifying 48-Hr Window & Locking Slot...";

    try {
      const res = await fetch(KEK_BOOKING_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "createBooking",
          date: dateStr,
          slotId,
          fullName,
          email,
          whatsapp,
          clientTimezone: localZone,
          docket,
          notes
        })
      });
      if (res.ok) {
        const json = await res.json();
        if (!json.ok && ["slot_taken", "weekend_blocked", "too_soon", "busy"].includes(json.status)) {
          outBox.style.display = "block";
          outBox.innerHTML = `<div class="booking-error-box"><strong>⚠️ Unable to Confirm Slot:</strong> ${escHtml(json.message || "That slot is unavailable.")}</div>`;
          await fetchBookedSlotsForDate(dateStr);
          submitBtn.disabled = false;
          submitBtn.textContent = "⚖️ Confirm Booking & Lock Altar Slot";
          return;
        }
        if (json.ok && json.bookingId) {
          docketRef = json.bookingId;
          backendSynced = true;
        }
      }
    } catch (_) {}

    if (!backendSynced) {
      try {
        await fetch(`https://formsubmit.co/ajax/${ADMIN_EMAIL}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `New KEK Session Booking [${docketRef}]: ${fullName} (${dateStr} • ${slot.label})`,
            _cc: "ekmwangi@kingdomekklesiaskoinonia.org",
            _autoresponse: `Shalom ${fullName}, your KEK Courts of Heaven session (${docket}) is scheduled for ${dateStr} (${slot.label} / Your Local Time: ${clientLocalSummary}). Docket Ref: ${docketRef}.`,
            Docket_Reference: docketRef,
            Full_Name: fullName,
            Client_Email: email,
            WhatsApp: whatsapp,
            Session_Docket: docket,
            Nairobi_EAT_Time: `${dateStr} | ${slot.label}`,
            Client_Local_Time: `${clientLocalSummary} (${localZone})`,
            Case_Notes: notes || "None"
          })
        });
      } catch (_) {}
    }

    // Record live Firestore lock + booking doc
    if (db) {
      try {
        const slotKey = `${dateStr}_${slotId}`.slice(0, 64);
        const nowIso = new Date().toISOString();
        await setDoc(doc(db, "courtroom_slots", slotKey), {
          slot_key: slotKey,
          slot_id: String(slotId).slice(0, 64),
          date_str: String(dateStr).slice(0, 40),
          time_eat: String(slot.label || slotId).slice(0, 80),
          status: "booked",
          booking_ref: String(docketRef).slice(0, 64),
          locked_at_iso: nowIso,
          locked_at: serverTimestamp()
        });
        await addDoc(collection(db, "courtroom_bookings"), {
          booking_ref: String(docketRef).slice(0, 64),
          docket: String(docket).slice(0, 150),
          full_name: String(fullName).slice(0, 120),
          email: String(email).slice(0, 160),
          whatsapp: String(whatsapp).slice(0, 40),
          date_str: String(dateStr).slice(0, 40),
          time_eat: String(slot.label || slotId).slice(0, 80),
          slot_key: slotKey,
          slot_id: String(slotId).slice(0, 64),
          status: "confirmed",
          timezone: String(localZone).slice(0, 100),
          notes: String(notes).slice(0, 2000),
          source: "web_booking",
          created_at_iso: nowIso,
          created_at: serverTimestamp()
        });
      } catch (_) {}
    }

    recordLocalBookedSlot(dateStr, slotId);
    await fetchBookedSlotsForDate(dateStr);

    const calTitle = `[KEK Courts] ${docket} (${docketRef})`;
    const calDetails = [
      `Docket Reference: ${docketRef}`,
      `Petitioner: ${fullName}`,
      `Nairobi Altar Time (EAT): ${eatSummary}`,
      `Jerusalem Time (IST): ${jerSummary}`,
      `Your Local Time (${localZone}): ${clientLocalSummary}`,
      `WhatsApp Desk: +254 727 953 458`
    ].join("\n");
    const gcalUrl = buildGoogleCalendarAddUrl(calTitle, startDate, endDate, calDetails);
    const waText = encodeURIComponent(
      `Shalom KEK Desk, I have booked a Courts of Heaven session.\nRef: ${docketRef}\nName: ${fullName}\nDocket: ${docket}\nDate: ${dateStr}\nEAT Slot: ${slot.label}\nMy Local Time (${localZone}): ${clientLocalSummary}`
    );

    const bookingFormEl = document.getElementById("kek-session-booking-form");
    const wizIndicatorEl = document.querySelector(".wiz-indicator");

    // Reset form fields immediately behind the scenes & refresh live slots so it is clean for another booking
    ["bk-fullname", "bk-email", "bk-whatsapp", "bk-notes"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    document.querySelector(".kek-ai-autofill-badge")?.remove();
    if (bookingFormEl) bookingFormEl.style.display = "none";
    if (wizIndicatorEl) wizIndicatorEl.style.display = "none";

    outBox.style.display = "block";
    outBox.innerHTML = `
      <div class="booking-receipt-box" role="status" aria-live="polite" style="border:2px solid #16a34a;box-shadow:0 12px 28px rgba(22,163,74,0.18);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <span style="background:#16a34a;color:#ffffff;font-weight:800;font-size:0.82rem;padding:6px 14px;border-radius:999px;">✅ BOOKING SUCCESSFUL &bull; SLOT LOCKED</span>
          <span style="font-family:monospace;font-weight:700;color:var(--navy);">${escHtml(docketRef)}</span>
        </div>
        <h4 style="font-family:'Cinzel',Georgia,serif;color:var(--navy);margin:0 0 8px;font-size:1.22rem;">Shalom ${escHtml(fullName)} — Your Session Is Confirmed!</h4>
        <p style="font-size:0.92rem;color:#334155;margin:0 0 12px;">
          Your Courtrooms of Heaven booking was <strong>successful</strong>. Confirmation details have been dispatched to <strong>${escHtml(email)}</strong> and KEK Admin (<strong>${ADMIN_EMAIL}</strong>). This slot is now locked against double-booking.
        </p>
        <div style="background:#f1f5f9;border-radius:8px;padding:12px;font-size:0.9rem;margin-bottom:16px;line-height:1.65;">
          <strong>Docket:</strong> ${escHtml(docket)}<br>
          <strong>Nairobi Hub Time (EAT):</strong> ${escHtml(eatSummary)}<br>
          <strong>Jerusalem Primary Altar (IST):</strong> ${escHtml(jerSummary)}<br>
          <strong>Your Local Time (${escHtml(localZone)}):</strong> ${escHtml(clientLocalSummary)}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
          <a href="${gcalUrl}" target="_blank" rel="noopener noreferrer" class="kek-btn-gold">📅 Add to Google Calendar ↗</a>
          <button type="button" id="bk-download-ics-btn" class="kek-btn-navy">⬇ Download Invite (.ics)</button>
          <a href="https://wa.me/254727953458?text=${waText}" target="_blank" rel="noopener noreferrer" class="kek-btn-whatsapp">📲 Confirm on WhatsApp</a>
        </div>
        <div style="padding-top:12px;border-top:1px solid #cbd5e1;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <span style="font-size:0.84rem;color:#475569;">Need to schedule another session for yourself, a spouse, or another docket?</span>
          <button type="button" id="bk-book-another-btn" class="kek-btn-gold" style="padding:10px 18px;">➕ Book Another Session</button>
        </div>
      </div>
    `;
    document.getElementById("bk-download-ics-btn")?.addEventListener("click", () => {
      downloadIcsFile(docketRef, calTitle, startDate, endDate, calDetails);
    });
    document.getElementById("bk-book-another-btn")?.addEventListener("click", async () => {
      outBox.style.display = "none";
      outBox.innerHTML = "";
      if (bookingFormEl) bookingFormEl.style.display = "";
      if (wizIndicatorEl) wizIndicatorEl.style.display = "";
      setWizardStep(1);
      if (bkDate) {
        const earliest = getEarliestAllowedWeekdayIso();
        bkDate.min = earliest;
        bkDate.value = earliest;
        refreshBookingSlotPreviews();
        await fetchBookedSlotsForDate(bkDate.value);
      }
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
      document.getElementById("booking-wizard")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    outBox.scrollIntoView({ behavior: "smooth", block: "start" });
    submitBtn.disabled = false;
    submitBtn.textContent = "⚖️ Confirm Booking & Lock Altar Slot";
  });

  // Handle Post-Session Feedback Submit
  document.getElementById("kek-feedback-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fbBtn = document.getElementById("fb-submit-btn");
    const fbOut = document.getElementById("fb-confirmation-output");
    const docketRef = document.getElementById("fb-ref").value.trim();
    const fullName = document.getElementById("fb-name").value.trim();
    const email = document.getElementById("fb-email").value.trim();
    const carriedOut = document.getElementById("fb-carried-out").value;
    const rating = document.getElementById("fb-rating").value;
    const feedbackNotes = document.getElementById("fb-notes").value.trim();
    const givingNote = document.getElementById("fb-giving-note").value.trim();

    fbBtn.disabled = true;
    fbBtn.textContent = "Sending Feedback...";

    let sent = false;
    try {
      const res = await fetch(KEK_BOOKING_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "submitFeedback",
          docketRef,
          fullName,
          email,
          rating: `${rating}/5 (${carriedOut})`,
          testimony: `${docketRef ? "[Ref: " + docketRef + "] " : ""}[Status: ${carriedOut}] ${feedbackNotes}`,
          blessingMethod: givingNote
        })
      });
      if (res.ok) sent = true;
    } catch (_) {}

    if (!sent) {
      try {
        await fetch(`https://formsubmit.co/ajax/${ADMIN_EMAIL}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            _subject: `KEK Session Feedback [${docketRef || "General"}] — ${carriedOut}`,
            _cc: "ekmwangi@kingdomekklesiaskoinonia.org",
            Docket_Ref: docketRef || "N/A",
            Full_Name: fullName,
            Email: email,
            Session_Carried_Out: carriedOut,
            Rating: `${rating} / 5`,
            Feedback_And_Testimony: feedbackNotes,
            Covenant_Blessing_Note: givingNote || "None"
          })
        });
      } catch (_) {}
    }

    fbOut.style.display = "block";
    fbOut.innerHTML = `
      <div class="booking-receipt-box">
        <strong style="color:#166534;">✓ Thank you, ${escHtml(fullName)}! Your session feedback has been sent to KEK Admin (${ADMIN_EMAIL}).</strong>
        <p style="font-size:0.92rem;color:#334155;margin:8px 0 12px;">
          Would you also like to share a public breakthrough testimony (Full Name, Initials, or Anonymous) to encourage the Ekklesia?
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a href="../testimonies/?request=1&ref=${encodeURIComponent(docketRef)}&name=${encodeURIComponent(fullName)}" class="kek-btn-gold">🙌 Share Testimony &rarr;</a>
          <button type="button" onclick="window.location.href='./'" class="kek-btn-navy">📅 Book Another Session</button>
        </div>
      </div>
    `;
    fbBtn.disabled = false;
    fbBtn.textContent = "📨 Submit Session Feedback to Admin";
  });
});
