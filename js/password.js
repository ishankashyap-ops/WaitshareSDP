/* =====================================================
   password.js  -  password strength evaluation
   Each role needs a different minimum strength:
     Passenger -> Medium       (4 of 6 rules)
     Operator  -> Strong       (5 of 6 rules)
     Admin     -> Very Strong  (6 of 6 rules)
   ===================================================== */

/* The six rules. Strength = how many rules the password passes. */
const PASSWORD_RULES = [
  { id: "len8",    text: "At least 8 characters",          test: p => p.length >= 8 },
  { id: "lower",   text: "One lowercase letter (a-z)",     test: p => /[a-z]/.test(p) },
  { id: "upper",   text: "One uppercase letter (A-Z)",     test: p => /[A-Z]/.test(p) },
  { id: "digit",   text: "One number (0-9)",               test: p => /[0-9]/.test(p) },
  { id: "special", text: "One special character (!@#$%)",  test: p => /[^A-Za-z0-9\s]/.test(p) },
  { id: "len12",   text: "At least 12 characters",         test: p => p.length >= 12 }
];

/* Required strength for each role (score = rules passed). */
const ROLE_REQUIREMENT = {
  passenger: { label: "Medium",      minScore: 4 },
  operator:  { label: "Strong",      minScore: 5 },
  admin:     { label: "Very Strong", minScore: 6 }
};

/* Very common passwords are always treated as Weak. */
const COMMON_PASSWORDS = ["password", "password1", "password123", "12345678", "123456789",
                          "qwerty123", "iloveyou", "admin123", "welcome1", "abc12345"];

/* Turn a score into a label + progress-bar colour. */
function strengthLabel(score) {
  if (score <= 3) return { label: "Weak",        color: "danger",  percent: 25 };
  if (score === 4) return { label: "Medium",     color: "warning", percent: 50 };
  if (score === 5) return { label: "Strong",     color: "info",    percent: 75 };
  return                   { label: "Very Strong", color: "success", percent: 100 };
}

/* Evaluate one password. Returns the checklist, score and label. */
function evaluatePassword(password) {
  const checks = PASSWORD_RULES.map(r => ({ id: r.id, text: r.text, passed: r.test(password) }));
  let score = checks.filter(c => c.passed).length;
  const isCommon = COMMON_PASSWORDS.includes(password.toLowerCase());
  const hasSpace = /\s/.test(password);

  if (isCommon || password.length === 0) score = 0;   // common or empty => Weak
  return { checks, score, isCommon, hasSpace, level: strengthLabel(score) };
}

/* Does this password satisfy the role's requirement? */
function checkPasswordForRole(password, role) {
  const result = evaluatePassword(password);
  const need = ROLE_REQUIREMENT[role];
  const problems = [];

  if (password.length === 0) problems.push("Password is required.");
  if (result.isCommon) problems.push("This is a very common password. Choose another one.");
  if (result.hasSpace) problems.push("Password must not contain spaces.");
  if (result.score < need.minScore) {
    problems.push(`This account type (${role}) needs a ${need.label} password (at least ${need.minScore} of 6 rules). Yours is ${result.level.label}.`);
  }
  return { ok: problems.length === 0, problems, result };
}
