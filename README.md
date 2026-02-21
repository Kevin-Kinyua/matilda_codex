# Matilda Digital PDF Store

## Folder Structure

```
matilda_codex/
├── .env.example
├── package.json
├── server.js
├── models/
│   ├── Order.js
│   └── Product.js
├── routes/
│   ├── admin.js
│   ├── download.js
│   └── store.js
├── middleware/
│   ├── requireAdminKey.js
│   └── validateDownloadToken.js
├── views/
│   ├── 404.ejs
│   ├── admin-add-product.ejs
│   ├── cancel.ejs
│   ├── home.ejs
│   ├── partials-head.ejs
│   └── success.ejs
├── public/
│   └── css/
│       └── styles.css
├── private/
│   └── .gitkeep
└── LICENSE
```

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create environment file:
   ```bash
   cp .env.example .env
   ```
3. Update `.env` values for MongoDB, Stripe, and `ADMIN_DASHBOARD_KEY`.
4. Start app:
   ```bash
   npm start
   ```

## Admin Access

Use either of these:
- Query string: `http://localhost:3000/admin/add-product?key=YOUR_ADMIN_DASHBOARD_KEY`
- Header: `x-admin-key: YOUR_ADMIN_DASHBOARD_KEY`

## Stripe Webhook (local)

Use Stripe CLI to forward webhook events:

```bash
stripe listen --forward-to localhost:3000/webhook/stripe
```

Copy generated `whsec_...` into `STRIPE_WEBHOOK_SECRET`.
