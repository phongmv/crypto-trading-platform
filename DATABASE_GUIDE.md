# How to Check Database & View Tables in MySQL

## Your Database Setup

**Database Name:** `crypto_trading`  
**Host:** `localhost`  
**Port:** `3306`  
**Connection String:** `mysql://user:password@localhost:3306/crypto_trading`

---

## 📋 Tables in Your Database

Your application has 3 main tables:

| Table | Purpose |
|-------|---------|
| `user` | Stores user accounts and balances |
| `portfolio` | Stores user cryptocurrency holdings |
| `transaction` | Records all buy/sell trades |

### Table Structures

```
┌─────────────────────────────────────────┐
│              USER TABLE                 │
├─────────────────────────────────────────┤
│ id (INT)           - Primary Key        │
│ email (VARCHAR)    - Unique email       │
│ password (VARCHAR) - Hashed password    │
│ balance (DECIMAL)  - Available balance  │
│ createdAt          - Account creation   │
│ updatedAt          - Last update        │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│           PORTFOLIO TABLE                                       │
├─────────────────────────────────────────────────────────────────┤
│ id (INT)           - Primary Key                                │
│ userId (INT)       - Foreign Key (User)                         │
│ symbol (VARCHAR)   - BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK│
│ quantity (DECIMAL) - Amount held                                │
│ avgPrice (DECIMAL) - Average buy price                          │
│ createdAt          - When purchased                             │
│ updatedAt          - Last update                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│          TRANSACTION TABLE                                      │
├─────────────────────────────────────────────────────────────────┤
│ id (INT)           - Primary Key                                │
│ userId (INT)       - Foreign Key (User)                         │
│ symbol (VARCHAR)   - BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK│
│ type (ENUM)        - BUY or SELL                                │
│ orderType (ENUM)   - MARKET or LIMIT                            │
│ price (DECIMAL)    - Trade price                                │
│ amount (DECIMAL)   - Quantity traded                            │
│ status (ENUM)      - COMPLETED/PENDING                          │
│ createdAt          - Trade timestamp                            │
│ updatedAt          - Last update                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔧 Method 1: MySQL Command Line

### Prerequisites
Make sure MySQL is installed and running:

```bash
# Check if MySQL is installed
mysql --version

# Start MySQL (macOS with Homebrew)
brew services start mysql

# Or start MySQL manually
mysql.server start
```

### Connect to MySQL

```bash
# Login to MySQL
mysql -u user -p

# Enter password: password
```

### Common Commands

#### 1. **Show all databases**
```sql
SHOW DATABASES;
```

**Output:**
```
+--------------------+
| Database           |
+--------------------+
| crypto_trading     |
| information_schema |
| mysql              |
| performance_schema |
+--------------------+
```

#### 2. **Select your database**
```sql
USE crypto_trading;
```

**Output:**
```
Database changed
```

#### 3. **Show all tables**
```sql
SHOW TABLES;
```

**Output:**
```
+--------------------------+
| Tables_in_crypto_trading |
+--------------------------+
| portfolio                |
| transaction              |
| user                     |
+--------------------------+
```

#### 4. **View table structure**
```sql
DESCRIBE user;
-- OR
DESC user;
```

**Output:**
```
+----------+---------------------+------+-----+---------+----------------+
| Field    | Type                | Null | Key | Default | Extra          |
+----------+---------------------+------+-----+---------+----------------+
| id       | int                 | NO   | PRI | NULL    | auto_increment |
| email    | varchar(191)        | NO   | UNI | NULL    |                |
| password | varchar(191)        | NO   |     | NULL    |                |
| balance  | decimal(65,30)      | NO   |     | 10000   |                |
| createdAt| datetime(3)         | NO   |     | NULL    |                |
| updatedAt| datetime(3)         | NO   |     | NULL    |                |
+----------+---------------------+------+-----+---------+----------------+
```

#### 5. **View all data in a table**
```sql
SELECT * FROM user;
```

**Output:**
```
+----+-------------------+----------------------------------+-------+---------------------+---------------------+
| id | email             | password                         | balance | createdAt           | updatedAt           |
+----+-------------------+----------------------------------+-------+---------------------+---------------------+
| 1  | user@example.com  | hashed_password_here             | 10000 | 2026-03-17 13:00:00 | 2026-03-17 14:30:00 |
+----+-------------------+----------------------------------+-------+---------------------+---------------------+
```

#### 6. **View portfolio for a specific user**
```sql
SELECT * FROM portfolio WHERE userId = 1;
```

**Output:**
```
+----+--------+--------+----------+---------------------+---------------------+
| id | userId | symbol | quantity | avgPrice            | createdAt           |
+----+--------+--------+----------+---------------------+---------------------+
| 1  | 1      | BTC    | 1.50     | 49666.67            | 2026-03-17 13:00:00 |
| 2  | 1      | ETH    | 2.00     | 3000.00             | 2026-03-17 14:00:00 |
+----+--------+--------+----------+---------------------+---------------------+
```

#### 7. **View all transactions**
```sql
SELECT * FROM transaction;
```

#### 8. **Count records in a table**
```sql
SELECT COUNT(*) as total FROM user;
```

#### 9. **View transactions for a user**
```sql
SELECT * FROM transaction WHERE userId = 1 ORDER BY createdAt DESC;
```

#### 10. **Exit MySQL**
```sql
EXIT;
```

---

## 🔧 Method 2: MySQL Workbench (GUI)

### Installation
1. Download MySQL Workbench: https://www.mysql.com/products/workbench/
2. Install it on your Mac

### Steps to View Database

1. **Open MySQL Workbench**
2. **Click "+" next to "MySQL Connections"** or select existing connection
3. **Enter connection details:**
   - Connection Name: `Local` or `crypto_trading`
   - Host: `127.0.0.1`
   - Port: `3306`
   - Username: `user`
   - Password: `password`
4. **Click "Test Connection"** ✅
5. **Click "OK"**
6. **Double-click the connection** to open it
7. **Expand the database** in the left sidebar
8. **See all tables** listed below the database name
9. **Right-click a table** → **"Select Rows - Limit 1000"** to view data

---

## 🔧 Method 3: VS Code MySQL Extension

### Installation
1. Open VS Code
2. Go to Extensions (Cmd + Shift + X)
3. Search for "MySQL"
4. Install "MySQL" by cweijan or "Database Client" by Weijan Chen

### Steps to Connect
1. **Open Command Palette** (Cmd + Shift + P)
2. **Type:** "MySQL: New Connection"
3. **Enter connection details:**
   - Host: `localhost`
   - Port: `3306`
   - User: `user`
   - Password: `password`
   - Database: `crypto_trading`
4. **Connection will appear in left sidebar**
5. **Expand it** to see tables
6. **Right-click a table** → **"Show Table"** to view data

---

## 🔧 Method 4: Prisma Studio (Best for Your Project!)

Since your project uses Prisma ORM, you can use Prisma Studio to view data visually!

### Quick Start

```bash
# Navigate to server directory
cd /Users/jindevmvp/IdeaProjects/crypto-trading-platform/server

# Open Prisma Studio
npx prisma studio
```

**What happens:**
- ✅ A browser window opens automatically
- ✅ Shows all tables and data
- ✅ Easy to add/edit/delete records
- ✅ Visual GUI - no SQL needed
- ✅ Runs on `http://localhost:5555`

### Prisma Studio Features
- 📊 View all tables
- 🔍 Filter and search records
- ➕ Add new records
- ✏️ Edit records
- 🗑️ Delete records
- 🔗 View relationships

---

## 🚀 Recommended Approach for You

Since you're using **Prisma ORM**, I recommend:

### For Quick Checks: Use Prisma Studio
```bash
cd server
npx prisma studio
```
✅ Easiest - no SQL needed  
✅ Visual interface  
✅ Can edit data directly  

### For Complex Queries: Use MySQL CLI
```bash
mysql -u user -p crypto_trading
```
✅ Write custom SQL queries  
✅ More powerful  
✅ Perfect for complex reports  

---

## 📝 Useful SQL Queries

### 1. Check user balance
```sql
SELECT id, email, balance FROM user WHERE id = 1;
```

### 2. View all portfolio holdings
```sql
SELECT 
  u.email,
  p.symbol,
  p.quantity,
  p.avgPrice,
  (p.quantity * p.avgPrice) as totalValue
FROM portfolio p
JOIN user u ON p.userId = u.id
WHERE p.userId = 1;
```

### 3. View trading history
```sql
SELECT 
  u.email,
  t.symbol,
  t.type,
  t.amount,
  t.price,
  (t.amount * t.price) as totalValue,
  t.status,
  t.createdAt
FROM transaction t
JOIN user u ON t.userId = u.id
WHERE t.userId = 1
ORDER BY t.createdAt DESC;
```

### 4. Calculate portfolio value
```sql
SELECT 
  u.email,
  SUM(p.quantity * p.avgPrice) as portfolioValue,
  u.balance as cashBalance,
  (SUM(p.quantity * p.avgPrice) + u.balance) as totalAssets
FROM user u
LEFT JOIN portfolio p ON u.id = p.userId
WHERE u.id = 1
GROUP BY u.id;
```

### 5. View all BUY trades
```sql
SELECT * FROM transaction WHERE type = 'BUY' ORDER BY createdAt DESC;
```

### 6. View all SELL trades
```sql
SELECT * FROM transaction WHERE type = 'SELL' ORDER BY createdAt DESC;
```

### 7. Count trades by type
```sql
SELECT type, COUNT(*) as count FROM transaction GROUP BY type;
```

### 8. Check database size
```sql
SELECT 
  TABLE_NAME,
  ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) as size_mb
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'crypto_trading';
```

---

## 🆘 Troubleshooting

### Can't connect to MySQL
```bash
# Check if MySQL is running
mysql.server status

# Start MySQL if not running
mysql.server start

# Verify on macOS
brew services list | grep mysql
```

### Connection refused error
- Ensure MySQL is running on port 3306
- Check credentials in `.env` file
- Verify DATABASE_URL is correct

### Can't access database
```bash
# Login without password
mysql -u root

# Create database if missing
CREATE DATABASE crypto_trading;

# Create user if missing
CREATE USER 'user'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON crypto_trading.* TO 'user'@'localhost';
FLUSH PRIVILEGES;
```

### Run Prisma migrations if tables don't exist
```bash
cd server
npx prisma migrate deploy
```

---

## ✅ Quick Start Guide

**Fastest way to check your database:**

```bash
# Step 1: Navigate to server
cd server

# Step 2: Open Prisma Studio
npx prisma studio

# Step 3: Browser opens automatically at http://localhost:5555
# Step 4: Click on tables to view data
```

That's it! You'll see all your database data in a nice GUI. 🎉

---

## 📊 What You Should See

After following these steps, you should see:

### User Table
- Email addresses of registered users
- Their account balances
- Account creation dates

### Portfolio Table
- Cryptocurrency holdings (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
- Quantity of each coin
- Average purchase price

### Transaction Table
- All buy/sell trades
- Price and amount for each trade
- Trade status (COMPLETED/PENDING)
- Timestamps

---

## 🎯 Summary

| Method | Ease | Power | Recommended |
|--------|------|-------|-------------|
| **Prisma Studio** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ✅ YES |
| **MySQL CLI** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ✅ For SQL |
| **MySQL Workbench** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ✅ Visual |
| **VS Code Extension** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ✅ Integrated |

**I recommend using Prisma Studio for your project** since you're already using Prisma ORM! 🚀

