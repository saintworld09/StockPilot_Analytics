
/**
 * STOCKPILOT
 * PURCHASE MANAGEMENT BACKEND
 *
 * Handles:
 * 1. Purchase transaction history
 * 2. Purchase transaction details
 * 3. Purchase form data
 * 4. Recording new purchases
 * 5. Cancelling completed purchases
 *
 * ACCESS:
 * Business Owner: All active branches.
 * Branch Manager: Assigned branch only.
 *
 * STOCK:
 * Completed purchases increase inventory.
 * Cancelled purchases do not increase inventory.
 *
 * IMPORTANT:
 * Uses the existing StockPilot authentication
 * and database helper functions.
 */


/* =========================================
   1. GET PURCHASES PAGE DATA
========================================= */

function getPurchasesPageData(sessionToken, filters) {

  const user = getAuthenticatedUser_(sessionToken);

  if (!user) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const role = user.Role;
  const userId = String(user.User_ID || "");
  const assignedBranchId = String(user.Branch_ID || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;

  if (!isOwner && !isManager) {
    throw new Error("You do not have permission to access Purchases.");
  }

  if (isManager && !assignedBranchId) {
    throw new Error("Your account does not have an assigned branch.");
  }

  filters = filters || {};

  const purchases = getAllRecords_(SHEET_NAMES.PURCHASES);
  const purchaseDetails = getAllRecords_(SHEET_NAMES.PURCHASE_DETAILS);
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const suppliers = getAllRecords_(SHEET_NAMES.SUPPLIERS);
  const users = getAllRecords_(SHEET_NAMES.USERS);

  const branchById = {};
  branches.forEach(branch => {
    branchById[String(branch.Branch_ID)] = branch;
  });

  const supplierById = {};
  suppliers.forEach(supplier => {
    supplierById[String(supplier.Supplier_ID)] = supplier;
  });

  const userById = {};
  users.forEach(staff => {
    userById[String(staff.User_ID)] = staff;
  });


  /* -------------------------------------
     1A. VALIDATE FILTERS
  ------------------------------------- */

  const branchFilter = isOwner
    ? String(filters.branchId || "ALL").trim()
    : assignedBranchId;

  const statusFilter = String(filters.status || "ALL").trim();

  const allowedStatuses = [
    "ALL",
    TRANSACTION_STATUS.COMPLETED,
    TRANSACTION_STATUS.CANCELLED
  ];

  if (!allowedStatuses.includes(statusFilter)) {
    throw new Error("Invalid purchase status filter.");
  }

  if (isOwner && branchFilter !== "ALL") {

    const branchExists = branches.some(branch =>
      String(branch.Branch_ID) === branchFilter &&
      String(branch.Status) === "Active"
    );

    if (!branchExists) {
      throw new Error("The selected branch is not available.");
    }

  }

  if (isManager && branchFilter !== assignedBranchId) {
    throw new Error("You cannot view purchases from another branch.");
  }


  /* -------------------------------------
     1B. VALIDATE DATE FILTERS
  ------------------------------------- */

  const dateFromInput = String(filters.dateFrom || "").trim();
  const dateToInput = String(filters.dateTo || "").trim();

  const dateFrom = dateFromInput
    ? purchasesParseDate_(dateFromInput)
    : null;

  const dateTo = dateToInput
    ? purchasesParseDate_(dateToInput)
    : null;

  if (dateFromInput && !dateFrom) {
    throw new Error("The start date is invalid.");
  }

  if (dateToInput && !dateTo) {
    throw new Error("The end date is invalid.");
  }

  if (dateFrom && dateTo &&
      dateFrom.getTime() > dateTo.getTime()) {
    throw new Error(
      "The start date cannot be later than the end date."
    );
  }

  if (dateTo) {
    dateTo.setHours(23, 59, 59, 999);
  }

  const searchTerm = String(filters.search || "")
    .trim()
    .toLowerCase();


  /* -------------------------------------
     1C. INDEX PURCHASE DETAILS
  ------------------------------------- */

  const detailsByPurchase = {};

  purchaseDetails.forEach(detail => {

    const purchaseId = String(detail.Purchase_ID);

    if (!detailsByPurchase[purchaseId]) {
      detailsByPurchase[purchaseId] = [];
    }

    detailsByPurchase[purchaseId].push(detail);

  });


  /* -------------------------------------
     1D. APPLY ACCESS AND FILTER RULES
  ------------------------------------- */

  const filteredPurchases = purchases.filter(purchase => {

    if (isManager &&
        String(purchase.Branch_ID) !== assignedBranchId) {
      return false;
    }

    if (isOwner &&
        branchFilter !== "ALL" &&
        String(purchase.Branch_ID) !== branchFilter) {
      return false;
    }

    if (statusFilter !== "ALL" &&
        String(purchase.Purchase_Status) !== statusFilter) {
      return false;
    }

    const purchaseDate = purchasesParseDate_(purchase.Purchase_Date);

    if (!purchaseDate && (dateFrom || dateTo)) {
      return false;
    }

    if (dateFrom && purchaseDate &&
        purchaseDate.getTime() < dateFrom.getTime()) {
      return false;
    }

    if (dateTo && purchaseDate &&
        purchaseDate.getTime() > dateTo.getTime()) {
      return false;
    }

    if (searchTerm) {

      const branch = branchById[String(purchase.Branch_ID)];
      const supplier = supplierById[String(purchase.Supplier_ID)];
      const staff = userById[String(purchase.User_ID)];

      const searchableText = [
        purchase.Purchase_ID,
        purchase.Supplier_ID,
        supplier ? supplier.Supplier_Name : "",
        supplier ? supplier.Phone : "",
        purchase.Purchase_Status,
        branch ? branch.Branch_Name : "",
        staff ? staff.Full_Name : ""
      ].join(" ").toLowerCase();

      if (!searchableText.includes(searchTerm)) {
        return false;
      }

    }

    return true;

  });


  /* -------------------------------------
     1E. CALCULATE PURCHASE SUMMARY
  ------------------------------------- */

  const completedPurchases = filteredPurchases.filter(purchase =>
    String(purchase.Purchase_Status) === TRANSACTION_STATUS.COMPLETED
  );

  const cancelledPurchases = filteredPurchases.filter(purchase =>
    String(purchase.Purchase_Status) === TRANSACTION_STATUS.CANCELLED
  );

  const totalAmount = completedPurchases.reduce(
    (sum, purchase) =>
      sum + purchasesNumber_(purchase.Total_Amount),
    0
  );

  const totalTransactions = filteredPurchases.length;


  /* -------------------------------------
     1F. FORMAT PURCHASE RECORDS
  ------------------------------------- */

  const transactions = filteredPurchases.map(purchase => {

    const branch = branchById[String(purchase.Branch_ID)];
    const supplier = supplierById[String(purchase.Supplier_ID)];
    const staff = userById[String(purchase.User_ID)];

    const details = detailsByPurchase[String(purchase.Purchase_ID)] || [];

    const totalQuantity = details.reduce(
      (sum, detail) =>
        sum + purchasesNumber_(detail.Quantity),
      0
    );

    return {

      purchaseId: String(purchase.Purchase_ID),

      branchId: String(purchase.Branch_ID),

      branchName: branch
        ? String(branch.Branch_Name)
        : String(purchase.Branch_ID),

      supplierId: String(purchase.Supplier_ID),

      supplierName: supplier
        ? String(supplier.Supplier_Name)
        : String(purchase.Supplier_ID),

      supplierPhone: supplier
        ? String(supplier.Phone || "")
        : "",

      userId: String(purchase.User_ID),

      recordedBy: staff
        ? String(staff.Full_Name)
        : "Unknown Staff",

      purchaseDate: purchasesFormatDate_(purchase.Purchase_Date),

      totalAmount: purchasesNumber_(purchase.Total_Amount),

      status: String(purchase.Purchase_Status || ""),

      itemCount: details.length,

      totalQuantity: totalQuantity

    };

  });

  transactions.sort((a, b) =>
    b.purchaseDate.localeCompare(a.purchaseDate)
  );


  /* -------------------------------------
     1G. BUILD FILTER OPTIONS
  ------------------------------------- */

  const branchOptions = isOwner
    ? branches
        .filter(branch => String(branch.Status) === "Active")
        .map(branch => ({
          id: String(branch.Branch_ID),
          name: String(branch.Branch_Name)
        }))
    : [];


  /* -------------------------------------
     1H. RETURN RESPONSE
  ------------------------------------- */

  return {

    success: true,

    user: {
      userId: userId,
      fullName: String(user.Full_Name),
      role: role,
      branchId: isOwner ? null : assignedBranchId
    },

    summary: {
      totalTransactions: totalTransactions,
      totalAmount: totalAmount,
      completedPurchases: completedPurchases.length,
      cancelledPurchases: cancelledPurchases.length
    },

    filters: {
      dateFrom: dateFromInput,
      dateTo: dateToInput,
      branchId: branchFilter,
      status: statusFilter,
      search: filters.search || ""
    },

    filterOptions: {
      branches: branchOptions
    },

    transactions: transactions

  };

}


/* =========================================
   2. GET PURCHASE DETAILS
========================================= */


function getPurchaseDetails(sessionToken, purchaseId) {

  const user = getAuthenticatedUser_(sessionToken);

  if (!user) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const role = user.Role;
  const assignedBranchId = String(user.Branch_ID || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;

  if (!isOwner && !isManager) {
    throw new Error("You do not have permission to view purchase details.");
  }

  purchaseId = String(purchaseId || "").trim();

  if (!purchaseId) {
    throw new Error("A valid Purchase ID is required.");
  }

  // Read purchase records once.
  const purchases = getAllRecords_(SHEET_NAMES.PURCHASES);

  const purchase = purchases.find(record =>
    String(record.Purchase_ID) === purchaseId
  );

  if (!purchase) {
    throw new Error("The requested purchase was not found.");
  }

  if (isManager &&
      String(purchase.Branch_ID) !== assignedBranchId) {
    throw new Error("You cannot access purchases from another branch.");
  }

  // Read reference records once.
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const suppliers = getAllRecords_(SHEET_NAMES.SUPPLIERS);
  const users = getAllRecords_(SHEET_NAMES.USERS);

  const branch = branches.find(record =>
    String(record.Branch_ID) === String(purchase.Branch_ID)
  );

  const supplier = suppliers.find(record =>
    String(record.Supplier_ID) === String(purchase.Supplier_ID)
  );

  const staff = users.find(record =>
    String(record.User_ID) === String(purchase.User_ID)
  );

  // Purchase details must always be read fresh.
  const allDetails = getAllRecords_(
    SHEET_NAMES.PURCHASE_DETAILS
  );

  // Reuse the shared product catalogue cache.
  const products = getOrSetCachedData_(
    "products_catalogue",
    function() {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const productById = {};

  products.forEach(product => {
    productById[String(product.Product_ID)] = product;
  });

  const details = allDetails
    .filter(detail =>
      String(detail.Purchase_ID) === purchaseId
    )
    .map(detail => {

      const product = productById[String(detail.Product_ID)];

      return {

        purchaseDetailId: String(detail.Purchase_Detail_ID),

        productId: String(detail.Product_ID),

        productName: product
          ? String(product.Product_Name)
          : String(detail.Product_ID),

        sku: product
          ? String(product.SKU || "")
          : "",

        unit: product
          ? String(product.Unit || "")
          : "",

        quantity: purchasesNumber_(detail.Quantity),

        unitCost: purchasesNumber_(detail.Unit_Cost),

        lineTotal: purchasesNumber_(detail.Line_Total)

      };

    });

  return {

    success: true,

    transaction: {

      purchaseId: String(purchase.Purchase_ID),

      purchaseDate: purchasesFormatDate_(purchase.Purchase_Date),

      branchId: String(purchase.Branch_ID),

      branchName: branch
        ? String(branch.Branch_Name)
        : String(purchase.Branch_ID),

      supplierId: String(purchase.Supplier_ID),

      supplierName: supplier
        ? String(supplier.Supplier_Name)
        : String(purchase.Supplier_ID),

      supplierContactPerson: supplier
        ? String(supplier.Contact_Person || "")
        : "",

      supplierPhone: supplier
        ? String(supplier.Phone || "")
        : "",

      supplierEmail: supplier
        ? String(supplier.Email || "")
        : "",

      supplierAddress: supplier
        ? String(supplier.Address || "")
        : "",

      userId: String(purchase.User_ID),

      recordedBy: staff
        ? String(staff.Full_Name)
        : "Unknown Staff",

      totalAmount: purchasesNumber_(purchase.Total_Amount),

      status: String(purchase.Purchase_Status || "")

    },

    details: details

  };

}



/* =========================================
   3. LOAD PURCHASE FORM DATA
========================================= */


function getPurchasesFormData(sessionToken) {

  const user = getAuthenticatedUser_(sessionToken);

  if (!user) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const role = user.Role;
  const assignedBranchId = String(user.Branch_ID || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;

  if (!isOwner && !isManager) {
    throw new Error("You do not have permission to record purchases.");
  }

  if (isManager && !assignedBranchId) {
    throw new Error("Your account does not have an assigned branch.");
  }

  // These records remain fresh.
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const suppliers = getAllRecords_(SHEET_NAMES.SUPPLIERS);

  // Reuse the shared product catalogue cache.
  const products = getOrSetCachedData_(
    "products_catalogue",
    function() {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  // Reuse the shared branch-product assignments cache.
  const branchProducts = getOrSetCachedData_(
    "products_branch_assignments",
    function() {
      return getAllRecords_(SHEET_NAMES.BRANCH_PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const activeBranches = branches.filter(branch =>
    String(branch.Status) === "Active"
  );

  const permittedBranches = isOwner
    ? activeBranches
    : activeBranches.filter(branch =>
        String(branch.Branch_ID) === assignedBranchId
      );

  if (permittedBranches.length === 0) {
    throw new Error("Your branch is not currently available.");
  }

  const activeSuppliers = suppliers.filter(supplier =>
    String(supplier.Status) === "Active"
  );

  const activeProducts = products.filter(product =>
    String(product.Status) === "Active"
  );

  const productById = {};

  activeProducts.forEach(product => {
    productById[String(product.Product_ID)] = product;
  });

  const permittedBranchIds = new Set(
    permittedBranches.map(branch => String(branch.Branch_ID))
  );

  const assignedProductOptions = branchProducts
    .filter(branchProduct => {

      if (String(branchProduct.Status) !== "Active") {
        return false;
      }

      if (!permittedBranchIds.has(String(branchProduct.Branch_ID))) {
        return false;
      }

      return Boolean(productById[String(branchProduct.Product_ID)]);

    })
    .map(branchProduct => {

      const product = productById[String(branchProduct.Product_ID)];

      return {

        branchProductId: String(branchProduct.Branch_Product_ID),

        branchId: String(branchProduct.Branch_ID),

        productId: String(branchProduct.Product_ID),

        sku: String(product.SKU || ""),

        productName: String(product.Product_Name),

        unit: String(product.Unit || ""),

        costPrice: purchasesNumber_(branchProduct.Cost_Price)

      };

    });

  return {

    success: true,

    user: {
      userId: String(user.User_ID),
      fullName: String(user.Full_Name),
      role: role,
      branchId: isOwner ? null : assignedBranchId
    },

    branches: isOwner
      ? permittedBranches.map(branch => ({
          id: String(branch.Branch_ID),
          name: String(branch.Branch_Name)
        }))
      : [],

    assignedBranch: isOwner
      ? null
      : {
          id: assignedBranchId,
          name: String(permittedBranches[0].Branch_Name)
        },

    suppliers: activeSuppliers.map(supplier => ({
      id: String(supplier.Supplier_ID),
      name: String(supplier.Supplier_Name),
      contactPerson: String(supplier.Contact_Person || ""),
      phone: String(supplier.Phone || ""),
      email: String(supplier.Email || "")
    })),

    products: assignedProductOptions

  };

}



/* =========================================
   4. RECORD A NEW PURCHASE
========================================= */

function createPurchase(sessionToken, formData) {

  const lock = LockService.getScriptLock();

  let detailWrite = null;
  let purchaseWrite = null;

  try {

    lock.waitLock(30000);

    const user = getAuthenticatedUser_(sessionToken);

    if (!user) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const role = user.Role;
    const userId = String(user.User_ID);
    const assignedBranchId = String(user.Branch_ID || "");

    const isOwner = role === USER_ROLES.OWNER;
    const isManager = role === USER_ROLES.MANAGER;

    if (!isOwner && !isManager) {
      throw new Error("You do not have permission to record purchases.");
    }

    if (!formData || typeof formData !== "object") {
      throw new Error("Invalid purchase form submission.");
    }


    /* -------------------------------------
       4A. VALIDATE BRANCH
    ------------------------------------- */

    const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

    const branchId = isOwner
      ? String(formData.branchId || "").trim()
      : assignedBranchId;

    if (!branchId) {
      throw new Error("Please select a branch.");
    }

    const branch = branches.find(item =>
      String(item.Branch_ID) === branchId &&
      String(item.Status) === "Active"
    );

    if (!branch) {
      throw new Error("The selected branch is not available.");
    }

    if (!isOwner && branchId !== assignedBranchId) {
      throw new Error("You cannot record purchases for another branch.");
    }


    /* -------------------------------------
       4B. VALIDATE SUPPLIER
    ------------------------------------- */

    const supplierId = String(formData.supplierId || "").trim();

    if (!supplierId) {
      throw new Error("Please select a supplier.");
    }

    const supplier = getRecordById_(
      SHEET_NAMES.SUPPLIERS,
      "Supplier_ID",
      supplierId
    );

    if (!supplier ||
        String(supplier.Status) !== "Active") {
      throw new Error("The selected supplier is unavailable.");
    }


    /* -------------------------------------
       4C. VALIDATE PURCHASE DATE
    ------------------------------------- */

    const purchaseDate = purchasesParseDate_(formData.purchaseDate);

    if (!purchaseDate) {
      throw new Error("Please enter a valid purchase date.");
    }

    const today = new Date();

    const selectedDate = new Date(
      purchaseDate.getFullYear(),
      purchaseDate.getMonth(),
      purchaseDate.getDate()
    );

    const currentDate = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );

    if (selectedDate.getTime() > currentDate.getTime()) {
      throw new Error("The purchase date cannot be in the future.");
    }


    /* -------------------------------------
       4D. VALIDATE PURCHASE ITEMS
    ------------------------------------- */

    if (!Array.isArray(formData.items) ||
        formData.items.length === 0) {
      throw new Error("Please add at least one product.");
    }

    if (formData.items.length > 100) {
      throw new Error("A purchase cannot contain more than 100 product lines.");
    }

    const products = getAllRecords_(SHEET_NAMES.PRODUCTS);
    const branchProducts = getAllRecords_(SHEET_NAMES.BRANCH_PRODUCTS);

    const productById = {};

    products.forEach(product => {
      productById[String(product.Product_ID)] = product;
    });

    const assignedProducts = {};

    branchProducts.forEach(branchProduct => {

      if (String(branchProduct.Branch_ID) !== branchId) {
        return;
      }

      if (String(branchProduct.Status) !== "Active") {
        return;
      }

      assignedProducts[String(branchProduct.Product_ID)] = branchProduct;

    });

    const items = formData.items.map(item => {

      const productId = String(item.productId || "").trim();

      const quantity = purchasesInputNumber_(item.quantity);

      const unitCost = purchasesInputNumber_(item.unitCost);

      if (!productId) {
        throw new Error("A product has not been selected.");
      }

      if (!Number.isFinite(quantity) ||
          quantity <= 0 ||
          !Number.isInteger(quantity)) {
        throw new Error("Product quantities must be positive whole numbers.");
      }

      if (!Number.isFinite(unitCost) || unitCost < 0) {
        throw new Error("Please enter a valid purchase unit cost.");
      }

      const product = productById[productId];

      if (!product ||
          String(product.Status) !== "Active") {
        throw new Error("One of the selected products is unavailable.");
      }

      const branchProduct = assignedProducts[productId];

      if (!branchProduct) {
        throw new Error(
          product.Product_Name +
          " is not assigned to the selected branch."
        );
      }

      const lineTotal = purchasesRound_(
        quantity * unitCost
      );

      if (!Number.isFinite(lineTotal)) {
        throw new Error("Invalid purchase line total.");
      }

      return {

        productId: productId,

        productName: String(product.Product_Name),

        quantity: quantity,

        unitCost: unitCost,

        lineTotal: lineTotal

      };

    });

    const totalAmount = purchasesRound_(
      items.reduce((sum, item) =>
        sum + item.lineTotal, 0
      )
    );

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      throw new Error("The purchase total must be greater than zero.");
    }


    /* -------------------------------------
       4E. GENERATE PURCHASE ID
    ------------------------------------- */

    const purchaseId = "PUR-" +
      Utilities.getUuid()
        .replace(/-/g, "")
        .substring(0, 12)
        .toUpperCase();


    /* -------------------------------------
       4F. PREPARE PURCHASE RECORD
    ------------------------------------- */

    const purchaseRecord = {

      Purchase_ID: purchaseId,

      Branch_ID: branchId,

      Supplier_ID: supplierId,

      User_ID: userId,

      Purchase_Date: purchaseDate,

      Purchase_Status: TRANSACTION_STATUS.COMPLETED,

      Total_Amount: totalAmount

    };


    /* -------------------------------------
       4G. PREPARE PURCHASE DETAIL RECORDS
    ------------------------------------- */

    const detailRecords = items.map(item => ({

      Purchase_Detail_ID: "PD-" +
        Utilities.getUuid()
          .replace(/-/g, "")
          .substring(0, 12)
          .toUpperCase(),

      Purchase_ID: purchaseId,

      Product_ID: item.productId,

      Quantity: item.quantity,

      Unit_Cost: item.unitCost,

      Line_Total: item.lineTotal

    }));


    /* -------------------------------------
       4H. VALIDATE WORKSHEET HEADERS
    ------------------------------------- */

    purchasesValidateHeaders_(
      SHEET_NAMES.PURCHASES,
      Object.keys(purchaseRecord)
    );

    purchasesValidateHeaders_(
      SHEET_NAMES.PURCHASE_DETAILS,
      Object.keys(detailRecords[0])
    );


    /* -------------------------------------
       4I. SAVE PURCHASE
    ------------------------------------- */

    // Save detail records first.
    // The purchase is then marked Completed.
    // Inventory counts these details only after
    // the Completed purchase record exists.

    detailWrite = purchasesAppendRecords_(
      SHEET_NAMES.PURCHASE_DETAILS,
      detailRecords
    );

    purchaseWrite = purchasesAppendRecords_(
      SHEET_NAMES.PURCHASES,
      [purchaseRecord]
    );


    /* -------------------------------------
       4J. RETURN SUCCESS RESPONSE
    ------------------------------------- */

    return {

      success: true,

      message: "Purchase recorded successfully.",

      purchase: {

        purchaseId: purchaseId,

        branchId: branchId,

        branchName: String(branch.Branch_Name),

        supplierId: supplierId,

        supplierName: String(supplier.Supplier_Name),

        purchaseDate: purchasesFormatDate_(purchaseDate),

        totalAmount: totalAmount,

        status: TRANSACTION_STATUS.COMPLETED,

        itemCount: items.length,

        totalQuantity: items.reduce(
          (sum, item) => sum + item.quantity,
          0
        )

      }

    };

  } catch (error) {

    // Remove records written during this
    // transaction if a later operation fails.

    try {

      if (purchaseWrite) {
        purchasesDeleteAppendedRows_(purchaseWrite);
      }

      if (detailWrite) {
        purchasesDeleteAppendedRows_(detailWrite);
      }

    } catch (rollbackError) {

      console.error(
        "Purchases rollback failed: " + rollbackError.message
      );

    }

    throw new Error(
      error.message || "Unable to record the purchase."
    );

  } finally {

    if (lock.hasLock()) {
      lock.releaseLock();
    }

  }

}


/* =========================================
   5. CANCEL A PURCHASE
========================================= */

function cancelPurchase(sessionToken, purchaseId) {

  const lock = LockService.getScriptLock();

  try {

    lock.waitLock(30000);

    const user = getAuthenticatedUser_(sessionToken);

    if (!user) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    const role = user.Role;
    const assignedBranchId = String(user.Branch_ID || "");

    const isOwner = role === USER_ROLES.OWNER;
    const isManager = role === USER_ROLES.MANAGER;

    if (!isOwner && !isManager) {
      throw new Error("You do not have permission to cancel purchases.");
    }

    purchaseId = String(purchaseId || "").trim();

    if (!purchaseId) {
      throw new Error("A valid Purchase ID is required.");
    }

    const purchase = getRecordById_(
      SHEET_NAMES.PURCHASES,
      "Purchase_ID",
      purchaseId
    );

    if (!purchase) {
      throw new Error("The requested purchase was not found.");
    }

    if (isManager &&
        String(purchase.Branch_ID) !== assignedBranchId) {
      throw new Error("You cannot cancel purchases from another branch.");
    }

    if (String(purchase.Purchase_Status) !==
        TRANSACTION_STATUS.COMPLETED) {
      throw new Error("Only completed purchases can be cancelled.");
    }

    const sheet = getSheet_(SHEET_NAMES.PURCHASES);

    const lastColumn = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();

    if (lastRow < 2 || lastColumn < 1) {
      throw new Error("The Purchases worksheet contains no records.");
    }

    const headers = sheet.getRange(
      1,
      1,
      1,
      lastColumn
    ).getValues()[0];

    const purchaseIdColumn = headers.indexOf("Purchase_ID");
    const statusColumn = headers.indexOf("Purchase_Status");

    if (purchaseIdColumn === -1 || statusColumn === -1) {
      throw new Error("Required Purchases worksheet columns are missing.");
    }

    const purchaseIds = sheet.getRange(
      2,
      purchaseIdColumn + 1,
      lastRow - 1,
      1
    ).getValues();

    let targetRow = -1;

    for (let i = 0; i < purchaseIds.length; i++) {

      if (String(purchaseIds[i][0]) === purchaseId) {
        targetRow = i + 2;
        break;
      }

    }

    if (targetRow === -1) {
      throw new Error("The purchase record could not be located.");
    }

    const currentStatus = String(
      sheet.getRange(targetRow, statusColumn + 1).getValue()
    );

    if (currentStatus !== TRANSACTION_STATUS.COMPLETED) {
      throw new Error("This purchase is no longer available for cancellation.");
    }

    sheet.getRange(
      targetRow,
      statusColumn + 1
    ).setValue(TRANSACTION_STATUS.CANCELLED);

    SpreadsheetApp.flush();

    return {

      success: true,

      message: "Purchase cancelled successfully. Its stock contribution has been reversed.",

      purchaseId: purchaseId,

      status: TRANSACTION_STATUS.CANCELLED

    };

  } catch (error) {

    throw new Error(
      error.message || "Unable to cancel the purchase."
    );

  } finally {

    if (lock.hasLock()) {
      lock.releaseLock();
    }

  }

}


/* =========================================
   6. FORMAT PURCHASE DATE
========================================= */

function purchasesFormatDate_(value) {

  if (!value) return "";

  let date;

  if (value instanceof Date) {
    date = value;
  } else {
    date = purchasesParseDate_(value);
  }

  if (!date || isNaN(date.getTime())) {
    return String(value);
  }

  return Utilities.formatDate(
    date,
    APP_CONFIG.timezone,
    "yyyy-MM-dd"
  );

}


/* =========================================
   7. PARSE PURCHASE DATE
========================================= */

function purchasesParseDate_(value) {

  if (!value) return null;

  if (value instanceof Date) {

    if (isNaN(value.getTime())) {
      return null;
    }

    return new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate()
    );

  }

  const input = String(value).trim();

  // Accept the date format used by HTML date inputs.
  const match = input.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    return date;

  }

  // Support dates already stored as other
  // valid JavaScript date strings.
  const parsed = new Date(input);

  if (isNaN(parsed.getTime())) {
    return null;
  }

  return new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate()
  );

}


/* =========================================
   8. APPEND MULTIPLE PURCHASE RECORDS
========================================= */

function purchasesAppendRecords_(sheetName, records) {

  if (!records || records.length === 0) {
    throw new Error("There are no purchase records to save.");
  }

  const sheet = getSheet_(sheetName);

  const lastColumn = sheet.getLastColumn();

  if (lastColumn < 1) {
    throw new Error(
      "Cannot insert into " + sheetName +
      " because it has no column headers."
    );
  }

  const headers = sheet.getRange(
    1,
    1,
    1,
    lastColumn
  ).getValues()[0];

  const startRow = sheet.getLastRow() + 1;

  const rows = records.map(record =>
    headers.map(header =>
      Object.prototype.hasOwnProperty.call(record, header)
        ? record[header]
        : ""
    )
  );

  sheet.getRange(
    startRow,
    1,
    rows.length,
    headers.length
  ).setValues(rows);

  SpreadsheetApp.flush();

  return {

    sheetName: sheetName,

    startRow: startRow,

    rowCount: rows.length

  };

}


/* =========================================
   9. REMOVE APPENDED PURCHASE RECORDS
========================================= */

function purchasesDeleteAppendedRows_(writeInfo) {

  if (!writeInfo ||
      !writeInfo.sheetName ||
      !writeInfo.startRow ||
      !writeInfo.rowCount) {
    return;
  }

  const sheet = getSheet_(writeInfo.sheetName);

  sheet.deleteRows(
    writeInfo.startRow,
    writeInfo.rowCount
  );

  SpreadsheetApp.flush();

}


/* =========================================
   10. VALIDATE PURCHASE WORKSHEET HEADERS
========================================= */

function purchasesValidateHeaders_(sheetName, requiredHeaders) {

  const sheet = getSheet_(sheetName);

  const lastColumn = sheet.getLastColumn();

  if (lastColumn < 1) {
    throw new Error(
      "The worksheet " + sheetName +
      " does not contain column headers."
    );
  }

  const headers = sheet.getRange(
    1,
    1,
    1,
    lastColumn
  ).getValues()[0];

  const missing = requiredHeaders.filter(header =>
    !headers.includes(header)
  );

  if (missing.length > 0) {
    throw new Error(
      "Missing columns in " +
      sheetName +
      ": " +
      missing.join(", ")
    );
  }

}


/* =========================================
   11. NUMBER HELPERS
========================================= */

// Used for values retrieved from worksheets.

function purchasesNumber_(value) {

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (value === null ||
      value === undefined ||
      value === "") {
    return 0;
  }

  const cleaned = String(value)
    .replace(/[₦,\s]/g, "");

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : 0;

}


// Used for values submitted through the purchase form.
// Invalid input returns NaN instead of zero.

function purchasesInputNumber_(value) {

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : NaN;
  }

  if (value === null ||
      value === undefined ||
      String(value).trim() === "") {
    return NaN;
  }

  const cleaned = String(value)
    .replace(/[₦,\s]/g, "");

  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return NaN;
  }

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : NaN;

}


/* =========================================
   12. ROUNDING HELPER
========================================= */

function purchasesRound_(value) {

  return Math.round(
    (Number(value) + Number.EPSILON) * 100
  ) / 100;

}
