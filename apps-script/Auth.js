
/**
 * STOCKPILOT
 * Authentication and Access Management
 *
 * Authentication uses email and password.
 * Passwords are stored as PBKDF2-HMAC-SHA256 hashes.
 */


/* =========================================
   AUTHENTICATION CONFIGURATION
========================================= */

const AUTH_CONFIG = {
  PASSWORD_ITERATIONS: 12000,
  SESSION_DURATION: 21600,
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_LOCKOUT_SECONDS: 900,
  PEPPER_PROPERTY: "STOCKPILOT_PASSWORD_PEPPER",
  INITIAL_PASSWORD_PROPERTY: "STOCKPILOT_INITIAL_PASSWORD"
};


/* =========================================
   1. PASSWORD SECURITY
========================================= */

/**
 * Retrieves the application secret key.
 */
function getPasswordPepper_() {
  const properties = PropertiesService.getScriptProperties();

  const pepper = properties.getProperty(
    AUTH_CONFIG.PEPPER_PROPERTY
  );

  if (!pepper) {
    throw new Error(
      "Password security has not been initialized."
    );
  }

  return pepper;
}


/**
 * Converts bytes into a hexadecimal string.
 */
function bytesToHex_(bytes) {
  return bytes.map(byte =>
    (byte & 255).toString(16).padStart(2, "0")
  ).join("");
}


/**
 * Derives a password hash using PBKDF2-HMAC-SHA256.
 */
function derivePasswordHash_(password, salt, pepper) {
  const passwordBytes = Utilities.newBlob(
    password + pepper
  ).getBytes();

  const saltBytes = Utilities.newBlob(salt).getBytes();

  // PBKDF2 block index: 00000001
  const firstBlock = saltBytes.concat([0, 0, 0, 1]);

  let u = Utilities.computeHmacSha256Signature(
    firstBlock,
    passwordBytes
  );

  const derivedKey = u.slice();

  for (
    let iteration = 1;
    iteration < AUTH_CONFIG.PASSWORD_ITERATIONS;
    iteration++
  ) {
    u = Utilities.computeHmacSha256Signature(
      u,
      passwordBytes
    );

    for (let i = 0; i < derivedKey.length; i++) {
      derivedKey[i] =
        (derivedKey[i] & 255) ^ (u[i] & 255);
    }
  }

  return bytesToHex_(derivedKey);
}


/**
 * Compares two hashes without stopping
 * at the first different character.
 */
function secureCompare_(first, second) {
  if (
    typeof first !== "string" ||
    typeof second !== "string"
  ) {
    return false;
  }

  if (first.length !== second.length) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < first.length; i++) {
    difference |=
      first.charCodeAt(i) ^ second.charCodeAt(i);
  }

  return difference === 0;
}


/**
 * Validates a new password.
 */
function validatePassword_(password) {
  if (typeof password !== "string") {
    throw new Error("A valid password is required.");
  }

  if (password.length < 12) {
    throw new Error(
      "Password must contain at least 12 characters."
    );
  }

  if (!/[A-Za-z]/.test(password)) {
    throw new Error(
      "Password must contain at least one letter."
    );
  }

  if (!/[0-9]/.test(password)) {
    throw new Error(
      "Password must contain at least one number."
    );
  }

  return true;
}


/* =========================================
   2. USER RETRIEVAL
========================================= */

/**
 * Finds a user by email.
 */
function getUserByEmail_(email) {
  const normalizedEmail = String(email)
    .trim()
    .toLowerCase();

  const users = getAllRecords_(SHEET_NAMES.USERS);

  return users.find(user =>
    String(user.Email).trim().toLowerCase() ===
    normalizedEmail
  ) || null;
}


/**
 * Finds a user by User_ID.
 */
function getUserById_(userId) {
  return getRecordById_(
    SHEET_NAMES.USERS,
    "User_ID",
    userId
  );
}


/**
 * Checks whether an account is active.
 */
function isUserActive_(user) {
  return String(user.Status)
    .trim()
    .toLowerCase() === "active";
}


/**
 * Returns safe user information.
 * Password hashes and salts are excluded.
 */
function getSafeUser_(user) {
  return {
    userId: user.User_ID,
    fullName: user.Full_Name,
    email: user.Email,
    phone: user.Phone,
    role: user.Role,
    branchId: user.Branch_ID
  };
}


/* =========================================
   3. PASSWORD STORAGE
========================================= */

/**
 * Stores a new password hash for a user.
 *
 * Internal function.
 */
function setUserPassword_(userId, password) {
  validatePassword_(password);

  const sheet = getSheet_(SHEET_NAMES.USERS);

  const data = sheet.getDataRange().getValues();

  const headers = data[0];

  const saltIndex = headers.indexOf("Password_Salt");
  const hashIndex = headers.indexOf("Password_Hash");
  const idIndex = headers.indexOf("User_ID");

  if (
    saltIndex === -1 ||
    hashIndex === -1 ||
    idIndex === -1
  ) {
    throw new Error(
      "Password columns are missing from the Users worksheet."
    );
  }

  const rowIndex = data.findIndex((row, index) =>
    index > 0 &&
    String(row[idIndex]) === String(userId)
  );

  if (rowIndex === -1) {
    throw new Error("User account not found.");
  }

  const salt = Utilities.getUuid();
  const pepper = getPasswordPepper_();

  const passwordHash = derivePasswordHash_(
    password,
    salt,
    pepper
  );

  sheet.getRange(
    rowIndex + 1,
    saltIndex + 1
  ).setValue(salt);

  sheet.getRange(
    rowIndex + 1,
    hashIndex + 1
  ).setValue(passwordHash);

  return true;
}


/* =========================================
   4. LOGIN ATTEMPT PROTECTION
========================================= */

/**
 * Creates a safe cache key for an email.
 */
function getLoginAttemptKey_(email) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    email
  );

  return "sp_login_" + bytesToHex_(digest);
}


/**
 * Retrieves the number of failed login attempts.
 */
function getFailedLoginAttempts_(email) {
  const cache = CacheService.getScriptCache();

  const attempts = cache.get(
    getLoginAttemptKey_(email)
  );

  return attempts ? Number(attempts) : 0;
}


/**
 * Records a failed login attempt.
 */
function recordFailedLogin_(email) {
  const lock = LockService.getScriptLock();

  lock.waitLock(5000);

  try {
    const cache = CacheService.getScriptCache();

    const key = getLoginAttemptKey_(email);

    const currentAttempts = Number(
      cache.get(key) || 0
    );

    cache.put(
      key,
      String(currentAttempts + 1),
      AUTH_CONFIG.LOGIN_LOCKOUT_SECONDS
    );

  } finally {
    lock.releaseLock();
  }
}


/**
 * Clears failed login attempts after success.
 */
function clearFailedLoginAttempts_(email) {
  CacheService.getScriptCache().remove(
    getLoginAttemptKey_(email)
  );
}


/* =========================================
   5. SESSION MANAGEMENT
========================================= */

/**
 * Creates a session token.
 *
 * Session data is stored in Script Cache.
 */
function createSession_(user) {
  const token =
    Utilities.getUuid() + Utilities.getUuid();

  const session = {
    userId: user.User_ID,
    expiresAt:
      Date.now() +
      AUTH_CONFIG.SESSION_DURATION * 1000
  };

  CacheService.getScriptCache().put(
    "sp_session_" + token,
    JSON.stringify(session),
    AUTH_CONFIG.SESSION_DURATION
  );

  return token;
}


/**
 * Retrieves and validates a session.
 */
function getSession_(sessionToken) {
  if (
    typeof sessionToken !== "string" ||
    sessionToken.length !== 72
  ) {
    throw new Error(
      "Your session is invalid. Please log in again."
    );
  }

  const cache = CacheService.getScriptCache();

  const storedSession = cache.get(
    "sp_session_" + sessionToken
  );

  if (!storedSession) {
    throw new Error(
      "Your session has expired. Please log in again."
    );
  }

  const session = JSON.parse(storedSession);

  if (Date.now() > session.expiresAt) {
    cache.remove("sp_session_" + sessionToken);

    throw new Error(
      "Your session has expired. Please log in again."
    );
  }

  return session;
}


/**
 * Gets the authenticated user from a session.
 *
 * The account is rechecked on every request.
 */
function getAuthenticatedUser_(sessionToken) {
  const session = getSession_(sessionToken);

  const user = getUserById_(session.userId);

  if (!user || !isUserActive_(user)) {
    CacheService.getScriptCache().remove(
      "sp_session_" + sessionToken
    );

    throw new Error(
      "Your account is unavailable. Please contact the Business Owner."
    );
  }

  return user;
}


/**
 * Requires an authenticated user.
 */
function requireAuthentication_(sessionToken) {
  const user = getAuthenticatedUser_(sessionToken);

  return getSafeUser_(user);
}


/**
 * Requires a specific role.
 */
function requireRole_(sessionToken, requiredRole) {
  const user = getAuthenticatedUser_(sessionToken);

  if (user.Role !== requiredRole) {
    throw new Error(
      "Access denied. You do not have permission to perform this action."
    );
  }

  return user;
}


/* =========================================
   6. USER LOGIN
========================================= */

/**
 * Authenticates a user using email and password.
 *
 * Called by the application login page.
 */
function login(email, password) {
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    throw new Error("Invalid email or password.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedEmail.length > 254 || password.length > 1024) {
    throw new Error("Invalid email or password.");
  }

  const attempts = getFailedLoginAttempts_(
    normalizedEmail
  );

  if (attempts >= AUTH_CONFIG.MAX_LOGIN_ATTEMPTS) {
    throw new Error(
      "Too many failed login attempts. Please try again in 15 minutes."
    );
  }

  const user = getUserByEmail_(normalizedEmail);

  let passwordMatches = false;

  if (
    user &&
    isUserActive_(user) &&
    user.Password_Salt &&
    user.Password_Hash
  ) {
    const calculatedHash = derivePasswordHash_(
      password,
      String(user.Password_Salt),
      getPasswordPepper_()
    );

    passwordMatches = secureCompare_(
      calculatedHash,
      String(user.Password_Hash)
    );
  }

  if (!passwordMatches) {
    recordFailedLogin_(normalizedEmail);

    throw new Error("Invalid email or password.");
  }

  // Only recognized roles are allowed.
  const allowedRoles = Object.values(USER_ROLES);

  if (!allowedRoles.includes(user.Role)) {
    throw new Error(
      "Your account has an invalid role. Contact the Business Owner."
    );
  }

  // Managers and sales representatives need a branch.
  if (
    user.Role !== USER_ROLES.OWNER &&
    !user.Branch_ID
  ) {
    throw new Error(
      "Your account has no assigned branch. Contact the Business Owner."
    );
  }

  clearFailedLoginAttempts_(normalizedEmail);

  const sessionToken = createSession_(user);

  return {
    success: true,
    message: "Login successful.",
    sessionToken: sessionToken,
    expiresInSeconds: AUTH_CONFIG.SESSION_DURATION,
    user: getSafeUser_(user)
  };
}


/* =========================================
   7. LOGOUT
========================================= */

/**
 * Logs out the current user.
 */
function logout(sessionToken) {
  if (
    typeof sessionToken !== "string" ||
    sessionToken.length !== 72
  ) {
    return {
      success: true,
      message: "Logged out successfully."
    };
  }

  CacheService.getScriptCache().remove(
    "sp_session_" + sessionToken
  );

  return {
    success: true,
    message: "Logged out successfully."
  };
}


/* =========================================
   8. CURRENT SESSION USER
========================================= */

/**
 * Returns the currently authenticated user.
 */
function getSessionUser(sessionToken) {
  const user = requireAuthentication_(sessionToken);

  return {
    success: true,
    user: user
  };
}


/* =========================================
   9. ROLE-BASED ACCESS
========================================= */

/**
 * Checks whether a user has a particular role.
 */
function hasRole(sessionToken, requiredRole) {
  const user = getAuthenticatedUser_(sessionToken);

  return user.Role === requiredRole;
}


/**
 * Checks Business Owner access.
 */
function isBusinessOwner(sessionToken) {
  return hasRole(
    sessionToken,
    USER_ROLES.OWNER
  );
}


/**
 * Checks Branch Manager access.
 */
function isBranchManager(sessionToken) {
  return hasRole(
    sessionToken,
    USER_ROLES.MANAGER
  );
}


/**
 * Checks Sales Rep access.
 */
function isSalesRep(sessionToken) {
  return hasRole(
    sessionToken,
    USER_ROLES.SALES_REP
  );
}


/* =========================================
   10. BRANCH ACCESS CONTROL
========================================= */

/**
 * Business Owners can access all branches.
 * Other users can only access their assigned branch.
 */
function canAccessBranch(sessionToken, branchId) {
  const user = getAuthenticatedUser_(sessionToken);

  if (user.Role === USER_ROLES.OWNER) {
    return true;
  }

  return String(user.Branch_ID) === String(branchId);
}


/**
 * Returns the branch assigned to the user.
 */
function getUserBranch(sessionToken) {
  const user = getAuthenticatedUser_(sessionToken);

  if (user.Role === USER_ROLES.OWNER) {
    return {
      success: true,
      branchId: null,
      allBranches: true
    };
  }

  return {
    success: true,
    branchId: user.Branch_ID,
    allBranches: false
  };
}


/* =========================================
   11. USER ADMINISTRATION
========================================= */

/**
 * Returns users to the Business Owner.
 *
 * Password fields are never included.
 */
function getUsers(sessionToken) {
  requireRole_(
    sessionToken,
    USER_ROLES.OWNER
  );

  const users = getAllRecords_(SHEET_NAMES.USERS);

  return users.map(user => getSafeUser_(user));
}


/**
 * Allows the Business Owner to set or reset
 * another user's password.
 */
function setUserPassword(
  sessionToken,
  userId,
  newPassword
) {
  requireRole_(
    sessionToken,
    USER_ROLES.OWNER
  );

  const targetUser = getUserById_(userId);

  if (!targetUser) {
    throw new Error("User account not found.");
  }

  setUserPassword_(
    userId,
    newPassword
  );

  return {
    success: true,
    message: "User password updated successfully."
  };
}


/* =========================================
   12. INITIAL BUSINESS OWNER SETUP
========================================= */

/**
 * TEMPORARY INITIALIZATION FUNCTION.
 *
 * Run manually from the Apps Script editor.
 *
 * Reads the initial password from Script Properties.
 * It does not use a spreadsheet pop-up prompt.
 *
 * After successful setup:
 * 1. Deletes the temporary plaintext password.
 * 2. Keeps the application pepper in Script Properties.
 * 3. DELETE THIS FUNCTION before deploying the app.
 */



/* =========================================
   13. AUTHENTICATION TEST
========================================= */

/**
 * Tests whether the authentication setup
 * is ready for use.
 *
 * Does not expose passwords or hashes.
 */
function testAuthenticationSetup() {
  const sheet = getSheet_(SHEET_NAMES.USERS);

  const headers = sheet.getRange(
    1, 1, 1, sheet.getLastColumn()
  ).getValues()[0];

  const requiredColumns = [
    "User_ID",
    "Full_Name",
    "Email",
    "Role",
    "Branch_ID",
    "Status",
    "Password_Salt",
    "Password_Hash"
  ];

  const missingColumns = requiredColumns.filter(
    column => !headers.includes(column)
  );

  if (missingColumns.length > 0) {
    throw new Error(
      "Missing Users columns: " +
      missingColumns.join(", ")
    );
  }

  const users = getAllRecords_(SHEET_NAMES.USERS);

  const initializedUsers = users.filter(user =>
    user.Password_Salt && user.Password_Hash
  ).length;

  const report = {
    success: true,
    totalUsers: users.length,
    initializedUsers: initializedUsers,
    usersAwaitingPassword: users.length - initializedUsers,
    passwordColumnsAvailable: true,
    applicationSecretConfigured:
      Boolean(
        PropertiesService.getScriptProperties()
          .getProperty(AUTH_CONFIG.PEPPER_PROPERTY)
      ),
    temporaryPasswordPropertyPresent:
      Boolean(
        PropertiesService.getScriptProperties()
          .getProperty(AUTH_CONFIG.INITIAL_PASSWORD_PROPERTY)
      )
  };

  Logger.log(JSON.stringify(report, null, 2));

  return report;
}








