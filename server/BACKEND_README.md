# Crypto Trading Platform - Backend Core

## Overview

This backend implements a complete crypto paper trading platform with real-time price feeds, market order execution, and limit order matching engine.

## Architecture

### Components

1. **Price Service** (`src/services/priceService.js`)
   - Connects to Binance WebSocket for real-time ticker data
   - Caches prices for BTC, ETH, SOL
   - Broadcasts price updates via Socket.io

2. **Trade Service** (`src/services/tradeService.js`)
   - Executes market orders immediately at current price
   - Creates and monitors pending limit orders
   - Uses Prisma transactions for atomic operations
   - Implements Decimal.js for precise financial calculations

3. **Server** (`src/server.js`)
   - Express API server
   - Socket.io for real-time communication
   - RESTful endpoints for orders, portfolio, and balance

## Features

### Market Orders
- Execute immediately at current market price
- Update user balance atomically
- Create/update portfolio positions
- Calculate average cost basis correctly

### Limit Orders
- Save to database with PENDING status
- Monitor prices every 5 seconds
- Auto-execute when price condition is met
- Support both BUY and SELL limits

### Price Service
- Real-time connection to Binance WebSocket
- Automatic reconnection with exponential backoff
- Supports BTC, ETH, SOL trading pairs
- Broadcasts updates to connected clients

### Financial Safety
- Decimal.js for all calculations (avoid floating-point errors)
- Prisma transactions for atomic operations
- Balance validation before each trade
- Portfolio existence checks

## API Endpoints

### GET /health
Health check endpoint.

### GET /api/prices
Get current prices for all supported symbols.

**Response:**
```json
{
  "BTC": "42500.50",
  "ETH": "2250.30",
  "SOL": "98.75",
  "timestamp": "2026-03-16T10:30:00Z"
}
```

### GET /api/portfolio/:userId
Get user's portfolio positions.

**Response:**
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
    }
  ]
}
```

### GET /api/balance/:userId
Get user's cash balance.

**Response:**
```json
{
  "success": true,
  "balance": "5000.50"
}
```

### GET /api/transactions/:userId?limit=50
Get transaction history.

**Response:**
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
    }
  ]
}
```

### POST /api/orders/market
Execute a market order.

**Request:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "amount": "0.5"
}
```

**Response:**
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

### POST /api/orders/limit
Create a limit order.

**Request:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "quantity": "0.5",
  "triggerPrice": "40000"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "orderId": 2,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "0.5",
    "triggerPrice": "40000",
    "status": "PENDING"
  }
}
```

### POST /api/orders/:orderId/cancel
Cancel a pending limit order.

**Request:**
```json
{
  "userId": 1
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": true,
    "orderId": 2,
    "message": "Order cancelled successfully"
  }
}
```

## Socket.io Events

### Client → Server
- None (server broadcasts to all clients)

### Server → Client

#### prices:current
Sent when client connects. Contains current prices.

```json
{
  "BTC": "42500.50",
  "ETH": "2250.30",
  "SOL": "98.75",
  "timestamp": "2026-03-16T10:30:00Z"
}
```

#### prices:update
Broadcasted when prices change.

```json
{
  "BTC": "42501.00"
}
```

#### order:executed
Broadcasted when a market order is executed.

```json
{
  "type": "market",
  "success": true,
  "transactionId": 1,
  "type": "BUY",
  "symbol": "BTC",
  "quantity": "0.5",
  "price": "42500.50",
  "total": "21250.25"
}
```

#### order:pending
Broadcasted when a limit order is created.

```json
{
  "type": "limit",
  "success": true,
  "orderId": 2,
  "type": "BUY",
  "symbol": "BTC",
  "quantity": "0.5",
  "triggerPrice": "40000",
  "status": "PENDING"
}
```

#### order:cancelled
Broadcasted when an order is cancelled.

```json
{
  "orderId": 2
}
```

## Setup Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your database credentials.

3. **Setup database:**
   ```bash
   # Make sure MySQL is running (via Docker or locally)
   npx prisma migrate dev --name init
   ```

4. **Start server:**
   ```bash
   npm run dev
   ```

## Database Schema

### User
- `id`: Primary key
- `email`: Unique email
- `password`: Hashed password
- `balance`: User's cash balance (Decimal)
- `createdAt`: Account creation timestamp
- `updatedAt`: Last update timestamp

### Portfolio
- `id`: Primary key
- `userId`: Foreign key to User
- `symbol`: Crypto symbol (BTC, ETH, SOL)
- `quantity`: Amount held (Decimal)
- `avgPrice`: Average cost per unit (Decimal)
- `createdAt`: Position creation timestamp
- `updatedAt`: Last update timestamp
- Unique constraint on (userId, symbol)

### Transaction
- `id`: Primary key
- `userId`: Foreign key to User
- `symbol`: Trading symbol
- `type`: BUY or SELL
- `orderType`: MARKET or LIMIT
- `price`: Execution/trigger price (Decimal)
- `amount`: Quantity (Decimal)
- `status`: COMPLETED, PENDING, or CANCELLED
- `createdAt`: Transaction creation timestamp
- `updatedAt`: Last update timestamp

## Key Implementation Details

### Decimal.js Usage
All financial calculations use `Decimal.js` to avoid floating-point errors:

```javascript
const amount = new Decimal('0.5');
const price = new Decimal('42500.50');
const total = amount.times(price); // Precise multiplication
```

### Prisma Transactions
All order operations use Prisma transactions to ensure atomicity:

```javascript
const result = await prisma.$transaction(async (tx) => {
  // Multiple operations are atomic
  // If any fail, all are rolled back
});
```

### Limit Order Monitoring
Background job checks pending orders every 5 seconds:

```javascript
// Automatically executed when price condition is met
// BUY limit: executes when currentPrice <= triggerPrice
// SELL limit: executes when currentPrice >= triggerPrice
```

### Price Caching
Prices are cached in memory for instant access:

```javascript
const currentPrice = priceService.getPrice('BTC'); // O(1) lookup
```

## Error Handling

The service includes comprehensive error handling for:
- Insufficient balance
- Insufficient portfolio quantity
- Missing price data
- Database connection errors
- WebSocket connection failures
- Invalid order parameters

All errors return descriptive messages to help debugging.

## Performance Considerations

- **Price Updates**: Real-time via WebSocket
- **Market Orders**: Sub-millisecond execution (from cache)
- **Limit Orders**: Checked every 5 seconds (configurable)
- **Database**: Uses Prisma ORM with connection pooling
- **Memory**: Prices cached in memory, limited overhead

## Future Enhancements

1. Add more trading pairs
2. Implement stop-loss orders
3. Add trailing stop orders
4. Implement order book visualization
5. Add historical price data
6. Implement advanced matching engine
7. Add performance analytics
8. Implement risk management features

## Testing

```bash
# Run tests
npm test

# Watch mode
npm run test:watch
```

## Troubleshooting

### WebSocket Connection Error
- Check internet connection
- Verify Binance API accessibility
- Check firewall settings

### Database Connection Error
- Verify MySQL is running
- Check DATABASE_URL in .env
- Ensure database exists

### Port Already in Use
```bash
# Change port in .env
PORT=5001

# Or kill existing process
lsof -ti:5000 | xargs kill -9
```

## License

MIT

