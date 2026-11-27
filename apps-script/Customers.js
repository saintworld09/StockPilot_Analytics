
/**
 * ============================================================
 * STOCKPILOT
 * CUSTOMERS MANAGEMENT MODULE
 * ============================================================
 *
 * Customer information is stored in:
 *
 * Customers:
 * Branch-specific customer records.
 *
 * Sales:
 * Customer purchase history and purchase summaries.
 *
 * Permissions:
 * Business Owner:
 * - View customers across all branches.
 * - Create customers for any active branch.
 * - Edit and change customer status across branches.
 *
 * Branch Manager:
 * - View customers in assigned branch.
 * - Create, edit and change status of customers
 *   in assigned branch.
 *
 * Sales Representative:
 * - View customers in assigned branch.
 * - Create customers in assigned branch.
 * - Cannot edit or deactivate customers.
 */


/* ============================================================
   1. GET CUSTOMERS PAGE DATA
============================================================ */

function getCustomersPageData(sessionToken, filters) {

  const user = requireAuthentication_(sessionToken);

  filters = filters || {};

  const isOwner = user.role === USER_ROLES.OWNER;
  const isManager = user.role === USER_ROLES.MANAGER;
  const isSalesRep = user.role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("You do not have permission to access customers.");
  }

  const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const sales = getAllRecords_(SHEET_NAMES.SALES);

  const branchMap = {};

  branches.forEach(function (branch) {
    branchMap[String(branch.Branch_ID)] = branch.Branch_Name;
  });

  const accessibleBranchIds = isOwner
    ? branches.map(function (branch) {
        return String(branch.Branch_ID);
      })
    : [String(user.branchId)];

  let selectedBranchId = "";

  if (isOwner && filters.branchId) {

    selectedBranchId = String(filters.branchId);

    if (!accessibleBranchIds.includes(selectedBranchId)) {
      throw new Error("You cannot access the selected branch.");
    }

  } else if (!isOwner) {

    selectedBranchId = String(user.branchId);

  }

  const search = String(filters.search || "").trim().toLowerCase();
  const statusFilter = String(filters.status || "").trim().toLowerCase();

  /*
   * Calculate purchase summaries from sales records.
   * Each sale must belong to the same branch as its customer.
   */

  const purchaseMap = {};

  sales.forEach(function (sale) {

    const customerId = String(sale.Customer_ID || "").trim();
    const branchId = String(sale.Branch_ID || "").trim();

    if (!customerId || !branchId) {
      return;
    }

    if (!accessibleBranchIds.includes(branchId)) {
      return;
    }

    if (selectedBranchId && branchId !== selectedBranchId) {
      return;
    }

    const saleStatus = String(sale.Sale_Status || "").toLowerCase();

    if (saleStatus === "cancelled" || saleStatus === "void") {
      return;
    }

    if (!purchaseMap[customerId]) {

      purchaseMap[customerId] = {
        totalPurchases: 0,
        totalSpent: 0,
        lastPurchaseDate: null
      };

    }

    const summary = purchaseMap[customerId];

    summary.totalPurchases++;

    summary.totalSpent += customersNumber_(sale.Total_Amount);

    const saleDate = customersDateValue_(sale.Sale_Date);

    if (
      saleDate &&
      (
        !summary.lastPurchaseDate ||
        saleDate.getTime() > summary.lastPurchaseDate.getTime()
      )
    ) {
      summary.lastPurchaseDate = saleDate;
    }

  });

  /*
   * First identify all customers accessible to the user.
   */

  const accessibleCustomers = customers.filter(function (customer) {

    const branchId = String(customer.Branch_ID || "").trim();

    if (!isOwner && branchId !== String(user.branchId)) {
      return false;
    }

    if (selectedBranchId && branchId !== selectedBranchId) {
      return false;
    }

    return true;

  });

  /*
   * Calculate overview statistics before applying
   * the search and status filters.
   */

  const totalCustomers = accessibleCustomers.length;

  const activeCustomers = accessibleCustomers.filter(function (customer) {
    return String(customer.Status).toLowerCase() === "active";
  }).length;

  const inactiveCustomers = totalCustomers - activeCustomers;

  /*
   * Apply the customer's search and status filters.
   */

  const visibleCustomers = accessibleCustomers.filter(function (customer) {

    if (
      statusFilter &&
      String(customer.Status).toLowerCase() !== statusFilter
    ) {
      return false;
    }

    if (search) {

      const searchableText = [
        customer.Customer_ID,
        customer.Customer_Name,
        customer.Phone,
        customer.Email,
        customer.Address,
        customer.Customer_Type
      ].join(" ").toLowerCase();

      if (!searchableText.includes(search)) {
        return false;
      }

    }

    return true;

  });

  /*
   * Prepare customer records for the frontend.
   */

  const customerRows = visibleCustomers.map(function (customer) {

    const customerId = String(customer.Customer_ID);
    const purchaseSummary = purchaseMap[customerId] || {
      totalPurchases: 0,
      totalSpent: 0,
      lastPurchaseDate: null
    };

    return {

      customerId: customer.Customer_ID,
      customerName: customer.Customer_Name,

      phone: customer.Phone || "",
      email: customer.Email || "",
      address: customer.Address || "",

      customerType: customer.Customer_Type || "",

      registrationDate: customersFormatDate_(customer.Registration_Date),

      status: customer.Status,

      branchId: customer.Branch_ID || "",
      branchName: branchMap[String(customer.Branch_ID)] || "Unassigned",

      totalPurchases: purchaseSummary.totalPurchases,
      totalSpent: purchaseSummary.totalSpent,

      lastPurchaseDate: purchaseSummary.lastPurchaseDate
        ? customersFormatDate_(purchaseSummary.lastPurchaseDate)
        : ""

    };

  });

  return {

    success: true,

    user: user,

    permissions: {
      canCreate: true,
      canEdit: isOwner || isManager,
      canChangeStatus: isOwner || isManager,
      canSelectBranch: isOwner
    },

    summary: {
      totalCustomers: totalCustomers,
      activeCustomers: activeCustomers,
      inactiveCustomers: inactiveCustomers
    },

    branches: branches
      .filter(function (branch) {
        return String(branch.Status).toLowerCase() === "active";
      })
      .map(function (branch) {
        return {
          branchId: branch.Branch_ID,
          branchName: branch.Branch_Name
        };
      }),

    customers: customerRows

  };

}


/* ============================================================
   2. GET CUSTOMER FORM DATA
============================================================ */

function getCustomersFormData(sessionToken) {

  const user = requireAuthentication_(sessionToken);

  const isOwner = user.role === USER_ROLES.OWNER;
  const isManager = user.role === USER_ROLES.MANAGER;
  const isSalesRep = user.role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("You do not have permission to create customers.");
  }

  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

  let accessibleBranches;

  if (isOwner) {

    accessibleBranches = branches.filter(function (branch) {
      return String(branch.Status).toLowerCase() === "active";
    });

  } else {

    accessibleBranches = branches.filter(function (branch) {
      return String(branch.Branch_ID) === String(user.branchId) &&
        String(branch.Status).toLowerCase() === "active";
    });

  }

  if (!accessibleBranches.length) {
    throw new Error("No active branch is available for your account.");
  }

  return {

    success: true,

    user: user,

    branches: accessibleBranches.map(function (branch) {
      return {
        branchId: branch.Branch_ID,
        branchName: branch.Branch_Name
      };
    }),

    canSelectBranch: isOwner

  };

}


/* ============================================================
   3. CREATE CUSTOMER
============================================================ */

function createCustomer(sessionToken, formData) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER &&
    user.role !== USER_ROLES.SALES_REP
  ) {
    throw new Error("You do not have permission to create customers.");
  }

  if (!formData || typeof formData !== "object") {
    throw new Error("Invalid customer information.");
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another customer operation is running. Please try again.");
  }

  try {

    const isOwner = user.role === USER_ROLES.OWNER;

    const customerName = String(formData.customerName || "").trim();
    const phone = String(formData.phone || "").trim();
    const email = String(formData.email || "").trim();
    const address = String(formData.address || "").trim();
    const customerType = String(formData.customerType || "").trim();

    if (!customerName) {
      throw new Error("Customer name is required.");
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error("Enter a valid email address.");
    }

    /*
     * Business Owners can select any active branch.
     * Managers and Sales Representatives are restricted
     * to their assigned branch.
     */

    const targetBranchId = isOwner
      ? String(formData.branchId || "").trim()
      : String(user.branchId || "").trim();

    if (!targetBranchId) {
      throw new Error("A branch must be selected for this customer.");
    }

    const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

    const targetBranch = branches.find(function (branch) {

      return String(branch.Branch_ID) === targetBranchId &&
        String(branch.Status).toLowerCase() === "active";

    });

    if (!targetBranch) {
      throw new Error("Select a valid active branch.");
    }

    const customerId =
      "CUS-" + Utilities.getUuid().substring(0, 12).toUpperCase();

    const customer = {

      Customer_ID: customerId,

      Customer_Name: customerName,

      Phone: phone,
      Email: email,
      Address: address,

      Customer_Type: customerType,

      Registration_Date: new Date(),

      Status: "Active",

      Branch_ID: targetBranchId

    };

    insertRecord_(SHEET_NAMES.CUSTOMERS, customer);

    return {

      success: true,

      message: "Customer created successfully.",

      customerId: customerId,

      customerName: customerName,

      branchId: targetBranchId,

      branchName: targetBranch.Branch_Name

    };

  } finally {

    lock.releaseLock();

  }

}


/* ============================================================
   4. UPDATE CUSTOMER INFORMATION
============================================================ */

function updateCustomer(sessionToken, customerId, formData) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER
  ) {
    throw new Error("You do not have permission to edit customers.");
  }

  if (!customerId || !formData || typeof formData !== "object") {
    throw new Error("Customer information is incomplete.");
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another customer operation is running. Please try again.");
  }

  try {

    const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

    const customer = customers.find(function (record) {
      return String(record.Customer_ID) === String(customerId);
    });

    if (!customer) {
      throw new Error("The selected customer was not found.");
    }

    const isOwner = user.role === USER_ROLES.OWNER;

    if (
      !isOwner &&
      String(customer.Branch_ID) !== String(user.branchId)
    ) {
      throw new Error("You cannot edit customers outside your assigned branch.");
    }

    const customerName = String(formData.customerName || "").trim();
    const phone = String(formData.phone || "").trim();
    const email = String(formData.email || "").trim();
    const address = String(formData.address || "").trim();
    const customerType = String(formData.customerType || "").trim();

    if (!customerName) {
      throw new Error("Customer name is required.");
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error("Enter a valid email address.");
    }

    const updates = {

      Customer_Name: customerName,

      Phone: phone,
      Email: email,
      Address: address,

      Customer_Type: customerType

    };

    /*
     * Only the Business Owner can move a customer
     * to another active branch.
     */

    if (isOwner && formData.branchId !== undefined) {

      const newBranchId = String(formData.branchId || "").trim();

      const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

      const branch = branches.find(function (record) {

        return String(record.Branch_ID) === newBranchId &&
          String(record.Status).toLowerCase() === "active";

      });

      if (!branch) {
        throw new Error("Select a valid active branch.");
      }

      updates.Branch_ID = newBranchId;

    }

    updateRecord_(
      SHEET_NAMES.CUSTOMERS,
      "Customer_ID",
      customerId,
      updates
    );

    return {

      success: true,

      message: "Customer information updated successfully."

    };

  } finally {

    lock.releaseLock();

  }

}


/* ============================================================
   5. ACTIVATE OR DEACTIVATE CUSTOMER
============================================================ */

function updateCustomerStatus(sessionToken, customerId, newStatus) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER
  ) {
    throw new Error("You do not have permission to change customer status.");
  }

  newStatus = String(newStatus || "").trim();

  if (!["Active", "Inactive"].includes(newStatus)) {
    throw new Error("Invalid customer status.");
  }

  if (!customerId) {
    throw new Error("A customer must be selected.");
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another customer operation is running. Please try again.");
  }

  try {

    const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

    const customer = customers.find(function (record) {
      return String(record.Customer_ID) === String(customerId);
    });

    if (!customer) {
      throw new Error("The selected customer was not found.");
    }

    if (
      user.role !== USER_ROLES.OWNER &&
      String(customer.Branch_ID) !== String(user.branchId)
    ) {
      throw new Error("You cannot change customer status outside your branch.");
    }

    updateRecord_(
      SHEET_NAMES.CUSTOMERS,
      "Customer_ID",
      customerId,
      {
        Status: newStatus
      }
    );

    return {

      success: true,

      message: "Customer status changed to " + newStatus + "."

    };

  } finally {

    lock.releaseLock();

  }

}


/* ============================================================
   6. GET CUSTOMER DETAILS
============================================================ */


function getCustomerDetails(sessionToken, customerId) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER &&
    user.role !== USER_ROLES.SALES_REP
  ) {
    throw new Error("You do not have permission to view customer details.");
  }

  if (!customerId) {
    throw new Error("A customer must be selected.");
  }

  // Read customer records once.
  const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

  const customer = customers.find(function (record) {
    return String(record.Customer_ID) === String(customerId);
  });

  if (!customer) {
    throw new Error("The selected customer was not found.");
  }

  if (
    user.role !== USER_ROLES.OWNER &&
    String(customer.Branch_ID) !== String(user.branchId)
  ) {
    throw new Error("You cannot access customers outside your assigned branch.");
  }

  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

  const branch = branches.find(function (record) {
    return String(record.Branch_ID) === String(customer.Branch_ID);
  });

  // Read sales once and reuse them for purchase history.
  const sales = getAllRecords_(SHEET_NAMES.SALES);

  const purchaseData = customersBuildPurchaseHistory_(
    customer,
    sales
  );

  return {

    success: true,

    customer: {

      customerId: customer.Customer_ID,
      customerName: customer.Customer_Name,

      phone: customer.Phone || "",
      email: customer.Email || "",
      address: customer.Address || "",

      customerType: customer.Customer_Type || "",

      registrationDate: customersFormatDate_(
        customer.Registration_Date
      ),

      status: customer.Status,

      branchId: customer.Branch_ID || "",
      branchName: branch ? branch.Branch_Name : "Unknown Branch"

    },

    summary: purchaseData.summary,

    purchaseHistory: purchaseData.history

  };

}



/* ============================================================
   7. GET CUSTOMER PURCHASE HISTORY
============================================================ */


function getCustomerPurchaseHistory(sessionToken, customerId) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER &&
    user.role !== USER_ROLES.SALES_REP
  ) {
    throw new Error("You do not have permission to view purchase history.");
  }

  if (!customerId) {
    throw new Error("A customer must be selected.");
  }

  const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

  const customer = customers.find(function (record) {
    return String(record.Customer_ID) === String(customerId);
  });

  if (!customer) {
    throw new Error("The selected customer was not found.");
  }

  if (
    user.role !== USER_ROLES.OWNER &&
    String(customer.Branch_ID) !== String(user.branchId)
  ) {
    throw new Error("You cannot view purchase history outside your branch.");
  }

  // Sales records must remain fresh.
  const sales = getAllRecords_(SHEET_NAMES.SALES);

  return customersBuildPurchaseHistory_(
    customer,
    sales
  );

}


/* ============================================================
   CUSTOMER PURCHASE HISTORY BUILDER
============================================================ */

function customersBuildPurchaseHistory_(customer, sales) {

  const customerId = String(customer.Customer_ID);
  const customerBranchId = String(customer.Branch_ID || "");

  const matchingSales = sales.filter(function (sale) {

    return String(sale.Customer_ID) === customerId &&
      String(sale.Branch_ID) === customerBranchId;

  });

  const validSales = matchingSales.filter(function (sale) {

    const status = String(sale.Sale_Status || "").toLowerCase();

    return status !== "cancelled" && status !== "void";

  });

  validSales.sort(function (a, b) {

    const dateA = customersDateValue_(a.Sale_Date);
    const dateB = customersDateValue_(b.Sale_Date);

    const timeA = dateA ? dateA.getTime() : 0;
    const timeB = dateB ? dateB.getTime() : 0;

    return timeB - timeA;

  });

  let totalSpent = 0;

  const history = validSales.map(function (sale) {

    const amount = customersNumber_(sale.Total_Amount);

    totalSpent += amount;

    return {

      saleId: sale.Sale_ID,

      saleDate: customersFormatDate_(sale.Sale_Date),

      paymentMethod: sale.Payment_Method || "",

      totalAmount: amount,

      saleStatus: sale.Sale_Status || ""

    };

  });

  return {

    success: true,

    summary: {

      totalPurchases: history.length,

      totalSpent: totalSpent,

      lastPurchaseDate: history.length
        ? history[0].saleDate
        : ""

    },

    history: history

  };

}



/* ============================================================
   8. CUSTOMER NUMBER HELPER
============================================================ */

function customersNumber_(value) {

  if (value === null || value === undefined || value === "") {
    return 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const cleaned = String(value)
    .replace(/[₦,\s]/g, "")
    .trim();

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : 0;

}


/* ============================================================
   9. CUSTOMER DATE HELPERS
============================================================ */

function customersDateValue_(value) {

  if (!value) {
    return null;
  }

  const date = value instanceof Date
    ? new Date(value.getTime())
    : new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;

}


function customersFormatDate_(value) {

  const date = customersDateValue_(value);

  if (!date) {
    return "";
  }

  return Utilities.formatDate(
    date,
    Session.getScriptTimeZone(),
    "dd/MM/yyyy"
  );

}
