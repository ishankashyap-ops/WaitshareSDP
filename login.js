/* =====================================================
   login.js  -  sign-in checks
   1. Empty fields / email format
   2. Does the account exist and does the password match?
   3. Lock the form for 30 seconds after 3 wrong attempts
   ===================================================== */

const MAX_ATTEMPTS = 3;
const LOCK_SECONDS = 30;

// already signed in? go straight to the dashboard
if (getCurrentUser()) window.location.href = "dashboard.html";

renderNavbar("login");
setupPasswordToggle("password", "togglePw");

const form = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const pwInput = document.getElementById("password");
const alertBox = document.getElementById("loginAlert");
const loginBtn = document.getElementById("loginBtn");
let lockTimer = null;

function showAlert(type, text) {
  alertBox.innerHTML = `<div class="alert alert-${type}" role="alert">${text}</div>`;
}
function setError(input, errId, message) {
  input.classList.toggle("is-invalid", !!message);
  document.getElementById(errId).textContent = message || "";
}

/* ---- failed-attempt tracking (per email) ---- */
function getFails(email) {
  const all = load(KEYS.fails, {});
  return all[email] || { count: 0, lockedUntil: 0 };
}
function setFails(email, data) {
  const all = load(KEYS.fails, {});
  all[email] = data;
  save(KEYS.fails, all);
}

/* show a countdown while the form is locked */
function startLockCountdown(email) {
  clearInterval(lockTimer);
  function tick() {
    const left = Math.ceil((getFails(email).lockedUntil - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(lockTimer);
      loginBtn.disabled = false;
      setFails(email, { count: 0, lockedUntil: 0 });
      alertBox.innerHTML = "";
      return;
    }
    loginBtn.disabled = true;
    showAlert("danger", `Too many wrong attempts. Try again in <strong>${left}</strong> seconds.`);
  }
  tick();
  lockTimer = setInterval(tick, 1000);
}

form.addEventListener("submit", function (e) {
  e.preventDefault();
  alertBox.innerHTML = "";

  const email = emailInput.value.trim().toLowerCase();
  const password = pwInput.value;

  // 1. field checks
  let ok = true;
  if (email === "") { setError(emailInput, "emailError", "Email is required."); ok = false; }
  else if (!isValidEmail(email)) { setError(emailInput, "emailError", "Enter a valid email address."); ok = false; }
  else setError(emailInput, "emailError", "");

  if (password === "") { setError(pwInput, "passwordError", "Password is required."); ok = false; }
  else setError(pwInput, "passwordError", "");

  if (!ok) return;

  // locked?
  const fails = getFails(email);
  if (fails.lockedUntil > Date.now()) { startLockCountdown(email); return; }

  // 2. check account
  const user = load(KEYS.users, []).find(u => u.email === email);
  if (user && user.password === password) {
    setFails(email, { count: 0, lockedUntil: 0 });
    loginUser(user);
    window.location.href = "dashboard.html";
    return;
  }

  // 3. wrong -> count the attempt
  fails.count += 1;
  if (fails.count >= MAX_ATTEMPTS) {
    fails.lockedUntil = Date.now() + LOCK_SECONDS * 1000;
    setFails(email, fails);
    startLockCountdown(email);
  } else {
    setFails(email, fails);
    showAlert("warning", `Incorrect email or password. ${MAX_ATTEMPTS - fails.count} attempt(s) left.`);
  }
});

/* demo account shortcuts */
document.querySelectorAll(".demo-fill").forEach(a => {
  a.addEventListener("click", e => {
    e.preventDefault();
    emailInput.value = a.dataset.email;
    pwInput.value = a.dataset.pw;
  });
});
