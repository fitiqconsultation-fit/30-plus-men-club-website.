# 30 Plus Men Club website

Static website for 30 Plus Men Club (fitness coaching for men over 30).

- `index.html` – the whole site (Home, About, Transformations, Programs, Contact Us)
- `img/` – photos

No build step. On Vercel: import this repo, Framework Preset "Other", leave build command empty, output directory `./`.

## Leads → Google Sheet
- Contact form posts to the Apps Script web app (`SHEET_URL` in index.html). Script: `backend/lead-capture.gs`.
- Status column is a Paid / Not paid dropdown that the team updates by hand after checking Razorpay.
