# StockPilot – Installation and Setup Guide

## 1. Introduction

This guide explains how to set up the StockPilot project locally and connect it to a Google Apps Script project.

StockPilot is built using Google Apps Script, Google Sheets, HTML, CSS, and JavaScript.

The development workflow uses:

- Visual Studio Code for editing source code.
- Git and GitHub for version control.
- Node.js and npm for installing development tools.
- CLASP for synchronizing local files with Google Apps Script.
- Google Sheets as the application's operational database.

## 2. Prerequisites

Before setting up the project, ensure the following tools and accounts are available.

| Requirement | Purpose |
|---|---|
| Google Account | Access to Google Apps Script and Google Sheets. |
| Visual Studio Code | Local source code editing. |
| Git | Version control. |
| Node.js | JavaScript runtime required by CLASP. |
| npm | Package management and CLASP installation. |
| CLASP | Synchronization between local files and Google Apps Script. |

Download the tools from their official websites:

- Visual Studio Code: https://code.visualstudio.com/
- Git: https://git-scm.com/
- Node.js: https://nodejs.org/
- Google Apps Script: https://script.google.com/

## 3. Clone the GitHub Repository

Open a terminal and navigate to the directory where you want to store the project.

Clone the repository:

```bash
git clone https://github.com/saintworld09/StockPilot_Analytics.git
```

Navigate into the project directory:

```bash
cd StockPilot_Analytics
```

Open the project in Visual Studio Code:

```bash
code .
```

The repository contains the application source code, starter dataset, and project documentation.

## 4. Install and Verify Node.js

CLASP requires Node.js and npm.

After installing Node.js, verify the installations:

```bash
node --version
npm --version
```

Both commands should return installed version numbers.

## 5. Install CLASP

Install the Google Apps Script command-line interface globally:

```bash
npm install -g @google/clasp
```

Verify the installation:

```bash
clasp --version
```

## 6. Enable the Google Apps Script API

Before using CLASP, enable the Google Apps Script API for the Google account that will be used for development.

Visit:

https://script.google.com/home/usersettings

Enable the Google Apps Script API setting.

This permission is required for CLASP to access and manage Apps Script projects through the command line.

## 7. Authenticate CLASP

Run:

```bash
clasp login
```

A browser window will open.

Sign in using the Google account associated with the Apps Script project and authorize CLASP when prompted.

After authentication, CLASP can communicate with the authorized Google Apps Script account.

## 8. Connect to a Google Apps Script Project

StockPilot uses a Google Apps Script project connected to a Google Sheets database.

There are two possible approaches.

### Option A: Clone an Existing Apps Script Project

If you already have access to an existing StockPilot Apps Script project, obtain its Script ID.

Open the Apps Script project and navigate to:

**Project Settings → IDs → Script ID**

Open the terminal and navigate to the application's source folder:

```bash
cd apps-script
```

Clone the existing project:

```bash
clasp clone YOUR_SCRIPT_ID
```

Replace `YOUR_SCRIPT_ID` with the actual Script ID.

CLASP downloads the Apps Script source files into the local directory.

If the repository already contains the cloned source files, do not repeat this operation unnecessarily. Use `clasp pull` to retrieve updates from the connected Apps Script project instead.

### Option B: Create a New Google Apps Script Project

If you are setting up an independent copy of StockPilot, create a new Apps Script project.

Visit:

https://script.google.com/

Create a new project and obtain its Script ID from the project settings.

From the local `apps-script` directory, run:

```bash
clasp clone YOUR_NEW_SCRIPT_ID
```

This connects the local directory to the newly created Apps Script project.

**Important:** A new Apps Script project does not automatically contain the operational database. You must also prepare a Google Sheets spreadsheet with the worksheets and column structures required by StockPilot.

Do not connect a development copy to a production spreadsheet unless you intentionally want to work with its data.

## 9. CLASP Synchronization Commands

CLASP supports synchronization between local source files and Google Apps Script.

The main commands are:

| Command | Purpose |
|---|---|
| `clasp pull` | Downloads the latest Apps Script files into the local project. |
| `clasp push` | Uploads local source files to the connected Apps Script project. |
| `clasp status` | Displays the local and remote file status. |
| `clasp open` | Opens the connected Apps Script project in a browser. |
| `clasp logs` | Displays Apps Script execution logs. |

Run CLASP commands from the `apps-script` directory unless otherwise specified.

### Pull Updates

To retrieve the latest remote source files:

```bash
clasp pull
```

### Push Local Changes

After editing and saving local source files:

```bash
clasp push
```

Review your changes before pushing because this operation updates the connected Google Apps Script project.

## 10. Google Sheets Database Preparation

StockPilot uses Google Sheets as its operational database.

The live application connects to the active spreadsheet associated with its Apps Script project.

The database connection is implemented in:

```text
apps-script/Database.js
```

The application uses:

```javascript
SpreadsheetApp.getActiveSpreadsheet()
```

The database must contain the worksheets and column structures expected by the application.

The repository includes a starter dataset:

```text
database/StockPilot_Starter_Dataset_Large.xlsx
```

This workbook can be used as a reference when preparing the database for a new installation.

It contains the following operational worksheets:

- Branches
- Users
- Categories
- Products
- Suppliers
- Customers
- Opening_Stock
- Sales
- Sales_Details
- Purchases
- Purchase_Details

The workbook also contains a README worksheet.

For an independent installation, prepare the corresponding Google Sheets database and ensure its worksheet names and column headers match the application configuration.

The starter dataset should not be assumed to be automatically imported into Google Sheets.

## 11. Local Project Structure

The repository is organized into the following main directories:

```text
StockPilot_Analytics/
│
├── apps-script/
│   ├── Auth.js
│   ├── Cache.js
│   ├── Code.js
│   ├── Configs.js
│   ├── Database.js
│   ├── Dashboard.js
│   ├── Inventory.js
│   ├── Products.js
│   ├── Purchases.js
│   ├── Sales.js
│   ├── Customers.js
│   ├── Reports.js
│   ├── Users.js
│   ├── Index.html
│   └── ...
│
├── assets/
│
├── database/
│   └── StockPilot_Starter_Dataset_Large.xlsx
│
├── documentation/
│
├── testing/
│
├── .gitignore
└── README.md
```

The `apps-script` directory contains the application source code.

The `database` directory contains the starter dataset.

The `documentation` directory contains technical and user documentation.

The `assets` directory is reserved for project images and other supporting resources.

The `testing` directory is reserved for testing documentation and related materials.

## 12. Important Configuration and Security Notes

### CLASP Configuration

CLASP uses a local `.clasp.json` configuration file to identify the connected Google Apps Script project.

This file is excluded from the Git repository through `.gitignore`.

Developers should create their own local CLASP configuration by cloning the Apps Script project.

### Credentials and Sensitive Information

Do not commit the following to GitHub:

- Google authentication tokens.
- Private credentials.
- Passwords.
- API keys.
- Private environment configuration.
- Sensitive production data.

Always review staged files before committing changes.

Useful commands include:

```bash
git status
git diff
git diff --cached
```

## 13. Version Control Workflow

Git is used to manage local changes, while GitHub hosts the remote repository.

After making changes to the project, review and commit them:

```bash
git status
git add .
git commit -m "Describe your changes"
git push origin main
```

Only stage and commit files that are intended to be included in the repository.

CLASP and Git serve different purposes:

- CLASP synchronizes source code with Google Apps Script.
- Git tracks local changes.
- GitHub stores the remote version-controlled repository.

## 14. Running the Application

After preparing the Google Apps Script project and its associated Google Sheets database:

1. Confirm that the required source files are available in the Apps Script project.
2. Confirm that the database spreadsheet contains the required worksheets.
3. Review the application configuration.
4. Use the Apps Script editor to run the database connection test, `testDatabaseConnection()`.
5. Review the execution result and resolve any missing worksheet errors.
6. Deploy the Apps Script project as a web application.
7. Configure deployment access according to the intended users and organizational security requirements.
8. Open the deployed web application URL to access StockPilot.

Deployment settings should be selected carefully. The account under which the web application executes and the users permitted to access it affect its security and data access behavior.

## 15. Troubleshooting

| Issue | Possible Solution |
|---|---|
| `clasp` is not recognized | Confirm that Node.js and CLASP are installed and available in the system PATH. |
| CLASP authentication fails | Run `clasp login` again and confirm that the correct Google account is authorized. |
| Apps Script API access error | Enable the Google Apps Script API in the account settings. |
| Script files are not downloading | Verify the Script ID, account permissions, and current working directory. |
| Database connection fails | Confirm that the Apps Script project is bound to the intended Google Sheets spreadsheet. |
| Worksheet not found | Check that the worksheet name matches the name expected by the application. |
| Application deployment fails | Review Apps Script deployment permissions and execution logs. |

## 16. Conclusion

This setup guide provides the development environment and connection steps required to work with StockPilot locally.

By combining Visual Studio Code, Git, GitHub, CLASP, Google Apps Script, and Google Sheets, developers can maintain the application source code, synchronize changes, and manage the project through a structured development workflow.