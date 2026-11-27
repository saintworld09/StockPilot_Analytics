
/**
 * STOCKPILOT
 * Inventory Management
 *
 * Stock calculation:
 * Opening Stock + Completed Purchases - Completed Sales
 *
 * Caching:
 * Reference data is cached for faster loading.
 * Stock and transaction records are always read fresh.
 */


/* =========================================
   INVENTORY PAGE DATA
========================================= */

function getInventoryPageData(sessionToken, filters) {

  const user = requireAuthentication_(sessionToken);

  filters = filters || {};

  const isOwner = user.role === USER_ROLES.OWNER;
  const isManager = user.role === USER_ROLES.MANAGER;
  const isSalesRep = user.role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("You do not have permission to access inventory.");
  }


  /* -----------------------------------------
     REFERENCE DATA - CACHED
  ----------------------------------------- */

  // Reuse the same reference-data caches used by Products.gs.

  const allBranches = getOrSetCachedData_(
    "products_branches",
    function () {
      return getAllRecords_(SHEET_NAMES.BRANCHES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const allProducts = getOrSetCachedData_(
    "products_catalogue",
    function () {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const allCategories = getOrSetCachedData_(
    "products_categories",
    function () {
      return getAllRecords_(SHEET_NAMES.CATEGORIES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const branchProducts = getOrSetCachedData_(
    "products_branch_assignments",
    function () {
      return getAllRecords_(SHEET_NAMES.BRANCH_PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );


  /* -----------------------------------------
     TRANSACTION DATA - ALWAYS FRESH
  ----------------------------------------- */

  // These records determine actual stock quantities.
  // Do not cache them because purchases and sales
  // can change inventory at any time.

  const openingStock = getAllRecords_(SHEET_NAMES.OPENING_STOCK);

  const purchases = getAllRecords_(SHEET_NAMES.PURCHASES);

  const purchaseDetails = getAllRecords_(SHEET_NAMES.PURCHASE_DETAILS);

  const sales = getAllRecords_(SHEET_NAMES.SALES);

  const salesDetails = getAllRecords_(SHEET_NAMES.SALES_DETAILS);


  /* -----------------------------------------
     BRANCH ACCESS
  ----------------------------------------- */

  let accessibleBranches = allBranches.filter(function (branch) {

    return String(branch.Status).toLowerCase() === "active";

  });

  if (!isOwner) {

    accessibleBranches = accessibleBranches.filter(function (branch) {

      return String(branch.Branch_ID) === String(user.branchId);

    });

  } else if (filters.branchId) {

    accessibleBranches = accessibleBranches.filter(function (branch) {

      return String(branch.Branch_ID) === String(filters.branchId);

    });

  }

  if (!accessibleBranches.length) {
    throw new Error("No active branch is available for your account.");
  }

  const accessibleBranchIds = new Set(

    accessibleBranches.map(function (branch) {

      return String(branch.Branch_ID);

    })

  );


  /* -----------------------------------------
     CATEGORY LOOKUP
  ----------------------------------------- */

  const categoryMap = {};

  allCategories.forEach(function (category) {

    categoryMap[String(category.Category_ID)] = category.Category_Name;

  });


  /* -----------------------------------------
     PURCHASE LOOKUP
  ----------------------------------------- */

  const purchaseMap = {};

  purchases.forEach(function (purchase) {

    purchaseMap[String(purchase.Purchase_ID)] = {

      branchId: String(purchase.Branch_ID),

      status: String(purchase.Purchase_Status).toLowerCase()

    };

  });


  /* -----------------------------------------
     SALES LOOKUP
  ----------------------------------------- */

  const salesMap = {};

  sales.forEach(function (sale) {

    salesMap[String(sale.Sale_ID)] = {

      branchId: String(sale.Branch_ID),

      status: String(sale.Sale_Status).toLowerCase()

    };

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

    stockMap[key] += inventoryNumber_(quantity);

  }


  // 1. Opening stock

  openingStock.forEach(function (record) {

    const branchId = String(record.Branch_ID);

    if (!accessibleBranchIds.has(branchId)) return;

    addStock(
      branchId,
      record.Product_ID,
      record.Quantity
    );

  });


  // 2. Completed purchases increase stock

  purchaseDetails.forEach(function (detail) {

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

  salesDetails.forEach(function (detail) {

    const sale = salesMap[String(detail.Sale_ID)];

    if (!sale) return;

    if (sale.status !== "completed") return;

    if (!accessibleBranchIds.has(sale.branchId)) return;

    addStock(
      sale.branchId,
      detail.Product_ID,
      -inventoryNumber_(detail.Quantity)
    );

  });


  /* -----------------------------------------
     PRODUCT ASSIGNMENTS
  ----------------------------------------- */

  const assignmentMap = {};

  branchProducts.forEach(function (record) {

    const branchId = String(record.Branch_ID);
    const productId = String(record.Product_ID);
    const status = String(record.Status || "").trim().toLowerCase();

    // Only count active assignments in accessible branches.

    if (!accessibleBranchIds.has(branchId)) return;

    if (status !== "active") return;

    const key = branchId + "|" + productId;

    assignmentMap[key] = {

      branchId: branchId,

      productId: productId,

      costPrice: inventoryNumber_(record.Cost_Price),

      sellingPrice: inventoryNumber_(record.Selling_Price),

      reorderLevel: inventoryNumber_(record.Reorder_Level)

    };

  });


  // Each record represents one active branch-product assignment.

  const assignmentRecords = Object.keys(assignmentMap).map(function (key) {

    return assignmentMap[key];

  });


  // Get unique product IDs for the product listing.

  const assignedProductIds = new Set(

    assignmentRecords.map(function (record) {

      return record.productId;

    })

  );


  // Keep only master products assigned to at least one accessible branch.

  const assignedProducts = allProducts.filter(function (product) {

    return assignedProductIds.has(String(product.Product_ID));

  });


  /* -----------------------------------------
     PRODUCT INVENTORY
  ----------------------------------------- */

  let products = assignedProducts.map(function (product) {

    const productId = String(product.Product_ID);

    let totalStock = 0;

    let inventoryValue = 0;

    const stockByBranch = [];


    accessibleBranches.forEach(function (branch) {

      const branchId = String(branch.Branch_ID);

      const key = branchId + "|" + productId;

      // Skip branches where the product is not actively assigned.

      const assignment = assignmentMap[key];

      if (!assignment) return;


      const quantity = inventoryNumber_(stockMap[key] || 0);

      const branchValue = quantity * assignment.costPrice;

      totalStock += quantity;

      inventoryValue += branchValue;


      let stockStatus = "In stock";

      if (quantity <= 0) {

        stockStatus = "Out of stock";

      } else if (quantity <= assignment.reorderLevel) {

        stockStatus = "Low stock";

      }


      stockByBranch.push({

        branchId: branchId,

        branchName: branch.Branch_Name,

        quantity: quantity,

        costPrice: assignment.costPrice,

        sellingPrice: assignment.sellingPrice,

        inventoryValue: inventoryRound_(branchValue),

        reorderLevel: assignment.reorderLevel,

        stockStatus: stockStatus

      });

    });


    // Only positive quantities at or below the reorder level
    // are classified as low stock.

    const lowStockBranches = stockByBranch.filter(function (item) {

      return item.quantity > 0 &&
        item.quantity <= item.reorderLevel;

    });


    const firstAssignment = stockByBranch.length
      ? stockByBranch[0]
      : null;


    return {

      productId: productId,

      sku: product.SKU,

      productName: product.Product_Name,

      categoryId: String(product.Category_ID),

      categoryName: categoryMap[String(product.Category_ID)] || "Uncategorized",

      unit: product.Unit,

      costPrice: firstAssignment
        ? firstAssignment.costPrice
        : inventoryNumber_(product.Cost_Price),

      sellingPrice: firstAssignment
        ? firstAssignment.sellingPrice
        : inventoryNumber_(product.Selling_Price),

      reorderLevel: firstAssignment
        ? firstAssignment.reorderLevel
        : inventoryNumber_(product.Reorder_Level),

      status: product.Status,

      totalStock: totalStock,

      inventoryValue: inventoryRound_(inventoryValue),

      stockByBranch: stockByBranch,

      lowStockBranches: lowStockBranches,

      isLowStock: lowStockBranches.length > 0

    };

  });


  /* -----------------------------------------
     PRODUCT FILTERS
  ----------------------------------------- */

  if (filters.categoryId) {

    products = products.filter(function (product) {

      return product.categoryId === String(filters.categoryId);

    });

  }


  if (filters.search) {

    const search = String(filters.search).trim().toLowerCase();

    products = products.filter(function (product) {

      return (

        String(product.productName || "").toLowerCase().includes(search) ||

        String(product.sku || "").toLowerCase().includes(search) ||

        String(product.categoryName || "").toLowerCase().includes(search)

      );

    });

  }


  if (filters.stockStatus) {

    products = products.filter(function (product) {

      if (filters.stockStatus === "Low stock") {

        return product.isLowStock;

      }


      if (filters.stockStatus === "Out of stock") {

        return product.stockByBranch.some(function (branch) {

          return branch.quantity <= 0;

        });

      }


      if (filters.stockStatus === "In stock") {

        return product.stockByBranch.some(function (branch) {

          return branch.quantity > branch.reorderLevel;

        });

      }

      return true;

    });

  }


  /* -----------------------------------------
     INVENTORY SUMMARY
  ----------------------------------------- */

  const summary = {

    // Count active branch-product assignments.
    // A product assigned to three branches counts three times.

    totalProducts: assignmentRecords.length,

    totalStockUnits: 0,

    inventoryValue: 0,

    lowStockProducts: 0,

    outOfStockProducts: 0

  };


  // Calculate summary separately for every active assignment.
  // These figures are not affected by product page filters.

  assignmentRecords.forEach(function (assignment) {

    const key = assignment.branchId + "|" + assignment.productId;

    const quantity = inventoryNumber_(stockMap[key] || 0);

    const value = quantity * assignment.costPrice;


    summary.totalStockUnits += quantity;

    summary.inventoryValue += value;


    if (quantity > 0 && quantity <= assignment.reorderLevel) {

      summary.lowStockProducts++;

    }


    if (quantity <= 0) {

      summary.outOfStockProducts++;

    }

  });


  summary.inventoryValue = inventoryRound_(summary.inventoryValue);


  /* -----------------------------------------
     RESPONSE
  ----------------------------------------- */

  return {

    success: true,

    user: {

      userId: user.userId,

      fullName: user.fullName,

      role: user.role,

      branchId: user.branchId

    },

    summary: summary,

    branches: accessibleBranches.map(function (branch) {

      return {

        id: branch.Branch_ID,

        name: branch.Branch_Name

      };

    }),

    categories: allCategories.map(function (category) {

      return {

        id: category.Category_ID,

        name: category.Category_Name

      };

    }),

    products: products

  };

}


/* =========================================
   INVENTORY NUMBER HELPERS
========================================= */

function inventoryNumber_(value) {

  if (value === null || value === undefined || value === "") {

    return 0;

  }

  if (typeof value === "number") {

    return isFinite(value) ? value : 0;

  }

  const cleaned = String(value)

    .replace(/[₦,\s]/g, "")

    .replace(/[^0-9.-]/g, "");


  const number = Number(cleaned);

  return isFinite(number) ? number : 0;

}


function inventoryRound_(value) {

  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;

}
