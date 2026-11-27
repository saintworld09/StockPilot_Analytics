
/**
 * STOCKPILOT — SALES MANAGEMENT BACKEND
 *
 * Handles:
 * 1. Sales transaction history
 * 2. Sales transaction details
 * 3. Sales form data
 * 4. New sales transactions
 * 5. Branch stock calculations
 *
 * ACCESS:
 * Business Owner: All branches.
 * Branch Manager: Assigned branch only.
 * Sales Rep: Own sales transactions only.
 *
 * STOCK FORMULA:
 * Opening Stock + Completed Purchases - Completed Sales
 */


/* =========================================
   1. GET SALES PAGE DATA
========================================= */

function getSalesPageData(sessionToken, filters) {

  const user = getAuthenticatedUser_(sessionToken);

  if (!user) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const role = user.Role;
  const userId = String(user.User_ID || "");
  const assignedBranchId = String(user.Branch_ID || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;
  const isSalesRep = role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("You do not have permission to access Sales.");
  }

  if (!isOwner && !assignedBranchId) {
    throw new Error("Your account does not have an assigned branch.");
  }

  filters = filters || {};

  const sales = getAllRecords_(SHEET_NAMES.SALES);
  const salesDetails = getAllRecords_(SHEET_NAMES.SALES_DETAILS);
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const users = getAllRecords_(SHEET_NAMES.USERS);
  const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

  const branchById = {};
  branches.forEach(branch => {
    branchById[String(branch.Branch_ID)] = branch;
  });

  const userById = {};
  users.forEach(staff => {
    userById[String(staff.User_ID)] = staff;
  });

  const customerById = {};
  customers.forEach(customer => {
    customerById[String(customer.Customer_ID)] = customer;
  });


  /* -------------------------------------
     1A. VALIDATE FILTERS
  ------------------------------------- */

  const branchFilter = isOwner
    ? String(filters.branchId || "ALL").trim()
    : assignedBranchId;

  const statusFilter = String(filters.status || "ALL").trim();

  const salesRepFilter = !isSalesRep
    ? String(filters.salesRepId || "ALL").trim()
    : userId;

  const allowedStatuses = [
    "ALL",
    TRANSACTION_STATUS.COMPLETED,
    TRANSACTION_STATUS.CANCELLED
  ];

  if (!allowedStatuses.includes(statusFilter)) {
    throw new Error("Invalid sales status filter.");
  }

  if (isOwner && branchFilter !== "ALL") {

    const branchExists = branches.some(branch =>
      String(branch.Branch_ID) === branchFilter
    );

    if (!branchExists) {
      throw new Error("The selected branch is not available.");
    }

  }

  if (!isOwner && branchFilter !== assignedBranchId) {
    throw new Error("You cannot view sales from another branch.");
  }

  if (!isSalesRep && salesRepFilter !== "ALL") {

    const selectedStaff = userById[salesRepFilter];

    if (!selectedStaff ||
        String(selectedStaff.Role) !== USER_ROLES.SALES_REP) {
      throw new Error("The selected Sales Rep is not available.");
    }

    if (String(selectedStaff.Status) !== "Active") {
      throw new Error("The selected Sales Rep is inactive.");
    }

    if (isManager &&
        String(selectedStaff.Branch_ID) !== assignedBranchId) {
      throw new Error("You cannot view sales from another branch.");
    }

    if (isOwner &&
        branchFilter !== "ALL" &&
        String(selectedStaff.Branch_ID) !== branchFilter) {
      throw new Error(
        "The selected Sales Rep does not belong to this branch."
      );
    }

  }


  /* -------------------------------------
     1B. VALIDATE DATE FILTERS
  ------------------------------------- */

  const dateFromInput = String(filters.dateFrom || "").trim();
  const dateToInput = String(filters.dateTo || "").trim();

  const dateFrom = dateFromInput
    ? dashboardParseDate_(dateFromInput)
    : null;

  const dateTo = dateToInput
    ? dashboardParseDate_(dateToInput)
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

  // Include the entire selected end date.
  if (dateTo) {
    dateTo.setHours(23, 59, 59, 999);
  }

  const searchTerm = String(filters.search || "")
    .trim()
    .toLowerCase();


  /* -------------------------------------
     1C. INDEX SALES DETAILS
  ------------------------------------- */

  const detailsBySale = {};

  salesDetails.forEach(detail => {

    const saleId = String(detail.Sale_ID);

    if (!detailsBySale[saleId]) {
      detailsBySale[saleId] = [];
    }

    detailsBySale[saleId].push(detail);

  });


  /* -------------------------------------
     1D. APPLY ACCESS AND FILTER RULES
  ------------------------------------- */

  const filteredSales = sales.filter(sale => {

    if (isSalesRep &&
        String(sale.User_ID) !== userId) {
      return false;
    }

    if (isManager &&
        String(sale.Branch_ID) !== assignedBranchId) {
      return false;
    }

    if (isOwner &&
        branchFilter !== "ALL" &&
        String(sale.Branch_ID) !== branchFilter) {
      return false;
    }

    if (salesRepFilter !== "ALL" &&
        String(sale.User_ID) !== salesRepFilter) {
      return false;
    }

    if (statusFilter !== "ALL" &&
        String(sale.Sale_Status) !== statusFilter) {
      return false;
    }

    const saleDate = dashboardParseDate_(sale.Sale_Date);

    if (!saleDate && (dateFrom || dateTo)) {
      return false;
    }

    if (dateFrom && saleDate &&
        saleDate.getTime() < dateFrom.getTime()) {
      return false;
    }

    if (dateTo && saleDate &&
        saleDate.getTime() > dateTo.getTime()) {
      return false;
    }

    if (searchTerm) {

      const branch = branchById[String(sale.Branch_ID)];
      const staff = userById[String(sale.User_ID)];
      const customer = customerById[String(sale.Customer_ID)];

      const searchableText = [
        sale.Sale_ID,
        sale.Customer_ID,
        customer ? customer.Customer_Name : "",
        customer ? customer.Phone : "",
        sale.Payment_Method,
        sale.Sale_Status,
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
     1E. CALCULATE SALES SUMMARY
  ------------------------------------- */

  const totalTransactions = filteredSales.length;

  const completedSales = filteredSales.filter(sale =>
    String(sale.Sale_Status) === TRANSACTION_STATUS.COMPLETED
  );

  const cancelledSales = filteredSales.filter(sale =>
    String(sale.Sale_Status) === TRANSACTION_STATUS.CANCELLED
  );

  const totalRevenue = completedSales.reduce(
    (sum, sale) =>
      sum + dashboardNumber_(sale.Total_Amount),
    0
  );


  /* -------------------------------------
     1F. FORMAT TRANSACTION RECORDS
  ------------------------------------- */

  const transactions = filteredSales.map(sale => {

    const branch = branchById[String(sale.Branch_ID)];
    const staff = userById[String(sale.User_ID)];
    const customer = customerById[String(sale.Customer_ID)];

    const details = detailsBySale[String(sale.Sale_ID)] || [];

    const totalQuantity = details.reduce(
      (sum, detail) =>
        sum + dashboardNumber_(detail.Quantity),
      0
    );

    return {

      saleId: String(sale.Sale_ID),

      branchId: String(sale.Branch_ID),

      branchName: branch
        ? String(branch.Branch_Name)
        : String(sale.Branch_ID),

      userId: String(sale.User_ID),

      salesRepName: staff
        ? String(staff.Full_Name)
        : "Unknown Staff",

      customerId: String(sale.Customer_ID || ""),

      customerName: customer
        ? String(customer.Customer_Name)
        : "Walk-in Customer",

      saleDate: salesPageFormatDate_(sale.Sale_Date),

      paymentMethod: String(
        sale.Payment_Method || "Not specified"
      ),

      subtotal: dashboardNumber_(sale.Subtotal),

      discount: dashboardNumber_(sale.Discount),

      totalAmount: dashboardNumber_(sale.Total_Amount),

      status: String(sale.Sale_Status || ""),

      itemCount: details.length,

      totalQuantity: totalQuantity

    };

  });

  transactions.sort((a, b) =>
    b.saleDate.localeCompare(a.saleDate)
  );


  /* -------------------------------------
     1G. BUILD FILTER OPTIONS
  ------------------------------------- */

  let branchOptions = [];
  let salesRepOptions = [];

  if (isOwner) {

    branchOptions = branches
      .filter(branch => String(branch.Status) === "Active")
      .map(branch => ({
        id: String(branch.Branch_ID),
        name: String(branch.Branch_Name)
      }));

  }

  if (isOwner || isManager) {

    salesRepOptions = users
      .filter(staff => {

        if (String(staff.Role) !== USER_ROLES.SALES_REP) {
          return false;
        }

        if (String(staff.Status) !== "Active") {
          return false;
        }

        if (isManager &&
            String(staff.Branch_ID) !== assignedBranchId) {
          return false;
        }

        if (isOwner &&
            branchFilter !== "ALL" &&
            String(staff.Branch_ID) !== branchFilter) {
          return false;
        }

        return true;

      })
      .map(staff => ({
        id: String(staff.User_ID),
        name: String(staff.Full_Name)
      }));

  }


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
      totalRevenue: totalRevenue,
      completedSales: completedSales.length,
      cancelledSales: cancelledSales.length
    },

    filters: {
      dateFrom: dateFromInput,
      dateTo: dateToInput,
      branchId: branchFilter,
      salesRepId: salesRepFilter,
      status: statusFilter,
      search: filters.search || ""
    },

    filterOptions: {
      branches: branchOptions,
      salesReps: salesRepOptions
    },

    transactions: transactions

  };

}


/* =========================================
   2. GET TRANSACTION DETAILS
========================================= */


function getSaleDetails(sessionToken, saleId) {

  const user = getAuthenticatedUser_(sessionToken);

  if (!user) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const role = user.Role;
  const userId = String(user.User_ID || "");
  const assignedBranchId = String(user.Branch_ID || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;
  const isSalesRep = role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error(
      "You do not have permission to view sales details."
    );
  }

  saleId = String(saleId || "").trim();

  if (!saleId) {
    throw new Error("A valid Sale ID is required.");
  }

  // Read sales once and locate the requested transaction.
  const sales = getAllRecords_(SHEET_NAMES.SALES);

  const sale = sales.find(record =>
    String(record.Sale_ID) === saleId
  );

  if (!sale) {
    throw new Error("The requested transaction was not found.");
  }

  // Preserve existing role-based access restrictions.
  if (isManager &&
      String(sale.Branch_ID) !== assignedBranchId) {
    throw new Error("You cannot access sales from another branch.");
  }

  if (isSalesRep &&
      String(sale.User_ID) !== userId) {
    throw new Error(
      "You can only access your own sales transactions."
    );
  }

  // Read reference records once.
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const users = getAllRecords_(SHEET_NAMES.USERS);
  const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

  const branch = branches.find(record =>
    String(record.Branch_ID) === String(sale.Branch_ID)
  );

  const staff = users.find(record =>
    String(record.User_ID) === String(sale.User_ID)
  );

  const customer = sale.Customer_ID
    ? customers.find(record =>
        String(record.Customer_ID) === String(sale.Customer_ID)
      )
    : null;

  // Sales details must always be read fresh.
  const allDetails = getAllRecords_(
    SHEET_NAMES.SALES_DETAILS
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
      String(detail.Sale_ID) === saleId
    )
    .map(detail => {

      const product = productById[String(detail.Product_ID)];

      return {

        saleDetailId: String(detail.Sale_Detail_ID),

        productId: String(detail.Product_ID),

        productName: product
          ? String(product.Product_Name)
          : String(detail.Product_ID),

        sku: product
          ? String(product.SKU || "")
          : "",

        quantity: dashboardNumber_(detail.Quantity),

        unitPrice: dashboardNumber_(detail.Unit_Price),

        unitCost: dashboardNumber_(detail.Unit_Cost),

        lineDiscount: dashboardNumber_(detail.Line_Discount),

        lineTotal: dashboardNumber_(detail.Line_Total),

        // Preserve the original worksheet column name.
        tal: dashboardNumber_(detail.tal)

      };

    });

  return {

    success: true,

    transaction: {

      saleId: String(sale.Sale_ID),

      saleDate: salesPageFormatDate_(sale.Sale_Date),

      branchId: String(sale.Branch_ID),

      branchName: branch
        ? String(branch.Branch_Name)
        : String(sale.Branch_ID),

      salesRepId: String(sale.User_ID),

      salesRepName: staff
        ? String(staff.Full_Name)
        : "Unknown Staff",

      customerId: String(sale.Customer_ID || ""),

      customerName: customer
        ? String(customer.Customer_Name)
        : "Walk-in Customer",

      paymentMethod: String(sale.Payment_Method || ""),

      subtotal: dashboardNumber_(sale.Subtotal),

      discount: dashboardNumber_(sale.Discount),

      totalAmount: dashboardNumber_(sale.Total_Amount),

      status: String(sale.Sale_Status || "")

    },

    details: details

  };

}



/* =========================================
   3. FORMAT SALE DATE
========================================= */

function salesPageFormatDate_(value) {

  if (!value) return "";

  let date;

  if (value instanceof Date) {
    date = value;
  } else {
    date = new Date(value);
  }

  if (isNaN(date.getTime())) {
    return String(value);
  }

  return Utilities.formatDate(
    date,
    APP_CONFIG.timezone,
    "yyyy-MM-dd"
  );

}


/* =========================================
   4. LOAD SALES FORM DATA
========================================= */


function getSalesFormData(sessionToken) {

  const user = getAuthenticatedUser_(sessionToken);

  if (!user) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const role = user.Role;
  const userId = String(user.User_ID);
  const assignedBranchId = String(user.Branch_ID || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;
  const isSalesRep = role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("You do not have permission to record sales.");
  }

  if (!isOwner && !assignedBranchId) {
    throw new Error("Your account does not have an assigned branch.");
  }

  // Branches, users and customers remain fresh.
  const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
  const users = getAllRecords_(SHEET_NAMES.USERS);
  const customers = getAllRecords_(SHEET_NAMES.CUSTOMERS);

  // Reuse the shared product catalogue cache.
  const products = getOrSetCachedData_(
    "products_catalogue",
    function() {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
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

  if (!isOwner && permittedBranches.length === 0) {
    throw new Error("Your assigned branch is not currently available.");
  }

  const salesReps = users.filter(staff => {

    if (String(staff.Role) !== USER_ROLES.SALES_REP) {
      return false;
    }

    if (String(staff.Status) !== "Active") {
      return false;
    }

    if (!isOwner &&
        String(staff.Branch_ID) !== assignedBranchId) {
      return false;
    }

    return true;

  });

  const activeProducts = products.filter(product =>
    String(product.Status) === "Active"
  );

  const activeCustomers = customers.filter(customer => {

    if (String(customer.Status) !== "Active") {
      return false;
    }

    // The Business Owner can access active customers across branches.
    if (isOwner) {
      return true;
    }

    // Managers and Sales Reps can only access their assigned branch.
    return String(customer.Branch_ID) === assignedBranchId;

  });

  // IMPORTANT:
  // Stock is recalculated from current worksheet records.
  // It is deliberately NOT cached.
  const stock = salesCalculateStock_();

  const productOptions = activeProducts.map(product => {

    return {

      productId: String(product.Product_ID),

      sku: String(product.SKU || ""),

      productName: String(product.Product_Name),

      categoryId: String(product.Category_ID || ""),

      unit: String(product.Unit || ""),

      sellingPrice: salesNumber_(product.Selling_Price),

      availableStockByBranch: permittedBranches.map(branch => {

        const key =
          String(branch.Branch_ID) + "|" +
          String(product.Product_ID);

        return {

          branchId: String(branch.Branch_ID),

          quantity: salesNumber_(stock[key])

        };

      })

    };

  });

  return {

    success: true,

    user: {

      userId: userId,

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

    salesReps: isSalesRep
      ? []
      : salesReps.map(staff => ({
          id: String(staff.User_ID),
          name: String(staff.Full_Name),
          branchId: String(staff.Branch_ID)
        })),

    customers: activeCustomers.map(customer => ({

      id: String(customer.Customer_ID),

      name: String(customer.Customer_Name),

      phone: String(customer.Phone || ""),

      email: String(customer.Email || ""),

      customerType: String(customer.Customer_Type || ""),

      branchId: String(customer.Branch_ID || "")

    })),

    products: productOptions,

    paymentMethods: [
      "Cash",
      "POS",
      "Bank Transfer"
    ]

  };

}



/* =========================================
   5. RECORD A NEW SALE
========================================= */

function createSale(sessionToken, formData) {

  const lock = LockService.getScriptLock();

  let detailWrite = null;
  let saleWrite = null;

  try {

    // Prevent concurrent sales from overselling stock.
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
    const isSalesRep = role === USER_ROLES.SALES_REP;

    if (!isOwner && !isManager && !isSalesRep) {
      throw new Error("You do not have permission to record sales.");
    }

    if (!formData || typeof formData !== "object") {
      throw new Error("Invalid sales form submission.");
    }


    /* -------------------------------------
       5A. VALIDATE BRANCH
    ------------------------------------- */

    const branches = getAllRecords_(SHEET_NAMES.BRANCHES);

    const branchId = isOwner
      ? String(formData.branchId || "").trim()
      : assignedBranchId;

    if (!branchId) {
      throw new Error("Please select a branch.");
    }

    const branch = branches.find(b =>
      String(b.Branch_ID) === branchId &&
      String(b.Status) === "Active"
    );

    if (!branch) {
      throw new Error("The selected branch is not available.");
    }

    if (!isOwner && branchId !== assignedBranchId) {
      throw new Error("You cannot record sales for another branch.");
    }


    /* -------------------------------------
       5B. VALIDATE SALES REPRESENTATIVE
    ------------------------------------- */

    const users = getAllRecords_(SHEET_NAMES.USERS);

    const salesRepId = isSalesRep
      ? userId
      : String(formData.salesRepId || "").trim();

    if (!salesRepId) {
      throw new Error("Please select a Sales Representative.");
    }

    const salesRep = users.find(staff =>
      String(staff.User_ID) === salesRepId &&
      String(staff.Role) === USER_ROLES.SALES_REP &&
      String(staff.Status) === "Active"
    );

    if (!salesRep) {
      throw new Error("The selected Sales Representative is unavailable.");
    }

    if (String(salesRep.Branch_ID) !== branchId) {
      throw new Error(
        "The selected Sales Representative does not belong to this branch."
      );
    }


    
    /* -------------------------------------
       5C. VALIDATE CUSTOMER
    ------------------------------------- */

    const customerId = String(formData.customerId || "").trim();

    if (customerId) {

      const customer = getRecordById_(
        SHEET_NAMES.CUSTOMERS,
        "Customer_ID",
        customerId
      );

      // Confirm that the customer exists and is active.
      if (!customer ||
          String(customer.Status) !== "Active") {
        throw new Error("The selected customer is unavailable.");
      }

      // A customer must belong to the branch recording the sale.
      if (String(customer.Branch_ID) !== branchId) {
        throw new Error(
          "The selected customer does not belong to this branch."
        );
      }

    }



    /* -------------------------------------
       5D. VALIDATE PAYMENT METHOD
    ------------------------------------- */

    const paymentMethod = String(
      formData.paymentMethod || ""
    ).trim();

    const allowedPaymentMethods = [
      "Cash",
      "POS",
      "Bank Transfer"
    ];

    if (!allowedPaymentMethods.includes(paymentMethod)) {
      throw new Error("Please select a valid payment method.");
    }


    /* -------------------------------------
       5E. VALIDATE PRODUCT LINES
    ------------------------------------- */

    if (!Array.isArray(formData.items) ||
        formData.items.length === 0) {
      throw new Error("Please add at least one product.");
    }

    if (formData.items.length > 100) {
      throw new Error("A sale cannot contain more than 100 product lines.");
    }

    const products = getAllRecords_(SHEET_NAMES.PRODUCTS);

    const productById = {};

    products.forEach(product => {
      productById[String(product.Product_ID)] = product;
    });

    const combinedItems = {};

    formData.items.forEach(item => {

      const productId = String(item.productId || "").trim();

      const quantity = salesInputNumber_(item.quantity);

      const lineDiscount = item.lineDiscount === "" ||
        item.lineDiscount === null ||
        item.lineDiscount === undefined
          ? 0
          : salesInputNumber_(item.lineDiscount);

      if (!productId) {
        throw new Error("A product has not been selected.");
      }

      if (!Number.isFinite(quantity) ||
          quantity <= 0 ||
          !Number.isInteger(quantity)) {
        throw new Error(
          "Product quantities must be positive whole numbers."
        );
      }

      if (!Number.isFinite(lineDiscount) ||
          lineDiscount < 0) {
        throw new Error("Invalid product discount.");
      }

      const product = productById[productId];

      if (!product ||
          String(product.Status) !== "Active") {
        throw new Error(
          "One of the selected products is unavailable."
        );
      }

      const unitPrice = salesNumber_(product.Selling_Price);
      const unitCost = salesNumber_(product.Cost_Price);

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        throw new Error(
          "The selling price for " +
          product.Product_Name +
          " is invalid."
        );
      }

      if (!Number.isFinite(unitCost) || unitCost < 0) {
        throw new Error(
          "The cost price for " +
          product.Product_Name +
          " is invalid."
        );
      }

      if (!combinedItems[productId]) {

        combinedItems[productId] = {

          productId: productId,

          productName: String(product.Product_Name),

          quantity: 0,

          unitPrice: unitPrice,

          unitCost: unitCost,

          lineDiscount: 0

        };

      }

      combinedItems[productId].quantity += quantity;

      combinedItems[productId].lineDiscount += lineDiscount;

    });

    const items = Object.values(combinedItems);


    /* -------------------------------------
       5F. RECHECK AVAILABLE STOCK
    ------------------------------------- */

    // Recalculate stock while holding the script lock.
    const stock = salesCalculateStock_();

    items.forEach(item => {

      const key = branchId + "|" + item.productId;

      const availableStock = salesNumber_(stock[key]);

      if (item.quantity > availableStock) {
        throw new Error(
          "Insufficient stock for " +
          item.productName +
          ". Available: " +
          availableStock +
          ", requested: " +
          item.quantity + "."
        );
      }

      const grossAmount = salesRound_(
        item.quantity * item.unitPrice
      );

      if (item.lineDiscount > grossAmount) {
        throw new Error(
          "The discount for " +
          item.productName +
          " cannot exceed its line amount."
        );
      }

      item.grossAmount = grossAmount;

      item.lineTotal = salesRound_(
        grossAmount - item.lineDiscount
      );

      // tal = Line_Discount + Line_Total.
      item.tal = salesRound_(
        item.lineDiscount + item.lineTotal
      );

    });


    /* -------------------------------------
       5G. CALCULATE TRANSACTION TOTALS
    ------------------------------------- */

    const subtotal = salesRound_(
      items.reduce((sum, item) =>
        sum + item.grossAmount, 0
      )
    );

    const lineDiscountTotal = salesRound_(
      items.reduce((sum, item) =>
        sum + item.lineDiscount, 0
      )
    );

    const transactionDiscount =
      formData.discount === "" ||
      formData.discount === null ||
      formData.discount === undefined
        ? 0
        : salesInputNumber_(formData.discount);

    if (!Number.isFinite(transactionDiscount) ||
        transactionDiscount < 0) {
      throw new Error("Invalid transaction discount.");
    }

    const totalDiscount = salesRound_(
      lineDiscountTotal + transactionDiscount
    );

    if (totalDiscount > subtotal) {
      throw new Error(
        "The total discount cannot exceed the sale subtotal."
      );
    }

    const totalAmount = salesRound_(
      subtotal - totalDiscount
    );


    /* -------------------------------------
       5H. GENERATE TRANSACTION IDs
    ------------------------------------- */

    const saleId = "SAL-" +
      Utilities.getUuid()
        .replace(/-/g, "")
        .substring(0, 12)
        .toUpperCase();

    const saleDate = new Date();

    const saleRecord = {

      Sale_ID: saleId,

      Branch_ID: branchId,

      User_ID: salesRepId,

      Customer_ID: customerId,

      Sale_Date: saleDate,

      Payment_Method: paymentMethod,

      Subtotal: subtotal,

      Discount: totalDiscount,

      Total_Amount: totalAmount,

      Sale_Status: TRANSACTION_STATUS.COMPLETED

    };


    /* -------------------------------------
       5I. PREPARE SALES DETAIL RECORDS
    ------------------------------------- */

    const detailRecords = items.map(item => ({

      Sale_Detail_ID: "SD-" +
        Utilities.getUuid()
          .replace(/-/g, "")
          .substring(0, 12)
          .toUpperCase(),

      Sale_ID: saleId,

      Product_ID: item.productId,

      Quantity: item.quantity,

      Unit_Price: item.unitPrice,

      Unit_Cost: item.unitCost,

      Line_Discount: salesRound_(item.lineDiscount),

      Line_Total: item.lineTotal,

      tal: item.tal

    }));


    /* -------------------------------------
       5J. VALIDATE WORKSHEET HEADERS
    ------------------------------------- */

    salesValidateHeaders_(
      SHEET_NAMES.SALES,
      Object.keys(saleRecord)
    );

    salesValidateHeaders_(
      SHEET_NAMES.SALES_DETAILS,
      Object.keys(detailRecords[0])
    );


    /* -------------------------------------
       5K. SAVE TRANSACTION
    ------------------------------------- */

    /*
     * Write the detail records first.
     * The stock calculation only counts details
     * belonging to a completed sale.
     *
     * Then write the completed sale record.
     *
     * If the second write fails, the catch block
     * attempts to remove the detail rows.
     */

    detailWrite = salesAppendRecords_(
      SHEET_NAMES.SALES_DETAILS,
      detailRecords
    );

    saleWrite = salesAppendRecords_(
      SHEET_NAMES.SALES,
      [saleRecord]
    );


    /* -------------------------------------
       5L. RETURN SUCCESS RESPONSE
    ------------------------------------- */

    return {

      success: true,

      message: "Sale recorded successfully.",

      sale: {

        saleId: saleId,

        branchId: branchId,

        branchName: String(branch.Branch_Name),

        salesRepId: salesRepId,

        salesRepName: String(salesRep.Full_Name),

        customerId: customerId,

        saleDate: salesPageFormatDate_(saleDate),

        paymentMethod: paymentMethod,

        subtotal: subtotal,

        discount: totalDiscount,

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

    /*
     * Attempt to roll back rows written during
     * this transaction if a later write fails.
     */

    try {

      if (saleWrite) {
        salesDeleteAppendedRows_(saleWrite);
      }

      if (detailWrite) {
        salesDeleteAppendedRows_(detailWrite);
      }

    } catch (rollbackError) {

      console.error(
        "Sales rollback failed: " + rollbackError.message
      );

    }

    throw new Error(
      error.message || "Unable to record the sale."
    );

  } finally {

    if (lock.hasLock()) {
      lock.releaseLock();
    }

  }

}


/* =========================================
   6. CALCULATE BRANCH STOCK
========================================= */

function salesCalculateStock_() {

  const openingStock = getAllRecords_(
    SHEET_NAMES.OPENING_STOCK
  );

  const purchases = getAllRecords_(
    SHEET_NAMES.PURCHASES
  );

  const purchaseDetails = getAllRecords_(
    SHEET_NAMES.PURCHASE_DETAILS
  );

  const sales = getAllRecords_(
    SHEET_NAMES.SALES
  );

  const salesDetails = getAllRecords_(
    SHEET_NAMES.SALES_DETAILS
  );

  const stock = {};

  const addStock = (branchId, productId, quantity) => {

    const key =
      String(branchId) + "|" + String(productId);

    if (!Object.prototype.hasOwnProperty.call(stock, key)) {
      stock[key] = 0;
    }

    stock[key] += salesNumber_(quantity);

  };


  // Opening stock.
  openingStock.forEach(record => {

    addStock(
      record.Branch_ID,
      record.Product_ID,
      record.Quantity
    );

  });


  // Completed purchases only.
  const completedPurchases = {};

  purchases.forEach(purchase => {

    if (String(purchase.Purchase_Status) !==
        TRANSACTION_STATUS.COMPLETED) {
      return;
    }

    completedPurchases[String(purchase.Purchase_ID)] =
      String(purchase.Branch_ID);

  });

  purchaseDetails.forEach(detail => {

    const branchId =
      completedPurchases[String(detail.Purchase_ID)];

    if (!branchId) return;

    addStock(
      branchId,
      detail.Product_ID,
      detail.Quantity
    );

  });


  // Completed sales reduce stock.
  const completedSales = {};

  sales.forEach(sale => {

    if (String(sale.Sale_Status) !==
        TRANSACTION_STATUS.COMPLETED) {
      return;
    }

    completedSales[String(sale.Sale_ID)] =
      String(sale.Branch_ID);

  });

  salesDetails.forEach(detail => {

    const branchId =
      completedSales[String(detail.Sale_ID)];

    if (!branchId) return;

    addStock(
      branchId,
      detail.Product_ID,
      -salesNumber_(detail.Quantity)
    );

  });

  return stock;

}


/* =========================================
   7. APPEND MULTIPLE RECORDS
========================================= */

function salesAppendRecords_(sheetName, records) {

  if (!records || records.length === 0) {
    throw new Error("There are no records to save.");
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
   8. REMOVE APPENDED ROWS
========================================= */

function salesDeleteAppendedRows_(writeInfo) {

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
   9. VALIDATE WORKSHEET HEADERS
========================================= */

function salesValidateHeaders_(sheetName, requiredHeaders) {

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
   10. NUMBER HELPERS
========================================= */

/*
 * Used for values retrieved from worksheets.
 * Supports numbers stored as currency strings.
 */

function salesNumber_(value) {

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


/*
 * Used for values submitted through the sales form.
 * Invalid input returns NaN instead of silently
 * converting invalid values to zero.
 */

function salesInputNumber_(value) {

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
   11. ROUNDING HELPER
========================================= */

function salesRound_(value) {

  return Math.round(
    (Number(value) + Number.EPSILON) * 100
  ) / 100;

}
