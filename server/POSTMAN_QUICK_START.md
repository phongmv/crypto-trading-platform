# Postman Quick Start Guide

## Using the Updated API Examples

Your API examples have been reorganized for easy Postman testing.

### Quick Postman Setup

#### Step 1: Open Postman
1. Launch Postman
2. Click "Create New Request"

#### Step 2: Copy Endpoint Details

For **GET /api/prices** example:
```
Method: GET
URL: http://localhost:5000/api/prices
Headers: None
Body: None
```

In Postman:
1. Select: **GET**
2. Paste URL: `http://localhost:5000/api/prices`
3. Click **Send**

#### Step 3: View Response

You should see Status **200** and response body with prices.

---

## All Endpoints at a Glance

| # | Endpoint | Method | Purpose |
|---|----------|--------|---------|
| 1 | /api/prices | GET | Get current prices |
| 2 | /api/balance/:userId | GET | Get balance |
| 3 | /api/portfolio/:userId | GET | Get portfolio |
| 4 | /api/transactions/:userId | GET | Get history |
| 5 | /api/orders/market | POST | Execute order |
| 6 | /api/orders/limit | POST | Create limit order |
| 7 | /api/orders/:orderId/cancel | POST | Cancel order |

---

## Testing Order (Recommended)

1. GET /api/health (verify server is running)
2. GET /api/prices (check prices)
3. GET /api/balance/1 (check balance)
4. POST /api/orders/market - BUY (create order)
5. GET /api/portfolio/1 (verify order)

---

## See Complete Examples

**For all 12+ endpoints with full details:**
- Open: `server/API_EXAMPLES_POSTMAN.md`

**For quick reference:**
- Open: `server/API_EXAMPLES.md`

---

## Quick Copy-Paste for Testing

### Get Prices
```
Method: GET
URL: http://localhost:5000/api/prices
```

### Market Buy Order
```
Method: POST
URL: http://localhost:5000/api/orders/market
Headers: Content-Type: application/json
Body:
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "amount": "0.5"
}
```

---

**Status:** ✅ Ready to test!

See API_EXAMPLES_POSTMAN.md for all endpoints.

