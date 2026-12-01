# AC Store

AC Store is a full-stack fashion and electronics shop built with React, React Router, Node.js, Express and MySQL. It has separate shop, product, account, checkout, order-history and admin pages; customer orders and inventory are stored together in MySQL.

## Features

- Fashion & Lifestyle and Electronics & Tech catalogs, with product search and detail pages.
- Customer registration, sign-in and order history.
- Persistent shopping bags and checkout with server-calculated RWF totals.
- Manual mobile-money payment (confirmed by an admin) and cash on delivery.
- MySQL stock reservation when an order is placed; stock is restored if an unshipped order is cancelled.
- Role-based admin accounts: owner, catalog manager, orders & delivery, and sales analyst.
- Product and stock management, delivery zones/fees, order/payment status updates, low-stock alerts and sales analytics.
- Responsive layouts for mobile and desktop.

Payment gateway APIs are not connected. WhatsApp inquiries and preview-mode order requests use the store number `+250 781 991 463` by default; override it with `WHATSAPP_NUMBER` in the server environment. Preview-mode requests open WhatsApp but are not stored as orders. A working MySQL connection is required for customer accounts, recorded orders and admin management.

## Setup

Requirements: Node.js 20+ and MySQL 8+ or XAMPP MariaDB 10.4.32+ (validated with XAMPP MariaDB 10.4.32).

1. Install dependencies from the project root:

   ```powershell
   npm install
   npm --prefix server install
   ```

2. Run `server/schema.sql` in MySQL. It creates the `ac_store` database, tables, two editable sample delivery zones, and a starter product catalog.

3. Copy the server environment template:

   ```powershell
   Copy-Item server\.env.example server\.env
   ```

4. Edit `server\.env` and set your MySQL credentials, a private `JWT_SECRET` of at least 32 characters, an owner login identifier in `OWNER_EMAIL` (it can be a username such as `acrocoder` or an email address), and a unique owner password of at least 12 characters. Optionally add `MOBILE_MONEY_NUMBER`, `MOBILE_MONEY_INSTRUCTIONS`, and `WHATSAPP_NUMBER` (international format, digits with an optional leading `+`). Do not commit this file or share its secrets.

5. Start the storefront and API:

   ```powershell
   npm run dev
   ```

   Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The API runs on port 4000. Restart the API after changing `.env` and once MySQL is ready; startup creates the owner account if it does not already exist.

6. Customers can create an account from **Sign in**. Open `/admin/login` and use the owner credentials from step 4 to enter the admin dashboard. The owner can create role-limited staff accounts.

Delivery zones start with example fees for Kigali and outside Kigali. Update those amounts in **Admin → Delivery zones** before accepting orders.

## Production

Run `npm run build`, then `npm start`. The API serves the built React application from `dist` and the API under `/api`.

If MySQL is not configured, the storefront shows a demo catalog. Customers can prepare a WhatsApp order request from checkout, but product availability and delivery costs must be confirmed by the store and the request is not saved in the admin. Customer accounts, confirmed orders, live inventory and admin tools require MySQL to be configured and running.
