
/**
 * STOCKPILOT — Dashboard Analytics Backend
 *
 * Optimized filter-aware dashboard endpoint.
 *
 * Access:
 * Business Owner: all active branches or one selected branch.
 * Branch Manager: assigned branch only.
 * Sales Rep: own sales and assigned-branch inventory only.
 *
 * Reference data is cached briefly.
 * Transaction and stock data are always read fresh.
 */


/* =========================================
   1. DASHBOARD ANALYTICS
========================================= */

function getDashboardAnalytics(sessionToken, filters) {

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
    throw new Error("You do not have permission to access the dashboard.");
  }

  if (!isOwner && !assignedBranchId) {
    throw new Error("Your account does not have an assigned branch.");
  }

  filters = filters || {};


  /* =========================================
     2. LOAD DATA
  ========================================= */

  // Reference data: short-lived cache.
  const branches = getOrSetCachedData_(
    "dashboard_branches",
    () => getAllRecords_(SHEET_NAMES.BRANCHES),
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const products = getOrSetCachedData_(
    "dashboard_products",
    () => getAllRecords_(SHEET_NAMES.PRODUCTS),
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const suppliers = getOrSetCachedData_(
    "dashboard_suppliers",
    () => getAllRecords_(SHEET_NAMES.SUPPLIERS),
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const categories = getOrSetCachedData_(
    "dashboard_categories",
    () => getAllRecords_(SHEET_NAMES.CATEGORIES),
    CACHE_CONFIG.REFERENCE_DURATION
  );

  // Frequently changing business data: always fresh.
  const sales = getAllRecords_(SHEET_NAMES.SALES);
  const salesDetails = getAllRecords_(SHEET_NAMES.SALES_DETAILS);

  const purchases = getAllRecords_(SHEET_NAMES.PURCHASES);
  const purchaseDetails = getAllRecords_(SHEET_NAMES.PURCHASE_DETAILS);

  const openingStock = getAllRecords_(SHEET_NAMES.OPENING_STOCK);


  /* =========================================
     3. PREPARE REFERENCE MAPS
  ========================================= */

  const activeBranches = branches.filter(
    b => String(b.Status) === "Active"
  );

  const activeProducts = products.filter(
    p => String(p.Status) === "Active"
  );

  const productById = {};
  products.forEach(p => {
    productById[String(p.Product_ID)] = p;
  });

  const categoryById = {};
  categories.forEach(c => {
    categoryById[String(c.Category_ID)] = c;
  });

  const branchById = {};
  branches.forEach(b => {
    branchById[String(b.Branch_ID)] = b;
  });

  const supplierById = {};
  suppliers.forEach(s => {
    supplierById[String(s.Supplier_ID)] = s;
  });


  /* =========================================
     4. VALIDATE FILTERS
  ========================================= */

  const branchFilter = isOwner
    ? String(filters.branchId || "ALL")
    : assignedBranchId;

  if (
    isOwner &&
    branchFilter !== "ALL" &&
    !activeBranches.some(
      b => String(b.Branch_ID) === branchFilter
    )
  ) {
    throw new Error("The selected branch is not available.");
  }

  const categoryFilter = String(filters.categoryId || "ALL");

  if (
    categoryFilter !== "ALL" &&
    !categories.some(
      c => String(c.Category_ID) === categoryFilter
    )
  ) {
    throw new Error("The selected category is not available.");
  }

  const fromDate = dashboardParseDate_(filters.dateFrom);
  const toDate = dashboardParseDate_(filters.dateTo);

  if (
    fromDate &&
    toDate &&
    fromDate.getTime() > toDate.getTime()
  ) {
    throw new Error("The start date cannot be later than the end date.");
  }

  const branchAllowed = id =>
    branchFilter === "ALL" ||
    String(id) === branchFilter;

  const dateAllowed = value => {

    const d = dashboardParseDate_(value);

    if (!d) {
      return !fromDate && !toDate;
    }

    if (fromDate && d.getTime() < fromDate.getTime()) {
      return false;
    }

    if (toDate && d.getTime() > toDate.getTime()) {
      return false;
    }

    return true;
  };


  /* =========================================
     5. INDEX SALES DETAILS
  ========================================= */

  const detailBySale = {};

  salesDetails.forEach(d => {

    const saleId = String(d.Sale_ID);

    if (!detailBySale[saleId]) {
      detailBySale[saleId] = [];
    }

    detailBySale[saleId].push(d);

  });


  /* =========================================
     6. FILTER COMPLETED SALES
  ========================================= */

  const completedSales = sales.filter(s =>
    String(s.Sale_Status) === TRANSACTION_STATUS.COMPLETED &&
    branchAllowed(s.Branch_ID) &&
    dateAllowed(s.Sale_Date) &&
    (!isSalesRep || String(s.User_ID) === userId)
  );

  // Category selection restricts a transaction to sales
  // containing at least one product in that category.

  const selectedSales = completedSales.filter(s => {

    if (categoryFilter === "ALL") {
      return true;
    }

    const details = detailBySale[String(s.Sale_ID)] || [];

    return details.some(d => {

      const product = productById[String(d.Product_ID)];

      return product &&
        String(product.Category_ID) === categoryFilter;

    });

  });

  const selectedSaleIds = new Set(
    selectedSales.map(s => String(s.Sale_ID))
  );


  /* =========================================
     7. FILTER SELECTED SALES DETAILS
  ========================================= */

  const selectedSalesDetails = [];

  const selectedDetailsBySale = {};
  const selectedRevenueBySale = {};

  salesDetails.forEach(d => {

    const saleId = String(d.Sale_ID);

    if (!selectedSaleIds.has(saleId)) {
      return;
    }

    if (categoryFilter !== "ALL") {

      const product = productById[String(d.Product_ID)];

      if (
        !product ||
        String(product.Category_ID) !== categoryFilter
      ) {
        return;
      }

    }

    selectedSalesDetails.push(d);

    if (!selectedDetailsBySale[saleId]) {
      selectedDetailsBySale[saleId] = [];
      selectedRevenueBySale[saleId] = 0;
    }

    selectedDetailsBySale[saleId].push(d);

    selectedRevenueBySale[saleId] +=
      dashboardNumber_(d.Line_Total);

  });


  /* =========================================
     8. MAIN SALES KPIs
  ========================================= */

  const totalRevenue = categoryFilter === "ALL"

    ? selectedSales.reduce(
        (sum, s) => sum + dashboardNumber_(s.Total_Amount),
        0
      )

    : selectedSalesDetails.reduce(
        (sum, d) => sum + dashboardNumber_(d.Line_Total),
        0
      );

  const totalTransactions = selectedSales.length;

  const averageTransactionValue = totalTransactions
    ? totalRevenue / totalTransactions
    : 0;


  /* =========================================
     9. MONTHLY SALES TREND
  ========================================= */

  const monthly = {};

  selectedSales.forEach(s => {

    const month = dashboardMonth_(s.Sale_Date);

    if (!month) {
      return;
    }

    if (!monthly[month]) {

      monthly[month] = {
        month: month,
        revenue: 0,
        transactions: 0
      };

    }

    monthly[month].transactions++;

    if (categoryFilter === "ALL") {

      monthly[month].revenue +=
        dashboardNumber_(s.Total_Amount);

    }

  });

  if (categoryFilter !== "ALL") {

    Object.keys(selectedRevenueBySale).forEach(saleId => {

      const sale = selectedSales.find(
        s => String(s.Sale_ID) === saleId
      );

      if (!sale) {
        return;
      }

      const month = dashboardMonth_(sale.Sale_Date);

      if (month && monthly[month]) {
        monthly[month].revenue +=
          selectedRevenueBySale[saleId];
      }

    });

  }

  const monthlyTrend = Object.values(monthly).sort(
    (a, b) => a.month.localeCompare(b.month)
  );


  /* =========================================
     10. PAYMENT DISTRIBUTION
  ========================================= */

  const paymentMap = {};

  selectedSales.forEach(s => {

    const saleId = String(s.Sale_ID);
    const method = String(s.Payment_Method || "Not specified");

    if (!paymentMap[method]) {

      paymentMap[method] = {
        method: method,
        transactions: 0,
        revenue: 0
      };

    }

    paymentMap[method].transactions++;

    paymentMap[method].revenue += categoryFilter === "ALL"

      ? dashboardNumber_(s.Total_Amount)

      : (selectedRevenueBySale[saleId] || 0);

  });


  /* =========================================
     11. TOP PRODUCTS
  ========================================= */

  const productMap = {};

  selectedSalesDetails.forEach(d => {

    const id = String(d.Product_ID);
    const product = productById[id];

    if (!product) {
      return;
    }

    if (!productMap[id]) {

      productMap[id] = {
        productId: id,
        productName: product.Product_Name,
        quantitySold: 0,
        revenue: 0
      };

    }

    productMap[id].quantitySold +=
      dashboardNumber_(d.Quantity);

    productMap[id].revenue +=
      dashboardNumber_(d.Line_Total);

  });

  const topProducts = Object.values(productMap)
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, 10);


  /* =========================================
     12. CATEGORY PERFORMANCE
  ========================================= */

  const categoryPerformanceMap = {};

  selectedSalesDetails.forEach(d => {

    const product = productById[String(d.Product_ID)];

    if (!product) {
      return;
    }

    const id = String(product.Category_ID);

    if (!categoryPerformanceMap[id]) {

      categoryPerformanceMap[id] = {
        categoryId: id,
        categoryName: categoryById[id]
          ? categoryById[id].Category_Name
          : id,
        revenue: 0,
        quantitySold: 0
      };

    }

    categoryPerformanceMap[id].revenue +=
      dashboardNumber_(d.Line_Total);

    categoryPerformanceMap[id].quantitySold +=
      dashboardNumber_(d.Quantity);

  });

  const categoryPerformance = Object.values(
    categoryPerformanceMap
  ).sort((a, b) => b.revenue - a.revenue);


  /* =========================================
     13. BRANCH COMPARISON
  ========================================= */

  let branchComparison = [];

  if (isOwner) {

    // Build sales indexes by branch once.

    const branchSalesMap = {};

    selectedSales.forEach(s => {

      const branchId = String(s.Branch_ID);

      if (!branchSalesMap[branchId]) {
        branchSalesMap[branchId] = {
          sales: [],
          revenue: 0
        };
      }

      branchSalesMap[branchId].sales.push(s);

      branchSalesMap[branchId].revenue +=
        categoryFilter === "ALL"
          ? dashboardNumber_(s.Total_Amount)
          : (selectedRevenueBySale[String(s.Sale_ID)] || 0);

    });

    branchComparison = activeBranches
      .filter(b => branchAllowed(b.Branch_ID))
      .map(b => {

        const branchId = String(b.Branch_ID);

        const branchData = branchSalesMap[branchId] || {
          sales: [],
          revenue: 0
        };

        const transactions = branchData.sales.length;
        const revenue = branchData.revenue;

        return {
          branchId: b.Branch_ID,
          branchName: b.Branch_Name,
          revenue: revenue,
          transactions: transactions,
          averageTransactionValue: transactions
            ? revenue / transactions
            : 0
        };

      });

  }


  /* =========================================
     14. PURCHASE AND SUPPLIER COMPARISON
  ========================================= */

  const completedPurchases = purchases.filter(p =>
    String(p.Purchase_Status) === TRANSACTION_STATUS.COMPLETED &&
    branchAllowed(p.Branch_ID) &&
    dateAllowed(p.Purchase_Date)
  );

  const completedPurchaseById = {};

  completedPurchases.forEach(p => {
    completedPurchaseById[String(p.Purchase_ID)] = p;
  });

  const supplierMap = {};
  const purchasesWithMatchingDetails = new Set();

  purchaseDetails.forEach(d => {

    const purchaseId = String(d.Purchase_ID);
    const purchase = completedPurchaseById[purchaseId];

    if (!purchase) {
      return;
    }

    const product = productById[String(d.Product_ID)];

    if (!product) {
      return;
    }

    if (
      categoryFilter !== "ALL" &&
      String(product.Category_ID) !== categoryFilter
    ) {
      return;
    }

    const supplierId = String(
      purchase.Supplier_ID || "UNASSIGNED"
    );

    if (!supplierMap[supplierId]) {

      supplierMap[supplierId] = {
        supplierId: supplierId,
        supplierName: supplierById[supplierId]
          ? supplierById[supplierId].Supplier_Name
          : "Unassigned",
        purchaseValue: 0,
        purchaseCount: 0
      };

    }

    supplierMap[supplierId].purchaseValue +=
      dashboardNumber_(d.Line_Total);

    purchasesWithMatchingDetails.add(purchaseId);

  });

  purchasesWithMatchingDetails.forEach(purchaseId => {

    const purchase = completedPurchaseById[purchaseId];

    if (!purchase) {
      return;
    }

    const supplierId = String(
      purchase.Supplier_ID || "UNASSIGNED"
    );

    if (supplierMap[supplierId]) {
      supplierMap[supplierId].purchaseCount++;
    }

  });

  const supplierComparison = Object.values(supplierMap)
    .sort((a, b) => b.purchaseValue - a.purchaseValue);


  /* =========================================
     15. CURRENT INVENTORY SNAPSHOT
  ========================================= */

  // Inventory is a current snapshot.
  // Date filters do not apply to inventory.

  const permittedBranchIds = isOwner

    ? activeBranches
        .filter(b => branchAllowed(b.Branch_ID))
        .map(b => String(b.Branch_ID))

    : [assignedBranchId];

  const permittedBranchSet = new Set(permittedBranchIds);

  const saleBranch = {};
  const purchaseBranch = {};

  sales.forEach(s => {

    if (
      String(s.Sale_Status) === TRANSACTION_STATUS.COMPLETED &&
      permittedBranchSet.has(String(s.Branch_ID))
    ) {

      saleBranch[String(s.Sale_ID)] =
        String(s.Branch_ID);

    }

  });

  purchases.forEach(p => {

    if (
      String(p.Purchase_Status) === TRANSACTION_STATUS.COMPLETED &&
      permittedBranchSet.has(String(p.Branch_ID))
    ) {

      purchaseBranch[String(p.Purchase_ID)] =
        String(p.Branch_ID);

    }

  });

  const stock = {};

  const addStock = (branchId, productId, quantity) => {

    const key = String(branchId) + "|" + String(productId);

    if (!stock[key]) {

      stock[key] = {
        branchId: String(branchId),
        productId: String(productId),
        quantity: 0
      };

    }

    stock[key].quantity += dashboardNumber_(quantity);

  };

  openingStock.forEach(o => {

    if (permittedBranchSet.has(String(o.Branch_ID))) {
      addStock(o.Branch_ID, o.Product_ID, o.Quantity);
    }

  });

  purchaseDetails.forEach(d => {

    const purchaseId = String(d.Purchase_ID);
    const branchId = purchaseBranch[purchaseId];

    if (branchId) {
      addStock(branchId, d.Product_ID, d.Quantity);
    }

  });

  salesDetails.forEach(d => {

    const saleId = String(d.Sale_ID);
    const branchId = saleBranch[saleId];

    if (branchId) {
      addStock(
        branchId,
        d.Product_ID,
        -dashboardNumber_(d.Quantity)
      );
    }

  });


  /* =========================================
     16. INVENTORY KPIs
  ========================================= */

  let lowStockProducts = 0;
  let totalStockUnits = 0;
  let inventoryValue = 0;

  const inventoryByBranchMap = {};

  Object.values(stock).forEach(item => {

    const product = productById[item.productId];

    if (
      !product ||
      String(product.Status) !== "Active"
    ) {
      return;
    }

    if (
      categoryFilter !== "ALL" &&
      String(product.Category_ID) !== categoryFilter
    ) {
      return;
    }

    const cost = dashboardNumber_(product.Cost_Price);

    totalStockUnits += item.quantity;
    inventoryValue += item.quantity * cost;

    if (
      item.quantity <=
      dashboardNumber_(product.Reorder_Level)
    ) {
      lowStockProducts++;
    }

    if (!inventoryByBranchMap[item.branchId]) {

      const branch = branchById[item.branchId];

      inventoryByBranchMap[item.branchId] = {
        branchId: item.branchId,
        branchName: branch
          ? branch.Branch_Name
          : item.branchId,
        stockUnits: 0,
        inventoryValue: 0
      };

    }

    inventoryByBranchMap[item.branchId].stockUnits +=
      item.quantity;

    inventoryByBranchMap[item.branchId].inventoryValue +=
      item.quantity * cost;

  });


  /* =========================================
     17. PRODUCT FILTER OPTIONS
  ========================================= */

  const visibleProducts = activeProducts.filter(p =>
    categoryFilter === "ALL" ||
    String(p.Category_ID) === categoryFilter
  );


  /* =========================================
     18. RETURN DASHBOARD DATA
  ========================================= */

  return {

    success: true,

    user: {
      userId: user.User_ID,
      fullName: user.Full_Name,
      role: role,
      branchId: isOwner ? null : assignedBranchId
    },

    scope: {
      type: isOwner
        ? "All branches"
        : isManager
          ? "Assigned branch"
          : "Personal sales",
      branchId: isOwner ? null : assignedBranchId
    },

    filters: {
      dateFrom: filters.dateFrom || "",
      dateTo: filters.dateTo || "",
      branchId: branchFilter,
      categoryId: categoryFilter
    },

    filterOptions: {

      branches: isOwner
        ? activeBranches.map(b => ({
            id: String(b.Branch_ID),
            name: String(b.Branch_Name)
          }))
        : [],

      categories: categories.map(c => ({
        id: String(c.Category_ID),
        name: String(c.Category_Name || c.Category_ID)
      }))

    },

    kpis: {
      totalTransactions: totalTransactions,
      totalRevenue: totalRevenue,
      averageTransactionValue: averageTransactionValue,
      totalProducts: visibleProducts.length,
      lowStockProducts: lowStockProducts,
      totalStockUnits: totalStockUnits,
      inventoryValue: inventoryValue
    },

    monthlyTrend: monthlyTrend,

    branchComparison: branchComparison,

    paymentDistribution: Object.values(paymentMap),

    topProducts: topProducts,

    inventoryByBranch: Object.values(inventoryByBranchMap),

    supplierComparison: isSalesRep
      ? []
      : supplierComparison,

    categoryPerformance: categoryPerformance

  };

}


/* =========================================
   19. NUMBER HELPER
========================================= */

function dashboardNumber_(value) {

  const n = Number(value);

  return Number.isFinite(n) ? n : 0;

}


/* =========================================
   20. DATE HELPER
========================================= */

function dashboardParseDate_(value) {

  if (!value) {
    return null;
  }

  if (
    value instanceof Date &&
    !isNaN(value.getTime())
  ) {

    return new Date(
      value.getFullYear(),
      value.getMonth(),
      value.getDate()
    );

  }

  const s = String(value).trim();

  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (m) {

    return new Date(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3])
    );

  }

  const d = new Date(s);

  return isNaN(d.getTime())
    ? null
    : new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate()
      );

}


/* =========================================
   21. MONTH HELPER
========================================= */

function dashboardMonth_(value) {

  const d = dashboardParseDate_(value);

  if (!d) {
    return null;
  }

  return Utilities.formatDate(
    d,
    APP_CONFIG.timezone,
    "yyyy-MM"
  );

}
