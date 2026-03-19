# Order Feature Setup Guide

## Problem
You're seeing: `GET /api/orders 500 (Internal Server Error)`

This means the `Order` table hasn't been created in your database yet.

## Solution

### Step 1: Run Database Migration

Navigate to the server directory and run:

```bash
cd server
npm run setup-db
```

This command will:
- ✅ Create the `Order` table in MySQL
- ✅ Create all necessary indexes
- ✅ Create foreign key to User table
- ✅ Regenerate Prisma client

### Step 2: Verify Migration Success

Check the console output. You should see:
```
✅ Migration completed successfully!
✅ Order table created in database
✅ Prisma client regenerated
🎉 Setup complete! Your server is ready to use Orders feature.
```

### Step 3: Restart Server

```bash
npm run dev
```

### Step 4: Test Orders Feature

1. Go to your app
2. Click "Set Order" button
3. Fill in the form and create an order
4. You should see the order appear in the "Active Orders" section

## Alternative Commands

If `npm run setup-db` doesn't work:

```bash
# Option 1: Prisma db push (automatically creates and applies migrations)
npx prisma db push

# Option 2: Prisma migrate deploy (if migrations already exist)
npx prisma migrate deploy

# Option 3: Full migration reset (careful - this deletes data!)
npx prisma migrate reset
```

## Debug

To check database status:

```bash
# Make sure server is running (npm run dev in another terminal)
bash check-db.sh
```

Or manually:

```bash
curl http://localhost:5001/api/debug/db-check
```

You should see:
```json
{
  "success": true,
  "database": "connected",
  "orderTableExists": true,
  "orderCount": 0
}
```

## Common Issues

### "orderTableExists": false

**Solution:** Run `npm run setup-db` to create the table

### "error": "Order model not available"

**Solution:** 
1. Run `npm run setup-db`
2. Restart the server: `npm run dev`

### Connection error

**Solution:** Check your `.env` file has correct `DATABASE_URL`

```bash
cat .env | grep DATABASE_URL
```

Should look like:
```
DATABASE_URL=mysql://user:password@localhost:3306/crypto_trading
```

## What the Order Table Contains

| Column | Type | Description |
|--------|------|-------------|
| id | INT | Primary key |
| userId | INT | Foreign key to User |
| symbol | VARCHAR | BTC, ETH, or SOL |
| type | VARCHAR | Always "LIMIT" |
| tradeType | VARCHAR | BUY or SELL |
| triggerPrice | DECIMAL | Price to trigger order |
| quantity | DECIMAL | Amount to buy/sell |
| status | VARCHAR | ACTIVE, FILLED, or CANCELLED |
| createdAt | DATETIME | Creation timestamp |
| updatedAt | DATETIME | Last update timestamp |

## Features Now Available

✅ Create automatic buy/sell orders
✅ Set trigger prices
✅ View active orders
✅ Cancel orders
✅ Automatic execution when price is hit
✅ Order history

Enjoy your new Order feature! 🎉

