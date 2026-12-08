# WaitShare (SIH26205) - Frontend Prototype

Plain HTML + CSS + JavaScript + Bootstrap 5. No backend: users and reports are stored in the browser (localStorage).

## How to run
Double-click `index.html`. Bootstrap is bundled in `vendor/`, so no internet is needed.

## Demo accounts
| Role      | Email              | Password         |
|-----------|--------------------|------------------|
| Passenger | passenger@demo.com | Pass1234         |
| Operator  | operator@demo.com  | Oper@1234        |
| Admin     | admin@demo.com     | Admin@Wait2026!  |

## Password rules (js/password.js)
Six rules: 8+ chars, lowercase, uppercase, number, special character, 12+ chars.
Strength = rules passed: 0-3 Weak, 4 Medium, 5 Strong, 6 Very Strong.
Required: Passenger = Medium, Operator = Strong, Admin = Very Strong.

## Files
- index.html / js/login.js - login, field checks, 3 wrong tries = 30 s lock
- register.html / js/register.js - sign-up with live strength meter
- dashboard.html / js/dashboard.js - stop selection, report form, feed, operator table
- about.html - project explanation, rules, test cases
- js/data.js - routes, `validateReport()`, `buildStopSummary()` (confidence)
- js/common.js - navbar, session, demo accounts, storage helpers

## Likely evaluator questions
- **Where is data stored?** localStorage in the browser; a real system would use a server and database.
- **Is the password secure?** Not in this prototype: it is stored as plain text for demo only. A real system would hash it on the server.
- **How is confidence decided?** High confidence = at least 2 matching live reports and more matches than contradictions (`CONFIDENCE_LIMIT` in data.js).
- **What is an expired report?** Older than 30 minutes (`MAX_REPORT_AGE`).
