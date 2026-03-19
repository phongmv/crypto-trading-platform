# Order Feature Fixes

## Issues Fixed

### 1. **Cancel Order Failing** ❌ → ✅
**Problem:** 
- The `/api/orders/:orderId/cancel` endpoint had TWO versions - one using old validation requiring `userId` in request body, and another using JWT token
- The client was sending empty body `{}` but the validation middleware expected `userId` field
- Result: 400 Bad Request with "Invalid userId" error

**Solution:** 
- Removed the old `validateCancelOrder` middleware that expected userId in body
- Updated the endpoint to use `verifyToken` middleware to extract userId from JWT token
- Removed duplicate endpoint to avoid routing conflicts
- Now the frontend sends empty body and userId is automatically extracted from token

### 2. **Auto Buy/Sell Not Executing** ❌ → ✅
**Problem:** While the auto-execution logic was present, there were issues with:
- Decimal type conversions not being handled consistently
- Response data format inconsistencies causing silent failures

**Solution:** Updated all methods to:
- Consistently convert Decimal types to strings in responses
- Handle both `targetPrice` and legacy `triggerPrice` fields for backward compatibility
- Fixed getUserOrders to safely convert all Decimal fields

### 3. **Data Format Inconsistencies** ❌ → ✅
**Problem:** 
- createOrder was returning raw Decimal objects
- getOrderHistory wasn't converting quantities properly
- updateOrder was using wrong field names (triggerPrice vs targetPrice)

**Solution:**
- Modified createOrder to return strings instead of Decimal objects
- Updated getOrderHistory to safely convert all Decimal values
- Fixed updateOrder to support both field names (targetPrice and triggerPrice) for backward compatibility
- Removed double string conversions in endpoints

## Files Modified

### 1. `/server/src/services/orderService.js`
- **createOrder()**: Now returns Decimal fields as strings
- **getUserOrders()**: Safely converts all Decimal types to strings
- **cancelOrder()**: Returns properly formatted data with Decimal types as strings
- **getOrderHistory()**: Safely converts Decimal types to strings
- **updateOrder()**: Supports both targetPrice and triggerPrice field names

### 2. `/server/src/server.js`
- **POST /api/set-order**: Removed double string conversions (createOrder already returns strings)
- **POST /api/orders/:orderId/cancel**: 
  - Changed from `validateCancelOrder` to `verifyToken` middleware
  - Now extracts userId from JWT token instead of request body
  - Removed duplicate endpoint that was causing routing conflicts
  - Uses `orderService.cancelOrder()` instead of `tradeService.cancelLimitOrder()`
- **PUT /api/orders/:orderId**: Updated to handle both targetPrice and triggerPrice parameters

## How to Test

### Test 1: Create an Order
```bash
curl -X POST http://localhost:5001/api/set-order \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTC",
    "tradeType": "BUY",
    "condition": "ABOVE",
    "targetPrice": 65000,
    "quantity": 0.5
  }'
```

Expected: Order created successfully with status 201

### Test 2: Get Active Orders
```bash
curl -X GET http://localhost:5001/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN"
```

Expected: Returns array of active orders with targetPrice and quantity as strings

### Test 3: Cancel an Order
```bash
curl -X POST http://localhost:5001/api/orders/7/cancel \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{}'
```

Expected: Order status changes to CANCELLED (status 200)

### Test 4: Auto Buy/Sell
1. Create a BUY order with ABOVE condition at current price or slightly below
2. Watch WebSocket price updates
3. When price reaches the target, the order should automatically execute
4. Check transaction history for the executed trade

## Debugging Tips

If orders still aren't auto-executing:

1. **Check server logs** for "Threshold-order executed" messages
2. **Verify WebSocket connection** is active in browser DevTools
3. **Check user balance** is sufficient for the order
4. **Verify price updates** are being received (check "prices:update" in WebSocket)
5. **Check order status** in database - should be 'FILLED' after execution

If cancel order returns 400:
1. **Check authorization header** - token must be present and valid
2. **Verify order exists** - orderId must be valid
3. **Verify order is ACTIVE** - can only cancel active orders
4. **Check user owns order** - userId from token must match order.userId

## Database Schema Notes

The PendingOrder table has both `targetPrice` and `triggerPrice` columns for backward compatibility:
- New orders use `targetPrice` (as per schema.prisma)
- Old orders might use `triggerPrice`
- The code handles both for backward compatibility

```sql
CREATE TABLE `PendingOrder` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `symbol` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL DEFAULT 'LIMIT',
    `tradeType` VARCHAR(191) NOT NULL,
    `condition` VARCHAR(191) NULL,
    `targetPrice` DECIMAL(65,30) NULL,
    `triggerPrice` DECIMAL(65,30) NULL,  -- For backward compatibility
    `quantity` DECIMAL(65,30) NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL
)
```



