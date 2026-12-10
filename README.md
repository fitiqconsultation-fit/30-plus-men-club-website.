# 30 Plus Men Club website

Static website for 30 Plus Men Club (fitness coaching for men over 30).

- `index.html` – the whole site (Home, About, Transformations, Programs, Contact Us)
- `img/` – photos

No build step. On Vercel: import this repo, Framework Preset "Other", leave build command empty, output directory `./`.

## Leads and payments → Google Sheet
- Contact form posts to the Apps Script web app (`SHEET_URL` in index.html). Script: `backend/lead-capture.gs`.
- Razorpay payments: Razorpay webhook → `/api/razorpay-webhook` (this Vercel project) → Apps Script → "Payments" tab, lead marked Paid.
- Vercel environment variables (never commit these): `RAZORPAY_WEBHOOK_SECRET`, `SHEET_WEBHOOK_URL` (the /exec URL + `?token=...`).
