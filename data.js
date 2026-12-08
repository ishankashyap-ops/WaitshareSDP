/* =====================================================
   data.js  -  demo routes/stops, report rules, validation
   Routes and stops are SAMPLE data around Coimbatore
   (not verified real bus routes).
   ===================================================== */

/* ---- settings from the pseudocode (slide 9) ---- */
const MAX_REPORT_AGE = 30;     // minutes; older reports are "expired"
const CONFIDENCE_LIMIT = 2;    // matching reports needed for "High confidence"
const SPAM_WINDOW = 2;         // minutes; same user cannot repeat same report
const FLAG_LIMIT = 2;          // flags after which a report is hidden for review

const ROUTES = [
  { id: "R1", name: "Route 1 - Gandhipuram to Ukkadam",
    stops: ["Gandhipuram", "Town Hall", "Ukkadam"] },
  { id: "R2", name: "Route 2 - Gandhipuram to Peelamedu",
    stops: ["Gandhipuram", "Peelamedu / PSG area"] },
  { id: "R3", name: "Route 3 - Railway Station to Ukkadam",
    stops: ["Coimbatore Railway Station", "Town Hall", "Ukkadam"] }
];

const REPORT_TYPES = {
  arrived:    { label: "Bus arrived",        badge: "success" },
  delay:      { label: "Delayed",            badge: "warning" },
  crowded:    { label: "Crowded",            badge: "info" },
  disruption: { label: "Service disruption", badge: "danger" }
};

/* ---- storage ---- */
function getReports() { return load(KEYS.reports, []); }
function saveReports(list) { save(KEYS.reports, list); }

/* Sample reports so the dashboard is not empty on first visit. */
function seedReports() {
  if (load(KEYS.reports, null)) return;
  resetReports();
}
function resetReports() {
  const now = Date.now();
  const m = n => now - n * 60000;
  const mk = (i, route, stop, type, minsAgo, who) => ({
    id: "seed" + i, userEmail: who + "@demo.com", userName: who,
    routeId: route, stop: stop, type: type,
    observedAt: m(minsAgo), createdAt: m(minsAgo), note: "", flags: 0
  });
  saveReports([
    mk(1, "R1", "Gandhipuram", "delay", 2, "asha"),
    mk(2, "R1", "Gandhipuram", "delay", 6, "ravi"),
    mk(3, "R1", "Gandhipuram", "crowded", 9, "meena"),
    mk(4, "R1", "Gandhipuram", "delay", 14, "karthik"),
    mk(5, "R1", "Town Hall", "arrived", 4, "divya"),
    mk(6, "R2", "Peelamedu / PSG area", "disruption", 11, "suresh"),
    mk(7, "R3", "Ukkadam", "crowded", 45, "anu")      // already expired
  ]);
}

/* ---- age helpers ---- */
function ageInMinutes(ms) { return Math.floor((Date.now() - ms) / 60000); }
function isLive(report) { return ageInMinutes(report.observedAt) <= MAX_REPORT_AGE; }

/* =====================================================
   validateReport  -  ONE validation function
   Follows the flowchart / pseudocode (slides 8 & 9):
     1. required fields present?   -> else "Invalid report"
     2. report too old?            -> else "Report expired"
     3. same user repeating it?    -> "Duplicate / spam"
     4. otherwise                  -> accepted
   ===================================================== */
function validateReport(input, existingReports) {
  // 1. required fields
  if (!input.routeId || !input.stop || !input.type ||
      input.minutesAgo === "" || input.minutesAgo === null || isNaN(input.minutesAgo)) {
    return { ok: false, message: "Invalid report: please select a route, stop, report type and enter how many minutes ago you saw it." };
  }
  if (input.minutesAgo < 0) {
    return { ok: false, message: "Invalid report: minutes ago cannot be negative." };
  }

  // 2. too old?
  if (input.minutesAgo > MAX_REPORT_AGE) {
    return { ok: false, message: `Report expired: it is older than ${MAX_REPORT_AGE} minutes and will not be shown as live.` };
  }

  // 3. spam check
  const duplicate = existingReports.some(r =>
    r.userEmail === input.userEmail && r.routeId === input.routeId &&
    r.stop === input.stop && r.type === input.type &&
    ageInMinutes(r.createdAt) < SPAM_WINDOW);
  if (duplicate) {
    return { ok: false, message: `Duplicate report: you already sent this a moment ago. Please wait ${SPAM_WINDOW} minutes.` };
  }

  return { ok: true, message: "Report accepted and added to the feed." };
}

/* =====================================================
   buildStopSummary  -  confidence label (slide 7, steps 3-6)
   Looks at all live reports for one route + stop, finds the
   most reported type, and counts how many reports agree.
   ===================================================== */
function buildStopSummary(routeId, stop, reports) {
  const live = reports.filter(r =>
    r.routeId === routeId && r.stop === stop && isLive(r) && r.flags < FLAG_LIMIT);

  if (live.length === 0) return null;

  const counts = {};
  live.forEach(r => counts[r.type] = (counts[r.type] || 0) + 1);

  // most common type = latest status
  let topType = Object.keys(counts)[0];
  Object.keys(counts).forEach(t => { if (counts[t] > counts[topType]) topType = t; });

  const matching = counts[topType];
  const others = live.length - matching;          // contradicting reports
  const high = matching >= CONFIDENCE_LIMIT && matching > others;

  return {
    type: topType,
    matching: matching,
    total: live.length,
    confidence: high ? "High confidence" : "Needs confirmation",
    high: high
  };
}

seedReports();
