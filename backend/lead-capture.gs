/**
 * 30 Plus Men's Club – website lead capture
 *
 * Saves every enquiry from the website's Contact form as a new row in the
 * "30 Plus Men's Club – Leads" Google Sheet. The Status column gets a
 * Paid / Not paid dropdown (starts as "Not paid"); the team changes it by hand
 * after checking Razorpay.
 *
 * Setup / update:
 * 1. Open the sheet → Extensions → Apps Script. Replace everything with this file. Save.
 * 2. Deploy → Manage deployments → ✏️ Edit → Version: "New version" → Deploy.
 *    (Editing the existing deployment keeps the same /exec URL.)
 */

var STATUS_OPTIONS = ['Not paid', 'Paid'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var p = (e && e.parameter) || {};
    var row = headers.map(function (h) {
      if (h === 'Timestamp') return new Date();
      if (h === 'Status') return STATUS_OPTIONS[0];
      var v = p[h] == null ? '' : String(p[h]);
      return /^[=+\-@]/.test(v) ? "'" + v : v; // stop values being read as formulas
    });
    sheet.appendRow(row);

    var statusCol = headers.indexOf('Status') + 1;
    if (statusCol) {
      var rule = SpreadsheetApp.newDataValidation()
        .requireValueInList(STATUS_OPTIONS, true)
        .setAllowInvalid(false)
        .build();
      sheet.getRange(sheet.getLastRow(), statusCol).setDataValidation(rule);
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('30 Plus Men\'s Club lead capture is running.');
}
