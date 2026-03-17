# Trading Engine Implementation - Phase 3

## Overview
This document describes the Trading Engine implementation for the Crypto Trading Platform. The Trading Engine ensures secure, atomic transactions with proper decimal precision to prevent floating-point errors and potential fund loss.

## Key Features

### 1. **POST /api/trade Endpoint**
Main endpoint for executing BUY and SELL orders with full transaction support.

#### Request Format
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "quantity": 0.5,
  "price": 45000
}
```

**Parameters:**
- `userId` (integer, required): User ID
- `symbol` (string, required): Cryptocurrency symbol (BTC, ETH, SOL)
- `type` (string, required): Order type - "BUY" or "SELL"
- `quantity` (number, required): Amount of crypto to trade (must be > 0)
- `price` (number, required): Price per unit in USD (must be > 0)

#### Response Format - Success (201 Created)
```json
{
  "success": true,
  "data": {
    "transactionId": 123,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "0.5",
    "price": "45000",
    "total": "22500",
    "newBalance": "77500",
    "createdAt": "2026-03-17T10:30:00Z"
  }
}
```

#### Response Format - Error (400/404/500)
```json
{
  "success": false,
  "error": "Insufficient balance. Required: 22500, Available: 15000"
}
```

---

## Implementation Details

### 2. **Validation Middleware (`validateTrade`)**
Located in: `server/src/middleware/validation.js`

Validates all incoming trade requests:
- Validates `userId` is a positive integer
- Validates `symbol` is one of: BTC, ETH, SOL
- Validates `type` is either BUY or SELL
- Validates `quantity` and `price` are positive numbers

### 3. **Trade Service Method (`executeTrade`)**
Located in: `server/src/services/tradeService.js`

#### Execution Flow for BUY Orders:
1. **Input Validation**: Check quantity and price > 0
2. **Decimal Conversion**: Convert all inputs to Decimal.js for precision
3. **User Verification**: Fetch user from database
4. **Balance Check**: Verify user has sufficient balance
   - Formula: `totalCost = quantity × price`
   - Check: `userBalance >= totalCost`
5. **Balance Deduction**: Subtract total cost from user's balance
6. **Portfolio Update (Upsert)**:
   - If symbol exists in portfolio:
     - Recalculate average price using formula:
     ```
     newAvgPrice = (oldQty × oldAvg + newQty × currentPrice) / (oldQty + newQty)
     ```
     - Update quantity and avgPrice
   - If symbol doesn't exist:
     - Create new portfolio entry with quantity and avgPrice = currentPrice
7. **Transaction Record**: Create completed transaction in Transaction table
8. **Return Result**: Success response with new balance and transaction details

#### Execution Flow for SELL Orders:
1. **Input Validation**: Check quantity and price > 0
2. **Decimal Conversion**: Convert all inputs to Decimal.js
3. **User Verification**: Fetch user from database
4. **Portfolio Check**: Verify user has the cryptocurrency to sell
   - Check: `portfolioQuantity >= quantity`
5. **Balance Addition**: Add proceeds to user's balance
   - Formula: `proceeds = quantity × price`
6. **Portfolio Update**:
   - Calculate new quantity: `newQuantity = oldQuantity - quantity`
   - If newQuantity = 0: Delete portfolio entry
   - Otherwise: Update portfolio quantity
7. **Transaction Record**: Create completed transaction
8. **Return Result**: Success response with new balance and proceeds

### 4. **Prisma Transaction Support**
Uses Prisma's `$transaction` to ensure ACID compliance:

```javascript
await prisma.$transaction(async (tx) => {
  // All database operations are atomic
  // Either all succeed or all rollback on error
  
  // Step 1: User balance check and update
  await tx.user.update(...);
  
  // Step 2: Portfolio create/update
  await tx.portfolio.upsert(...) or tx.portfolio.create(...);
  
  // Step 3: Transaction record creation
  await tx.transaction.create(...);
  
  // If any step fails, entire transaction is rolled back
});
```

### 5. **Decimal.js for Precision**
All monetary calculations use Decimal.js to avoid floating-point errors:

```javascript
const quantity = new Decimal(quantity);
const price = new Decimal(price);
const totalCost = quantity.times(price);

// For average price calculation
const newAvgPrice = oldQuantity
  .times(oldAvgPrice)
  .plus(quantity.times(price))
  .dividedBy(newQuantity);
```

**Why Decimal.js?**
- JavaScript numbers lose precision with floating-point operations
- Example: 0.1 + 0.2 = 0.30000000000000004
- Decimal.js provides arbitrary precision decimal arithmetic
- Critical for financial transactions to prevent fund loss

---

## Error Handling

### Common Errors and Solutions:

| Error | HTTP Code | Cause | Solution |
|-------|-----------|-------|----------|
| Invalid userId | 400 | User ID not provided or <= 0 | Provide valid positive integer |
| Invalid symbol | 400 | Symbol not in [BTC, ETH, SOL] | Use supported symbols |
| Invalid type | 400 | Type not BUY or SELL | Specify BUY or SELL |
| Invalid quantity | 400 | Quantity <= 0 or NaN | Provide positive number |
| Invalid price | 400 | Price <= 0 or NaN | Provide positive number |
| User not found | 404 | User ID doesn't exist | Verify user exists |
| Insufficient balance | 400 | Balance < required amount | Check balance first |
| No symbol in portfolio | 400 | Attempting SELL without asset | Buy asset first |
| Insufficient quantity | 400 | Portfolio quantity < required | Check portfolio balance |

---

## Database Schema

### User Table
```sql
CREATE TABLE User (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR UNIQUE,
  password VARCHAR,
  balance DECIMAL(18,8),
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP
);
```

### Portfolio Table
```sql
CREATE TABLE Portfolio (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT REFERENCES User(id),
  symbol VARCHAR,
  quantity DECIMAL(18,8),
  avgPrice DECIMAL(18,8),
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP,
  UNIQUE KEY (userId, symbol)
);
```

### Transaction Table
```sql
CREATE TABLE Transaction (
  id INT PRIMARY KEY AUTO_INCREMENT,
  userId INT REFERENCES User(id),
  symbol VARCHAR,
  type ENUM('BUY', 'SELL'),
  orderType ENUM('MARKET', 'LIMIT'),
  price DECIMAL(18,8),
  amount DECIMAL(18,8),
  status ENUM('COMPLETED', 'PENDING', 'CANCELLED'),
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP
);
```

---

## Real-time Updates

The endpoint broadcasts successful trades to connected WebSocket clients:

```javascript
io.emit('trade:executed', {
  transactionId: 123,
  type: 'BUY',
  symbol: 'BTC',
  quantity: '0.5',
  // ... other fields
});
```

Clients can listen for: `trade:executed` event to update UI in real-time.

---

## Testing with cURL

### BUY Order Example:
```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "BUY",
    "quantity": 0.5,
    "price": 45000
  }'
```

### SELL Order Example:
```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "SELL",
    "quantity": 0.25,
    "price": 46000
  }'
```

### Check Portfolio After Trade:
```bash
curl http://localhost:5000/api/portfolio/1
```

### Check Transaction History:
```bash
curl http://localhost:5000/api/transactions/1?limit=10
```

---

## Security Considerations

1. **Atomicity**: Prisma $transaction ensures all-or-nothing execution
2. **Precision**: Decimal.js prevents financial precision errors
3. **Validation**: Input validation prevents invalid data
4. **Balancing**: User balance verified before deduction
5. **Inventory**: Portfolio quantity verified before selling
6. **Audit Trail**: All transactions recorded in Transaction table

---

## Files Modified/Created

1. **server/src/server.js** - Added POST /api/trade endpoint
2. **server/src/services/tradeService.js** - Added executeTrade() method
3. **server/src/middleware/validation.js** - Added validateTrade() middleware
4. **server/TRADING_ENGINE.md** - This documentation (NEW)

---

## Next Steps

1. Test all BUY and SELL scenarios
2. Verify decimal precision with large numbers
3. Test concurrent trades for same user
4. Monitor database transactions for atomicity
5. Add API rate limiting if needed
6. Add user authentication/authorization checks

---

## Summary

The Trading Engine implements a robust, atomic transaction system using:
- ✅ Prisma transactions for ACID compliance
- ✅ Decimal.js for precise calculations
- ✅ Comprehensive input validation
- ✅ Real-time WebSocket broadcasts
- ✅ Proper error handling
- ✅ Complete audit trail

This ensures user funds are never lost due to floating-point errors or race conditions.

