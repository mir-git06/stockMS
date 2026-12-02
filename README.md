# StockMS: Inventory & Order Management

A small inventory and order app. Admins manage products, stock and see a dashboard. Staff look up products and place orders.

- **Frontend:** Next.js (App Router, plain JavaScript and CSS), in `client/`
- **API:** Node.js + Express 5, in `server/`
- **Database:** MongoDB with Mongoose

# How to run it

You need **Node.js 20.9 or newer** (built on Node 24) and **MongoDB running as a replica set** (see below).

## 1. MongoDB

Orders and cancellations use database transactions so that stock and orders always change together. MongoDB only allows transactions on a replica set. Pick one:

- **MongoDB Atlas (easiest):** create a free cluster. Atlas clusters are replica sets already. Copy the connection string and use it as `MONGODB_URI` below.
- **Local MongoDB as a one-node replica set:**
  1. In `mongod.cfg` add (use two spaces, not a tab):
     ```
     replication:
       replSetName: rs0
     ```
  2. Restart the MongoDB service.
  3. Connect with `mongosh "mongodb://127.0.0.1:27017/?directConnection=true"` and run `rs.initiate()`.
  4. Use `MONGODB_URI=mongodb://127.0.0.1:27017/stockms?replicaSet=rs0`.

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
| Place orders | yes | yes |
| See orders | all orders | only their own |
| Cancel an order | any order, any time | own orders, within 24 hours |
| Dashboard | yes | no |

# Where the AI got it wrong, and how I fixed it

1. The AI proposed a flat product model: one document per product, with a single SKU, price and stock. For different sizes it suggested separate products, such as "Shampoo 5ml" and "Shampoo 10ml".

   I rejected that, because a real store enters the product name once (for example "Sunsilk") and then adds sizes under it, each with its own price and stock. I redesigned the model so a **product holds a list of variants**, and each variant has its own SKU, unit size, price, stock and low-stock level. The brief's per-product fields (SKU, price, stock, low-stock level) now live on each variant. Orders and stock updates work on variants.

2. The AI also made the model stricter than needed: it required every product to have at least one variant, so a product could not be saved without a price and size.

   I removed that rule, because in practice someone may add a product today and enter its sizes and prices later. A product can now exist with no variants. Only variants can be ordered, so a product without any is simply not available to order yet.

3. The AI stored the size as free text in a single field, such as `"5ml"`. Nothing stopped the same unit being typed as "ml", "ML" or "millilitre", and the number could not be filtered or sorted.

   I suggested a master list of units. I kept it simple: a fixed list of allowed units in one shared file (ml, l, g, kg, piece, pack), checked by the API, and shown as a dropdown in the form. Each variant now stores a numeric `size` and a `unit` from that list, for example `5` and `ml`. I did not build a separate Units collection with its own screens, because the brief does not need it. That would be a next step.

# Cancellation rules

1. **Staff can cancel only their own orders, and only within 24 hours of placing them.** This lets staff fix a mistake without being able to change older sales.
2. **Admins can cancel any order, at any time.**
3. **Cancelling puts the stock back** on the same sizes (variants) that were sold. The stock update and the status change happen together in one transaction, so both succeed or neither does.
4. **An order that is already cancelled cannot be cancelled again.** This is a safeguard, so the same stock is never added back twice.
5. **Cancelled orders are not deleted.** They stay in the database with the status "cancelled", the time, and who cancelled them, so there is a history.
6. **Cancelled orders are left out of the dashboard's order count and revenue**, so those figures show real sales only.
