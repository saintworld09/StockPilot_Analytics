# StockPilot – User Guide

## 1. Introduction

StockPilot is a web-based retail sales and inventory management system designed to help businesses manage daily operations across multiple branches.

The application provides a centralized interface for recording sales, monitoring inventory, managing products, tracking purchases, maintaining customer records, and reviewing business performance.

This guide explains the main features of StockPilot and how each user role interacts with the system.

## 2. User Roles

StockPilot supports three user roles, each with different responsibilities and access permissions.

### 2.1 Business Owner

The Business Owner has organization-wide access to the application.

Key responsibilities include:

- Monitoring business performance across branches.
- Viewing sales and inventory information.
- Managing products and product pricing.
- Monitoring purchases and suppliers.
- Managing customer records.
- Reviewing reports.
- Creating and managing Branch Manager and Sales Rep accounts.
- Monitoring branch-level performance.

### 2.2 Branch Manager

The Branch Manager oversees operations within an assigned branch.

Key responsibilities include:

- Monitoring branch performance.
- Managing branch sales activities.
- Monitoring available inventory.
- Managing permitted product and purchase operations.
- Reviewing customer information.
- Monitoring branch-level reports.

The Branch Manager's access is restricted according to the permissions assigned to the role and the user's branch.

### 2.3 Sales Rep

The Sales Rep is responsible for carrying out permitted sales activities.

Key responsibilities include:

- Recording customer sales.
- Selecting products and quantities.
- Applying permitted sales adjustments.
- Recording payment information.
- Reviewing relevant sales information.

The Sales Rep operates within the permissions and branch scope assigned to the account.

## 3. Accessing StockPilot

Users access StockPilot through the web application URL provided by the organization.

To sign in:

1. Open the StockPilot web application.
2. Enter your registered email address.
3. Enter your password.
4. Submit the login form.
5. After successful authentication, the application opens the dashboard available to your role.

Users should keep their login credentials private and avoid sharing their accounts with other individuals.

## 4. Dashboard

The Dashboard provides an overview of business activities and performance.

Depending on the user's role, the dashboard may display relevant information such as:

- Sales performance.
- Revenue.
- Transaction activity.
- Inventory information.
- Product performance.
- Branch comparisons.
- Supplier-related information.

### Business Owner Dashboard

The Business Owner can monitor organization-wide performance and use the available branch filter to review individual branch performance.

### Branch Manager Dashboard

The Branch Manager views relevant information for the assigned branch.

### Sales Rep Dashboard

The Sales Rep has access to dashboard information permitted by the assigned role.

## 5. Sales Management

The Sales section is used to record and manage sales transactions.

The sales-entry process generally involves:

1. Opening the Sales page.
2. Starting a new sales transaction.
3. Selecting the relevant customer, where applicable.
4. Adding products to the transaction.
5. Entering the quantities sold.
6. Reviewing the product prices and transaction totals.
7. Applying any permitted discount.
8. Selecting the payment method.
9. Reviewing the transaction information.
10. Submitting the sale.

Sales information is stored in the `Sales` and `Sales_Details` worksheets.

The main sales record stores transaction-level information, while the sales detail records store the individual products included in each transaction.

Sales records also have a transaction status. Only completed sales should contribute to completed-sales reporting and inventory deductions.

## 6. Inventory Management

The Inventory section helps users monitor stock levels across the permitted branch scope.

Inventory information is based on opening stock and subsequent stock movements.

The stock calculation is:

**Current Stock = Opening Stock + Completed Purchases − Completed Sales**

The calculation accounts for:

- Initial stock quantities.
- Completed purchase transactions.
- Completed sales transactions.

Inventory monitoring helps users identify available stock and products that may require replenishment.

The product reorder level can also be used to identify products that need attention.

## 7. Product Management

The Products section is used to manage the product catalogue and branch-related product information.

Product information includes:

- Product name.
- SKU.
- Product category.
- Unit of measurement.
- Cost price.
- Selling price.
- Reorder level.
- Product status.

The Business Owner and other authorized users can access product operations according to their assigned permissions.

### Creating a Product

Where the user's permissions allow product creation:

1. Open the Products page.
2. Select the option to create a new product.
3. Enter the required product information.
4. Provide the relevant pricing and category information.
5. Submit the product form.

### Using an Existing Catalogue Product

Where the product already exists in the catalogue, an authorized user can select the existing product rather than creating another catalogue entry.

This helps maintain a consistent product catalogue across branches.

### Product Price History

The application also provides product price history information where available, helping users review changes to product pricing.

## 8. Purchase Management

The Purchases section is used to record and manage stock purchases from suppliers.

A purchase transaction generally involves:

1. Opening the Purchases page.
2. Starting a new purchase.
3. Selecting the supplier.
4. Selecting the receiving branch.
5. Adding the products being purchased.
6. Entering quantities and unit costs.
7. Reviewing the purchase total.
8. Submitting the purchase transaction.

Purchase information is stored in the `Purchases` and `Purchase_Details` worksheets.

The main purchase record stores transaction-level information, while purchase detail records contain the individual products and quantities purchased.

Only completed purchases should contribute to inventory increases.

## 9. Customer Management

The Customers section provides access to customer records.

Customer information may include:

- Customer name.
- Phone number.
- Email address.
- Address.
- Customer type.
- Registration date.
- Account status.

Authorized users can manage customer records according to their assigned permissions.

Maintaining accurate customer information supports transaction records and customer-related reporting.

## 10. Reports

The Reports section provides access to business reporting and performance information.

Reports help management review operational activities and understand business performance.

Depending on the available report and user permissions, reporting may cover:

- Sales performance.
- Revenue trends.
- Product performance.
- Inventory information.
- Purchase activity.
- Branch performance.
- Supplier comparisons.

Business Owners can use organization-wide reporting to monitor performance across branches, while other roles are restricted to their permitted data scope.

## 11. User Management

The User Management section is intended for the Business Owner.

It provides functionality for managing application accounts.

The Business Owner can:

- Create Branch Manager accounts.
- Create Sales Rep accounts.
- Assign users to branches.
- Review user information.
- Activate user accounts.
- Deactivate user accounts.

User accounts should be assigned the correct role and branch to ensure that application access follows organizational responsibilities.

## 12. Navigation

StockPilot provides a navigation sidebar for accessing the available application sections.

The available pages depend on the user's role and permissions.

The main application sections include:

| Section | Purpose |
|---|---|
| Dashboard | Review business performance. |
| Sales | Record and manage sales transactions. |
| Inventory | Monitor stock levels. |
| Products | Manage the product catalogue and product information. |
| Purchases | Record and manage purchases. |
| Customers | Manage customer information. |
| Reports | Review business performance and operational reports. |
| User Management | Manage application accounts. |

Not every role necessarily has access to every section.

## 13. Account Security and Best Practices

Users should follow these practices when working with StockPilot:

- Keep login credentials confidential.
- Do not share user accounts.
- Confirm product quantities before submitting transactions.
- Review sales and purchase information before saving.
- Use the correct branch when recording transactions.
- Ensure customer and supplier information is accurate.
- Avoid creating duplicate product or customer records.
- Report unexpected application behavior to the system administrator.
- Log out when finished using a shared computer.

## 14. Understanding Transaction Statuses

Sales and purchase transactions have statuses that determine how they are treated by the application.

A completed sale contributes to completed sales reporting and reduces inventory.

A cancelled sale should not reduce available inventory.

A completed purchase increases inventory.

Purchases that have not been completed should not be treated as completed stock receipts.

Always verify the transaction status when reviewing business reports or investigating inventory differences.

## 15. Conclusion

StockPilot provides a centralized platform for managing retail business operations across multiple branches.

By assigning appropriate responsibilities to the Business Owner, Branch Manager, and Sales Rep, the system supports organized sales processing, inventory monitoring, product management, purchasing, customer management, and business reporting.

Users should operate within their assigned permissions and ensure that all business transactions are recorded accurately.