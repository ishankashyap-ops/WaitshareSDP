/* =====================================================
   common.js  -  shared helpers used by every page
   (storage, demo users, session, navbar, page guard)
   NOTE: Frontend-only demo. Data is kept in the browser's
   localStorage; there is no server or database.
   ===================================================== */

const KEYS = {
  users: "ws_users",
  reports: "ws_reports",
  session: "ws_session",
  fails: "ws_login_fails"
};

/* ---------- localStorage helpers ---------- */
function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null || v === undefined ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/* ---------- demo accounts (created on first visit) ---------- */
function seedUsers() {
  if (load(KEYS.users, null)) return;
  save(KEYS.users, [
    { name: "Demo Passenger", email: "passenger@demo.com", password: "Pass1234", role: "passenger" },
    { name: "Demo Operator",  email: "operator@demo.com",  password: "Oper@1234", role: "operator" },
    { name: "Demo Admin",     email: "admin@demo.com",     password: "Admin@Wait2026!", role: "admin" }
  ]);
}

/* ---------- session ---------- */
function getCurrentUser() {
  return load(KEYS.session, null);
}
function loginUser(user) {
  save(KEYS.session, { name: user.name, email: user.email, role: user.role });
}
function logout() {
  localStorage.removeItem(KEYS.session);
  window.location.href = "index.html";
}
/* Pages that need a signed-in user call this first. */
function requireLogin() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = "index.html";
    return null;
  }
  return user;
}

/* ---------- small utilities ---------- */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function escapeHtml(text) {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

/* ---------- navbar (same on every page) ---------- */
function renderNavbar(active) {
  const user = getCurrentUser();
  const link = (href, label, key) =>
    `<li class="nav-item"><a class="nav-link ${active === key ? "active" : ""}" href="${href}">${label}</a></li>`;

  let right = "";
  let links = link("about.html", "About", "about");
  if (user) {
    links = link("dashboard.html", "Dashboard", "dashboard") + links;
    right = `<span class="navbar-text me-3">${escapeHtml(user.name)}
               <span class="badge bg-light text-dark text-capitalize">${user.role}</span></span>
             <button class="btn btn-outline-light btn-sm" id="logoutBtn">Logout</button>`;
  } else {
    links = link("index.html", "Login", "login") + link("register.html", "Register", "register") + links;
  }

  document.getElementById("navbar").innerHTML = `
    <nav class="navbar navbar-expand-md navbar-dark bg-primary">
      <div class="container">
        <a class="navbar-brand fw-bold" href="${user ? "dashboard.html" : "index.html"}">WaitShare</a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navMenu">
          <ul class="navbar-nav me-auto">${links}</ul>
          <div class="d-flex align-items-center">${right}</div>
        </div>
      </div>
    </nav>`;

  const btn = document.getElementById("logoutBtn");
  if (btn) btn.addEventListener("click", logout);
}

/* ---------- show / hide password button ---------- */
function setupPasswordToggle(inputId, buttonId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(buttonId);
  btn.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "Hide" : "Show";
  });
}

seedUsers();
