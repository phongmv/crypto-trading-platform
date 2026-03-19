# Database Documentation - CryptoTrade Platform

## Tổng Quan

Database của CryptoTrade Platform sử dụng **MySQL 8.0+** được quản lý qua **Prisma ORM**. Database lưu trữ thông tin người dùng, portfolio, và transaction history.

## Công Nghệ Sử Dụng

- **MySQL 8.0+** - Relational Database
- **Prisma 5.0** - ORM (Object-Relational Mapping)
- **Decimal.js** - Precise Decimal Calculations

## Database Configuration

### Connection String
```
DATABASE_URL=mysql://user:password@localhost:3306/crypto_trading
```

### Thông Tin Kết Nối
- **Host:** localhost
- **Port:** 3306
- **Database:** crypto_trading
- **Username:** user
- **Password:** password

## Schema Definition (schema.prisma)

### User Model

```prisma
model User {
  id           Int      @id @default(autoincrement())
  email        String   @unique
  password     String
  balance      Decimal  @default(10000)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  Portfolio    Portfolio[]
  Transaction  Transaction[]
}
```

**Trường Chi Tiết:**
- `id` - Primary Key, auto-increment từ 1
- `email` - Email duy nhất (unique constraint)
- `password` - Bcryptjs hashed password
- `balance` - USD balance (Decimal để tránh rounding errors)
- `createdAt` - Timestamp tạo account
- `updatedAt` - Timestamp cập nhật lần cuối

**Constraints:**
- `UNIQUE (email)` - Email không được trùng lặp
- `NOT NULL` - Tất cả các trường bắt buộc

### Portfolio Model

```prisma
model Portfolio {
  id        Int      @id @default(autoincrement())
  userId    Int
  symbol    String
  quantity  Decimal
  avgPrice  Decimal
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  User      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([userId, symbol])
}
```

**Trường Chi Tiết:**
- `id` - Primary Key
- `userId` - Foreign Key tới User
- `symbol` - Cryptocurrency (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
- `quantity` - Số lượng nắm giữ (Decimal)
- `avgPrice` - Giá trung bình khi mua (Decimal)
- `createdAt` - Timestamp mua lần đầu
- `updatedAt` - Timestamp cập nhật lần cuối

**Constraints:**
- `UNIQUE (userId, symbol)` - Mỗi user chỉ có 1 entry cho mỗi symbol
- `FOREIGN KEY (userId)` - Liên kết tới User
- `ON DELETE CASCADE` - Xóa user → xóa portfolio của user

**Dữ Liệu Ví Dụ:**
```
id  | userId | symbol | quantity | avgPrice  | createdAt
----|--------|--------|----------|-----------|-------------------
1   | 1      | BTC    | 1.50     | 49666.67  | 2026-03-17 13:00
2   | 1      | ETH    | 2.00     | 3000.00   | 2026-03-17 14:00
3   | 2      | SOL    | 10.00    | 150.00    | 2026-03-17 15:00
```

### Transaction Model

```prisma
model Transaction {
  id        Int      @id @default(autoincrement())
  userId    Int
  symbol    String
  type      TransactionType
  orderType OrderType
  price     Decimal
  amount    Decimal
  status    TransactionStatus
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  User      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

enum TransactionType {
  BUY
  SELL
}

enum OrderType {
  MARKET
  LIMIT
}

enum TransactionStatus {
  COMPLETED
  PENDING
  CANCELLED
}
```

**Trường Chi Tiết:**
- `id` - Primary Key
- `userId` - Foreign Key tới User
- `symbol` - Cryptocurrency (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
- `type` - BUY hoặc SELL
- `orderType` - MARKET hoặc LIMIT
- `price` - Giá giao dịch (Decimal)
- `amount` - Số lượng giao dịch (Decimal)
- `status` - COMPLETED, PENDING, hoặc CANCELLED
- `createdAt` - Timestamp giao dịch
- `updatedAt` - Timestamp cập nhật

**Dữ Liệu Ví Dụ:**
```
id  | userId | symbol | type | price | amount | status    | createdAt
----|--------|--------|------|-------|--------|-----------|-------------------
1   | 1      | BTC    | BUY  | 50000 | 1.5    | COMPLETED | 2026-03-17 13:00
2   | 1      | ETH    | BUY  | 3000  | 2.0    | COMPLETED | 2026-03-17 14:00
3   | 1      | BTC    | SELL | 50100 | 0.5    | COMPLETED | 2026-03-17 15:00
```

## Relationships (Quan Hệ)

### User → Portfolio (One-to-Many)
```
User (1) ──── (Many) Portfolio
- Một user có thể có nhiều portfolio entries
- Mỗi portfolio entry liên kết tới 1 user
- Xóa user → xóa tất cả portfolio của user
```

### User → Transaction (One-to-Many)
```
User (1) ──---- (Many) Transaction
- Một user có thể có nhiều transactions
- Mỗi transaction liên kết tới 1 user
- Xóa user → xóa tất cả transactions của user
```

## Key Indices

### Primary Keys
- `User.id` (PRIMARY KEY)
- `Portfolio.id` (PRIMARY KEY)
- `Transaction.id` (PRIMARY KEY)

### Unique Constraints
- `User.email` (UNIQUE)
- `Portfolio(userId, symbol)` (UNIQUE)

### Foreign Keys
- `Portfolio.userId` → `User.id`
- `Transaction.userId` → `User.id`

### Recommended Additional Indices
```sql
-- Tìm portfolio nhanh hơn
CREATE INDEX idx_portfolio_userId ON Portfolio(userId);

-- Tìm transactions nhanh hơn
CREATE INDEX idx_transaction_userId ON Transaction(userId);

-- Tìm transactions theo symbol
CREATE INDEX idx_transaction_symbol ON Transaction(symbol);

-- Tìm transactions theo createdAt (cho pagination)
CREATE INDEX idx_transaction_createdAt ON Transaction(createdAt DESC);
```

## Data Types

### Decimal vs Float
**Tại sao dùng Decimal?**
- Floating-point có vấn đề rounding (0.1 + 0.2 ≠ 0.3 trong máy tính)
- Giao dịch tiền tệ cần độ chính xác cao
- Decimal lưu giá trị chính xác mà không mất độ chính xác

**MySQL Decimal Definition:**
```sql
DECIMAL(65, 30)
-- 65: total number of digits
-- 30: number of decimal places
-- Ví dụ: 99999999999999999999999999999999999 . 999999999999999999999999999999
```

### Tính Toán Decimal trong Code

```javascript
const Decimal = require('decimal.js');

// Nhân: 1.5 BTC × $50,000
const quantity = new Decimal('1.5');
const price = new Decimal('50000');
const total = quantity.times(price);  // = 75000

// Trừ: $10,000 - $75,000
const balance = new Decimal('10000');
const newBalance = balance.minus(total);  // = -65000

// Chia (tính average price)
// (1.5 × 50000 + 1.0 × 50100) / (1.5 + 1.0)
const oldQty = new Decimal('1.5');
const oldAvg = new Decimal('50000');
const newQty = new Decimal('1.0');
const newPrice = new Decimal('50100');

const numerator = oldQty.times(oldAvg).plus(newQty.times(newPrice));
const denominator = oldQty.plus(newQty);
const avgPrice = numerator.dividedBy(denominator);
// = (75000 + 50100) / 2.5 = 50040
```

## Database Operations

### Create Operations

#### Tạo User Mới
```sql
INSERT INTO User (email, password, balance)
VALUES ('user@example.com', '$2a$10$...hashed...', 10000);
```

#### Tạo Portfolio Entry (BUY)
```sql
INSERT INTO Portfolio (userId, symbol, quantity, avgPrice)
VALUES (1, 'BTC', 1.5, 50000);
```

#### Tạo Transaction Record
```sql
INSERT INTO Transaction (userId, symbol, type, orderType, price, amount, status)
VALUES (1, 'BTC', 'BUY', 'MARKET', 50000, 1.5, 'COMPLETED');
```

### Read Operations

#### Lấy User theo Email
```sql
SELECT * FROM User WHERE email = 'user@example.com';
```

#### Lấy Portfolio của User
```sql
SELECT * FROM Portfolio WHERE userId = 1;
```

#### Lấy Portfolio của User cho Symbol
```sql
SELECT * FROM Portfolio WHERE userId = 1 AND symbol = 'BTC';
```

#### Lấy Transaction History
```sql
SELECT * FROM Transaction 
WHERE userId = 1 
ORDER BY createdAt DESC 
LIMIT 50;
```

#### Tính Portfolio Value
```sql
SELECT 
  symbol,
  quantity,
  avgPrice,
  (quantity * avgPrice) as totalValue
FROM Portfolio
WHERE userId = 1;
```

### Update Operations

#### Update Balance (SELL Trade)
```sql
UPDATE User 
SET balance = balance + 75000  -- proceeds from selling
WHERE id = 1;
```

#### Update Portfolio Quantity
```sql
UPDATE Portfolio
SET quantity = quantity - 0.5,
    updatedAt = NOW()
WHERE userId = 1 AND symbol = 'BTC';
```

#### Update Average Price (BUY Trade)
```sql
UPDATE Portfolio
SET avgPrice = (quantity * avgPrice + 1.5 * 50000) / (quantity + 1.5),
    quantity = quantity + 1.5,
    updatedAt = NOW()
WHERE userId = 1 AND symbol = 'BTC';
```

### Delete Operations

#### Xóa Portfolio Entry (Quantity = 0)
```sql
DELETE FROM Portfolio
WHERE userId = 1 AND symbol = 'BTC' AND quantity = 0;
```

#### Xóa User (CASCADE - xóa portfolio và transactions)
```sql
DELETE FROM User WHERE id = 1;
-- Portfolio rows with userId = 1 automatically deleted
-- Transaction rows with userId = 1 automatically deleted
```

## Transaction Management

### Database Transactions (ACID)

Khi execute trade, sử dụng transaction để đảm bảo atomicity:

```javascript
const result = await prisma.$transaction(async (tx) => {
  // Step 1: Get user
  const user = await tx.user.findUnique({ where: { id: userId } });
  
  // Step 2: Check balance
  if (user.balance < totalCost) {
    throw new Error('Insufficient balance');
  }
  
  // Step 3: Update balance
  await tx.user.update({
    where: { id: userId },
    data: { balance: newBalance }
  });
  
  // Step 4: Create/Update portfolio
  await tx.portfolio.upsert({
    where: { userId_symbol: { userId, symbol } },
    update: { quantity: newQty, avgPrice: newAvg },
    create: { userId, symbol, quantity: newQty, avgPrice: newAvg }
  });
  
  // Step 5: Create transaction record
  const transaction = await tx.transaction.create({
    data: {
      userId, symbol, type, price, amount, status: 'COMPLETED'
    }
  });
  
  return transaction;
});
```

**Tính chất ACID:**
- **Atomicity** - Tất cả steps thành công hoặc tất cả rollback
- **Consistency** - Database luôn ở state hợp lệ
- **Isolation** - Transactions không ảnh hưởng lẫn nhau
- **Durability** - Dữ liệu được lưu vĩnh viễn

## Database Queries với Prisma

### Create
```javascript
const user = await prisma.user.create({
  data: {
    email: 'user@example.com',
    password: hashedPassword,
    balance: new Decimal('10000')
  }
});
```

### Read
```javascript
const user = await prisma.user.findUnique({
  where: { email: 'user@example.com' }
});

const portfolio = await prisma.portfolio.findMany({
  where: { userId: 1 }
});
```

### Update
```javascript
await prisma.user.update({
  where: { id: 1 },
  data: { balance: newBalance }
});
```

### Delete
```javascript
await prisma.portfolio.delete({
  where: { id: 1 }
});
```

### Upsert (Update or Insert)
```javascript
await prisma.portfolio.upsert({
  where: { userId_symbol: { userId: 1, symbol: 'BTC' } },
  update: { quantity: newQty, avgPrice: newAvg },
  create: { userId: 1, symbol: 'BTC', quantity: newQty, avgPrice: newAvg }
});
```

## Database Migrations

### Tạo Migration
```bash
# Sau khi thay đổi schema.prisma
npx prisma migrate dev --name <migration_name>
```

### Apply Migrations
```bash
npx prisma migrate deploy
```

### Xem Migration History
```bash
npx prisma migrate status
```

## Data Persistence Examples

### Scenario 1: User Signup
```
Input: email=user@example.com, password=SecurePass123
  ↓
Hash password → $2a$10$...
  ↓
INSERT INTO User (email, password, balance)
VALUES ('user@example.com', '$2a$10$...', 10000)
  ↓
Database State:
  User { id: 1, email: 'user@example.com', balance: 10000 }
```

### Scenario 2: BUY 1.5 BTC at $50,000
```
Before:
  User { id: 1, balance: 10000 }
  
Transaction:
  amount = 1.5
  price = 50000
  total = 75000
  
After:
  User { id: 1, balance: -65000 }  (Not in real scenario, just example)
  Portfolio { userId: 1, symbol: 'BTC', quantity: 1.5, avgPrice: 50000 }
  Transaction { userId: 1, symbol: 'BTC', type: 'BUY', amount: 1.5, price: 50000, status: 'COMPLETED' }
```

### Scenario 3: BUY 1.0 BTC more at $50,100
```
Before:
  Portfolio { userId: 1, symbol: 'BTC', quantity: 1.5, avgPrice: 50000 }

Calculation:
  newQty = 1.5 + 1.0 = 2.5
  newAvg = (1.5 × 50000 + 1.0 × 50100) / 2.5
         = (75000 + 50100) / 2.5
         = 125100 / 2.5
         = 50040

After:
  Portfolio { userId: 1, symbol: 'BTC', quantity: 2.5, avgPrice: 50040 }
  Transaction { userId: 1, symbol: 'BTC', type: 'BUY', amount: 1.0, price: 50100, status: 'COMPLETED' }
```

### Scenario 4: SELL 0.5 BTC at $50,200
```
Before:
  User { id: 1, balance: some_value }
  Portfolio { userId: 1, symbol: 'BTC', quantity: 2.5, avgPrice: 50040 }

Calculation:
  proceeds = 0.5 × 50200 = 25100
  newBalance = balance + 25100
  newQty = 2.5 - 0.5 = 2.0
  avgPrice remains 50040 (not affected by sells)

After:
  User { id: 1, balance: previous + 25100 }
  Portfolio { userId: 1, symbol: 'BTC', quantity: 2.0, avgPrice: 50040 }
  Transaction { userId: 1, symbol: 'BTC', type: 'SELL', amount: 0.5, price: 50200, status: 'COMPLETED' }
```

## Backup & Recovery

### Backup Database
```bash
mysqldump -u user -p crypto_trading > backup.sql
```

### Restore from Backup
```bash
mysql -u user -p crypto_trading < backup.sql
```

## Performance Tips

1. **Index Strategy**
   - Index trên Foreign Keys
   - Index trên frequently searched columns
   - Index trên sorting columns

2. **Query Optimization**
   - Sử dụng Prisma select để chỉ lấy cần thiết
   - Batch queries khi có thể
   - Avoid N+1 queries (dùng include/select)

3. **Connection Pooling**
   - Prisma tự quản lý connection pool
   - Default: 5 connections

## Common Issues & Solutions

### Issue: Foreign Key Constraint Failed
**Cause:** Trying to insert/update with non-existent userId
**Solution:** Check userId exists trước khi insert

### Issue: Duplicate Entry for Key
**Cause:** Violating UNIQUE constraint
**Solution:** Check dữ liệu trước khi insert/update

### Issue: Decimal Rounding Errors
**Cause:** Sử dụng float instead of Decimal
**Solution:** Sử dụng Decimal.js cho tất cả tính toán

## Database Viewing Tools

### Prisma Studio
```bash
npx prisma studio
# Opens http://localhost:5555
# Visual interface để view/edit data
```

### MySQL CLI
```bash
mysql -u user -p crypto_trading
SHOW TABLES;
SELECT * FROM User;
DESC Portfolio;
```

### MySQL Workbench
- Download từ mysql.com
- Visual SQL editor
- Query builder

## Environment Setup

### Create Database & User
```sql
CREATE DATABASE crypto_trading;
CREATE USER 'user'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON crypto_trading.* TO 'user'@'localhost';
FLUSH PRIVILEGES;
```

### Initialize with Prisma
```bash
npx prisma migrate deploy  # Creates tables
npm run seed               # Seeds data (optional)
```

## Monitoring & Maintenance

- Regular backups
- Monitor query performance
- Check constraint violations
- Cleanup old transaction records (optional)

## Future Optimizations

1. Add Redis caching for frequently accessed data
2. Add database replication for high availability
3. Add read replicas for reporting queries
4. Add automatic backup scheduling
5. Add query logging and analysis

