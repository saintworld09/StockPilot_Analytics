
/**
 * STOCKPILOT
 * Application Configuration
 */

const APP_CONFIG = {
  name: "StockPilot",
  version: "1.0.0",
  currency: "NGN",
  currencySymbol: "₦",
  timezone: "Africa/Lagos"
};

/**
 * Google Sheets database worksheet names.
 * These names must match the actual worksheet tabs.
 */
const SHEET_NAMES = {
  BRANCHES: "Branches",
  USERS: "Users",
  CATEGORIES: "Categories",
  PRODUCTS: "Products",
  BRANCH_PRODUCTS: "Branch_Products",
  SUPPLIERS: "Suppliers",
  CUSTOMERS: "Customers",
  OPENING_STOCK: "Opening_Stock",
  SALES: "Sales",
  SALES_DETAILS: "Sales_Details",
  PURCHASES: "Purchases",
  PURCHASE_DETAILS: "Purchase_Details"
};

/**
 * Application user roles.
 */
const USER_ROLES = {
  OWNER: "Business Owner",
  MANAGER: "Branch Manager",
  SALES_REP: "Sales Rep"
};

/**
 * Transaction statuses.
 */
const TRANSACTION_STATUS = {
  COMPLETED: "Completed",
  CANCELLED: "Cancelled"
};
