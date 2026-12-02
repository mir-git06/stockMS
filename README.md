# StockMS: Inventory & Order Management

A small inventory and order app. Admins manage products, stock and see a dashboard. Staff look up products and place orders.

- **Frontend (`client/`):** Next.js 16.4.6 (App Router) with React 19.3, plain JavaScript and CSS, and lucide-react icons
- **API (`server/`):** Node.js 24 with Express 5, Mongoose 9, zod for validation, jsonwebtoken and bcrypt for sign-in, multer (photo upload), helmet, cors and express-rate-limit
- **Database:** MongoDB 7.0 running as a local one-node replica set

# How to run it

You need **Node.js 24** and **MongoDB 7.0 running as a one-node replica set** (see below).

## 1. MongoDB

MongoDB runs as a local one-node replica set named `rs0`. Orders and cancellations use database transactions, and MongoDB only allows transactions on a replica set.

1. In `mongod.cfg` add (use two spaces, not a tab):
   ```
   replication:
     replSetName: rs0
   ```
2. Restart the MongoDB service.
3. Connect with `mongosh "mongodb://127.0.0.1:27017/?directConnection=true"` and run `rs.initiate()`.
4. Use `MONGODB_URI=mongodb://127.0.0.1:27017/stockms?replicaSet=rs0` in `server/.env`.

## 2. API (port 5000)

```bash
cd server
npm install
cp .env.example .env     # then edit .env: set MONGODB_URI and a long random JWT_SECRET
npm run seed             # creates the two test users and a few sample products (safe to run twice)
npm run dev
```
Check `http://localhost:5000/api/health`. It should return `{"status":"ok"}`.

## 3. Web app (port 3000)

```bash
cd client
npm install
cp .env.example .env.local
npm run dev
```
Open `http://localhost:3000`. `CLIENT_URL` in `server/.env` must be exactly this address, or the browser blocks the API calls (CORS).

# Test logins

These are created by `npm run seed`.

| Role | Email | Password |
|---|---|---|
| Admin | admin@stockms.com | Admin@123 |
| Staff | staff@stockms.com | Staff@123 |

| | Admin | Staff |
|---|---|---|
| See products and stock | yes | yes |
| Add, edit, remove products and sizes | yes | no |
| Add stock | yes | no |
| Add staff accounts | yes | no |
| See and restore removed products | yes | no |
| Place orders | yes | yes |
| See orders | all orders | only their own |
| Cancel an order | any order, any time | own orders, within 24 hours |
| Dashboard | all sales and low stock | their own sales |

# What the system does

## Accounts and roles

- Users sign in with an email and password. There are two roles: **admin** and **staff**.
- Admins add staff accounts on the **Staff** page.
- The API checks the role on every request. The screens also hide what a role cannot use.

## Products and stock

- A product has a name and one or more **sizes**. Each size has its own SKU, size and unit (for example `5` `ml`), price, stock and low-stock level.
- Everyone can browse products and see stock. The list can be searched by product name or SKU and is shown a page at a time.
- Admins can add products, edit the details of a size, rename a product, add a size, and remove a product.
- A product can have a photo (optional). It is chosen when the product is created, and shown next to the name in the product list.
- Removed products are hidden from every list. Admins can see them on the **Removed products** page and restore them.
- Admins add new deliveries on the **Stock** page. Staff can view that page but cannot add stock.

## Orders

- Staff and admins place orders. Each order has a customer name, a customer phone number, and one or more sizes with quantities.
- Products are found with a search box that shows matching sizes as you type. The quantity cannot go above the stock.
- Placing an order lowers the stock. If any item in the order is short of stock, the whole order is rejected and no stock changes.
- Each order keeps the product name, SKU, size and price from the moment it was placed, so later price changes or renames do not change old orders.
- The orders list shows the order id, date, who placed it, status and total. Selecting a row shows the items and the customer.
- Staff see only their own orders. Admins see all orders.
- Orders can be cancelled under the rules in "Cancellation rules" below.

## Dashboard

- **Admin:** all orders and revenue, plus the sizes whose stock is at or below their low-stock level.
- **Staff:** the same numbers, counting only their own orders. They do not see the low-stock list.
- Orders and revenue for each of the last 7 days, and the all-time orders and revenue. Cancelled orders are not counted.

## API protections

- Passwords are stored hashed (bcrypt). Sign-in returns a JWT.
- Request bodies are validated (zod), and ids in URLs are checked.
- Login attempts are limited to 10 per 15 minutes per IP address.
- helmet sets security headers, and CORS allows only the web app's address.

# Assumptions

- **Customers do not log in.** Only staff and admins have accounts. Staff place orders on behalf of a customer.
- **Customer phone numbers have 10 digits.**
- **SKUs are unique across all products** and are stored in capitals.
- **Units come from a fixed list:** ml, l, g, kg, piece, pack.
- **Money is stored as whole paise** and shown in rupees.
- **A product with no sizes can exist,** but it cannot be ordered until a size is added.
- **Stock changes only through an order (down), a cancellation (up), or an admin adding stock (up).** The edit form does not change stock.
- **Low stock means** stock is at or below that size's own low-stock level.
- **Removing a product hides it.** Its SKU stays reserved and old orders keep working.
- **The dashboard days** are calendar days in the Asia/Kolkata timezone, including today.
- **Search** matches the product name (anywhere in the name, ignoring capitals) or the start of a SKU.
- **The login token** is kept in the browser's localStorage and expires after one day.
- **Product photos** are JPEG, PNG or WebP files of up to 2 MB. They are saved in `server/uploads/` and are optional.
- **An order** can have at most 50 different sizes and at most 10,000 of one size.

# AI usage

**Tool:** Claude Code (Anthropic), inside VS Code, for the whole project.

**What I used it for:**
- Reading the brief and listing questions to ask the company.
- Planning the data model, the API, and the order of work.
- Explaining concepts (transactions, replica sets, JWT, validation) so I could decide and explain my choices.
- Suggesting code in small steps. I typed it, ran it and tested it myself, and the AI checked my files for typos and missing imports.
- Drafting parts of this README. I checked it against the app.

**What I decided myself:** the product-with-sizes design, the cancellation rules, customer name and phone being required, the units list, and the separate Stock and Removed products pages.

# Where the AI got it wrong, and how I fixed it

1. The AI proposed a flat product model: one document per product, with a single SKU, price and stock. For different sizes it suggested separate products, such as "Shampoo 5ml" and "Shampoo 10ml".

   I rejected that, because a real store enters the product name once (for example "Sunsilk") and then adds sizes under it, each with its own price and stock. I redesigned the model so a **product holds a list of variants**, and each variant has its own SKU, unit size, price, stock and low-stock level. The brief's per-product fields (SKU, price, stock, low-stock level) now live on each variant. Orders and stock updates work on variants.

2. The AI also made the model stricter than needed: it required every product to have at least one variant, so a product could not be saved without a price and size.

   I removed that rule, because in practice someone may add a product today and enter its sizes and prices later. A product can now exist with no variants. Only variants can be ordered, so a product without any is simply not available to order yet.

3. The AI stored the size as free text in a single field, such as `"5ml"`. Nothing stopped the same unit being typed as "ml", "ML" or "millilitre", and the number could not be filtered or sorted.

   I suggested a master list of units. I kept it simple: a fixed list of allowed units in one shared file (ml, l, g, kg, piece, pack), checked by the API, and shown as a dropdown in the form. Each variant now stores a numeric `size` and a `unit` from that list, for example `5` and `ml`. I did not build a separate Units collection with its own screens, because the brief does not need it.

# Cancellation rules

1. **Staff can cancel only their own orders, and only within 24 hours of placing them.** This lets staff fix a mistake without being able to change older sales.
2. **Admins can cancel any order, at any time.**
3. **Cancelling puts the stock back** on the same sizes (variants) that were sold. The stock update and the status change happen together in one transaction, so both succeed or neither does.
4. **An order that is already cancelled cannot be cancelled again.** This is a safeguard, so the same stock is never added back twice.
5. **Cancelled orders are not deleted.** They stay in the database with the status "cancelled", the time, and who cancelled them, so there is a history.
6. **Cancelled orders are left out of the dashboard's order count and revenue**, so those figures show real sales only.
