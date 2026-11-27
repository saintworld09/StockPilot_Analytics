
/**
 * ============================================================
 * STOCKPILOT
 * PRODUCTS MANAGEMENT MODULE
 * ============================================================
 *
 * Product information is stored in:
 *
 * Products:
 * Shared product catalogue.
 *
 * Branch_Products:
 * Branch-specific product prices, reorder levels and status.
 *
 * Product_Price_History:
 * Historical record of every branch-specific price change.
 *
 * Permissions:
 * Business Owner: Manage products across branches.
 * Branch Manager: Manage products in assigned branch only.
 * Sales Rep: View active products in assigned branch.
 */


/* ============================================================
   1. GET PRODUCTS PAGE DATA
============================================================ */

function getProductsPageData(sessionToken, filters) {

  const user = requireAuthentication_(sessionToken);

  filters = filters || {};

  const isOwner = user.role === USER_ROLES.OWNER;
  const isManager = user.role === USER_ROLES.MANAGER;
  const isSalesRep = user.role === USER_ROLES.SALES_REP;

  if (!isOwner && !isManager && !isSalesRep) {
    throw new Error("You do not have permission to access products.");
  }

  // Retrieve reusable reference data from cache.
  const branches = getOrSetCachedData_(
    "products_branches",
    function () {
      return getAllRecords_(SHEET_NAMES.BRANCHES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const products = getOrSetCachedData_(
    "products_catalogue",
    function () {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const categories = getOrSetCachedData_(
    "products_categories",
    function () {
      return getAllRecords_(SHEET_NAMES.CATEGORIES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const branchProducts = getOrSetCachedData_(
    "products_branch_assignments",
    function () {
      return getAllRecords_("Branch_Products");
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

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

  const accessibleBranchIds = accessibleBranches.map(function (branch) {
    return String(branch.Branch_ID);
  });

  let selectedBranchId = "";

  if (isOwner && filters.branchId) {

    selectedBranchId = String(filters.branchId);

    if (!accessibleBranchIds.includes(selectedBranchId)) {
      throw new Error("You cannot access the selected branch.");
    }

  } else if (!isOwner) {

    selectedBranchId = String(user.branchId);

  }

  const productMap = {};

  products.forEach(function (product) {
    productMap[String(product.Product_ID)] = product;
  });

  const categoryMap = {};

  categories.forEach(function (category) {
    categoryMap[String(category.Category_ID)] = category.Category_Name;
  });

  const branchMap = {};

  branches.forEach(function (branch) {
    branchMap[String(branch.Branch_ID)] = branch.Branch_Name;
  });

  const search = String(filters.search || "").trim().toLowerCase();
  const categoryFilter = String(filters.categoryId || "");
  const statusFilter = String(filters.status || "").toLowerCase();

  let visibleRecords = branchProducts.filter(function (record) {

    const branchId = String(record.Branch_ID);
    const productId = String(record.Product_ID);

    if (!accessibleBranchIds.includes(branchId)) {
      return false;
    }

    if (selectedBranchId && branchId !== selectedBranchId) {
      return false;
    }

    const product = productMap[productId];

    if (!product) {
      return false;
    }

    if (
      isSalesRep &&
      String(record.Status).toLowerCase() !== "active"
    ) {
      return false;
    }

    if (
      categoryFilter &&
      String(product.Category_ID) !== categoryFilter
    ) {
      return false;
    }

    if (
      statusFilter &&
      String(record.Status).toLowerCase() !== statusFilter
    ) {
      return false;
    }

    if (search) {

      const searchableText = [
        product.Product_Name,
        product.SKU,
        categoryMap[String(product.Category_ID)] || "",
        branchMap[branchId] || ""
      ].join(" ").toLowerCase();

      if (!searchableText.includes(search)) {
        return false;
      }

    }

    return true;

  });

  const productRows = visibleRecords.map(function (record) {

    const product = productMap[String(record.Product_ID)];

    return {

      branchProductId: record.Branch_Product_ID,

      productId: product.Product_ID,
      sku: product.SKU,
      productName: product.Product_Name,

      categoryId: product.Category_ID,
      categoryName: categoryMap[String(product.Category_ID)] || "Uncategorized",

      unit: product.Unit,

      branchId: record.Branch_ID,
      branchName: branchMap[String(record.Branch_ID)] || "Unknown Branch",

      costPrice: productsNumber_(record.Cost_Price),
      sellingPrice: productsNumber_(record.Selling_Price),

      reorderLevel: productsNumber_(record.Reorder_Level),

      status: record.Status

    };

  });

  const totalProducts = productRows.length;

  const activeProducts = productRows.filter(function (product) {
    return String(product.status).toLowerCase() === "active";
  }).length;

  const inactiveProducts = totalProducts - activeProducts;

  const categoryCount = new Set(
    productRows.map(function (product) {
      return product.categoryId;
    })
  ).size;

  return {

    success: true,

    user: user,

    summary: {
      totalProducts: totalProducts,
      activeProducts: activeProducts,
      inactiveProducts: inactiveProducts,
      categories: categoryCount
    },

    branches: accessibleBranches.map(function (branch) {
      return {
        branchId: branch.Branch_ID,
        branchName: branch.Branch_Name
      };
    }),

    categories: categories.filter(function (category) {
      return String(category.Status).toLowerCase() === "active";
    }).map(function (category) {
      return {
        categoryId: category.Category_ID,
        categoryName: category.Category_Name
      };
    }),

    products: productRows

  };

}


/* ============================================================
   2. GET PRODUCTS FORM DATA
============================================================ */

function getProductsFormData(sessionToken) {

  const user = requireAuthentication_(sessionToken);

  const isOwner = user.role === USER_ROLES.OWNER;
  const isManager = user.role === USER_ROLES.MANAGER;

  if (!isOwner && !isManager) {
    throw new Error("You do not have permission to manage products.");
  }

  // Use the same cached reference data as the Products page.
  const branches = getOrSetCachedData_(
    "products_branches",
    function () {
      return getAllRecords_(SHEET_NAMES.BRANCHES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const products = getOrSetCachedData_(
    "products_catalogue",
    function () {
      return getAllRecords_(SHEET_NAMES.PRODUCTS);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const categories = getOrSetCachedData_(
    "products_categories",
    function () {
      return getAllRecords_(SHEET_NAMES.CATEGORIES);
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

  const branchProducts = getOrSetCachedData_(
    "products_branch_assignments",
    function () {
      return getAllRecords_("Branch_Products");
    },
    CACHE_CONFIG.REFERENCE_DURATION
  );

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

  const assignedKeys = new Set(
    branchProducts.map(function (record) {
      return String(record.Branch_ID) + "|" + String(record.Product_ID);
    })
  );

  const availableProducts = products.filter(function (product) {

    if (String(product.Status).toLowerCase() !== "active") {
      return false;
    }

    if (isManager) {

      const key = String(user.branchId) + "|" + String(product.Product_ID);

      return !assignedKeys.has(key);

    }

    return true;

  }).map(function (product) {

    return {
      productId: product.Product_ID,
      sku: product.SKU,
      productName: product.Product_Name,
      categoryId: product.Category_ID,
      unit: product.Unit
    };

  });

  return {

    success: true,

    user: user,

    branches: accessibleBranches.map(function (branch) {
      return {
        branchId: branch.Branch_ID,
        branchName: branch.Branch_Name
      };
    }),

    categories: categories.filter(function (category) {
      return String(category.Status).toLowerCase() === "active";
    }).map(function (category) {
      return {
        categoryId: category.Category_ID,
        categoryName: category.Category_Name
      };
    }),

    existingProducts: availableProducts

  };

}


/* ============================================================
   3. CREATE PRODUCT
============================================================ */

function createProduct(sessionToken, formData) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER
  ) {
    throw new Error("You do not have permission to add products.");
  }

  if (!formData || typeof formData !== "object") {
    throw new Error("Invalid product information.");
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another product operation is running. Please try again.");
  }

  try {

    const isOwner = user.role === USER_ROLES.OWNER;

    // Always read fresh records when validating a new product.
    // Do not use cached data for product creation validation.
    const branches = getAllRecords_(SHEET_NAMES.BRANCHES);
    const categories = getAllRecords_(SHEET_NAMES.CATEGORIES);
    const products = getAllRecords_(SHEET_NAMES.PRODUCTS);
    const branchProducts = getAllRecords_("Branch_Products");

    let targetBranchIds;

    if (isOwner) {

      if (Array.isArray(formData.branchIds) && formData.branchIds.length) {

        targetBranchIds = formData.branchIds.map(String);

      } else {

        targetBranchIds = branches
          .filter(function (branch) {
            return String(branch.Status).toLowerCase() === "active";
          })
          .map(function (branch) {
            return String(branch.Branch_ID);
          });

      }

    } else {

      targetBranchIds = [String(user.branchId)];

    }

    const activeBranchIds = branches
      .filter(function (branch) {
        return String(branch.Status).toLowerCase() === "active";
      })
      .map(function (branch) {
        return String(branch.Branch_ID);
      });

    if (!targetBranchIds.length) {
      throw new Error("Select at least one active branch.");
    }

    targetBranchIds = Array.from(new Set(targetBranchIds));

    targetBranchIds.forEach(function (branchId) {

      if (!activeBranchIds.includes(branchId)) {
        throw new Error("One or more selected branches are unavailable.");
      }

    });

    const costPrice = productsInputNumber_(formData.costPrice);
    const sellingPrice = productsInputNumber_(formData.sellingPrice);
    const reorderLevel = productsInputNumber_(formData.reorderLevel);

    if (
      costPrice === null ||
      sellingPrice === null ||
      reorderLevel === null ||
      costPrice < 0 ||
      sellingPrice < 0 ||
      reorderLevel < 0
    ) {
      throw new Error("Enter valid non-negative prices and reorder level.");
    }

    const category = categories.find(function (item) {
      return String(item.Category_ID) === String(formData.categoryId) &&
        String(item.Status).toLowerCase() === "active";
    });

    if (!category) {
      throw new Error("Select a valid active product category.");
    }

    const existingProductId = String(formData.existingProductId || "").trim();

    let product;
    let isNewProduct = false;

    if (existingProductId) {

      product = products.find(function (item) {
        return String(item.Product_ID) === existingProductId;
      });

      if (!product || String(product.Status).toLowerCase() !== "active") {
        throw new Error("The selected catalogue product is unavailable.");
      }

    } else {

      const productName = String(formData.productName || "").trim();
      const sku = String(formData.sku || "").trim().toUpperCase();
      const unit = String(formData.unit || "").trim();

      if (!productName || !sku || !unit) {
        throw new Error("Product name, SKU and unit are required.");
      }

      const duplicateSku = products.some(function (item) {
        return String(item.SKU).trim().toLowerCase() === sku.toLowerCase();
      });

      if (duplicateSku) {
        throw new Error(
          "This SKU already exists in the product catalogue. Use the existing product option instead."
        );
      }

      product = {

        Product_ID: "PRD-" + Utilities.getUuid().substring(0, 12).toUpperCase(),

        SKU: sku,
        Product_Name: productName,
        Category_ID: category.Category_ID,
        Unit: unit,

        Cost_Price: costPrice,
        Selling_Price: sellingPrice,
        Reorder_Level: reorderLevel,

        Status: "Active"

      };

      insertRecord_(SHEET_NAMES.PRODUCTS, product);

      isNewProduct = true;

    }

    const createdAssignments = [];

    targetBranchIds.forEach(function (branchId) {

      const duplicate = branchProducts.some(function (record) {
        return String(record.Branch_ID) === branchId &&
          String(record.Product_ID) === String(product.Product_ID);
      });

      if (duplicate) {
        return;
      }

      const branchProductId =
        "BP-" + Utilities.getUuid().substring(0, 12).toUpperCase();

      const assignment = {

        Branch_Product_ID: branchProductId,

        Branch_ID: branchId,
        Product_ID: product.Product_ID,

        Cost_Price: costPrice,
        Selling_Price: sellingPrice,
        Reorder_Level: reorderLevel,

        Status: "Active",

        Created_By: user.userId,
        Created_At: new Date(),
        Updated_At: new Date()

      };

      insertRecord_("Branch_Products", assignment);

      createdAssignments.push(assignment);

      // Record initial prices.
      insertRecord_("Product_Price_History", {

        Price_History_ID:
          "PH-" + Utilities.getUuid().substring(0, 12).toUpperCase(),

        Branch_Product_ID: branchProductId,
        Branch_ID: branchId,
        Product_ID: product.Product_ID,

        Old_Cost_Price: "",
        New_Cost_Price: costPrice,

        Old_Selling_Price: "",
        New_Selling_Price: sellingPrice,

        Changed_By: user.userId,
        Changed_At: new Date(),

        Reason: "Initial product setup"

      });

    });

    if (!createdAssignments.length) {
      throw new Error("This product is already assigned to the selected branch or branches.");
    }

    // Clear cached product data after successful creation.
    invalidateProductsDataCache_(isNewProduct);

    return {

      success: true,

      message: isNewProduct
        ? "New product created and assigned successfully."
        : "Existing product added to the selected branch or branches.",

      productId: product.Product_ID,
      productName: product.Product_Name,

      assignmentsCreated: createdAssignments.length

    };

  } finally {

    lock.releaseLock();

  }

}


/* ============================================================
   4. UPDATE PRODUCT INFORMATION AND BRANCH PRICES
============================================================ */

function updateProduct(sessionToken, branchProductId, formData) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER
  ) {
    throw new Error("You do not have permission to edit products.");
  }

  if (!branchProductId || !formData) {
    throw new Error("Product information is incomplete.");
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another product operation is running. Please try again.");
  }

  try {

    // Always use fresh records for update validation.
    const branchProducts = getAllRecords_("Branch_Products");
    const products = getAllRecords_(SHEET_NAMES.PRODUCTS);

    const assignment = branchProducts.find(function (record) {
      return String(record.Branch_Product_ID) === String(branchProductId);
    });

    if (!assignment) {
      throw new Error("The selected branch product was not found.");
    }

    const isOwner = user.role === USER_ROLES.OWNER;

    if (
      !isOwner &&
      String(assignment.Branch_ID) !== String(user.branchId)
    ) {
      throw new Error("You cannot edit products outside your assigned branch.");
    }

    const product = products.find(function (record) {
      return String(record.Product_ID) === String(assignment.Product_ID);
    });

    if (!product) {
      throw new Error("The master product record was not found.");
    }

    const newCostPrice = productsInputNumber_(formData.costPrice);
    const newSellingPrice = productsInputNumber_(formData.sellingPrice);
    const newReorderLevel = productsInputNumber_(formData.reorderLevel);

    if (
      newCostPrice === null ||
      newSellingPrice === null ||
      newReorderLevel === null ||
      newCostPrice < 0 ||
      newSellingPrice < 0 ||
      newReorderLevel < 0
    ) {
      throw new Error("Enter valid non-negative prices and reorder level.");
    }

    const oldCostPrice = productsNumber_(assignment.Cost_Price);
    const oldSellingPrice = productsNumber_(assignment.Selling_Price);

    const priceChanged =
      oldCostPrice !== newCostPrice ||
      oldSellingPrice !== newSellingPrice;

    const updates = {

      Cost_Price: newCostPrice,
      Selling_Price: newSellingPrice,
      Reorder_Level: newReorderLevel,

      Updated_At: new Date()

    };

    updateRecord_(
      "Branch_Products",
      "Branch_Product_ID",
      branchProductId,
      updates
    );

    if (priceChanged) {

      insertRecord_("Product_Price_History", {

        Price_History_ID:
          "PH-" + Utilities.getUuid().substring(0, 12).toUpperCase(),

        Branch_Product_ID: assignment.Branch_Product_ID,
        Branch_ID: assignment.Branch_ID,
        Product_ID: assignment.Product_ID,

        Old_Cost_Price: oldCostPrice,
        New_Cost_Price: newCostPrice,

        Old_Selling_Price: oldSellingPrice,
        New_Selling_Price: newSellingPrice,

        Changed_By: user.userId,
        Changed_At: new Date(),

        Reason: String(formData.priceChangeReason || "").trim() ||
          "Product price updated"

      });

    }

    // Only the Business Owner can change shared product information.
    let sharedProductUpdated = false;

    if (isOwner) {

      const productUpdates = {};

      if (formData.productName !== undefined) {

        const productName = String(formData.productName).trim();

        if (!productName) {
          throw new Error("Product name cannot be empty.");
        }

        productUpdates.Product_Name = productName;

      }

      if (formData.sku !== undefined) {

        const sku = String(formData.sku).trim().toUpperCase();

        if (!sku) {
          throw new Error("SKU cannot be empty.");
        }

        const duplicateSku = products.some(function (item) {
          return String(item.Product_ID) !== String(product.Product_ID) &&
            String(item.SKU).trim().toLowerCase() === sku.toLowerCase();
        });

        if (duplicateSku) {
          throw new Error("Another product already uses this SKU.");
        }

        productUpdates.SKU = sku;

      }

      if (formData.categoryId !== undefined) {

        const categories = getAllRecords_(SHEET_NAMES.CATEGORIES);

        const category = categories.find(function (item) {
          return String(item.Category_ID) === String(formData.categoryId) &&
            String(item.Status).toLowerCase() === "active";
        });

        if (!category) {
          throw new Error("Select a valid active category.");
        }

        productUpdates.Category_ID = category.Category_ID;

      }

      if (formData.unit !== undefined) {

        const unit = String(formData.unit).trim();

        if (!unit) {
          throw new Error("Product unit cannot be empty.");
        }

        productUpdates.Unit = unit;

      }

      if (Object.keys(productUpdates).length) {

        updateRecord_(
          SHEET_NAMES.PRODUCTS,
          "Product_ID",
          product.Product_ID,
          productUpdates
        );

        sharedProductUpdated = true;

      }

    }

    // Clear branch assignment cache after the branch-specific update.
    // Also clear the Dashboard catalogue cache if shared product
    // information was changed by the Business Owner.
    invalidateProductsDataCache_(sharedProductUpdated);

    return {
      success: true,
      message: priceChanged
        ? "Product updated and price history recorded successfully."
        : "Product information updated successfully."
    };

  } finally {

    lock.releaseLock();

  }

}


/* ============================================================
   5. ACTIVATE OR DEACTIVATE A BRANCH PRODUCT
============================================================ */

function updateProductStatus(sessionToken, branchProductId, newStatus) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER
  ) {
    throw new Error("You do not have permission to change product status.");
  }

  newStatus = String(newStatus || "").trim();

  if (!["Active", "Inactive"].includes(newStatus)) {
    throw new Error("Invalid product status.");
  }

  const lock = LockService.getScriptLock();

  if (!lock.tryLock(30000)) {
    throw new Error("Another product operation is running. Please try again.");
  }

  try {

    // Read fresh records before validating the assignment.
    const records = getAllRecords_("Branch_Products");

    const assignment = records.find(function (record) {
      return String(record.Branch_Product_ID) === String(branchProductId);
    });

    if (!assignment) {
      throw new Error("The selected branch product was not found.");
    }

    if (
      user.role !== USER_ROLES.OWNER &&
      String(assignment.Branch_ID) !== String(user.branchId)
    ) {
      throw new Error("You cannot change product status outside your branch.");
    }

    updateRecord_(
      "Branch_Products",
      "Branch_Product_ID",
      branchProductId,
      {
        Status: newStatus,
        Updated_At: new Date()
      }
    );

    // Status changes affect the Products page and product form.
    invalidateProductsDataCache_(false);

    return {
      success: true,
      message: "Product status changed to " + newStatus + "."
    };

  } finally {

    lock.releaseLock();

  }

}


/* ============================================================
   6. GET PRODUCT PRICE HISTORY
============================================================ */

function getProductPriceHistory(sessionToken, branchProductId) {

  const user = requireAuthentication_(sessionToken);

  if (
    user.role !== USER_ROLES.OWNER &&
    user.role !== USER_ROLES.MANAGER
  ) {
    throw new Error("You do not have permission to view price history.");
  }

  // Price history is deliberately read fresh, not from cache.
  const assignments = getAllRecords_("Branch_Products");

  const assignment = assignments.find(function (record) {
    return String(record.Branch_Product_ID) === String(branchProductId);
  });

  if (!assignment) {
    throw new Error("The selected branch product was not found.");
  }

  if (
    user.role !== USER_ROLES.OWNER &&
    String(assignment.Branch_ID) !== String(user.branchId)
  ) {
    throw new Error("You cannot view price history outside your branch.");
  }

  const history = getAllRecords_("Product_Price_History");

  const matchingHistory = history.filter(function (record) {
    return String(record.Branch_Product_ID) === String(branchProductId);
  });

  matchingHistory.sort(function (a, b) {

    return new Date(b.Changed_At).getTime() -
      new Date(a.Changed_At).getTime();

  });

  return {

    success: true,

    history: matchingHistory.map(function (record) {

      let formattedChangedAt = "";

      if (record.Changed_At instanceof Date) {

        formattedChangedAt = Utilities.formatDate(
          record.Changed_At,
          Session.getScriptTimeZone(),
          "dd/MM/yyyy HH:mm:ss"
        );

      } else if (record.Changed_At) {

        formattedChangedAt = String(record.Changed_At);

      }

      return {

        priceHistoryId: record.Price_History_ID,

        oldCostPrice: record.Old_Cost_Price === ""
          ? null
          : productsNumber_(record.Old_Cost_Price),

        newCostPrice: productsNumber_(record.New_Cost_Price),

        oldSellingPrice: record.Old_Selling_Price === ""
          ? null
          : productsNumber_(record.Old_Selling_Price),

        newSellingPrice: productsNumber_(record.New_Selling_Price),

        changedBy: record.Changed_By,

        changedAt: formattedChangedAt,

        reason: record.Reason

      };

    })

  };

}


/* ============================================================
   7. PRODUCT CACHE INVALIDATION
============================================================ */

/**
 * Clears cached product information after a successful
 * product operation.
 *
 * includeDashboardProducts:
 * true  = also clear the Dashboard's shared product catalogue.
 * false = only clear the Products page/form caches.
 */
function invalidateProductsDataCache_(includeDashboardProducts) {

  const cacheKeys = [
    "products_catalogue",
    "products_branch_assignments"
  ];

  if (includeDashboardProducts) {
    cacheKeys.push("dashboard_products");
  }

  removeMultipleCachedData_(cacheKeys);

}


/* ============================================================
   8. NUMBER VALIDATION HELPERS
============================================================ */

function productsNumber_(value) {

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


function productsInputNumber_(value) {

  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const cleaned = String(value)
    .replace(/[₦,\s]/g, "")
    .trim();

  const number = Number(cleaned);

  return Number.isFinite(number) ? number : null;

}
