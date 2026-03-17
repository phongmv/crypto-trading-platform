# 📚 Trading Platform API Examples

**How to Use:** Copy the endpoint details into Postman and test each one.

> **Base URL:** `http://localhost:5000`

---

## 📊 GET ENDPOINTS

### 1. Get Current Prices

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/api/prices` |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "BTC": "42500.50",
  "ETH": "2250.30",
  "SOL": "98.75",
  "timestamp": "2026-03-16T10:30:00Z"
}
```

---

### 2. Get User Balance

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/api/balance/1` |
| **URL Params** | `userId: 1` (change as needed) |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "success": true,
  "balance": "5000.50"
}
```

---

### 3. Get User Portfolio

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/api/portfolio/1` |
| **URL Params** | `userId: 1` (change as needed) |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "symbol": "BTC",
      "quantity": "0.5",
      "avgPrice": "40000",
      "currentPrice": "42500.50",
      "gainLoss": "1250.25"
    },
    {
      "id": 2,
      "symbol": "ETH",
      "quantity": "10",
      "avgPrice": "2000",
      "currentPrice": "2250.30",
      "gainLoss": "2503.00"
    }
  ]
}
```

---

### 4. Get Portfolio Summary

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/api/portfolio/1/summary` |
| **URL Params** | `userId: 1` (change as needed) |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "success": true,
  "data": {
    "userId": 1,
    "email": "user@example.com",
    "balance": "5000.50",
    "portfolio": [
      {
        "symbol": "BTC",
        "quantity": "0.5",
        "avgPrice": "40000",
        "currentPrice": "42500.50",
        "positionValue": "21250.25",
        "gainLoss": "1250.25"
      }
    ],
    "portfolioValue": "21250.25",
    "totalValue": "26250.75",
    "totalGainLoss": "1250.25",
    "portfolioPercentage": "12.50",
    "transactionCount": 2
  }
}
```

---

### 5. Get Transaction History

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/api/transactions/1?limit=10` |
| **URL Params** | `userId: 1`, `limit: 10` (optional) |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "symbol": "BTC",
      "type": "BUY",
      "orderType": "MARKET",
      "price": "40000",
      "amount": "0.5",
      "status": "COMPLETED"
    },
    {
      "id": 2,
      "symbol": "ETH",
      "type": "BUY",
      "orderType": "MARKET",
      "price": "2000",
      "amount": "10",
      "status": "COMPLETED"
    }
  ]
}
```

---

### 6. Get System Metrics

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/api/metrics` |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "success": true,
  "data": {
    "timestamp": "2026-03-16T10:30:00Z",
    "database": {
      "users": 5,
      "portfolios": 8,
      "transactions": 20
    },
    "prices": {
      "BTC": "42500.50",
      "ETH": "2250.30",
      "SOL": "98.75"
    }
  }
}
```

---

### 7. Get Health Status

| Detail | Value |
|--------|-------|
| **Method** | `GET` |
| **URL** | `http://localhost:5000/health` |
| **Headers** | None |
| **Body** | None |
| **Status Code** | 200 |

**Response Example:**
```json
{
  "timestamp": "2026-03-16T10:30:00Z",
  "status": "healthy",
  "services": {
    "database": {
      "status": "healthy",
      "service": "database"
    },
    "priceService": {
      "status": "healthy",
      "service": "price-service",
      "prices": {
        "BTC": "42500.50",
        "ETH": "2250.30",
        "SOL": "98.75"
      }
    }
  }
}
```

---

## 💰 POST ENDPOINTS

### 8. Execute Market Order - BUY

| Detail | Value |
|--------|-------|
| **Method** | `POST` |
| **URL** | `http://localhost:5000/api/orders/market` |
| **Headers** | `Content-Type: application/json` |
| **Status Code** | 200 |

**Request Body:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "amount": "0.5"
}
```

**Response (Status 200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "transactionId": 1,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "0.5",
    "price": "42500.50",
    "total": "21250.25",
    "newBalance": "3749.75"
  }
}
```

---

### 9. Execute Market Order - SELL

| Detail | Value |
|--------|-------|
| **Method** | `POST` |
| **URL** | `http://localhost:5000/api/orders/market` |
| **Headers** | `Content-Type: application/json` |
| **Status Code** | 200 |

**Request Body:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "SELL",
  "amount": "0.25"
}
```

**Response (Status 200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "transactionId": 2,
    "type": "SELL",
    "symbol": "BTC",
    "quantity": "0.25",
    "price": "42500.50",
    "total": "10625.125",
    "newBalance": "14375.375"
  }
}
```

---

### 10. Create Limit Order - BUY

| Detail | Value |
|--------|-------|
| **Method** | `POST` |
| **URL** | `http://localhost:5000/api/orders/limit` |
| **Headers** | `Content-Type: application/json` |
| **Status Code** | 200 |

**Request Body:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "quantity": "0.5",
  "triggerPrice": "40000"
}
```

**Response (Status 200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "orderId": 3,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "0.5",
    "triggerPrice": "40000",
    "status": "PENDING"
  }
}
```

**Note:** This order will be automatically executed when BTC price ≤ 40000

---

### 11. Create Limit Order - SELL

| Detail | Value |
|--------|-------|
| **Method** | `POST` |
| **URL** | `http://localhost:5000/api/orders/limit` |
| **Headers** | `Content-Type: application/json` |
| **Status Code** | 200 |

**Request Body:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "SELL",
  "quantity": "0.25",
  "triggerPrice": "45000"
}
```

**Response (Status 200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "orderId": 4,
    "type": "SELL",
    "symbol": "BTC",
    "quantity": "0.25",
    "triggerPrice": "45000",
    "status": "PENDING"
  }
}
```

**Note:** This order will be automatically executed when BTC price ≥ 45000

---

### 12. Cancel Pending Order

| Detail | Value |
|--------|-------|
| **Method** | `POST` |
| **URL** | `http://localhost:5000/api/orders/3/cancel` |
| **URL Params** | `orderId: 3` (change as needed) |
| **Headers** | `Content-Type: application/json` |
| **Status Code** | 200 |

**Request Body:**
```json
{
  "userId": 1
}
```

**Response (Status 200):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "orderId": 3,
    "message": "Order cancelled successfully"
  }
}
```

---

## 🔴 Error Examples

### Error: Invalid Symbol
```json
{
  "success": false,
  "error": "Invalid symbol. Must be BTC, ETH, or SOL"
}
```

### Error: Insufficient Balance
```json
{
  "success": false,
  "error": "Insufficient balance for this order"
}
```

### Error: Insufficient Quantity
```json
{
  "success": false,
  "error": "Insufficient BTC quantity. Available: 0.25"
}
```

### Error: No Price Data
```json
{
  "success": false,
  "error": "No price data available for BTC"
}
```

### Error: Validation Error
```json
{
  "success": false,
  "error": "Invalid amount. Must be a positive number"
}
```

---

## 📡 Socket.IO Events

### Listen for Price Updates
```javascript
const socket = io('http://localhost:5000');

// Receive current prices on connection
socket.on('prices:current', (prices) => {
  console.log('Current prices:', prices);
  // {
  //   "BTC": "42500.50",
  //   "ETH": "2250.30",
  //   "SOL": "98.75",
  //   "timestamp": "2026-03-16T10:30:00Z"
  // }
});

// Listen for real-time price updates
socket.on('prices:update', (priceUpdate) => {
  console.log('Price updated:', priceUpdate);
  // { "BTC": "42501.00" }
});

// Listen for market order execution
socket.on('order:executed', (order) => {
  console.log('Order executed:', order);
  // {
  //   "type": "market",
  //   "success": true,
  //   "transactionId": 1,
  //   "type": "BUY",
  //   "symbol": "BTC",
  //   "quantity": "0.5",
  //   "price": "42500.50",
  //   "total": "21250.25"
  // }
});

// Listen for limit order creation
socket.on('order:pending', (order) => {
  console.log('Limit order created:', order);
  // {
  //   "type": "limit",
  //   "success": true,
  //   "orderId": 3,
  //   "type": "BUY",
  //   "symbol": "BTC",
  //   "quantity": "0.5",
  //   "triggerPrice": "40000",
  //   "status": "PENDING"
  // }
});

// Listen for order cancellation
socket.on('order:cancelled', (data) => {
  console.log('Order cancelled:', data);
  // { "orderId": 3 }
});
```

---

## 📝 Quick Testing Checklist

- [ ] Test: GET /api/prices (should return prices)
- [ ] Test: GET /api/health (should return healthy status)
- [ ] Test: GET /api/balance/1 (should return balance)
- [ ] Test: GET /api/portfolio/1 (should return portfolio)
- [ ] Test: POST /api/orders/market - BUY (should execute)
- [ ] Test: POST /api/orders/market - SELL (should execute)
- [ ] Test: POST /api/orders/limit - BUY (should create pending)
- [ ] Test: POST /api/orders/limit - SELL (should create pending)
- [ ] Test: POST /api/orders/3/cancel (should cancel order)
- [ ] Test: Socket.io connection (should receive prices)

---

## 🎯 Testing Tips

1. **Always start with GET endpoints** - They don't modify data
2. **Test health check first** - `/health` to ensure server is running
3. **Get prices next** - `/api/prices` to verify price data
4. **Create orders carefully** - Will modify your balance and portfolio
5. **Use Postman Collections** - Save all requests for reuse
6. **Keep track of userId** - Change to your test user ID

---

**Last Updated:** March 17, 2026  
**API Version:** 1.0.0

