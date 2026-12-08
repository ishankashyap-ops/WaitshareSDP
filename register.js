/* =====================================================
   register.js  -  sign-up form + live password evaluation
   The password is re-checked every time the user types
   or changes the account type.
   ===================================================== */

if (getCurrentUser()) window.location.href = "dashboard.html";

renderNavbar("register");
setupPasswordToggle("password", "togglePw");

const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const roleInput = document.getElementById("role");
const pwInput = document.getElementById("password");
const confirmInput = document.getElementById("confirm");
const alertBox = document.getElementById("registerAlert");

function setError(input, errId, message) {
  input.classList.toggle("is-invalid", !!message);
  document.getElementById(errId).textContent = message || "";
}

/* ---- live strength meter + checklist ---- */
function updateStrength() {
  const pw = pwInput.value;
  const role = roleInput.value;
  const result = evaluatePassword(pw);
  const need = ROLE_REQUIREMENT[role];

  // progress bar
  const bar = document.getElementById("strengthBar");
  bar.style.width = (pw ? result.level.percent : 0) + "%";
  bar.className = "progress-bar bg-" + result.level.color;
  document.getElementById("strengthText").textContent = pw ? result.level.label : "-";
  document.getElementById("requiredText").textContent = need.label + " (" + need.minScore + "/6)";

  // checklist
  document.getElementById("ruleList").innerHTML = result.checks.map(c => {
    const cls = !pw ? "text-muted" : (c.passed ? "text-success" : "text-danger");
    const icon = c.passed && pw ? "&#10003;" : "&#10007;";
    return `<li class="${cls}">${icon} ${c.text}</li>`;
  }).join("");
}

pwInput.addEventListener("input", updateStrength);
roleInput.addEventListener("change", updateStrength);
updateStrength();

/* ---- submit ---- */
document.getElementById("registerForm").addEventListener("submit", function (e) {
  e.preventDefault();
  alertBox.innerHTML = "";

  const name = nameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const role = roleInput.value;
  const pw = pwInput.value;
  const confirm = confirmInput.value;
  let ok = true;

  // name
  if (name.length < 2) { setError(nameInput, "nameError", "Enter your full name."); ok = false; }
  else setError(nameInput, "nameError", "");

  // email
  const users = load(KEYS.users, []);
  if (!isValidEmail(email)) { setError(emailInput, "emailError", "Enter a valid email address."); ok = false; }
  else if (users.some(u => u.email === email)) { setError(emailInput, "emailError", "This email is already registered."); ok = false; }
  else setError(emailInput, "emailError", "");

  // password strength for the chosen role
  const check = checkPasswordForRole(pw, role);
  if (!check.ok) { setError(pwInput, "passwordError", check.problems.join(" ")); ok = false; }
  else setError(pwInput, "passwordError", "");

  // confirm
  if (confirm !== pw || confirm === "") { setError(confirmInput, "confirmError", "Passwords do not match."); ok = false; }
  else setError(confirmInput, "confirmError", "");

  if (!ok) return;

  users.push({ name: name, email: email, password: pw, role: role });
  save(KEYS.users, users);

  alertBox.innerHTML = `<div class="alert alert-success">Account created! Redirecting to sign in...</div>`;
  setTimeout(() => window.location.href = "index.html", 1500);
});
