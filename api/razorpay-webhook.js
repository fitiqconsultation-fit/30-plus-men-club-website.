// Razorpay webhook relay for the 30 Plus Men's Club website (Vercel function).
// 1. Checks the Razorpay signature (so nobody can fake a payment).
// 2. Forwards the payment to the Google Apps Script, which writes it to the
//    "Payments" tab of "30 Plus Men's Club – Leads" and marks the lead as Paid.
//
// Set these in Vercel → Project → Settings → Environment Variables (never in GitHub):
//   RAZORPAY_WEBHOOK_SECRET  – the same secret you type in Razorpay → Settings → Webhooks
//   SHEET_WEBHOOK_URL        – the Apps Script /exec URL with ?token=... on the end

const crypto = require('crypto');

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end('{"ok":false}');
  }

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sheetUrl = process.env.SHEET_WEBHOOK_URL;
  if (!secret || !sheetUrl) {
    res.statusCode = 500;
    return res.end('{"ok":false,"error":"config missing"}');
  }

  // Read the raw body exactly as Razorpay sent it (needed for the signature)
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks).toString('utf8');

  const sig = req.headers['x-razorpay-signature'] || '';
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
  const ok =
    sig.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  if (!ok) {
    res.statusCode = 400;
    return res.end('{"ok":false,"error":"bad signature"}');
  }

  try {
    // Google answers with a redirect; the script has already run by then.
    const r = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      redirect: 'follow',
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok && data && data.ok) return res.end('{"ok":true}');
  } catch (e) {}

  res.statusCode = 502; // Razorpay will retry later
  return res.end('{"ok":false}');
};
