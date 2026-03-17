# Trading Engine - API Examples

## Overview
This guide demonstrates how to use the Trading Engine API endpoints with practical examples.

---

## Prerequisite: User Setup

All trading operations require a valid userId. Users are created during the seed process.

### Check User Balance
```bash
curl http://localhost:5000/api/balance/1 \
  -H "Content-Type: application/json"
```

**Response:**
```json
{
  "success": true,
  "balance": "10000"
}
```

---

## 1. BUY Orders

### Example 1.1: Simple BUY Order

**Scenario:** User wants to buy 0.5 BTC at $45,000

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

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "transactionId": 1,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "0.5",
    "price": "45000",
    "total": "22500",
    "newBalance": "10000",
    "createdAt": "2026-03-17T10:30:00.000Z"
  }
}
```

**Explanation:**
- User starts with $10,000 balance
- Cost = 0.5 × 45,000 = $22,500
- This exceeds available balance → **ERROR**

### Example 1.2: BUY with Sufficient Funds

**Scenario:** User wants to buy 0.1 BTC at $45,000

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "BUY",
    "quantity": 0.1,
    "price": 45000
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "transactionId": 1,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "0.1",
    "price": "45000",
    "total": "4500",
    "newBalance": "5500",
    "createdAt": "2026-03-17T10:30:00.000Z"
  }
}
```

**Explanation:**
- Cost = 0.1 × 45,000 = $4,500
- Available balance: $10,000 ✓
- New balance: $10,000 - $4,500 = $5,500 ✓

### Example 1.3: Average Price Calculation

**Scenario:** Same user buys more BTC at different price

**First Buy (as above):**
- Quantity: 0.1 BTC
- Price: $45,000
- Average Price: $45,000

**Second Buy:**
```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "BUY",
    "quantity": 0.05,
    "price": 50000
  }'
```

**New Average Price Calculation:**
```
oldQty = 0.1
oldAvg = 45000
newQty = 0.05
newPrice = 50000

newAvgPrice = (0.1 × 45000 + 0.05 × 50000) / (0.1 + 0.05)
            = (4500 + 2500) / 0.15
            = 7000 / 0.15
            = 46666.67
```

**Portfolio After Second Buy:**
```json
{
  "id": 1,
  "symbol": "BTC",
  "quantity": "0.15",
  "avgPrice": "46666.67",
  "currentPrice": "50000",
  "gainLoss": "500"
}
```

---

## 2. SELL Orders

### Example 2.1: Simple SELL Order

**Scenario:** User sells 0.05 BTC at $50,000

**Prerequisites:**
- User owns 0.15 BTC (from previous buys)
- User balance: $1,250

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "SELL",
    "quantity": 0.05,
    "price": 50000
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "transactionId": 3,
    "type": "SELL",
    "symbol": "BTC",
    "quantity": "0.05",
    "price": "50000",
    "total": "2500",
    "newBalance": "3750",
    "createdAt": "2026-03-17T10:35:00.000Z"
  }
}
```

**Explanation:**
- Proceeds = 0.05 × 50,000 = $2,500
- Previous balance: $1,250
- New balance: $1,250 + $2,500 = $3,750 ✓
- Remaining BTC: 0.15 - 0.05 = 0.10 BTC

### Example 2.2: SELL All Holdings

**Scenario:** User sells entire BTC position

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "SELL",
    "quantity": 0.10,
    "price": 50000
  }'
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "transactionId": 4,
    "type": "SELL",
    "symbol": "BTC",
    "quantity": "0.10",
    "price": "50000",
    "total": "5000",
    "newBalance": "8750",
    "createdAt": "2026-03-17T10:40:00.000Z"
  }
}
```

**Result:**
- Portfolio entry for BTC is **deleted** (quantity becomes 0)
- User balance: $3,750 + $5,000 = $8,750

---

## 3. Error Scenarios

### Error 3.1: Insufficient Balance

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "ETH",
    "type": "BUY",
    "quantity": 100,
    "price": 3000
  }'
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "Insufficient balance. Required: 300000, Available: 8750"
}
```

### Error 3.2: Insufficient Portfolio

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "SELL",
    "quantity": 0.5,
    "price": 50000
  }'
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "No BTC in portfolio to sell"
}
```

### Error 3.3: Insufficient Quantity

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "ETH",
    "type": "SELL",
    "quantity": 1,
    "price": 3000
  }'
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "Insufficient ETH quantity. Required: 1, Available: 0.5"
}
```

### Error 3.4: Invalid Parameters

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "DOGE",
    "type": "BUY",
    "quantity": 0.1,
    "price": 100
  }'
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "Invalid symbol. Must be BTC, ETH, or SOL"
}
```

### Error 3.5: Negative Quantity

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "BUY",
    "quantity": -0.1,
    "price": 45000
  }'
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "Invalid quantity. Must be a positive number"
}
```

### Error 3.6: User Not Found

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 999,
    "symbol": "BTC",
    "type": "BUY",
    "quantity": 0.1,
    "price": 45000
  }'
```

**Response (404 Not Found):**
```json
{
  "success": false,
  "error": "User not found"
}
```

---

## 4. Portfolio Queries

### Get User Portfolio

```bash
curl http://localhost:5000/api/portfolio/1
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "symbol": "BTC",
      "quantity": "0.15",
      "avgPrice": "46666.67",
      "currentPrice": "50000",
      "gainLoss": "500"
    },
    {
      "id": 2,
      "symbol": "ETH",
      "quantity": "2",
      "avgPrice": "3000",
      "currentPrice": "3500",
      "gainLoss": "1000"
    }
  ]
}
```

---

## 5. Transaction History

### Get User Transactions

```bash
curl "http://localhost:5000/api/transactions/1?limit=10"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 4,
      "symbol": "BTC",
      "type": "SELL",
      "orderType": "MARKET",
      "price": "50000",
      "amount": "0.1",
      "status": "COMPLETED"
    },
    {
      "id": 3,
      "symbol": "BTC",
      "type": "SELL",
      "orderType": "MARKET",
      "price": "50000",
      "amount": "0.05",
      "status": "COMPLETED"
    },
    {
      "id": 2,
      "symbol": "BTC",
      "type": "BUY",
      "orderType": "MARKET",
      "price": "50000",
      "amount": "0.05",
      "status": "COMPLETED"
    },
    {
      "id": 1,
      "symbol": "BTC",
      "type": "BUY",
      "orderType": "MARKET",
      "price": "45000",
      "amount": "0.1",
      "status": "COMPLETED"
    }
  ]
}
```

---

## 6. Real-Time WebSocket Updates

When a trade is executed, the server broadcasts to all connected WebSocket clients:

```javascript
// Client-side JavaScript
const socket = io('http://localhost:5000');

socket.on('trade:executed', (data) => {
  console.log('Trade Executed:', data);
  // {
  //   success: true,
  //   transactionId: 1,
  //   type: 'BUY',
  //   symbol: 'BTC',
  //   quantity: '0.1',
  //   price: '45000',
  //   total: '4500',
  //   newBalance: '5500',
  //   createdAt: '2026-03-17T10:30:00.000Z'
  // }
});
```

---

## 7. Testing Decimal Precision

### Example with Very Precise Numbers

```bash
curl -X POST http://localhost:5000/api/trade \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 1,
    "symbol": "BTC",
    "type": "BUY",
    "quantity": 0.00000001,
    "price": 45000.123456789
  }'
```

**Explanation:**
- Decimal.js maintains full precision
- No floating-point rounding errors
- Cost = 0.00000001 × 45000.123456789 = 0.00045000123456789
- All calculations remain accurate

---

## Summary

The Trading Engine API provides:
- ✅ Atomic BUY/SELL operations
- ✅ Precise decimal calculations
- ✅ Real-time balance updates
- ✅ Average price tracking
- ✅ Complete transaction history
- ✅ Comprehensive error handling
- ✅ WebSocket real-time notifications

All operations are backed by Prisma transactions to ensure data consistency.

