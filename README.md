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

**Where the AI got it wrong, and how I fixed it:**

1. **Flat product model.** It proposed one SKU, price and stock per product, with separate products per size ("Shampoo 5ml", "Shampoo 10ml"). I changed it so a product holds a list of variants, because a store enters the name once and adds sizes under it.
2. **Too strict.** It required at least one variant per product. I removed the rule so a product can be added first and its sizes later.
3. **Size as free text.** It stored size as a string like `"5ml"`, so "ml", "ML" and "millilitre" could all appear. I replaced it with a numeric size plus a unit from a fixed list.
4. **Photo missing on edit.** It added photo upload only when creating a product. I noticed there was no way to change a photo, and added a "Replace photo" input to the edit form.
5. **Payment details missing.** Orders had no record of how the customer paid. I asked for it, and orders now store the payment method (cash, UPI or card).
6. **Phone field accepted letters.** It only checked the phone number at submit time. I made the field accept digits only as you type.
7. **Wrong payment default.** It first made an empty "amount paid" box mean "paid in full". I disagreed, since empty should mean empty, and in the end removed that field and kept only the payment method.

## Left out

No automated tests, no deployed link, and photos are stored on local disk rather than cloud storage.
