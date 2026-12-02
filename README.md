# StockMS: Inventory & Order Management

A small store app. **Admins** manage products, stock and staff, and see a dashboard. **Staff** look up products and place orders.

**Stack:** Next.js 16 (client) · Node.js 24 + Express 5 (API) · MongoDB 7 (single-node replica set, needed for transactions)

## Setup

Needs Node.js 24 and MongoDB 7.

### 1. MongoDB replica set
Orders use transactions, which MongoDB allows only on a replica set.
1. In `mongod.cfg` add (two spaces, no tabs):
   ```
   replication:
     replSetName: rs0
   ```
2. Restart the MongoDB service.
3. Run `mongosh "mongodb://127.0.0.1:27017/?directConnection=true"`, then `rs.initiate()`.

### 2. API (port 5000)
```bash
cd server
npm install
cp .env.example .env     # set MONGODB_URI=mongodb://127.0.0.1:27017/stockms?replicaSet=rs0 and a long random JWT_SECRET
npm run seed             # creates the test users and sample products (safe to run twice)
npm run dev
```
Check: http://localhost:5000/api/health returns `{"status":"ok"}`.

### 3. Web app (port 3000)
```bash
cd client
npm install
cp .env.example .env.local
npm run dev
```
Open http://localhost:3000. `CLIENT_URL` in `server/.env` must be exactly `http://localhost:3000`, or the browser blocks API calls (CORS).

## Test logins

| Role | Email | Password |
|---|---|---|
| Admin | admin@stockms.com | Admin@123 |
| Staff | staff@stockms.com | Staff@123 |

| | Admin | Staff |
|---|---|---|
| View products and stock | yes | yes |
| Add, edit, remove, restore products; add stock; add staff | yes | no |
| Place orders | yes | yes |
| See orders | all | own only |
| Cancel orders | any, any time | own, within 24 hours |
| Dashboard | all sales + low stock | own sales |

## Features

- **Products:** a product has a name, an optional photo, and one or more **sizes (variants)**. Each size has its own SKU, size and unit, price, stock and low-stock level.
- **Search:** by name or SKU, paginated, so it stays fast with thousands of products.
- **Orders:** customer name and phone, one or more sizes with quantities, and how the customer paid (cash, UPI or card).
- **Dashboard:** low-stock sizes, plus orders and revenue for each of the last 7 days.

## How correctness is handled

- **Stock never goes below zero:** stock is reduced with one conditional update (`stock >= quantity`), so two staff ordering at the same time cannot oversell.
- **All or nothing:** an order is placed inside a transaction. If any item is short, nothing is saved and no stock changes.
- **Past orders keep the price charged:** each order stores a copy of the name, SKU, size and price at the time of sale.
- **Money** is stored as whole paise and shown in rupees.
- **Security:** bcrypt password hashing, JWT sign-in, role checks on every API request, zod validation, login rate limit (10 per 15 min), helmet, CORS limited to the web app, and photo uploads checked by type, size and file content.

## Cancellation rules

1. Staff can cancel only their own orders, within 24 hours of placing them.
2. Admins can cancel any order at any time.
3. Cancelling puts the stock back on the same sizes, in the same transaction as the status change.
4. A cancelled order cannot be cancelled again, so stock is never added back twice.
5. Cancelled orders are kept (status, time, who cancelled) but left out of dashboard counts and revenue.

## Assumptions

- Customers do not log in. Staff enter the customer's name and 10-digit phone.
- SKUs are unique across all products and stored in capitals. Units come from a fixed list: ml, l, g, kg, piece, pack.
- Removing a product only hides it. Admins can restore it, and old orders still work.
- Stock changes only by an order (down), a cancellation (up), or an admin adding stock (up). The edit form does not change stock.
- Low stock means stock is at or below that size's low-stock level.
- Dashboard days are calendar days in Asia/Kolkata, including today.
- Photos are optional JPEG, PNG or WebP files up to 2 MB, saved in `server/uploads/`.
- An order has at most 50 sizes and at most 10,000 of one size.
- The login token is kept in localStorage and expires after one day.

## AI usage

I used **Claude Code** for rapid development and planning: breaking down the brief, planning the data model and API, and suggesting code that I reviewed, ran and tested myself.

**Where the AI got it wrong:** it proposed a flat model with one SKU, price and stock per product, and separate products for each size (for example "Shampoo 5ml" and "Shampoo 10ml"). I changed it so a product holds a list of variants, because a store enters the name once and adds sizes under it. It also required at least one variant per product and stored size as free text such as `"5ml"`. I removed the first rule and replaced the text with a numeric size plus a unit from a fixed list.

## Left out

No automated tests, no deployed link, and photos are stored on local disk rather than cloud storage.
