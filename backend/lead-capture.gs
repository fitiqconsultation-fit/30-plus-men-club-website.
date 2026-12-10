/**
 * 30 Plus Men's Club – website lead capture
 *
 * Saves every enquiry from the website's Contact form as a new row in the
 * "30 Plus Men's Club – Leads" Google Sheet.
 *
 * Setup (once):
 * 1. Open the sheet "30 Plus Men's Club – Leads" in Google Drive.
 * 2. Extensions → Apps Script. Delete what's there and paste this whole file. Save.
 * 3. Deploy → New deployment → type "Web app".
 *    Execute as: Me.  Who has access: Anyone.  → Deploy → Authorize.
 * 4. Copy the Web app URL (ends in /exec) and put it in SHEET_URL in index.html.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var p = (e && e.parameter) || {};
    var row = headers.map(function (h) {
      if (h === 'Timestamp') return new Date();
      if (h === 'Status') return 'New';
      var v = p[h] == null ? '' : String(p[h]);
      // stop values being read as formulas
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    });
    sheet.appendRow(row);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('30 Plus Men\'s Club lead capture is running.');
}
