/**
 * Portable AI & Pastoral Endpoint Configuration
 * Default Path A: Google Apps Script + GmailApp + Google Drive Knowledge Well ($0/month)
 * Optional Future Switch Path B: Cloudflare Workers Free + Resend Free ($0/month)
 *
 * Admin can set or update the live endpoint URL directly inside admin.html
 * (saved to Firestore `knowledge_sources/public_config`) with zero code edits.
 */
(function () {
  window.KEK_AI_CONFIG = {
    defaultPath: "apps-script",
    endpointUrl: "https://script.google.com/macros/s/AKfycbw3PoZ2AhOeChdRSXO8rfpT-HMZR_YJxR9tsX3NHbJqAHFW7iUZqpwQeJwnXPiLHTF_/exec",
    knowledgeIndexUrl: "assets/kek-knowledge.json",
    pastoralPhone: "+254 727 953 458",
    pastoralWhatsApp: "254727953458",
    pastoralEmail: "ekmwangi@kingdomekklesiaskoinonia.org",
    bookingPageUrl: "index.html?chamber=courtroom-101&book=1",
    partnersPageUrl: "intake.html",
    testimoniesPageUrl: "testimonies/index.html"
  };
})();
