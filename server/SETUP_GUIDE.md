# Backend Setup Guide

This guide will help you set up and run the Crypto Trading Platform backend.

## Prerequisites

- Node.js v18+ (tested with v20.14.0)
- npm or yarn
- Docker & Docker Compose (for MySQL)
- MySQL 8.0 (or use Docker)

## Step 1: Install Dependencies

```bash
cd server
npm install
```

This will install:
- **express** - Web framework
- **socket.io** - Real-time communication
- **@prisma/client** - Database ORM
- **ws** - WebSocket client for Binance
- **decimal.js** - Precise decimal arithmetic
- **dotenv** - Environment variable management
- **bcryptjs** - Password hashing (for future auth)
- **jsonwebtoken** - JWT tokens (for future auth)
- **nodemon** - Development auto-reload

## Step 2: Start MySQL Database

### Option A: Using Docker Compose (Recommended)

```bash
# From project root
docker-compose up -d

# Verify MySQL is running
docker-compose ps
```

### Option B: Using Local MySQL

Make sure MySQL 8.0 is installed and running:

```bash
# macOS with Homebrew
brew services start mysql

# Or start manually
mysql.server start
```

Create database:

```bash
mysql -u root -p

mysql> CREATE DATABASE crypto_trading;
mysql> CREATE USER 'user'@'localhost' IDENTIFIED BY 'password';
mysql> GRANT ALL PRIVILEGES ON crypto_trading.* TO 'user'@'localhost';
mysql> FLUSH PRIVILEGES;
mysql> EXIT;
```

## Step 3: Configure Environment

```bash
# Copy example env file
cp .env.example .env
```

Update `.env` with your configuration:

```env
# Database - MySQL running in Docker
DATABASE_URL="mysql://user:password@localhost:3306/crypto_trading"

# Server
PORT=5000
NODE_ENV=development

# Client
CLIENT_URL=http://localhost:5173

# JWT (change in production)
JWT_SECRET=your_secret_key_here
```

## Step 4: Setup Prisma

Initialize and run migrations:

```bash
# Create migration and push to database
npx prisma migrate dev --name init

# Or if you already have migrations
npx prisma db push

# Generate Prisma client
npx prisma generate
```

This will:
- Create all tables in the database
- Generate Prisma client code
- Set up your database schema

View data:

```bash
# Open Prisma Studio
npx prisma studio
```

## Step 5: Start the Server

Development mode (with auto-reload):

```bash
npm run dev
```

Production mode:

```bash
npm start
```

You should see:

```
✅ Database connected
🚀 Server running on port 5000
📊 Price service active
💹 Limit order monitoring active
```

## Step 6: Verify Installation

Test the health endpoint:

```bash
curl http://localhost:5000/health
```

Expected response:

```json
{
  "status": "ok",
  "timestamp": "2026-03-16T10:30:00Z"
}
```

Test the prices endpoint:

```bash
curl http://localhost:5000/api/prices
```

## Directory Structure

```
server/
├── src/
│   ├── config/
│   │   └── index.js              # Configuration
│   ├── middleware/
│   │   └── validation.js         # Request validation & error handling
│   ├── services/
│   │   ├── priceService.js      # Binance WebSocket price feed
│   │   └── tradeService.js      # Market & limit order execution
│   ├── utils/
│   │   ├── constants.js         # App constants
│   │   ├── helpers.js           # Utility functions
│   │   └── logger.js            # Logging utility
│   └── server.js                # Main server file
├── .env.example                 # Environment template
├── .env                         # Environment (created from .env.example)
├── package.json                 # Dependencies
├── schema.prisma               # Database schema
├── API_EXAMPLES.md             # API documentation & examples
├── BACKEND_README.md           # Backend architecture docs
└── SETUP_GUIDE.md              # This file
```

## Key Components

### Price Service

Connects to Binance WebSocket for real-time prices:

- Streams: BTC, ETH, SOL
- Auto-reconnection with exponential backoff
- Caches prices in memory
- Broadcasts updates via Socket.io

### Trade Service

Handles all trading operations:

- **Market Orders**: Execute immediately at current price
- **Limit Orders**: Save to DB, auto-execute when price condition met
- **Portfolio Management**: Track positions and average cost
- **Balance Management**: Validate funds before execution
- **Decimal.js**: Precise financial calculations

### Server

Express HTTP server with:

- REST API endpoints for orders, portfolio, balance
- Socket.io for real-time updates
- Request validation middleware
- Error handling middleware
- CORS configuration

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/prices` | Get current prices |
| GET | `/api/portfolio/:userId` | Get user portfolio |
| GET | `/api/balance/:userId` | Get user balance |
| GET | `/api/transactions/:userId` | Get transaction history |
| POST | `/api/orders/market` | Execute market order |
| POST | `/api/orders/limit` | Create limit order |
| POST | `/api/orders/:orderId/cancel` | Cancel pending order |

See `API_EXAMPLES.md` for detailed examples.

## Troubleshooting

### Port Already in Use

```bash
# Find and kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Or use different port
PORT=5001 npm run dev
```

### Database Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

Solutions:
1. Check MySQL is running: `docker-compose ps`
2. Verify DATABASE_URL in .env
3. Check database credentials
4. Create database if missing: `mysql -u root -p < setup.sql`

### WebSocket Connection Error

```
Error: connect ENOTFOUND stream.binance.com
```

Solutions:
1. Check internet connection
2. Verify Binance is accessible
3. Check firewall/proxy settings
4. Try using a VPN if Binance is blocked in your region

### Migration Error

```bash
# Reset database (careful - deletes all data)
npx prisma migrate reset --force

# Then run migration again
npx prisma migrate dev --name init
```

### Prisma Client Not Generated

```bash
# Regenerate
npx prisma generate

# And install dependencies again
npm install
```

## Development Tips

### Debug Mode

Set debug logs:

```bash
LOG_LEVEL=debug npm run dev
```

### Watch Database Changes

```bash
npx prisma studio
```

Opens web UI to view and edit data in real-time.

### Test APIs

Use curl or Postman. See `API_EXAMPLES.md` for examples.

### Monitor Price Updates

```bash
# Watch real-time prices
curl http://localhost:5000/api/prices
```

### Check Database

```bash
# View all tables
mysql -u user -ppassword crypto_trading

mysql> SHOW TABLES;
mysql> SELECT * FROM "User";
```

## Performance Optimization

### Database Connection Pooling

Prisma uses connection pooling by default. Set pool size in .env:

```env
DATABASE_URL="mysql://user:password@localhost/crypto_trading?connection_limit=20"
```

### Price Cache

Prices are cached in memory for O(1) lookup. Update frequency is every 1-5 seconds via WebSocket.

### Limit Order Monitoring

Checked every 5 seconds. Adjust in `src/services/tradeService.js`:

```javascript
this.limitOrderCheckInterval = 5000; // milliseconds
```

### Transaction Batching

Consider batching multiple orders if needed. Currently each order is a separate transaction.

## Security Considerations

### Production Setup

Before deploying to production:

1. **Change JWT_SECRET**
   ```env
   JWT_SECRET=your_very_secure_random_string_here
   ```

2. **Enable HTTPS**
   - Use reverse proxy (nginx, Apache)
   - Get SSL certificate (Let's Encrypt)

3. **Database Security**
   - Use strong passwords
   - Don't expose DATABASE_URL
   - Run on private network
   - Regular backups

4. **Rate Limiting**
   - Add rate limiting to API endpoints
   - Implement per-user request limits

5. **Input Validation**
   - Validate all inputs (already done)
   - Sanitize user data
   - Check for injection attacks

6. **CORS**
   - Restrict to specific frontend URL
   - Don't use wildcard `*`

7. **Logging**
   - Log all transactions
   - Monitor for suspicious activity
   - Set up alerts

## Next Steps

1. **Authentication**: Implement user login/signup
2. **Advanced Orders**: Add stop-loss, trailing stops
3. **Order Book**: Implement real market depth
4. **Analytics**: Add performance tracking
5. **Testing**: Write unit and integration tests
6. **Documentation**: Auto-generate API docs with Swagger

## Support

For issues or questions:

1. Check logs: `tail -f ~/.npm/_logs/*debug-0.log`
2. Review error messages
3. Check `BACKEND_README.md` for architecture details
4. See `API_EXAMPLES.md` for API usage

## License

MIT

