/**
 * 30 Plus Men's Club – website leads + Razorpay payments
 *
 * 1. Website Contact form  → new row in the first tab (Leads).
 * 2. Razorpay payment      → new row in the "Payments" tab (created automatically),
 *                            and the matching lead (same phone number) gets Status "Paid – <plan>".
 *
 * Setup / update:
 * 1. Open "30 Plus Men's Club – Leads" → Extensions → Apps Script.
 * 2. Replace everything with this file. Put your token in PAYMENT_TOKEN below. Save.
 * 3. Deploy → Manage deployments → ✏️ Edit → Version: "New version" → Deploy.
 *    (Editing the existing deployment keeps the same /exec URL.)
 */

var PAYMENT_TOKEN = 'PASTE_TOKEN_HERE'; // same token as in Vercel's SHEET_WEBHOOK_URL (?token=...)

// Razorpay amount (in paise) → plan name
var PLANS = {
  5000000: '3 Months with Trainer – full payment',
  1666700: '3 Months with Trainer – monthly instalment',
  2500000: 'Consultation + Workout Plan – full payment',
  833400: 'Consultation + Workout Plan – monthly instalment'
};

var PAYMENT_HEADERS = ['Paid at', 'Payment ID', 'Name', 'Phone', 'Email', 'Amount (₹)', 'Plan', 'Method', 'Matched lead row'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var p = (e && e.parameter) || {};
    if (p.token) {
      if (p.token !== PAYMENT_TOKEN) return json_({ ok: false, error: 'bad token' });
      var evt = JSON.parse((e.postData && e.postData.contents) || '{}');
      return json_(handlePayment_(evt));
    }
    return json_(handleLead_(p));
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('30 Plus Men\'s Club lead capture is running.');
}

// ---------- Leads ----------
function handleLead_(p) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var row = headers.map(function (h) {
    if (h === 'Timestamp') return new Date();
    if (h === 'Status') return 'New';
    return safe_(p[h]);
  });
  sheet.appendRow(row);
  return { ok: true };
}

// ---------- Payments ----------
function handlePayment_(evt) {
  var ev = evt.event || '';
  if (['payment.captured', 'order.paid', 'payment_link.paid'].indexOf(ev) === -1) return { ok: true, skipped: ev };
  var pay = evt.payload && evt.payload.payment && evt.payload.payment.entity;
  if (!pay || !pay.id) return { ok: true, skipped: 'no payment' };

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Payments');
  if (!sheet) {
    sheet = ss.insertSheet('Payments');
    sheet.appendRow(PAYMENT_HEADERS);
    sheet.setFrozenRows(1);
  }

  // Razorpay can send the same payment more than once; skip duplicates
  if (sheet.getLastRow() > 1) {
    var ids = sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (ids[i][0] === pay.id) return { ok: true, duplicate: true };
  }

  var notes = pay.notes || {};
  var name = notes.name || notes.full_name || notes.Name || '';
  var phone = String(pay.contact || notes.phone || '');
  var plan = PLANS[pay.amount] || (pay.description || 'Other');
  var leadRow = markLeadPaid_(phone, plan);

  sheet.appendRow([
    new Date((pay.created_at || Date.now() / 1000) * 1000),
    pay.id,
    safe_(name),
    safe_(phone),
    safe_(pay.email || ''),
    (pay.amount || 0) / 100,
    plan,
    pay.method || '',
    leadRow || 'Not found'
  ]);
  return { ok: true };
}

function markLeadPaid_(phone, plan) {
  var digits = String(phone).replace(/\D/g, '').slice(-10);
  if (digits.length < 10) return '';
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var last = sheet.getLastRow();
  if (last < 2) return '';
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var waCol = headers.indexOf('WhatsApp') + 1, stCol = headers.indexOf('Status') + 1;
  if (!waCol || !stCol) return '';
  var nums = sheet.getRange(2, waCol, last - 1, 1).getValues();
  for (var i = nums.length - 1; i >= 0; i--) { // newest enquiry first
    if (String(nums[i][0]).replace(/\D/g, '').slice(-10) === digits) {
      sheet.getRange(i + 2, stCol).setValue('Paid – ' + plan);
      return i + 2;
    }
  }
  return '';
}

// ---------- helpers ----------
function safe_(v) {
  v = v == null ? '' : String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v; // stop values being read as formulas
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
