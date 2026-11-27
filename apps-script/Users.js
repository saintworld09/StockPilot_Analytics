
/**
 * STOCKPILOT
 * User Management
 *
 * Only the Business Owner can create,
 * view, activate, or deactivate staff accounts.
 */


/* =========================================
   1. USER MANAGEMENT DATA
========================================= */

/**
 * Returns the user directory and active branches.
 * Passwords and password hashes are never returned.
 */
function getUserManagementData(sessionToken) {

  requireRole_(sessionToken, USER_ROLES.OWNER);

  const users = getAllRecords_(SHEET_NAMES.USERS);
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

  const branchMap = {};

  branches.forEach(branch => {
    branchMap[String(branch.Branch_ID)] =
      branch.Branch_Name;
  });

  const userDirectory = users.map(user => ({
    userId: user.User_ID,
    fullName: user.Full_Name,
    email: user.Email,
    phone: user.Phone,
    role: user.Role,
    branchId: user.Branch_ID,
    branchName: branchMap[String(user.Branch_ID)] || "Unassigned",
    status: user.Status
  }));

  const activeBranches = branches
    .filter(branch =>
      String(branch.Status).trim().toLowerCase() === "active"
    )
    .map(branch => ({
      branchId: branch.Branch_ID,
      branchName: branch.Branch_Name
    }));

  return {
    success: true,
    users: userDirectory,
    branches: activeBranches,
    totalUsers: userDirectory.length,
    activeUsers: userDirectory.filter(
      user => String(user.status).toLowerCase() === "active"
    ).length,
    inactiveUsers: userDirectory.filter(
      user => String(user.status).toLowerCase() === "inactive"
    ).length
  };
}


/* =========================================
   2. TEMPORARY PASSWORD GENERATION
========================================= */

/**
 * Generates a temporary password.
 * The password is returned once to the owner.
 */
function generateTemporaryPassword_() {

  const randomPart = Utilities.getUuid()
    .replace(/-/g, "")
    .substring(0, 16);

  return "SP" + randomPart + "7A";
}


/* =========================================
   3. CREATE STAFF ACCOUNT
========================================= */

/**
 * Creates a Branch Manager or Sales Rep account.
 *
 * Only the Business Owner can call this function.
 */
function createStaffUser(sessionToken, formData) {

  requireRole_(sessionToken, USER_ROLES.OWNER);

  if (!formData || typeof formData !== "object") {
    throw new Error("Please provide valid user information.");
  }

  const fullName = String(formData.fullName || "").trim();
  const email = String(formData.email || "").trim().toLowerCase();
  const phone = String(formData.phone || "").trim();
  const role = String(formData.role || "").trim();
  const branchId = String(formData.branchId || "").trim();

  if (!fullName || !email || !phone || !role || !branchId) {
    throw new Error("All fields are required.");
  }

  if (fullName.length > 100) {
    throw new Error("Full name is too long.");
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Please enter a valid email address.");
  }

  if (phone.length > 30) {
    throw new Error("Phone number is too long.");
  }

  if (
    role !== USER_ROLES.MANAGER &&
    role !== USER_ROLES.SALES_REP
  ) {
    throw new Error("Only Branch Manager and Sales Rep accounts can be created.");
  }

  const lock = LockService.getScriptLock();

  lock.waitLock(10000);

  try {

    // Prevent duplicate email accounts.
    if (getUserByEmail_(email)) {
      throw new Error("An account with this email already exists.");
    }

    // Confirm that the selected branch exists and is active.
    const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

    const selectedBranch = branches.find(branch =>
      String(branch.Branch_ID) === branchId &&
      String(branch.Status).trim().toLowerCase() === "active"
    );

    if (!selectedBranch) {
      throw new Error("The selected branch is unavailable.");
    }

    // Generate account credentials.
    const userId = "USR-" + Utilities.getUuid().substring(0, 12).toUpperCase();

    const temporaryPassword = generateTemporaryPassword_();

    validatePassword_(temporaryPassword);

    const salt = Utilities.getUuid();

    const passwordHash = derivePasswordHash_(
      temporaryPassword,
      salt,
      getPasswordPepper_()
    );

    // Build the new record using worksheet headers.
    const sheet = getSheet_(SHEET_NAMES.USERS);

    const headers = sheet
      .getRange(1, 1, 1, sheet.getLastColumn())
      .getValues()[0];

    const newUser = {
      User_ID: userId,
      Full_Name: fullName,
      Email: email,
      Phone: phone,
      Role: role,
      Branch_ID: branchId,
      Status: "Active",
      Password_Salt: salt,
      Password_Hash: passwordHash
    };

    const missingColumns = Object.keys(newUser).filter(
      column => !headers.includes(column)
    );

    if (missingColumns.length > 0) {
      throw new Error(
        "Missing Users worksheet columns: " +
        missingColumns.join(", ")
      );
    }

    const newRow = headers.map(header =>
      Object.prototype.hasOwnProperty.call(newUser, header)
        ? newUser[header]
        : ""
    );

    sheet.appendRow(newRow);

    return {
      success: true,
      message: "Staff account created successfully.",
      temporaryPassword: temporaryPassword,
      user: {
        userId: userId,
        fullName: fullName,
        email: email,
        phone: phone,
        role: role,
        branchId: branchId,
        branchName: selectedBranch.Branch_Name,
        status: "Active"
      }
    };

  } finally {
    lock.releaseLock();
  }
}


/* =========================================
   4. ACTIVATE / DEACTIVATE STAFF ACCOUNT
========================================= */

/**
 * Changes a staff account's status.
 *
 * Accounts are never deleted, preserving historical records.
 */
function updateStaffUserStatus(sessionToken, userId, newStatus) {

  requireRole_(sessionToken, USER_ROLES.OWNER);

  const normalizedStatus = String(newStatus || "")
    .trim()
    .toLowerCase();

  if (!["active", "inactive"].includes(normalizedStatus)) {
    throw new Error("Invalid account status.");
  }

  if (!userId) {
    throw new Error("A user account must be selected.");
  }

  const sheet = getSheet_(SHEET_NAMES.USERS);
  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    throw new Error("User account not found.");
  }

  const headers = data[0];

  const idIndex = headers.indexOf("User_ID");
  const roleIndex = headers.indexOf("Role");
  const statusIndex = headers.indexOf("Status");

  if (
    idIndex === -1 ||
    roleIndex === -1 ||
    statusIndex === -1
  ) {
    throw new Error("Required Users worksheet columns are missing.");
  }

  // Find the account using the existing worksheet data.
  const rowIndex = data.findIndex(function (row, index) {

    return index > 0 &&
      String(row[idIndex]) === String(userId);

  });

  if (rowIndex === -1) {
    throw new Error("User account not found.");
  }

  const targetRole = String(data[rowIndex][roleIndex]);

  if (targetRole === USER_ROLES.OWNER) {
    throw new Error("The Business Owner account cannot be changed here.");
  }

  const updatedStatus = normalizedStatus === "active"
    ? "Active"
    : "Inactive";

  // Update only the Status cell.
  sheet.getRange(
    rowIndex + 1,
    statusIndex + 1
  ).setValue(updatedStatus);

  return {

    success: true,

    message: "User account status updated successfully.",

    userId: userId,

    status: updatedStatus

  };

}
