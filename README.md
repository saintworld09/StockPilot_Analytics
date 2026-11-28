# StockPilot – Retail Sales and Inventory Management System

**A multi-branch retail management web application built with Google Apps Script and Google Sheets.**

StockPilot is a retail sales and inventory management system designed to help businesses manage daily operations across multiple branches from a centralized platform.

Built around a fictional retail business, **PrimeMart**, the application provides tools for managing sales, inventory, products, purchases, customers, staff accounts, and business performance.

The project demonstrates how business processes, database management, application development, and data-driven reporting can be brought together in a practical business solution.

---

## Project Overview

StockPilot provides a centralized platform for managing retail operations across three business locations:

- Ikeja Branch
- Lekki Branch
- Ibadan Branch

The application supports three user roles with different access permissions:

| User Role | Responsibilities |
|---|---|
| Business Owner | Oversees business operations across all branches, manages staff accounts, and accesses business-wide dashboards and reports. |
| Branch Manager | Manages and monitors operations within an assigned branch. |
| Sales Rep | Records sales transactions and accesses permitted sales and product information. |

---

## Key Features

### 1. Authentication and User Management
- Secure login and session management.
- Role-based access control.
- Staff account creation and management.
- Account activation and deactivation.
- Access restrictions based on user roles.

### 2. Business Dashboard
- Business performance overview.
- Key performance indicators.
- Sales and revenue monitoring.
- Branch performance analysis.
- Interactive charts and business insights.
- Filtering of business information.

### 3. Sales Management
- Sales transaction entry.
- Sales record management.
- Sales transaction details.
- Sales performance monitoring.
- Sales history and reporting.

### 4. Inventory Management
- Branch-level inventory monitoring.
- Stock availability tracking.
- Stock movement monitoring.
- Inventory calculations using opening stock, completed purchases, and completed sales.

### 5. Product Management
- Product catalogue management.
- Product creation and updates.
- Product pricing management.
- Product availability across branches.
- Product price history.

### 6. Purchase Management
- Purchase transaction management.
- Supplier-related purchase records.
- Purchase details and quantities.
- Monitoring of completed purchases.

### 7. Customer Management
- Customer record management.
- Customer information maintenance.
- Customer-related transaction records.

### 8. Business Reports
- Business performance reporting.
- Sales and revenue analysis.
- Inventory and product insights.
- Branch-level reporting.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Google Apps Script | Backend logic, server-side operations, and application services |
| Google Sheets | Centralized database and data storage |
| HTML | Application page structure |
| CSS | User interface design and styling |
| JavaScript | Frontend interactions and application functionality |
| Chart.js | Interactive data visualizations |
| Git | Source code version control |
| GitHub | Source code hosting and project documentation |
| VS Code | Local development environment |
| CLASP | Synchronization between local files and Google Apps Script |

---

## System Architecture

StockPilot uses Google Apps Script as its application backend and Google Sheets as its database.

The frontend is built with HTML, CSS, and JavaScript. It communicates with server-side Apps Script functions to retrieve and update business records.

```text
                 STOCKPILOT
                      |
          +-----------+-----------+
          |                       |
      Frontend                 Backend
          |                       |
    HTML / CSS / JS          Google Apps Script
          |                       |
          +-----------+-----------+
                      |
                 Google Sheets
                  Database
                      |
             Business Operations
                      |
       Sales | Inventory | Purchases
       Products | Customers | Reports
```

The application is organized into separate backend and frontend files to support maintainability and easier development.

---

## Database Overview

The project uses a relational-style data structure implemented in Google Sheets.

The original starter dataset contains the following worksheets:

| Worksheet | Description |
|---|---|
| Branches | Business branch information |
| Users | Application users and roles |
| Categories | Product categories |
| Products | Product catalogue and pricing |
| Suppliers | Supplier information |
| Customers | Customer records |
| Opening_Stock | Initial stock quantities by branch |
| Sales | Sales transaction records |
| Sales_Details | Individual products recorded in sales |
| Purchases | Purchase transaction records |
| Purchase_Details | Individual products included in purchases |
| README | Dataset documentation |

The application database uses dedicated worksheets to support its operational modules.

---

## Project Structure

```text
StockPilot_Analytics/
|
|-- apps-script/
|   |-- Backend .js files
|   |-- Frontend .html files
|   |-- appsscript.json
|
|-- assets/
|   |-- Project screenshots and visual assets
|
|-- database/
|   |-- StockPilot database workbook
|
|-- documentation/
|   |-- Project documentation
|
|-- testing/
|   |-- Testing documentation
|
|-- .gitignore
|-- README.md
```

---

## Local Development and Synchronization

The application is developed using Google Apps Script and can be synchronized with the local development environment using Google's CLASP command-line tool.

The local source code is maintained in the `apps-script/` directory.

To download the existing Apps Script project:

```bash
cd apps-script
clasp clone YOUR_SCRIPT_ID
```

To retrieve the latest changes from Google Apps Script:

```bash
clasp pull
```

To deploy local source-code changes to the connected Apps Script project:

```bash
clasp push
```

**Important:** Review local changes before pushing because `clasp push` updates the connected Google Apps Script project.

The `.clasp.json` configuration file is excluded from the public Git repository.

---

## Security and Access Control

StockPilot implements authentication and role-based authorization to protect business operations.

Security measures include:

- Password hashing rather than storing plaintext passwords.
- Session-based authentication.
- Role-based authorization for restricted operations.
- Branch-level access restrictions.
- Login attempt limits and temporary account lockout.
- Server-side validation of protected operations.

Sensitive configuration values are maintained separately from the public source-code repository.

---

## Project Status

**Application Development: Completed**

The core StockPilot application has been developed, including authentication, dashboard, sales, inventory, products, purchases, customers, reports, and user management.

The source code is maintained in this repository, with Google Apps Script serving as the application backend.

---

## Author

**Adekola Babatunde**

GitHub: [@saintworld09](https://github.com/saintworld09)

---

## Project Repository

[View StockPilot on GitHub](https://github.com/saintworld09/StockPilot_Analytics)