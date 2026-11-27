
/**
 * STOCKPILOT
 * Reports Backend
 *
 * Provides:
 * - Sales summary
 * - Sales trends
 * - Payment breakdown
 * - Top-selling products
 * - Branch performance
 * - Inventory summary
 * - Sales records
 *
 * Access rules:
 * - Business Owner: all active branches or one selected branch
 * - Branch Manager: assigned branch only
 * - Sales Rep: own sales transactions only
 */


/**
 * MAIN REPORTS PAGE DATA FUNCTION
 */
function getReportsPageData(sessionToken, filters) {
  const user = requireAuthentication_(sessionToken);

  filters = filters || {};

  const role = String(user.role || "");
  const userId = String(user.userId || "");
  const assignedBranchId = String(user.branchId || "");

  const isOwner = role === USER_ROLES.OWNER;
  const isManager = role === USER_ROLES.MANAGER;
  const isSalesRep = role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("Your account does not have permission to access Reports.");
  }

  // --------------------------------------------------
  // 1. LOAD ACTIVE BRANCHES
  // --------------------------------------------------

  const allBranches = getAllRecords_(SHEET_NAMES.BRANCHES);

  const activeBranches = allBranches.filter(branch =>
    String(branch.Status || "").trim().toLowerCase() === "active"
  );

  const activeBranchMap = {};

  activeBranches.forEach(branch => {
    activeBranchMap[String(branch.Branch_ID)] = branch;
  });

  if (!isOwner && !assignedBranchId) {
    throw new Error("Your account has not been assigned to a branch.");
  }

  if (!isOwner && !activeBranchMap[assignedBranchId]) {
    throw new Error("Your assigned branch is not active or could not be found.");
  }

  // --------------------------------------------------
  // 2. DETERMINE ACCESSIBLE BRANCHES
  // --------------------------------------------------

  let selectedBranchId = "ALL";
  let accessibleBranches = [];

  if (isOwner) {
    selectedBranchId = String(filters.branchId || "ALL").trim();

    if (selectedBranchId === "ALL") {
      accessibleBranches = activeBranches;
    } else {
      const selectedBranch = activeBranchMap[selectedBranchId];

      if (!selectedBranch) {
        throw new Error("The selected branch is invalid or inactive.");
      }

      accessibleBranches = [selectedBranch];
    }
  } else {
    selectedBranchId = assignedBranchId;
    accessibleBranches = [activeBranchMap[assignedBranchId]];
  }

  const accessibleBranchIds = new Set(
    accessibleBranches.map(branch => String(branch.Branch_ID))
  );

  const branchNameMap = {};

  accessibleBranches.forEach(branch => {
    branchNameMap[String(branch.Branch_ID)] =
      String(branch.Branch_Name || "Unknown Branch");
  });

  // --------------------------------------------------
  // 3. VALIDATE DATE FILTERS
  // --------------------------------------------------

  const dateFrom = String(filters.dateFrom || "").trim();
  const dateTo = String(filters.dateTo || "").trim();

  if (dateFrom && !reportsIsValidDateKey_(dateFrom)) {
    throw new Error("The start date is invalid.");
  }

  if (dateTo && !reportsIsValidDateKey_(dateTo)) {
    throw new Error("The end date is invalid.");
  }

  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new Error("The start date cannot be later than the end date.");
  }

  // --------------------------------------------------
  // 4. LOAD SALES DATA
  // --------------------------------------------------

 
  // Transaction records must always be fresh.
  const allSales = getAllRecords_(SHEET_NAMES.SALES);
  const allSalesDetails = getAllRecords_(SHEET_NAMES.SALES_DETAILS);

  // Reuse the shared product catalogue cache.
  const allProducts = getOrSetCachedData_(
    "products_catalogue",
    function() {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  // Reuse the shared categories cache.
  const allCategories = getOrSetCachedData_(
    "products_categories",
    function() {
      return getAllRecords_(SHEET_NAMES.CATEGORIES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  // Keep user and customer information fresh.
  const allUsers = getAllRecords_(SHEET_NAMES.USERS);
  const allCustomers = getAllRecords_(SHEET_NAMES.CUSTOMERS);


  const productMap = {};
  allProducts.forEach(product => {
    productMap[String(product.Product_ID)] = product;
  });

  const categoryMap = {};

    allCategories.forEach(category => {
      categoryMap[String(category.Category_ID)] =
        String(category.Category_Name || "Uncategorized");
  });

  const userNameMap = {};
  allUsers.forEach(record => {
    userNameMap[String(record.User_ID)] =
      String(record.Full_Name || "Unknown User");
  });

  const customerNameMap = {};

    allCustomers.forEach(customer => {
      customerNameMap[String(customer.Customer_ID).trim()] =
        String(customer.Customer_Name || "Unknown Customer").trim();
    });

  const completedStatus = String(
    TRANSACTION_STATUS.COMPLETED
  ).toLowerCase();

  const cancelledStatus = String(
    TRANSACTION_STATUS.CANCELLED
  ).toLowerCase();

  // Apply branch, user and date restrictions.
  const filteredSales = allSales.filter(sale => {
    const saleBranchId = String(sale.Branch_ID || "");
    const saleUserId = String(sale.User_ID || "");

    if (!accessibleBranchIds.has(saleBranchId)) {
      return false;
    }

    if (isSalesRep && saleUserId !== userId) {
      return false;
    }

    const saleDateKey = reportsDateKey_(sale.Sale_Date);

    if (!saleDateKey) {
      return false;
    }

    if (dateFrom && saleDateKey < dateFrom) {
      return false;
    }

    if (dateTo && saleDateKey > dateTo) {
      return false;
    }

    return true;
  });

  const completedSales = filteredSales.filter(sale =>
    String(sale.Sale_Status || "").trim().toLowerCase() === completedStatus
  );

  const cancelledSales = filteredSales.filter(sale =>
    String(sale.Sale_Status || "").trim().toLowerCase() === cancelledStatus
  );

  // --------------------------------------------------
  // 5. SALES SUMMARY
  // --------------------------------------------------

  let totalRevenue = 0;

  completedSales.forEach(sale => {
    totalRevenue += reportsNumber_(sale.Total_Amount);
  });

  totalRevenue = reportsRound_(totalRevenue);

  const completedSalesCount = completedSales.length;

  const averageSale = completedSalesCount > 0
    ? reportsRound_(totalRevenue / completedSalesCount)
    : 0;

  const summary = {
    totalRevenue: totalRevenue,
    totalSales: filteredSales.length,
    averageSale: averageSale,
    completedSales: completedSalesCount,
    cancelledSales: cancelledSales.length
  };

  // --------------------------------------------------
  // 6. SALES TREND
  // Completed transactions only.
  // --------------------------------------------------

  const trendMap = {};

  completedSales.forEach(sale => {
    const dateKey = reportsDateKey_(sale.Sale_Date);

    if (!dateKey) return;

    if (!trendMap[dateKey]) {
      trendMap[dateKey] = {
        date: dateKey,
        label: reportsDateLabel_(dateKey),
        revenue: 0,
        salesCount: 0
      };
    }

    trendMap[dateKey].revenue += reportsNumber_(sale.Total_Amount);
    trendMap[dateKey].salesCount += 1;
  });

  const salesTrend = Object.keys(trendMap)
    .sort()
    .map(dateKey => ({
      date: trendMap[dateKey].date,
      label: trendMap[dateKey].label,
      revenue: reportsRound_(trendMap[dateKey].revenue),
      salesCount: trendMap[dateKey].salesCount
    }));





  // --------------------------------------------------
  // 6B. MONTHLY REVENUE
  // Completed transactions only.
  // --------------------------------------------------

  const monthlyRevenueMap = {};

  completedSales.forEach(sale => {
    const dateKey = reportsDateKey_(sale.Sale_Date);

    if (!dateKey) return;

    const monthKey = dateKey.substring(0, 7);

    if (!monthlyRevenueMap[monthKey]) {
      monthlyRevenueMap[monthKey] = {
        month: monthKey,
        label: reportsMonthLabel_(monthKey),
        revenue: 0,
        salesCount: 0
      };
    }

    monthlyRevenueMap[monthKey].revenue +=
      reportsNumber_(sale.Total_Amount);

    monthlyRevenueMap[monthKey].salesCount += 1;
  });

  const monthlyRevenue = Object.keys(monthlyRevenueMap)
    .sort()
    .map(monthKey => ({
      month: monthlyRevenueMap[monthKey].month,
      label: monthlyRevenueMap[monthKey].label,
      revenue: reportsRound_(
        monthlyRevenueMap[monthKey].revenue
      ),
      salesCount: monthlyRevenueMap[monthKey].salesCount
    }));


  // --------------------------------------------------
  // 7. PAYMENT BREAKDOWN
  // Completed transactions only.
  // --------------------------------------------------

  const paymentMap = {};

  completedSales.forEach(sale => {
    let method = String(sale.Payment_Method || "").trim();

    if (!method) {
      method = "Not specified";
    }

    if (!paymentMap[method]) {
      paymentMap[method] = {
        paymentMethod: method,
        revenue: 0,
        salesCount: 0
      };
    }

    paymentMap[method].revenue += reportsNumber_(sale.Total_Amount);
    paymentMap[method].salesCount += 1;
  });

  const paymentBreakdown = Object.keys(paymentMap)
    .sort()
    .map(method => ({
      paymentMethod: method,
      revenue: reportsRound_(paymentMap[method].revenue),
      salesCount: paymentMap[method].salesCount
    }));

  // --------------------------------------------------
  // 8. TOP-SELLING PRODUCTS
  // Completed sales only.
  // --------------------------------------------------

  const completedSaleIds = new Set(
    completedSales.map(sale => String(sale.Sale_ID))
  );

  const topProductMap = {};

  allSalesDetails.forEach(detail => {
    const saleId = String(detail.Sale_ID || "");

    if (!completedSaleIds.has(saleId)) {
      return;
    }

    const productId = String(detail.Product_ID || "");
    const product = productMap[productId];

    if (!product) {
      return;
    }

    if (!topProductMap[productId]) {
      const categoryId = String(product.Category_ID || "");

      topProductMap[productId] = {
        productId: productId,
        productName: String(product.Product_Name || "Unknown Product"),
        categoryName: categoryMap[categoryId] || "Uncategorized",
        sku: String(product.SKU || ""),
        quantitySold: 0,
        revenue: 0
      };
    }

    topProductMap[productId].quantitySold +=
      reportsNumber_(detail.Quantity);

    topProductMap[productId].revenue +=
      reportsNumber_(detail.Line_Total);
  });

  const topProducts = Object.keys(topProductMap)
  .map(productId => ({
    productId: topProductMap[productId].productId,
    productName: topProductMap[productId].productName,
    categoryName: topProductMap[productId].categoryName,
    sku: topProductMap[productId].sku,
    quantitySold: reportsRound_(
      topProductMap[productId].quantitySold
    ),
    revenue: reportsRound_(
      topProductMap[productId].revenue
    )
  }))
  .sort((a, b) => {
    if (b.revenue !== a.revenue) {
      return b.revenue - a.revenue;
    }

    return b.quantitySold - a.quantitySold;
  })
  .slice(0, 10);



   
  // --------------------------------------------------
  // 8B. SALES REPRESENTATIVE PERFORMANCE
  // Completed transactions only.
  // Revenue comes from Sales.Total_Amount.
  // Quantity comes from Sales_Details.Quantity.
  // --------------------------------------------------

  const salesRepPerformanceMap = {};

  // First, calculate revenue and sales count per representative.
  completedSales.forEach(sale => {
    const salesRepId = String(sale.User_ID || "");

    if (!salesRepId) return;

    if (!salesRepPerformanceMap[salesRepId]) {
      salesRepPerformanceMap[salesRepId] = {
        userId: salesRepId,
        salesRepName: userNameMap[salesRepId] || "Unknown User",
        revenue: 0,
        quantitySold: 0,
        salesCount: 0
      };
    }

    salesRepPerformanceMap[salesRepId].revenue +=
      reportsNumber_(sale.Total_Amount);

    salesRepPerformanceMap[salesRepId].salesCount += 1;
  });

  // Build a lookup of completed sale IDs and their representatives.
  const completedSaleRepMap = {};

  completedSales.forEach(sale => {
    completedSaleRepMap[String(sale.Sale_ID)] =
      String(sale.User_ID || "");
  });

  // Calculate quantities from the corresponding sale details.
  allSalesDetails.forEach(detail => {
    const saleId = String(detail.Sale_ID || "");
    const salesRepId = completedSaleRepMap[saleId];

    if (!salesRepId) return;

    if (!salesRepPerformanceMap[salesRepId]) return;

    salesRepPerformanceMap[salesRepId].quantitySold +=
      reportsNumber_(detail.Quantity);
  });

  const salesRepPerformance = Object.keys(salesRepPerformanceMap)
    .map(userId => ({
      userId: salesRepPerformanceMap[userId].userId,
      salesRepName: salesRepPerformanceMap[userId].salesRepName,
      revenue: reportsRound_(
        salesRepPerformanceMap[userId].revenue
      ),
      quantitySold: reportsRound_(
        salesRepPerformanceMap[userId].quantitySold
      ),
      salesCount: salesRepPerformanceMap[userId].salesCount
    }))
    .sort((a, b) => {
      if (b.revenue !== a.revenue) {
        return b.revenue - a.revenue;
      }

      return b.quantitySold - a.quantitySold;
    });




  // --------------------------------------------------
  // 9. BRANCH PERFORMANCE
  // Completed sales determine revenue and sales count.
  // Total transactions includes all statuses.
  // --------------------------------------------------

  const branchPerformanceMap = {};

  accessibleBranches.forEach(branch => {
    const branchId = String(branch.Branch_ID);

    branchPerformanceMap[branchId] = {
      branchId: branchId,
      branchName: String(branch.Branch_Name || "Unknown Branch"),
      revenue: 0,
      salesCount: 0,
      totalTransactions: 0
    };
  });

  filteredSales.forEach(sale => {
    const branchId = String(sale.Branch_ID || "");

    if (!branchPerformanceMap[branchId]) {
      return;
    }

    branchPerformanceMap[branchId].totalTransactions += 1;

    if (
      String(sale.Sale_Status || "").trim().toLowerCase() === completedStatus
    ) {
      branchPerformanceMap[branchId].revenue +=
        reportsNumber_(sale.Total_Amount);

      branchPerformanceMap[branchId].salesCount += 1;
    }
  });

  const branchPerformance = Object.keys(branchPerformanceMap)
    .map(branchId => ({
      branchId: branchPerformanceMap[branchId].branchId,
      branchName: branchPerformanceMap[branchId].branchName,
      revenue: reportsRound_(branchPerformanceMap[branchId].revenue),
      salesCount: branchPerformanceMap[branchId].salesCount,
      totalTransactions: branchPerformanceMap[branchId].totalTransactions
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // --------------------------------------------------
  // 10. INVENTORY SUMMARY
  //
  // Inventory summary follows Inventory.gs:
  // Opening Stock + Completed Purchases - Completed Sales
  //
  // It uses assigned products and accessible branches.
  // It is not affected by the Reports date filters.
  // Inventory value uses Cost_Price.
  // --------------------------------------------------

  
const inventorySummary = reportsCalculateInventorySummary_(
  accessibleBranchIds,
  allProducts,
  allSales,
  allSalesDetails
);


  // --------------------------------------------------
  // 11. SALES RECORDS FOR THE REPORT TABLE
  // --------------------------------------------------

  const salesRecords = filteredSales
  .map(sale => {
    const saleBranchId = String(sale.Branch_ID || "");
    const saleUserId = String(sale.User_ID || "");
    const saleCustomerId = String(sale.Customer_ID || "").trim();
    const saleDate = reportsDateKey_(sale.Sale_Date);

    return {
      saleId: String(sale.Sale_ID || ""),
      saleDate: saleDate,
      branchName: branchNameMap[saleBranchId] || "Unknown Branch",

      customerName: saleCustomerId
        ? (customerNameMap[saleCustomerId] || "Unknown Customer")
        : "Walk-in Customer",

      salesRepName: userNameMap[saleUserId] || "Unknown User",
      paymentMethod: String(sale.Payment_Method || "Not specified"),
      totalAmount: reportsRound_(
        reportsNumber_(sale.Total_Amount)
      ),
      status: String(sale.Sale_Status || "")
    };
  })


    .sort((a, b) => {
      if (a.saleDate === b.saleDate) {
        return b.saleId.localeCompare(a.saleId);
      }

      return b.saleDate.localeCompare(a.saleDate);
    });

  // --------------------------------------------------
  // 12. RETURN REPORT DATA
  // --------------------------------------------------

  return {
    success: true,

    user: {
      userId: userId,
      fullName: String(user.fullName || ""),
      role: role,
      branchId: assignedBranchId
    },

    filters: {
      dateFrom: dateFrom,
      dateTo: dateTo,
      branchId: selectedBranchId
    },

    filterOptions: {
      branches: isOwner
        ? activeBranches.map(branch => ({
            id: String(branch.Branch_ID),
            name: String(branch.Branch_Name || "")
          }))
        : []
    },

    summary: summary,

    salesTrend: salesTrend,

    monthlyRevenue: monthlyRevenue,

    paymentBreakdown: paymentBreakdown,

    topProducts: topProducts,

    salesRepPerformance: salesRepPerformance,

    branchPerformance: branchPerformance,

    inventorySummary: inventorySummary,

    salesRecords: salesRecords
  };
}



/**
 * CALCULATE INVENTORY SUMMARY
 *
 * Uses the same stock calculation rules as Inventory.gs.
 *
 * Total Products counts active branch-product assignments.
 * A product assigned to three branches counts three times.
 *
 * Stock calculation:
 * Opening Stock + Completed Purchases - Completed Sales
 *
 * Inventory value uses the branch-specific Cost_Price.
 * Low stock uses the branch-specific Reorder_Level.
 */


/**
 * CALCULATE INVENTORY SUMMARY
 *
 * Uses the same stock calculation rules as Inventory.gs.
 *
 * Total Products counts active branch-product assignments.
 * A product assigned to three branches counts three times.
 *
 * Stock calculation:
 * Opening Stock + Completed Purchases - Completed Sales
 *
 * Inventory value uses the branch-specific Cost_Price.
 * Low stock uses the branch-specific Reorder_Level.
 *
 * Transaction records are always read fresh.
 * Existing sales data is reused when supplied by Reports.
 */

function reportsCalculateInventorySummary_(
  accessibleBranchIds,
  allProducts,
  allSales,
  allSalesDetails
) {

  // Opening stock must always be fresh.
  const openingStock = getAllRecords_(
    SHEET_NAMES.OPENING_STOCK
  );

  // Purchase transactions must always be fresh.
  const purchases = getAllRecords_(
    SHEET_NAMES.PURCHASES
  );

  const purchaseDetails = getAllRecords_(
    SHEET_NAMES.PURCHASE_DETAILS
  );

  // Reuse sales records already loaded by Reports.
  // The fallback keeps this helper compatible with
  // calls that do not supply those records.
  const sales = Array.isArray(allSales)
    ? allSales
    : getAllRecords_(SHEET_NAMES.SALES);

  const salesDetails = Array.isArray(allSalesDetails)
    ? allSalesDetails
    : getAllRecords_(SHEET_NAMES.SALES_DETAILS);

  // Reuse the shared branch-product assignments cache.
  const branchProducts = getOrSetCachedData_(
    "products_branch_assignments",
    function() {
      return getAllRecords_(SHEET_NAMES.BRANCH_PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );


  /* -----------------------------------------
     PRODUCT ASSIGNMENTS
  ----------------------------------------- */

  const assignmentMap = {};

  branchProducts.forEach(function(record) {

    const branchId = String(record.Branch_ID || "");
    const productId = String(record.Product_ID || "");
    const status = String(record.Status || "").trim().toLowerCase();

    if (!accessibleBranchIds.has(branchId)) return;

    if (status !== "active") return;

    const key = branchId + "|" + productId;

    assignmentMap[key] = {

      branchId: branchId,

      productId: productId,

      costPrice: reportsNumber_(record.Cost_Price),

      sellingPrice: reportsNumber_(record.Selling_Price),

      reorderLevel: reportsNumber_(record.Reorder_Level)

    };

  });


  // Each record represents one active branch-product assignment.
  const assignmentRecords = Object.keys(assignmentMap).map(function(key) {

    return assignmentMap[key];

  });


  /* -----------------------------------------
     STOCK CALCULATION
  ----------------------------------------- */

  const stockMap = {};

  function addStock(branchId, productId, quantity) {

    const key = String(branchId) + "|" + String(productId);

    if (!stockMap[key]) {

      stockMap[key] = 0;

    }

    stockMap[key] += reportsNumber_(quantity);

  }


  // 1. Opening stock

  openingStock.forEach(function(record) {

    const branchId = String(record.Branch_ID || "");

    if (!accessibleBranchIds.has(branchId)) return;

    addStock(
      branchId,
      record.Product_ID,
      record.Quantity
    );

  });


  // 2. Completed purchases increase stock

  const purchaseMap = {};

  purchases.forEach(function(purchase) {

    purchaseMap[String(purchase.Purchase_ID)] = {

      branchId: String(purchase.Branch_ID || ""),

      status: String(purchase.Purchase_Status || "").trim().toLowerCase()

    };

  });


  purchaseDetails.forEach(function(detail) {

    const purchase = purchaseMap[String(detail.Purchase_ID)];

    if (!purchase) return;

    if (purchase.status !== "completed") return;

    if (!accessibleBranchIds.has(purchase.branchId)) return;

    addStock(
      purchase.branchId,
      detail.Product_ID,
      detail.Quantity
    );

  });


  // 3. Completed sales decrease stock

  const saleMap = {};

  sales.forEach(function(sale) {

    saleMap[String(sale.Sale_ID)] = {

      branchId: String(sale.Branch_ID || ""),

      status: String(sale.Sale_Status || "").trim().toLowerCase()

    };

  });


  salesDetails.forEach(function(detail) {

    const sale = saleMap[String(detail.Sale_ID)];

    if (!sale) return;

    if (sale.status !== "completed") return;

    if (!accessibleBranchIds.has(sale.branchId)) return;

    addStock(
      sale.branchId,
      detail.Product_ID,
      -reportsNumber_(detail.Quantity)
    );

  });


  /* -----------------------------------------
     INVENTORY SUMMARY
  ----------------------------------------- */

  const summary = {

    totalProducts: assignmentRecords.length,

    totalStock: 0,

    inventoryValue: 0,

    lowStock: 0,

    outOfStock: 0

  };


  // Calculate inventory separately for every active assignment.

  assignmentRecords.forEach(function(assignment) {

    const key = assignment.branchId + "|" + assignment.productId;

    const quantity = reportsNumber_(stockMap[key] || 0);

    const value = quantity * assignment.costPrice;


    summary.totalStock += quantity;

    summary.inventoryValue += value;


    // Positive quantity at or below the branch reorder level.

    if (
      quantity > 0 &&
      quantity <= assignment.reorderLevel
    ) {

      summary.lowStock++;

    }


    // Zero or negative quantity is out of stock.

    if (quantity <= 0) {

      summary.outOfStock++;

    }

  });


  summary.totalStock = reportsRound_(summary.totalStock);

  summary.inventoryValue = reportsRound_(summary.inventoryValue);


  return summary;

}




/**
 * CONVERT A SHEET DATE INTO YYYY-MM-DD.
 */
function reportsDateKey_(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(
      value,
      APP_CONFIG.timezone,
      "yyyy-MM-dd"
    );
  }

  const textValue = String(value).trim();

  // Already in YYYY-MM-DD format, or an ISO date-time.
  const isoMatch = textValue.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);

    if (reportsIsValidDateParts_(year, month, day)) {
      return isoMatch[1] + "-" + isoMatch[2] + "-" + isoMatch[3];
    }
  }

  // Handle other date strings if they can be parsed reliably.
  const parsed = new Date(textValue);

  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(
      parsed,
      APP_CONFIG.timezone,
      "yyyy-MM-dd"
    );
  }

  return "";
}


/**
 * FORMAT YYYY-MM-DD FOR DISPLAY.
 */
function reportsDateLabel_(dateKey) {
  const parts = String(dateKey).split("-");

  if (parts.length !== 3) {
    return String(dateKey);
  }

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  const monthIndex = Number(parts[1]) - 1;

  if (monthIndex < 0 || monthIndex > 11) {
    return String(dateKey);
  }

  return Number(parts[2]) + " " + months[monthIndex] + " " + parts[0];
}



/**
 * FORMAT YYYY-MM FOR MONTHLY REPORT DISPLAY.
 */
function reportsMonthLabel_(monthKey) {
  const parts = String(monthKey).split("-");

  if (parts.length !== 2) {
    return String(monthKey);
  }

  const months = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
  ];

  const monthIndex = Number(parts[1]) - 1;

  if (monthIndex < 0 || monthIndex > 11) {
    return String(monthKey);
  }

  return months[monthIndex] + " " + parts[0];
}


/**
 * CHECK YYYY-MM-DD FORMAT AND DATE VALIDITY.
 */
function reportsIsValidDateKey_(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return false;
  }

  return reportsIsValidDateParts_(
    Number(match[1]),
    Number(match[2]),
    Number(match[3])
  );
}


/**
 * VALIDATE YEAR, MONTH AND DAY.
 */
function reportsIsValidDateParts_(year, month, day) {
  if (
    year < 1900 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}


/**
 * CONVERT VALUES TO NUMBERS SAFELY.
 */
function reportsNumber_(value) {
  if (typeof value === "number") {
    return isFinite(value) ? value : 0;
  }

  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const cleaned = String(value)
    .replace(/₦/g, "")
    .replace(/,/g, "")
    .replace(/\s/g, "")
    .trim();

  const number = Number(cleaned);

  return isFinite(number) ? number : 0;
}


/**
 * ROUND TO TWO DECIMAL PLACES.
 */
function reportsRound_(value) {
  return Math.round((reportsNumber_(value) + Number.EPSILON) * 100) / 100;
}
