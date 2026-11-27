
/**
 * STOCKPILOT
 * Database Management
 *
 * Internal database functions.
 * Functions ending with _ are not directly
 * callable through google.script.run.
 */


/**
 * 1. DATABASE CONNECTION
 */
function getDatabase_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

  if (!spreadsheet) {
    throw new Error("StockPilot database connection failed.");
  }

  return spreadsheet;
}


/**
 * 2. GET WORKSHEET
 */
function getSheet_(sheetName) {
  const spreadsheet = getDatabase_();
  const sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {
    throw new Error("Worksheet not found: " + sheetName);
  }

  return sheet;
}


/**
 * 3. GET ALL RECORDS
 */
function getAllRecords_(sheetName) {
  const sheet = getSheet_(sheetName);
  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    return [];
  }

  const headers = data[0];

  return data.slice(1)
    .filter(row => row.some(value => value !== ""))
    .map(row => {
      const record = {};

      headers.forEach((header, index) => {
        record[header] = row[index];
      });

      return record;
    });
}


/**
 * 4. GET RECORD BY ID
 */
function getRecordById_(sheetName, idColumn, idValue) {
  const records = getAllRecords_(sheetName);

  return records.find(record =>
    String(record[idColumn]) === String(idValue)
  ) || null;
}


/**
 * 5. INSERT RECORD
 */
function insertRecord_(sheetName, record) {
  const sheet = getSheet_(sheetName);
  const lastColumn = sheet.getLastColumn();

  if (lastColumn === 0) {
    throw new Error("Cannot insert into a worksheet without headers.");
  }

  const headers = sheet.getRange(
    1, 1, 1, lastColumn
  ).getValues()[0];

  const newRow = headers.map(header =>
    Object.prototype.hasOwnProperty.call(record, header)
      ? record[header]
      : ""
  );

  sheet.appendRow(newRow);

  return {
    success: true,
    message: "Record inserted successfully."
  };
}


/**
 * 6. UPDATE RECORD
 */
function updateRecord_(sheetName, idColumn, idValue, updates) {
  const sheet = getSheet_(sheetName);
  const data = sheet.getDataRange().getValues();

  if (data.length < 2) {
    throw new Error("No records are available to update.");
  }

  const headers = data[0];
  const idIndex = headers.indexOf(idColumn);

  if (idIndex === -1) {
    throw new Error("ID column not found: " + idColumn);
  }

  const rowIndex = data.findIndex((row, index) =>
    index > 0 &&
    String(row[idIndex]) === String(idValue)
  );

  if (rowIndex === -1) {
    throw new Error("Record not found: " + idValue);
  }

  const updateFields = Object.keys(updates);

  updateFields.forEach(field => {
    if (!headers.includes(field)) {
      throw new Error("Column not found: " + field);
    }

    if (field === idColumn) {
      throw new Error("The record ID cannot be changed.");
    }
  });

  updateFields.forEach(field => {
    const columnIndex = headers.indexOf(field);

    sheet.getRange(
      rowIndex + 1,
      columnIndex + 1
    ).setValue(updates[field]);
  });

  return {
    success: true,
    message: "Record updated successfully."
  };
}


/**
 * 7. CHECK RECORD EXISTENCE
 */
function recordExists_(sheetName, idColumn, idValue) {
  return getRecordById_(
    sheetName,
    idColumn,
    idValue
  ) !== null;
}


/**
 * 8. GET RECORD COUNT
 */
function getRecordCount_(sheetName) {
  const sheet = getSheet_(sheetName);

  return Math.max(0, sheet.getLastRow() - 1);
}


/**
 * 9. TEST DATABASE CONNECTION
 *
 * This remains public so it can be run
 * from the Apps Script editor.
 */
function testDatabaseConnection() {
  const spreadsheet = getDatabase_();
  const requiredSheets = Object.values(SHEET_NAMES);

  const results = requiredSheets.map(sheetName => {
    const sheet = spreadsheet.getSheetByName(sheetName);

    return {
      sheet: sheetName,
      exists: sheet !== null,
      records: sheet
        ? Math.max(0, sheet.getLastRow() - 1)
        : 0
    };
  });

  const missingSheets = results.filter(
    result => !result.exists
  );

  const report = {
    success: missingSheets.length === 0,
    database: spreadsheet.getName(),
    totalWorksheets: results.length,
    worksheets: results
  };

  Logger.log(JSON.stringify(report, null, 2));

  if (missingSheets.length > 0) {
    throw new Error(
      "Missing worksheets: " +
      missingSheets.map(item => item.sheet).join(", ")
    );
  }

  return report;
}
