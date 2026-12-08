/* =====================================================
   dashboard.js  -  what a signed-in user sees
   Passenger : choose stop, submit report, see feed + status
   Operator  : + summary table of live reports per stop
   Admin     : + delete reports and reset demo data
   ===================================================== */

const user = requireLogin();          // redirects to login if not signed in
if (user) init();

function init() {
  renderNavbar("dashboard");
  document.getElementById("welcomeText").textContent =
    "Welcome, " + user.name + " (" + user.role + ")";

  // role based sections
  if (user.role === "operator" || user.role === "admin") {
    document.getElementById("operatorPanel").classList.remove("d-none");
  }
  if (user.role === "admin") {
    const reset = document.getElementById("resetBtn");
    reset.classList.remove("d-none");
    reset.addEventListener("click", () => { resetReports(); refresh(); });
  }

  fillRoutes();
  fillTypes();
  document.getElementById("route").addEventListener("change", () => { fillStops(); refresh(); });
  document.getElementById("stop").addEventListener("change", refresh);
  document.getElementById("reportForm").addEventListener("submit", onSubmit);

  refresh();
  setInterval(refresh, 30000);   // ages and expiry update every 30 s
}

/* ---------- dropdowns ---------- */
function fillRoutes() {
  document.getElementById("route").innerHTML =
    ROUTES.map(r => `<option value="${r.id}">${r.name}</option>`).join("");
  fillStops();
}
function fillStops() {
  const route = ROUTES.find(r => r.id === document.getElementById("route").value);
  document.getElementById("stop").innerHTML =
    route.stops.map(s => `<option value="${s}">${s}</option>`).join("");
}
function fillTypes() {
  document.getElementById("type").innerHTML =
    Object.keys(REPORT_TYPES).map(k => `<option value="${k}">${REPORT_TYPES[k].label}</option>`).join("");
}

/* ---------- submit a report ---------- */
function onSubmit(e) {
  e.preventDefault();
  const reports = getReports();
  const minutesRaw = document.getElementById("minutesAgo").value;

  const input = {
    userEmail: user.email,
    routeId: document.getElementById("route").value,
    stop: document.getElementById("stop").value,
    type: document.getElementById("type").value,
    minutesAgo: minutesRaw === "" ? "" : Number(minutesRaw)
  };

  const result = validateReport(input, reports);   // the one validation function
  const box = document.getElementById("reportAlert");
  box.innerHTML = `<div class="alert alert-${result.ok ? "success" : "danger"} py-2">${result.message}</div>`;

  if (result.ok) {
    const now = Date.now();
    reports.push({
      id: "r" + now, userEmail: user.email, userName: user.name,
      routeId: input.routeId, stop: input.stop, type: input.type,
      observedAt: now - input.minutesAgo * 60000, createdAt: now, note: "", flags: 0
    });
    saveReports(reports);
    refresh();
  }
}

/* ---------- flag / delete ---------- */
function flagReport(id) {
  const reports = getReports();
  const r = reports.find(x => x.id === id);
  if (r) { r.flags += 1; saveReports(reports); refresh(); }
}
function deleteReport(id) {
  saveReports(getReports().filter(x => x.id !== id));
  refresh();
}

/* ---------- drawing the screen ---------- */
function refresh() {
  const reports = getReports();
  const routeId = document.getElementById("route").value;
  const stop = document.getElementById("stop").value;

  drawStats(reports);
  drawSummary(routeId, stop, reports);
  drawFeed(routeId, stop, reports);
  if (user.role !== "passenger") drawOperatorTable(reports);
}

function typeBadge(type) {
  const t = REPORT_TYPES[type];
  return `<span class="badge bg-${t.badge}">${t.label}</span>`;
}

function drawStats(reports) {
  const live = reports.filter(r => isLive(r) && r.flags < FLAG_LIMIT);
  let stopsWithUpdates = 0, highStops = 0;
  ROUTES.forEach(route => route.stops.forEach(stop => {
    const s = buildStopSummary(route.id, stop, reports);
    if (s) { stopsWithUpdates++; if (s.high) highStops++; }
  }));
  document.getElementById("statLive").textContent = live.length;
  document.getElementById("statExpired").textContent = reports.filter(r => !isLive(r)).length;
  document.getElementById("statStops").textContent = stopsWithUpdates;
  document.getElementById("statHigh").textContent = highStops;
}

function drawSummary(routeId, stop, reports) {
  const s = buildStopSummary(routeId, stop, reports);
  const box = document.getElementById("stopSummary");
  if (!s) {
    box.innerHTML = `<h5 class="mb-1">${escapeHtml(stop)}</h5>
      <p class="text-muted mb-0">No live reports yet. Be the first to share an update.</p>`;
    return;
  }
  box.innerHTML = `
    <h5 class="mb-2">${escapeHtml(stop)}</h5>
    <p class="mb-1">Latest status: ${typeBadge(s.type)}</p>
    <p class="mb-1">${s.matching} matching report(s) out of ${s.total} live report(s)</p>
    <span class="badge ${s.high ? "bg-success" : "bg-secondary"} fs-6">${s.confidence}</span>`;
}

function drawFeed(routeId, stop, reports) {
  const list = reports
    .filter(r => r.routeId === routeId && r.stop === stop)
    .sort((a, b) => b.observedAt - a.observedAt);

  const feed = document.getElementById("feed");
  if (list.length === 0) {
    feed.innerHTML = `<li class="list-group-item text-muted">No reports for this stop.</li>`;
    return;
  }

  feed.innerHTML = list.map(r => {
    const age = ageInMinutes(r.observedAt);
    const live = isLive(r);
    const hidden = r.flags >= FLAG_LIMIT;
    const time = new Date(r.observedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    let state = live ? `<span class="badge text-bg-light border">Live</span>`
                     : `<span class="badge bg-secondary">Expired</span>`;
    if (hidden) state = `<span class="badge bg-dark">Under review</span>`;

    const flagBtn = `<button class="btn btn-sm btn-outline-secondary" onclick="flagReport('${r.id}')">Flag</button>`;
    const delBtn = user.role === "admin"
      ? `<button class="btn btn-sm btn-outline-danger" onclick="deleteReport('${r.id}')">Delete</button>` : "";

    return `<li class="list-group-item d-flex justify-content-between align-items-center flex-wrap gap-2 ${live && !hidden ? "" : "text-muted"}">
      <div>
        ${typeBadge(r.type)} ${state}
        <div class="small mt-1">${age} min ago (${time}) &bull; by ${escapeHtml(r.userName)}</div>
      </div>
      <div class="btn-group">${flagBtn}${delBtn}</div>
    </li>`;
  }).join("");
}

function drawOperatorTable(reports) {
  const rows = [];
  ROUTES.forEach(route => route.stops.forEach(stop => {
    const s = buildStopSummary(route.id, stop, reports);
    rows.push(`<tr>
      <td>${route.id}</td><td>${stop}</td>
      <td>${s ? typeBadge(s.type) : '<span class="text-muted">-</span>'}</td>
      <td>${s ? s.total : 0}</td>
      <td>${s ? `<span class="badge ${s.high ? "bg-success" : "bg-secondary"}">${s.confidence}</span>` : "-"}</td>
    </tr>`);
  }));
  document.getElementById("operatorTable").innerHTML = rows.join("");
}
