# StockPilot – System Architecture

## 1. Overview

StockPilot is a web-based retail sales and inventory management system developed using Google Apps Script, Google Sheets, HTML, CSS, and JavaScript.

The application is designed to support retail business operations across multiple branches. It provides a centralized platform for managing sales, inventory, products, purchases, customers, reports, and user accounts.

StockPilot uses Google Sheets as its database and Google Apps Script as its server-side application layer. The frontend communicates with the backend through Google's `google.script.run` interface.

## 2. Architecture Design

StockPilot follows a client-server architecture consisting of three main layers:

1. **Presentation Layer:** The frontend interface users interact with.
2. **Application Layer:** Google Apps Script functions responsible for business logic, authentication, and application operations.
3. **Data Layer:** Google Sheets, which stores the application's operational records.

### Architecture Diagram

```mermaid
flowchart TB
    U["Application Users"]
    
    subgraph PL["Presentation Layer"]
        UI["HTML, CSS and JavaScript"]
        PAGES["Dashboard, Sales, Inventory, Products, Purchases, Customers, Reports and User Management"]
    end

    subgraph AL["Application Layer"]
        ENTRY["Code.js - Application Entry Point"]
        AUTH["Authentication and Access Management"]
        MODULES["Application Modules and Business Logic"]
        DB["Database.js - Database Operations"]
    end

    subgraph DL["Data Layer"]
        GS["Google Sheets Database"]
        TABLES["Branches, Users, Products, Sales, Purchases, Customers and Other Records"]
    end

    U --> UI
    UI --> PAGES
    PAGES <-->|"google.script.run"| MODULES
    ENTRY --> UI
    MODULES --> AUTH
    MODULES --> DB
    DB <--> GS
    GS --- TABLES
```

## 3. Presentation Layer

The presentation layer provides the user interface for interacting with StockPilot.

It is built with:

- HTML for page structure.
- CSS for styling and responsive layouts.
- JavaScript for frontend interactions and application behavior.
- Chart.js for data visualization.

The interface is organized into separate pages and supporting scripts to make the application easier to maintain.

The main application areas include:

- Dashboard
- Sales Management
- Inventory Management
- Product Management
- Purchase Management
- Customer Management
- Reports
- User Management

The frontend communicates with the server-side application using `google.script.run`. This allows users to perform operations such as retrieving records, submitting forms, updating information, and loading dashboard data without directly accessing the database.

## 4. Application Layer

The application layer is built with Google Apps Script and handles the server-side operations of StockPilot.

It is responsible for:

- User authentication and session management.
- Role-based access control.
- Business operations and validation.
- Sales and purchase processing.
- Product and inventory management.
- Customer management.
- Dashboard and report data retrieval.
- Communication between the frontend and database.

### Application Entry Point

The `Code.js` file contains the main web application entry point.

The `doGet()` function loads the `Index.html` template, evaluates it, and sets the application title.

The `include(filename)` function allows other HTML files to be included in application templates. This supports the modular organization of the frontend.

### Application Modules

The server-side source code is organized into separate files for different responsibilities.

Examples include:

| File | Responsibility |
|---|---|
| `Auth.js` | Authentication and access management |
| `Database.js` | Database connection and record operations |
| `Configs.js` | Application configuration |
| `Cache.js` | Caching operations |
| `Dashboard.js` | Dashboard data operations |
| `Sales.js` | Sales-related operations |
| `Inventory.js` | Inventory-related operations |
| `Products.js` | Product management |
| `Purchases.js` | Purchase management |
| `Customers.js` | Customer management |
| `Reports.js` | Reporting operations |
| `Users.js` | User management |

The HTML and frontend JavaScript files are also separated into page-specific files to improve maintainability.

## 5. Data Layer

StockPilot uses Google Sheets as its operational database.

The application connects to the active spreadsheet through the Apps Script `SpreadsheetApp` service.

The database operations are centralized in `Database.js`, which provides reusable internal functions for interacting with worksheets.

These operations include:

- Retrieving records from worksheets.
- Finding individual records using their identifiers.
- Inserting new records.
- Updating existing records.
- Checking whether records exist.
- Counting records in worksheets.
- Testing the database connection and checking required worksheets.

The database layer uses worksheet headers to map spreadsheet rows into JavaScript records. This allows application modules to work with structured records instead of manually processing spreadsheet columns each time.

### Database Connection

The application uses:

```javascript
SpreadsheetApp.getActiveSpreadsheet()
```

This connects the application to the spreadsheet associated with the bound Apps Script project.

The database connection and worksheet retrieval functions also check for missing spreadsheets and worksheets and return errors when required resources are unavailable.

## 6. Frontend-to-Backend Communication

StockPilot uses Google's `google.script.run` interface to communicate between the frontend and server-side Apps Script functions.

The general communication flow is:

1. A user performs an action on the interface.
2. Frontend JavaScript initiates a server-side function call.
3. Google Apps Script executes the requested operation.
4. The application processes the request and interacts with Google Sheets when necessary.
5. The server returns the result to the frontend.
6. The frontend updates the interface based on the returned result.

This communication approach separates frontend interactions from backend processing and database operations.

## 7. User Roles and Access Control

StockPilot supports three application roles:

| User Role | Access Description |
|---|---|
| Business Owner | Has organization-wide access to business operations and management features. |
| Branch Manager | Manages and monitors operations within an assigned branch. |
| Sales Rep | Performs sales-related activities within the permitted branch scope. |

Access to application features and records is controlled through role-based authorization.

The Business Owner has access to organization-wide management capabilities, while Branch Managers and Sales Representatives operate within their assigned permissions.

User management functionality allows the Business Owner to create and manage Branch Manager and Sales Representative accounts.

## 8. Inventory Calculation

StockPilot uses a transaction-based approach to calculate inventory balances.

The general stock calculation is:

**Current Stock = Opening Stock + Completed Purchases − Completed Sales**

Only completed purchase and sales transactions are included in this calculation.

This approach allows inventory balances to reflect the movement of stock through business operations.

## 9. Development and Source Code Management

StockPilot is developed using Google Apps Script, with the source code maintained locally and version-controlled through Git.

The development workflow uses:

- **Visual Studio Code:** Local source code editing.
- **CLASP:** Synchronization between local files and the Google Apps Script project.
- **Git:** Local version control.
- **GitHub:** Remote source code repository.

These tools serve different purposes:

- CLASP synchronizes local application files with Google Apps Script.
- Git tracks changes to the local project.
- GitHub stores the version-controlled project remotely.

The `.clasp.json` configuration file is excluded from the Git repository because it contains project-specific configuration.

## 10. Technology Stack

| Technology | Purpose |
|---|---|
| Google Apps Script | Server-side application development |
| Google Sheets | Operational database |
| HTML | Frontend structure |
| CSS | Interface styling |
| JavaScript | Frontend interactions and application logic |
| Chart.js | Dashboard data visualization |
| Visual Studio Code | Local development environment |
| CLASP | Google Apps Script source synchronization |
| Git | Version control |
| GitHub | Source code hosting |

## 11. Architecture Summary

StockPilot uses a modular client-server architecture built around the Google Apps Script ecosystem.

The frontend provides the user interface, the application layer handles business logic and authorization, and Google Sheets serves as the operational data store.

Separating these responsibilities makes the application easier to maintain, extend, and manage as additional retail business requirements are introduced.