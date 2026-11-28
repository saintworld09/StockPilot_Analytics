# StockPilot – Security Documentation

## 1. Overview

Security is an important part of StockPilot because the application manages business information, user accounts, sales transactions, purchase records, and inventory data across multiple branches.

StockPilot implements authentication, password protection, session management, role-based access control, and account protection mechanisms to help prevent unauthorized access.

This document describes the security measures implemented in the application and provides recommendations for maintaining a secure deployment.

## 2. Authentication

StockPilot uses email and password authentication.

Users must provide valid login credentials before accessing the application's protected features.

The authentication process includes:

1. A user submits their registered email address and password.
2. The application verifies the submitted credentials.
3. If authentication succeeds, the application establishes a user session.
4. The authenticated user receives access according to their assigned role and permissions.
5. Invalid login attempts are handled through the application's account protection mechanisms.

Authentication functionality is implemented in:

`apps-script/Auth.js`

## 3. Password Protection

StockPilot does not rely on storing user passwords as ordinary readable text.

The application uses **PBKDF2-HMAC-SHA256** for password hashing.

The configured password hashing process uses 12,000 iterations.

Password hashing helps protect stored password representations if the underlying user data is exposed.

The application also uses a server-side pepper stored in Google Apps Script Script Properties.

The pepper is separate from individual user password records and should not be exposed in the source code or committed to the public repository.

### Password Security Recommendations

- Use strong, unique passwords.
- Do not share account passwords.
- Do not store passwords in plain-text files.
- Keep the application pepper confidential.
- Restrict access to the Apps Script project and its Script Properties.

## 4. Session Management

After successful authentication, StockPilot establishes a session for the authenticated user.

The application uses session tokens to identify authenticated requests.

The configured session duration is **six hours**.

Session management helps ensure that users do not need to authenticate again for every individual operation while their sessions remain valid.

Session tokens should be treated as sensitive information.

Users should avoid sharing session tokens or accessing the application from untrusted devices.

## 5. Login Attempt Protection

StockPilot includes a login attempt protection mechanism.

The configured settings are:

| Security Setting | Configuration |
|---|---|
| Maximum failed login attempts | 5 |
| Lockout duration | 15 minutes |
| Session duration | 6 hours |
| Password hashing algorithm | PBKDF2-HMAC-SHA256 |
| Password hashing iterations | 12,000 |

The login protection mechanism helps reduce repeated password-guessing attempts against user accounts.

After the configured number of failed attempts, the account is temporarily locked according to the application's authentication logic.

## 6. Role-Based Access Control

StockPilot uses role-based access control to restrict application functionality.

The application supports three roles:

### Business Owner

The Business Owner has organization-wide access to permitted business operations.

Responsibilities include:

- Monitoring all branches.
- Reviewing organization-wide sales and inventory information.
- Managing products and business records.
- Reviewing purchases and reports.
- Creating and managing Branch Manager and Sales Rep accounts.

### Branch Manager

The Branch Manager operates within an assigned branch.

Access is restricted according to the user's branch assignment and role permissions.

### Sales Rep

The Sales Rep performs permitted sales-related activities within the assigned branch scope.

The role does not automatically provide access to organization-wide management functions.

### Access Control Principle

StockPilot uses role and branch information to determine which operations and records an authenticated user is permitted to access.

Access restrictions should be enforced on the server side, not only by hiding interface elements.

## 7. Account Management

The User Management functionality allows the Business Owner to manage Branch Manager and Sales Rep accounts.

Available account management operations include:

- Creating user accounts.
- Assigning user roles.
- Assigning users to branches.
- Activating accounts.
- Deactivating accounts.

Account activation and deactivation help administrators manage access when user responsibilities change.

Accounts should be assigned only the permissions required for their operational responsibilities.

## 8. Database Security

StockPilot uses Google Sheets as its operational database.

The database is accessed through Google Apps Script using the active spreadsheet associated with the application.

Database operations are centralized in:

`apps-script/Database.js`

The application should be deployed with appropriate Google account permissions and spreadsheet access restrictions.

The Google Sheets database should not be shared publicly.

Access to the Apps Script project and associated spreadsheet should be limited to authorized administrators and developers.

## 9. Source Code and Configuration Security

The project uses Git and GitHub for source code management.

The repository excludes the local CLASP configuration file:

`apps-script/.clasp.json`

This helps prevent project-specific local configuration from being included in the public repository.

The following information must never be committed to GitHub:

- Google authentication tokens.
- Private credentials.
- Passwords.
- API keys.
- The application pepper.
- Sensitive production records.
- Private environment configuration.

Before committing changes, developers should review staged files using:

```bash
git status
git diff --cached
```

Sensitive configuration should be stored using appropriate Google Apps Script project settings or other secure configuration mechanisms.

## 10. Secure Deployment Recommendations

When deploying StockPilot as a Google Apps Script web application, administrators should:

1. Use a dedicated Google account or appropriately managed organizational account.
2. Restrict access to the Apps Script project.
3. Restrict access to the operational Google Sheets database.
4. Review web application execution settings.
5. Configure deployment access according to organizational requirements.
6. Avoid unnecessary public access to business records.
7. Protect application secrets stored in Script Properties.
8. Review account permissions periodically.
9. Deactivate accounts that no longer require access.
10. Monitor application execution logs for unexpected behavior.

The web application execution identity and access settings should be selected carefully because they affect how users interact with the underlying spreadsheet.

## 11. Security Limitations and Considerations

The presence of authentication and access control mechanisms does not automatically guarantee complete application security.

Additional security considerations include:

- Validating all user input on the server side.
- Verifying authorization before sensitive database operations.
- Preventing unauthorized access to records belonging to other branches.
- Protecting session tokens from exposure.
- Reviewing error messages to avoid exposing sensitive implementation details.
- Applying appropriate controls to spreadsheet and Apps Script access.
- Testing account lockout, session expiration, and permission enforcement.
- Reviewing third-party libraries and external dependencies.

The security controls should be reviewed periodically as the application develops.

## 12. Security Testing

Security-related functionality should be tested using separate accounts for the supported user roles.

Recommended test scenarios include:

| Test Scenario | Expected Behavior |
|---|---|
| Valid login credentials | User is authenticated successfully. |
| Invalid login credentials | Access is denied. |
| Repeated failed login attempts | Temporary lockout is applied according to configured limits. |
| Expired session | Protected operations require a valid session. |
| Business Owner access | Organization-wide permitted functions are available. |
| Branch Manager access | Access is restricted to the assigned branch and permitted functions. |
| Sales Rep access | Access is restricted to permitted sales-related functions. |
| Deactivated account | Account cannot continue using protected application functions. |
| Unauthorized branch access | Server-side authorization prevents access to restricted records. |
| Missing authentication token | Protected server-side operations reject the request. |

These are recommended security test cases. Their results should be recorded in the project's testing documentation after execution.

## 13. Responsible Use

StockPilot is designed to support retail business operations.

Users and administrators are responsible for:

- Protecting their account credentials.
- Maintaining appropriate access permissions.
- Keeping business records confidential.
- Reporting suspicious account activity.
- Following organizational data protection policies.

## 14. Conclusion

StockPilot incorporates multiple security mechanisms, including password hashing, session management, login attempt protection, and role-based access control.

These mechanisms provide a foundation for protecting application accounts and controlling access to business operations.

Ongoing testing, secure deployment configuration, and responsible account management remain important for maintaining the security of the application.