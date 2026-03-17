# Trading Engine - Quick Reference

## 🚀 Quick Start

### 1. Start the Server
```bash
cd server
npm install
npm run dev
```

### 2. Test BUY Order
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

### 3. Test SELL Order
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

---

## 📋 Available Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/trade` | Execute BUY/SELL orders ⭐ |
| GET | `/api/balance/:userId` | Get user balance |
| GET | `/api/portfolio/:userId` | Get user portfolio |
| GET | `/api/transactions/:userId` | Get transaction history |
| POST | `/api/orders/market` | Execute market orders |
| POST | `/api/orders/limit` | Create limit orders |
| GET | `/api/prices` | Get current prices |

---

## ✅ BUY Order Checklist

- [ ] User exists (userId)
- [ ] Symbol is BTC, ETH, or SOL
- [ ] Quantity > 0
- [ ] Price > 0
- [ ] User balance >= quantity × price

**Response:**
- ✅ 201 Created if successful
- ❌ 400 Bad Request for validation errors
- ❌ 404 Not Found if user doesn't exist

---

## ✅ SELL Order Checklist

- [ ] User exists (userId)
- [ ] Symbol is BTC, ETH, or SOL
- [ ] Quantity > 0
- [ ] Price > 0
- [ ] User owns the cryptocurrency
- [ ] Portfolio quantity >= requested quantity

**Response:**
- ✅ 201 Created if successful
- ❌ 400 Bad Request for validation errors
- ❌ 404 Not Found if user doesn't exist

---

## 💰 Important Formulas

### Transaction Cost (BUY)
```
Total Cost = Quantity × Price
```

### Transaction Proceeds (SELL)
```
Proceeds = Quantity × Price
```

### Average Price (After BUY)
```
newAvgPrice = (oldQty × oldAvg + newQty × currentPrice) / (oldQty + newQty)
```

### Gain/Loss
```
gainLoss = Quantity × (currentPrice - avgPrice)
```

---

## 🔐 Security Features

✅ **Atomic Transactions** - All-or-nothing database operations  
✅ **Decimal Precision** - No floating-point rounding errors  
✅ **Balance Validation** - Checks before deducting funds  
✅ **Inventory Check** - Verifies holdings before selling  
✅ **Error Messages** - Clear, actionable error descriptions  
✅ **Audit Trail** - Complete transaction history  

---

## 📊 Real-Time Updates

When a trade executes, the server broadcasts:
```javascript
socket.on('trade:executed', (data) => {
  console.log(data);
  // {
  //   success: true,
  //   transactionId: 123,
  //   type: 'BUY',
  //   symbol: 'BTC',
  //   quantity: '0.1',
  //   price: '45000',
  //   total: '4500',
  //   newBalance: '5500',
  //   createdAt: '2026-03-17T10:30:00Z'
  // }
});
```

---

## 🐛 Common Errors

| Error | Cause | Solution |
|-------|-------|----------|
| Insufficient balance | Balance < required | Deposit more funds |
| No symbol in portfolio | Don't own the asset | Buy the cryptocurrency |
| Insufficient quantity | Own less than requested | Sell less or buy more |
| Invalid symbol | Symbol not supported | Use BTC, ETH, or SOL |
| Invalid quantity/price | Value <= 0 or NaN | Use positive numbers |
| User not found | userId doesn't exist | Verify user ID |

---

## 🎯 Implementation Details

### Files Modified:
1. `server/src/server.js` - Added POST /api/trade endpoint
2. `server/src/services/tradeService.js` - Added executeTrade() method
3. `server/src/middleware/validation.js` - Added validateTrade() middleware

### Key Technologies:
- **Express.js** - HTTP routing
- **Prisma** - Database transactions
- **Decimal.js** - Precise calculations
- **Socket.io** - Real-time updates

### Database Tables Affected:
- `User` - balance updated
- `Portfolio` - quantity & avgPrice updated/created
- `Transaction` - new records created

---

## 📖 Full Documentation

For complete documentation, see:
- `TRADING_ENGINE.md` - Technical specs
- `TRADING_ENGINE_EXAMPLES.md` - API examples
- `PHASE_3_SUMMARY.md` - Implementation summary

---

## 🧪 Testing Commands

### Check Balance
```bash
curl http://localhost:5000/api/balance/1
```

### View Portfolio
```bash
curl http://localhost:5000/api/portfolio/1
```

### View Transactions
```bash
curl http://localhost:5000/api/transactions/1?limit=10
```

### Get Current Prices
```bash
curl http://localhost:5000/api/prices
```

---

## ⚡ Performance Tips

1. **Batch Operations** - Use WebSocket for real-time updates
2. **Index Queries** - Portfolio queries indexed on userId+symbol
3. **Transaction Limits** - Each trade is a single atomic operation
4. **Decimal Precision** - Slight performance overhead but essential for accuracy

---

## 🔍 Verification Checklist

After deployment, verify:
- [ ] Server starts without errors
- [ ] Database connection works
- [ ] BUY orders execute successfully
- [ ] SELL orders execute successfully
- [ ] Balance updates correctly
- [ ] Portfolio updates correctly
- [ ] Average price calculated correctly
- [ ] Transaction history recorded
- [ ] WebSocket broadcasts work
- [ ] Error messages are clear

---

## 📞 Support

For issues or questions:
1. Check error message for details
2. Review TRADING_ENGINE.md for specifications
3. Check TRADING_ENGINE_EXAMPLES.md for examples
4. Review server logs for debugging

---

**Status**: ✅ Phase 3 Complete - Trading Engine Ready for Production

