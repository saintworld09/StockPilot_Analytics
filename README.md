# StockPilot – Retail Sales and Inventory Management System

**A multi-branch retail sales and inventory management web application built with Google Apps Script and Google Sheets.**

StockPilot is a retail sales and inventory management system designed to help businesses manage daily operations across multiple branches through a centralized platform.

Built around a fictional retail business, **PrimeMart**, the application provides tools for managing sales, inventory, products, purchases, customers, staff accounts, and business performance.

The project demonstrates how business processes, database management, application development, and data-driven reporting can be integrated into a practical business solution.

---

## Project Overview

StockPilot provides a centralized platform for managing retail operations across three business locations:

- Ikeja Branch
- Lekki Branch
- Ibadan Branch

The application supports three user roles with different access permissions:

| User Role | Responsibilities |
|---|---|
| Business Owner | Oversees operations across all branches, manages staff accounts, and accesses business-wide dashboards and reports. |
| Branch Manager | Manages and monitors operations within an assigned branch. |
| Sales Rep | Records sales transactions and accesses permitted sales and product information. |

---

## Key Features

### 1. Authentication and User Management
- Secure login and session management.
- Role-based access control.
- Staff account creation and management.
- Account activation and deactivation.
- Branch-level access restrictions.

### 2. Business Dashboard
- Business performance overview.
- Key performance indicators (KPIs).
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
- Inventory calculations based on opening stock, completed purchases, and completed sales.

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

## Application Screenshots

The following screenshots showcase the application's interface and major functional modules.

### Login Page

![StockPilot Login Page](assets/screenshots/Login-Page.PNG)

### Business Dashboard

| Dashboard Overview 1 | Dashboard Overview 2 |
|---|---|
| ![Dashboard Overview 1](assets/screenshots/dashboard-overview1.PNG) | ![Dashboard Overview 2](assets/screenshots/dashboard-overview2.PNG) |

| Dashboard Overview 3 | Dashboard Overview 4 |
|---|---|
| ![Dashboard Overview 3](assets/screenshots/dashboard_overview3.PNG) | ![Dashboard Overview 4](assets/screenshots/dashboard-overview4.PNG) |

### Sales Management

| Sales Page 1 | Sales Page 2 |
|---|---|
| ![Sales Page 1](assets/screenshots/sales-page1.PNG) | ![Sales Page 2](assets/screenshots/sales-page2.PNG) |

![Sales Page 3](assets/screenshots/sales-page3.PNG)

### Inventory Management

| Inventory Page 1 | Inventory Page 2 |
|---|---|
| ![Inventory Page 1](assets/screenshots/inventory-page1.PNG) | ![Inventory Page 2](assets/screenshots/inventory-page2.PNG) |

![Inventory Page 3](assets/screenshots/inventory-page3.PNG)

### Product Management

| Product Page 1 | Product Page 2 |
|---|---|
| ![Product Page 1](assets/screenshots/product-page1.PNG) | ![Product Page 2](assets/screenshots/product-page2.PNG) |

| Product Page 3 | Product Page 4 |
|---|---|
| ![Product Page 3](assets/screenshots/product-page3.PNG) | ![Product Page 4](assets/screenshots/product-page4.PNG) |

### Purchase Management

| Purchase Page 1 | Purchase Page 2 |
|---|---|
| ![Purchase Page 1](assets/screenshots/purchase-page1.PNG) | ![Purchase Page 2](assets/screenshots/purchase-page2.PNG) |

![Purchase Page 3](assets/screenshots/purchase-page3.PNG)

### Customer Management

| Customer Page 1 | Customer Page 2 |
|---|---|
| ![Customer Page 1](assets/screenshots/customer-page1.PNG) | ![Customer Page 2](assets/screenshots/customer-page2.PNG) |

| Customer Page 3 | Customer Page 4 |
|---|---|
| ![Customer Page 3](assets/screenshots/customer-page3.PNG) | ![Customer Page 4](assets/screenshots/customer-page4.PNG) |

### Business Reports

| Report Page 1 | Report Page 2 |
|---|---|
| ![Report Page 1](assets/screenshots/report-page1.PNG) | ![Report Page 2](assets/screenshots/report-page2.PNG) |

| Report Page 3 | Report Page 4 |
|---|---|
| ![Report Page 3](assets/screenshots/report-page3.PNG) | ![Report Page 4](assets/screenshots/report-page4.PNG) |

### User Management

| User Management Page 1 | User Management Page 2 |
|---|---|
| ![User Management Page 1](assets/screenshots/usermanagementpage.PNG) | ![User Management Page 2](assets/screenshots/usermanagementpage2.PNG) |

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

The frontend is developed with HTML, CSS, and JavaScript. It communicates with server-side Apps Script functions to retrieve, process, and update business records.

```text
                 STOCKPILOT
                      |
          +-----------+-----------+
          |                       |
       Frontend                 Backend
          |                       |
     HTML / CSS / JS       Google Apps Script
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

The application database uses dedicated worksheets to support its operational modules.

---

## Business Workflow

StockPilot connects the major activities involved in retail business operations.

1. Products are created and managed through the product catalogue.
2. Purchases record stock acquired from suppliers.
3. Completed purchases increase available inventory.
4. Sales representatives record customer transactions.
5. Completed sales reduce available inventory.
6. Business dashboards and reports provide insights into sales, revenue, stock levels, and branch performance.

The inventory calculation follows this principle:

**Closing Stock = Opening Stock + Completed Purchases − Completed Sales**

This approach connects purchasing, sales, and inventory records to provide a consistent view of stock availability.

---

## Project Structure

```text
StockPilot_Analytics/
|
|-- apps-script/
|   |-- Backend .gs files
|   |-- Frontend .html files
|   |-- appsscript.json
|
|-- assets/
|   |-- screenshots/
|       |-- Application screenshots
|
|-- database/
|   |-- StockPilot database workbook
|
|-- documentation/
|   |-- ARCHITECTURE.md
|   |-- DATABASE.md
|   |-- SECURITY.md
|   |-- SETUP.md
|   |-- USER_GUIDE.md
|
|-- testing/
|   |-- Testing documentation
|
|-- .gitignore
|-- README.md
```

---

## Project Documentation

Additional documentation is available in the `documentation/` directory.

| Document | Description |
|---|---|
| [Architecture](documentation/ARCHITECTURE.md) | Explains the application's architecture and component organization. |
| [Database](documentation/DATABASE.md) | Describes the database structure and worksheets. |
| [Security](documentation/SECURITY.md) | Documents authentication and access control measures. |
| [Setup Guide](documentation/SETUP.md) | Provides instructions for setting up the application. |
| [User Guide](documentation/USER_GUIDE.md) | Explains how to use the application's features. |

---

## Local Development and Synchronization

The application is developed using Google Apps Script and can be synchronized with a local development environment using Google's CLASP command-line tool.

The local source code is maintained in the `apps-script/` directory.

To download an existing Apps Script project:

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

For complete setup instructions, refer to [SETUP.md](documentation/SETUP.md).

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

For more information, see [SECURITY.md](documentation/SECURITY.md).

---

## Project Status

**Status: Core Application Development Completed**

StockPilot has been developed as a functional, multi-branch retail sales and inventory management application.

The completed application includes:

- Authentication and role-based access control.
- Business dashboard and performance monitoring.
- Sales and purchase transaction management.
- Product and inventory management.
- Customer management.
- Business reporting.
- Staff account management.

The project repository includes the application source code, database workbook, application screenshots, testing materials, and supporting documentation.

---

## Author

**Adekola Babatunde**

GitHub: [@saintworld09](https://github.com/saintworld09)

---

## Project Repository

[View StockPilot on GitHub](https://github.com/saintworld09/StockPilot_Analytics)
