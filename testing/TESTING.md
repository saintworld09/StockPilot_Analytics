# StockPilot – Testing Documentation

## 1. Introduction

This document describes the testing approach for StockPilot, a web-based retail sales and inventory management system.

The purpose of testing is to verify that application features operate correctly, business calculations are accurate, user permissions are enforced, and information is stored consistently.

Testing covers the following application areas:

- Authentication and session management.
- Role-based access control.
- Dashboard functionality.
- Sales management.
- Inventory management.
- Product management.
- Purchase management.
- Customer management.
- Reports.
- User management.
- Database operations.

## 2. Testing Objectives

The main objectives of testing StockPilot are to:

1. Verify that authorized users can access the application.
2. Confirm that unauthorized users cannot access restricted functionality.
3. Validate sales and purchase transaction processing.
4. Verify inventory calculations.
5. Confirm that product and customer records are managed correctly.
6. Ensure that branch-level access restrictions are respected.
7. Verify that application data is stored and retrieved correctly.
8. Identify errors that may affect business operations.

## 3. Testing Approach

StockPilot uses a practical functional testing approach.

Testing focuses on verifying application behavior through user interactions and checking the results returned by the application.

The main testing approaches include:

### 3.1 Functional Testing

Verifies that individual application features perform their intended operations.

Examples include:

- Signing in and signing out.
- Creating a sales transaction.
- Adding a product.
- Recording a purchase.
- Updating customer information.
- Managing user accounts.

### 3.2 Integration Testing

Verifies that connected application components work together correctly.

Examples include:

- Frontend communication with Google Apps Script.
- Apps Script interaction with Google Sheets.
- Sales transactions updating relevant inventory calculations.
- Purchase transactions contributing to inventory balances.
- User authentication and role authorization working together.

### 3.3 Data Validation Testing

Checks the accuracy and consistency of information stored in the database.

Examples include:

- Duplicate identifier checks.
- Missing required values.
- Invalid foreign key references.
- Incorrect transaction totals.
- Incorrect inventory balances.

### 3.4 Access Control Testing

Verifies that each user role can access only the features and records permitted by the application.

The three supported roles are:

- Business Owner.
- Branch Manager.
- Sales Rep.

## 4. Testing Environment

The application uses the following technologies:

| Component | Technology |
|---|---|
| Application | Google Apps Script |
| Database | Google Sheets |
| Frontend | HTML, CSS and JavaScript |
| Data Visualization | Chart.js |
| Development Environment | Visual Studio Code |
| Source Control | Git and GitHub |
| Apps Script Synchronization | CLASP |

Testing should be performed using an appropriate development or test deployment and test database rather than modifying live business records unintentionally.

## 5. Functional Test Cases

The following test cases define the expected behavior of the main StockPilot features.

**Test Status Definitions:**

- **Not Yet Verified:** Test result has not been formally recorded.
- **Passed:** Actual behavior matches the expected result.
- **Failed:** Actual behavior does not match the expected result.
- **Blocked:** Testing cannot proceed because of a dependency or environment issue.

### 5.1 Authentication Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| AUTH-001 | Log in using valid credentials. | User is authenticated and redirected to the application. | Not Yet Verified |
| AUTH-002 | Log in using an incorrect password. | Access is denied. | Not Yet Verified |
| AUTH-003 | Log in using an unregistered email address. | Access is denied. | Not Yet Verified |
| AUTH-004 | Exceed the permitted number of failed login attempts. | Temporary account lockout is applied. | Not Yet Verified |
| AUTH-005 | Access a protected function without a valid session. | Request is rejected. | Not Yet Verified |
| AUTH-006 | Use an expired session. | Protected operations require a valid session. | Not Yet Verified |

### 5.2 Role-Based Access Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| RBAC-001 | Log in as Business Owner. | Organization-wide permitted features are accessible. | Not Yet Verified |
| RBAC-002 | Log in as Branch Manager. | Access is restricted to the assigned branch and permitted features. | Not Yet Verified |
| RBAC-003 | Log in as Sales Rep. | Sales-related permitted features are accessible. | Not Yet Verified |
| RBAC-004 | Attempt to access a restricted feature. | Unauthorized access is denied. | Not Yet Verified |
| RBAC-005 | Attempt to access another branch's restricted records. | Access is denied by server-side authorization. | Not Yet Verified |

### 5.3 Dashboard Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| DASH-001 | Open the dashboard after login. | Dashboard loads successfully. | Not Yet Verified |
| DASH-002 | Change the Business Owner branch filter. | Dashboard information reflects the selected branch. | Not Yet Verified |
| DASH-003 | Review sales performance information. | Displayed figures reflect the underlying transaction data. | Not Yet Verified |
| DASH-004 | Review inventory information. | Displayed stock figures are consistent with inventory records. | Not Yet Verified |
| DASH-005 | Open the dashboard using a restricted role. | Only permitted dashboard information is displayed. | Not Yet Verified |

### 5.4 Sales Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| SALE-001 | Open the Sales page. | Sales page loads successfully. | Not Yet Verified |
| SALE-002 | Create a sale with valid product information. | Sales transaction is recorded successfully. | Not Yet Verified |
| SALE-003 | Add multiple products to one sale. | All product lines are associated with the correct sale. | Not Yet Verified |
| SALE-004 | Enter an invalid product quantity. | Invalid transaction input is rejected. | Not Yet Verified |
| SALE-005 | Apply a permitted discount. | Transaction totals reflect the discount correctly. | Not Yet Verified |
| SALE-006 | Select a payment method. | Payment information is recorded correctly. | Not Yet Verified |
| SALE-007 | Complete a sale. | Completed sales records are stored correctly. | Not Yet Verified |
| SALE-008 | Cancel a sale. | Cancelled sale does not reduce available inventory. | Not Yet Verified |

### 5.5 Inventory Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| INV-001 | Open the Inventory page. | Inventory information loads successfully. | Not Yet Verified |
| INV-002 | Review a product with opening stock. | Opening stock is reflected in the balance. | Not Yet Verified |
| INV-003 | Complete a purchase. | Purchased quantities increase inventory. | Not Yet Verified |
| INV-004 | Complete a sale. | Sold quantities reduce inventory. | Not Yet Verified |
| INV-005 | Cancel a sale. | Cancelled quantity is excluded from completed sales deductions. | Not Yet Verified |
| INV-006 | Review stock for different branches. | Branch-level stock figures are displayed correctly. | Not Yet Verified |
| INV-007 | Review products approaching reorder levels. | Replenishment indicators reflect configured thresholds. | Not Yet Verified |

### 5.6 Product Management Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| PROD-001 | Open the Products page. | Product information loads successfully. | Not Yet Verified |
| PROD-002 | Create a new product using valid information. | Product is saved successfully. | Not Yet Verified |
| PROD-003 | Select an existing catalogue product. | Existing product information is available for selection. | Not Yet Verified |
| PROD-004 | Update product pricing. | Updated price is saved correctly. | Not Yet Verified |
| PROD-005 | Review product price history. | Available price history is displayed correctly. | Not Yet Verified |
| PROD-006 | Submit invalid product information. | Invalid input is rejected. | Not Yet Verified |

### 5.7 Purchase Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| PUR-001 | Open the Purchases page. | Purchase page loads successfully. | Not Yet Verified |
| PUR-002 | Create a purchase with valid information. | Purchase transaction is saved successfully. | Not Yet Verified |
| PUR-003 | Add multiple products to a purchase. | All product lines are linked to the correct purchase. | Not Yet Verified |
| PUR-004 | Select a supplier. | Purchase is associated with the selected supplier. | Not Yet Verified |
| PUR-005 | Complete a purchase. | Completed purchase contributes to inventory. | Not Yet Verified |
| PUR-006 | Submit invalid purchase information. | Invalid input is rejected. | Not Yet Verified |

### 5.8 Customer Management Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| CUST-001 | Open the Customers page. | Customer records load successfully. | Not Yet Verified |
| CUST-002 | Create a customer. | Customer record is saved successfully. | Not Yet Verified |
| CUST-003 | Update customer information. | Changes are saved correctly. | Not Yet Verified |
| CUST-004 | Search for an existing customer. | Relevant customer information is returned. | Not Yet Verified |
| CUST-005 | Submit invalid customer information. | Invalid input is handled appropriately. | Not Yet Verified |

### 5.9 Reports Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| REP-001 | Open the Reports page. | Reports page loads successfully. | Not Yet Verified |
| REP-002 | Review sales reports. | Sales figures agree with the underlying completed transactions. | Not Yet Verified |
| REP-003 | Review product performance. | Product information is calculated correctly. | Not Yet Verified |
| REP-004 | Review branch performance. | Branch results reflect the selected reporting scope. | Not Yet Verified |
| REP-005 | Review supplier comparisons. | Supplier information is displayed according to user permissions. | Not Yet Verified |

### 5.10 User Management Testing

| Test ID | Test Scenario | Expected Result | Status |
|---|---|---|---|
| USER-001 | Open User Management as Business Owner. | User Management page loads successfully. | Not Yet Verified |
| USER-002 | Create a Branch Manager account. | Account is created with the correct role and branch. | Not Yet Verified |
| USER-003 | Create a Sales Rep account. | Account is created with the correct role and branch. | Not Yet Verified |
| USER-004 | Activate an inactive account. | Account status changes successfully. | Not Yet Verified |
| USER-005 | Deactivate an active account. | Account is deactivated and protected access is denied. | Not Yet Verified |
| USER-006 | Attempt account management as an unauthorized role. | Unauthorized operation is rejected. | Not Yet Verified |

## 6. Database Testing

Database testing verifies that the application reads and writes information correctly.

Database validation activities include:

- Confirming that required worksheets exist.
- Checking for duplicate primary identifiers.
- Checking for invalid foreign key references.
- Verifying that inserted records are stored correctly.
- Verifying that updated records contain the expected values.
- Confirming that transaction details reference valid parent transactions.
- Checking that calculated totals agree with transaction details.

Database checks should be performed against the appropriate Google Sheets database and verified against the corresponding application operations.

## 7. Business Logic Validation

### 7.1 Inventory Calculation

StockPilot uses the following inventory calculation:

**Current Stock = Opening Stock + Completed Purchases − Completed Sales**

Example:

| Inventory Movement | Quantity |
|---|---:|
| Opening Stock | 100 |
| Completed Purchases | 50 |
| Completed Sales | 30 |
| **Expected Current Stock** | **120** |

Calculation:

100 + 50 − 30 = 120 units.

Cancelled sales and purchases that are not completed should not be included in the corresponding stock movements.

### 7.2 Sales Calculation

Sales totals should be checked against the transaction's product lines, prices, quantities, and applicable discounts.

For a product line:

**Line Total = (Quantity × Unit Price) − Line Discount**

Transaction totals should also agree with applicable sales discounts and transaction rules.

### 7.3 Purchase Calculation

Purchase totals should be checked against the individual purchase detail records.

For a purchase line:

**Line Total = Quantity × Unit Cost**

The purchase transaction total should agree with the sum of its purchase detail lines, subject to any additional business rules implemented by the application.

## 8. Previously Performed Development Checks

During development, the following activities were carried out:

- The starter dataset was checked for duplicate primary identifiers and broken foreign key references.
- The owner account was successfully used to access the application.
- Product price history functionality was corrected and subsequently confirmed to display.
- User Management account creation was tested, including the confirmation modal.
- Product catalogue and inventory pages were reviewed during development.
- Navigation between application pages was checked after resolving a duplicate JavaScript declaration.

These are development observations, not a substitute for executing and recording every formal test case in this document.

## 9. Test Execution Record

Use the following table to record the outcome of tests as they are performed.

| Test ID | Actual Result | Status | Date Tested | Notes |
|---|---|---|---|---|
|  |  | Not Yet Verified |  |  |
|  |  | Not Yet Verified |  |  |
|  |  | Not Yet Verified |  |  |

### Test Status Definitions

| Status | Meaning |
|---|---|
| Passed | Actual result matches the expected result. |
| Failed | Actual result differs from the expected result. |
| Blocked | Testing cannot continue because of an unresolved dependency. |
| Not Yet Verified | Test has not been formally executed or recorded. |

## 10. Defect Reporting

When a test fails, record the issue using the following information:

| Field | Description |
|---|---|
| Defect ID | Unique identifier for the reported issue. |
| Test ID | Related test case. |
| Description | Explanation of the issue. |
| Steps to Reproduce | Actions required to reproduce the issue. |
| Expected Result | What should have happened. |
| Actual Result | What happened during testing. |
| Severity | Critical, High, Medium, or Low. |
| Status | Open, In Progress, Resolved, or Closed. |

Defects should be investigated, corrected, and retested before being marked as closed.

## 11. Final Testing Summary

The final testing summary should be completed after the formal test cases have been executed.

| Metric | Result |
|---|---:|
| Total Test Cases |  |
| Passed |  |
| Failed |  |
| Blocked |  |
| Not Yet Verified |  |

**Overall Testing Status:** Pending formal test execution.

## 12. Conclusion

Testing is an important part of maintaining the reliability of StockPilot.

The test cases in this document provide a structured approach to validating application functionality, database operations, business calculations, and role-based access.

Test results should be updated as testing progresses so that the project maintains an accurate record of verified functionality and outstanding issues.