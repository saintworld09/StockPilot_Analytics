# StockPilot – Database Documentation

## 1. Overview

StockPilot uses Google Sheets as its operational database. The database stores information required to manage retail branches, users, products, suppliers, customers, sales, purchases, and inventory.

The repository also includes an Excel starter dataset:

`database/StockPilot_Starter_Dataset_Large.xlsx`

This workbook provides structured sample data for the StockPilot project. It contains 11 operational data worksheets and one README worksheet.

**Important:** The Excel workbook is the starter dataset included in the repository. The live application connects to the Google Sheets spreadsheet associated with its Google Apps Script project. The two should not be treated as the same database instance.

## 2. Database Structure

The starter dataset contains the following worksheets:

| Worksheet | Records | Purpose |
|---|---:|---|
| Branches | 3 | Stores retail branch information. |
| Users | 10 | Stores application user information and branch assignments. |
| Categories | 6 | Stores product categories. |
| Products | 30 | Stores the product catalogue and pricing information. |
| Suppliers | 12 | Stores supplier information. |
| Customers | 501 | Stores customer records. |
| Opening_Stock | 90 | Records initial stock quantities by branch and product. |
| Sales | 1,600 | Stores sales transaction records. |
| Sales_Details | 3,792 | Stores individual product lines belonging to sales. |
| Purchases | 400 | Stores purchase transaction records. |
| Purchase_Details | 1,990 | Stores individual product lines belonging to purchases. |

The workbook also contains a `README` worksheet describing the starter dataset.

**Total operational records: 11,434**

## 3. Worksheet Documentation

### 3.1 Branches

Stores information about the retail branches operating within the organization.

| Column | Description |
|---|---|
| Branch_ID | Unique identifier for each branch. |
| Branch_Name | Name of the branch. |
| Location | General location of the branch. |
| Address | Branch address. |
| Phone | Branch contact number. |
| Status | Current branch status. |

The starter dataset contains three branches:

- Ikeja
- Lekki
- Ibadan

### 3.2 Users

Stores information about individuals who have access to the StockPilot application.

| Column | Description |
|---|---|
| User_ID | Unique identifier for each user. |
| Full_Name | User's full name. |
| Email | User's email address. |
| Phone | User's contact number. |
| Role | User's assigned application role. |
| Branch_ID | Branch associated with the user. |
| Status | User account status. |

StockPilot supports three application roles:

- Business Owner
- Branch Manager
- Sales Rep

### 3.3 Categories

Stores the categories used to organize products.

| Column | Description |
|---|---|
| Category_ID | Unique category identifier. |
| Category_Name | Name of the category. |
| Description | Category description. |
| Status | Current category status. |

### 3.4 Products

Contains the product catalogue and relevant product information.

| Column | Description |
|---|---|
| Product_ID | Unique product identifier. |
| SKU | Stock Keeping Unit. |
| Product_Name | Product name. |
| Category_ID | Category associated with the product. |
| Unit | Product measurement or sales unit. |
| Cost_Price | Product cost price. |
| Selling_Price | Product selling price. |
| Reorder_Level | Minimum stock threshold used for replenishment monitoring. |
| Status | Current product status. |

The `Category_ID` field associates products with their corresponding categories.

### 3.5 Suppliers

Stores information about suppliers that provide products to the business.

| Column | Description |
|---|---|
| Supplier_ID | Unique supplier identifier. |
| Supplier_Name | Supplier's business name. |
| Contact_Person | Name of the supplier's contact person. |
| Phone | Supplier contact number. |
| Email | Supplier email address. |
| Address | Supplier address. |
| Status | Current supplier status. |

### 3.6 Customers

Stores customer information for sales transactions and customer management.

| Column | Description |
|---|---|
| Customer_ID | Unique customer identifier. |
| Customer_Name | Customer's name. |
| Phone | Customer contact number. |
| Email | Customer email address. |
| Address | Customer address. |
| Customer_Type | Customer classification. |
| Registration_Date | Date the customer was registered. |
| Status | Current customer status. |

### 3.7 Opening_Stock

Stores the initial inventory quantities recorded for products at individual branches.

| Column | Description |
|---|---|
| Opening_Stock_ID | Unique opening stock record identifier. |
| Branch_ID | Branch holding the stock. |
| Product_ID | Product associated with the stock record. |
| Quantity | Opening stock quantity. |
| Unit_Cost | Cost per unit at the time of opening stock entry. |
| Opening_Date | Date the opening stock was recorded. |

This worksheet establishes the starting inventory position for each recorded branch and product combination.

### 3.8 Sales

Stores the main records of sales transactions.

| Column | Description |
|---|---|
| Sale_ID | Unique sales transaction identifier. |
| Branch_ID | Branch where the sale occurred. |
| User_ID | User responsible for recording the sale. |
| Customer_ID | Customer associated with the sale, where applicable. |
| Sale_Date | Date of the sales transaction. |
| Payment_Method | Payment method used. |
| Subtotal | Sales amount before discounts. |
| Discount | Discount applied to the transaction. |
| Total_Amount | Final sales transaction amount. |
| Sale_Status | Current status of the sale. |

The `Sales` worksheet stores transaction-level information, while individual products sold are recorded in `Sales_Details`.

### 3.9 Sales_Details

Stores the individual product lines associated with each sales transaction.

| Column | Description |
|---|---|
| Sale_Detail_ID | Unique sales detail identifier. |
| Sale_ID | Sales transaction associated with the record. |
| Product_ID | Product sold. |
| Quantity | Number of units sold. |
| Unit_Price | Selling price per unit. |
| Unit_Cost | Cost per unit. |
| Line_Discount | Discount applied to the product line. |
| Line_Total | Final amount for the product line. |

The `Sale_ID` field links each detail record to its corresponding transaction in the `Sales` worksheet.

### 3.10 Purchases

Stores purchase transactions made by the business.

| Column | Description |
|---|---|
| Purchase_ID | Unique purchase transaction identifier. |
| Branch_ID | Branch receiving the purchased stock. |
| Supplier_ID | Supplier associated with the purchase. |
| User_ID | User responsible for recording the purchase. |
| Purchase_Date | Date of the purchase. |
| Purchase_Status | Current status of the purchase. |
| Total_Amount | Total purchase transaction amount. |

The `Purchases` worksheet stores transaction-level information, while the individual products purchased are recorded in `Purchase_Details`.

### 3.11 Purchase_Details

Stores individual product lines belonging to purchase transactions.

| Column | Description |
|---|---|
| Purchase_Detail_ID | Unique purchase detail identifier. |
| Purchase_ID | Purchase transaction associated with the record. |
| Product_ID | Product purchased. |
| Quantity | Number of units purchased. |
| Unit_Cost | Cost per unit. |
| Line_Total | Total cost for the product line. |

The `Purchase_ID` field connects each detail record to its corresponding transaction in the `Purchases` worksheet.

## 4. Database Relationships

The database uses unique identifiers to associate related records across worksheets.

The main relationships include:

| Primary Worksheet | Related Worksheet | Relationship |
|---|---|---|
| Branches | Users | One branch can be associated with multiple users. |
| Branches | Opening_Stock | One branch can have multiple opening stock records. |
| Branches | Sales | One branch can record multiple sales transactions. |
| Branches | Purchases | One branch can record multiple purchase transactions. |
| Categories | Products | One category can contain multiple products. |
| Products | Opening_Stock | One product can have opening stock records across branches. |
| Products | Sales_Details | One product can appear in multiple sales detail records. |
| Products | Purchase_Details | One product can appear in multiple purchase detail records. |
| Suppliers | Purchases | One supplier can be associated with multiple purchases. |
| Customers | Sales | One customer can be associated with multiple sales transactions. |
| Users | Sales | One user can record multiple sales transactions. |
| Users | Purchases | One user can record multiple purchase transactions. |
| Sales | Sales_Details | One sales transaction can contain multiple product lines. |
| Purchases | Purchase_Details | One purchase transaction can contain multiple product lines. |

### Entity Relationship Diagram

```mermaid
erDiagram
    BRANCHES ||--o{ USERS : assigned_to
    BRANCHES ||--o{ OPENING_STOCK : has
    BRANCHES ||--o{ SALES : records
    BRANCHES ||--o{ PURCHASES : receives

    CATEGORIES ||--o{ PRODUCTS : classifies

    PRODUCTS ||--o{ OPENING_STOCK : appears_in
    PRODUCTS ||--o{ SALES_DETAILS : sold_as
    PRODUCTS ||--o{ PURCHASE_DETAILS : purchased_as

    SUPPLIERS ||--o{ PURCHASES : supplies
    CUSTOMERS ||--o{ SALES : makes

    USERS ||--o{ SALES : records
    USERS ||--o{ PURCHASES : records

    SALES ||--|{ SALES_DETAILS : contains
    PURCHASES ||--|{ PURCHASE_DETAILS : contains

    BRANCHES {
        string Branch_ID PK
        string Branch_Name
    }

    USERS {
        string User_ID PK
        string Branch_ID FK
        string Role
    }

    CATEGORIES {
        string Category_ID PK
        string Category_Name
    }

    PRODUCTS {
        string Product_ID PK
        string Category_ID FK
        string SKU
        string Product_Name
    }

    SUPPLIERS {
        string Supplier_ID PK
        string Supplier_Name
    }

    CUSTOMERS {
        string Customer_ID PK
        string Customer_Name
    }

    OPENING_STOCK {
        string Opening_Stock_ID PK
        string Branch_ID FK
        string Product_ID FK
        number Quantity
    }

    SALES {
        string Sale_ID PK
        string Branch_ID FK
        string User_ID FK
        string Customer_ID FK
        number Total_Amount
    }

    SALES_DETAILS {
        string Sale_Detail_ID PK
        string Sale_ID FK
        string Product_ID FK
        number Quantity
    }

    PURCHASES {
        string Purchase_ID PK
        string Branch_ID FK
        string Supplier_ID FK
        string User_ID FK
        number Total_Amount
    }

    PURCHASE_DETAILS {
        string Purchase_Detail_ID PK
        string Purchase_ID FK
        string Product_ID FK
        number Quantity
    }
```

The relationships describe the logical data model. Google Sheets stores the records in separate worksheets, while the application uses their identifiers to associate related records.

## 5. Inventory Calculation

StockPilot calculates inventory balances using opening stock and completed stock movements.

**Current Stock = Opening Stock + Completed Purchases − Completed Sales**

The calculation considers:

- Opening stock recorded for the branch and product.
- Quantities from completed purchases.
- Quantities from completed sales.

Cancelled sales and purchases that have not been completed should not affect available stock.

This calculation supports inventory monitoring and helps identify products that may require replenishment.

## 6. Database Management in Google Apps Script

The application's database operations are centralized in:

`apps-script/Database.js`

The module provides reusable functions for interacting with Google Sheets.

| Function | Purpose |
|---|---|
| `getDatabase_()` | Connects to the active Google Spreadsheet. |
| `getSheet_(sheetName)` | Retrieves a worksheet by name. |
| `getAllRecords_(sheetName)` | Retrieves worksheet records as JavaScript objects. |
| `getRecordById_(sheetName, idColumn, idValue)` | Finds a record using an identifier. |
| `insertRecord_(sheetName, record)` | Inserts a new record into a worksheet. |
| `updateRecord_(sheetName, idColumn, idValue, updates)` | Updates an existing record. |
| `recordExists_(sheetName, idColumn, idValue)` | Checks whether a record exists. |
| `getRecordCount_(sheetName)` | Returns the number of data rows in a worksheet. |
| `testDatabaseConnection()` | Checks the database connection and required worksheets. |

These reusable functions provide a consistent approach to reading and modifying application data.

## 7. Starter Dataset Summary

The repository's starter dataset contains the following records:

| Data Area | Records |
|---|---:|
| Branches | 3 |
| Users | 10 |
| Categories | 6 |
| Products | 30 |
| Suppliers | 12 |
| Customers | 501 |
| Opening Stock | 90 |
| Sales | 1,600 |
| Sales Details | 3,792 |
| Purchases | 400 |
| Purchase Details | 1,990 |
| **Total Operational Records** | **11,434** |

The starter dataset provides sample records across multiple branches and business operations for demonstrating and testing the application's data management capabilities.

## 8. Data Integrity Considerations

The database structure uses unique identifiers to distinguish records and establish relationships between worksheets.

Important data integrity considerations include:

- Each primary identifier should be unique within its worksheet.
- Related foreign identifiers should reference existing records.
- Sales detail records should reference valid sales transactions and products.
- Purchase detail records should reference valid purchase transactions and products.
- Transaction statuses should be considered when calculating revenue and inventory.
- Product and branch relationships should be maintained consistently.
- Records should be validated before they are inserted or updated.

## 9. Database and Application Files

The relevant repository files are organized as follows:

```text
StockPilot_Analytics/
│
├── apps-script/
│   ├── Database.js
│   ├── Configs.js
│   ├── Sales.js
│   ├── Inventory.js
│   ├── Products.js
│   ├── Purchases.js
│   ├── Customers.js
│   ├── Users.js
│   └── ...
│
├── database/
│   └── StockPilot_Starter_Dataset_Large.xlsx
│
└── documentation/
    └── DATABASE.md
```

The `database` folder contains the Excel starter dataset, while `Database.js` contains the reusable database access functions used by the live Google Apps Script application.

## 10. Conclusion

The StockPilot database is structured to support the operational requirements of a multi-branch retail business.

By separating business entities and transaction details into dedicated worksheets, the system supports organized data storage, transaction tracking, inventory calculations, and reporting.

The combination of Google Sheets and Google Apps Script provides the data management foundation for the StockPilot application.