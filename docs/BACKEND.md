# Backend Documentation - CryptoTrade Platform

## Tổng Quan

Backend của CryptoTrade Platform được xây dựng bằng **Node.js** với **Express.js** framework. Server cung cấp REST API, real-time communication qua Socket.io, và quản lý database.

## Công Nghệ Sử Dụng

### Core Technologies
- **Node.js 20.19+** - JavaScript Runtime
- **Express.js 4.18** - Web Framework
- **Socket.io 4.5** - Real-time Communication
- **Prisma 5.0** - ORM (Object-Relational Mapping)
- **MySQL 8.0+** - Database
- **Bcryptjs 2.4** - Password Hashing
- **JWT 9.0** - Token Authentication

### Dependencies
```json
{
  "express": "^4.18.2",
  "socket.io": "^4.5.4",
  "@prisma/client": "^5.0.0",
  "bcryptjs": "^2.4.3",
  "jsonwebtoken": "^9.0.2",
  "decimal.js": "^10.4.3",
  "cors": "^2.8.5",
  "dotenv": "^16.3.1"
}
```

## Cấu Trúc Folder

```
server/
├── src/
│   ├── server.js                 # Express app & Socket.io setup
│   ├── index.js                  # Export file
│   ├── config/
│   │   └── index.js              # Configuration
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification
│   │   └── validation.js         # Request validation
│   ├── services/
│   │   ├── authService.js        # Authentication logic
│   │   ├── priceService.js       # Binance price feed
│   │   └── tradeService.js       # Trade execution logic
│   └── utils/
│       ├── healthCheck.js        # System health monitoring
│       ├── helpers.js            # Helper functions
│       ├── logger.js             # Logging utility
│       └── constants.js          # Constants
├── schema.prisma                 # Database schema
├── nodemon.json                  # Nodemon configuration
├── .env                          # Environment variables
└── package.json                  # Dependencies
```

## Chi Tiết Services

### 1. authService.js

**Mục đích:** Xử lý authentication logic (signup, login, token verification)

**Phương Thức Chính:**

#### register(email, password)
```javascript
// Tạo tài khoản mới
// - Kiểm tra email không trùng
// - Validate format email
// - Validate độ mạnh mật khẩu
// - Hash password với bcryptjs (10 rounds)
// - Tạo user với balance = $10,000
// - Generate JWT token
```

**Response:**
```javascript
{
  success: true,
  user: {
    id: 1,
    email: "user@example.com",
    balance: "10000"
  },
  token: "eyJhbGciOiJIUzI1NiIs...",
  message: "Registration successful!..."
}
```

#### login(email, password)
```javascript
// Đăng nhập người dùng
// - Tìm user theo email
// - So sánh mật khẩu với hash
// - Generate JWT token
```

**Response:**
```javascript
{
  success: true,
  user: {
    id: 1,
    email: "user@example.com",
    balance: "25000"
  },
  token: "eyJhbGciOiJIUzI1NiIs...",
  message: "Login successful!"
}
```

#### verifyToken(token)
```javascript
// Xác minh JWT token
// - Decode JWT
// - Kiểm tra signature
// - Kiểm tra expiration (7 days)
```

**Password Validation:**
- Tối thiểu 8 ký tự
- Có ít nhất 1 ký tự in hoa (A-Z)
- Có ít nhất 1 ký tự thường (a-z)
- Có ít nhất 1 chữ số (0-9)

### 2. priceService.js

**Mục đích:** Quản lý real-time price feed từ Binance WebSocket

**Tính Năng:**
- Kết nối tới Binance WebSocket
- Cập nhật giá cho BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK
- Broadcast price updates tới Socket.io clients
- Cache giá hiện tại

**Phương Thức:**

#### start()
```javascript
// Khởi động price service
// - Kết nối tới Binance WebSocket
// - Subscribe tới price streams
// - Ghi log khi connected
```

#### getPrice(symbol)
```javascript
// Lấy giá hiện tại của một crypto
// Returns: Decimal object
```

#### getAllPrices()
```javascript
// Lấy tất cả giá hiện tại
// Returns: { BTC: "50000", ETH: "3000", SOL: "150" }
```

#### subscribe(callback)
```javascript
// Subscribe tới price updates
// callback được gọi khi có price update
// Returns: unsubscribe function
```

**Binance WebSocket:**
- Streams: btcusdt@ticker, ethusdt@ticker, solusdt@ticker
- Update frequency: Mỗi 1 giây
- Fallback: Nếu WebSocket down, sử dụng mock prices

### 3. tradeService.js

**Mục đích:** Xử lý trade execution và portfolio management

**Phương Thức Chính:**

#### executeTrade(userId, symbol, type, quantity, price)
```javascript
// Execute BUY hoặc SELL trade
// Sử dụng database transaction để đảm bảo atomicity

// Validation:
// - User exists
// - Quantity > 0
// - Price > 0

// BUY Process:
// 1. Kiểm tra balance đủ không
// 2. Trừ balance từ user
// 3. Update/Create portfolio entry
// 4. Tính toán lại average price
// 5. Tạo transaction record

// SELL Process:
// 1. Kiểm tra portfolio có crypto không
// 2. Kiểm tra quantity đủ không
// 3. Cộng proceeds vào balance
// 4. Update portfolio (hoặc delete nếu quantity = 0)
// 5. Tạo transaction record
```

**Average Price Calculation:**
```
newAvgPrice = (oldQty × oldAvgPrice + newQty × currentPrice) 
             / (oldQty + newQty)
```

**Response:**
```javascript
{
  success: true,
  transactionId: 123,
  type: "BUY",
  symbol: "BTC",
  quantity: "1",
  price: "50000",
  total: "50000",
  newBalance: "25000",
  createdAt: "2026-03-17T..."
}
```

#### getPortfolio(userId)
```javascript
// Lấy portfolio của user
// Returns: [
//   {
//     id: 1,
//     symbol: "BTC",
//     quantity: "1.5",
//     avgPrice: "49666.67",
//     currentPrice: 50000,
//     gainLoss: 500
//   }
// ]
```

#### getBalance(userId)
```javascript
// Lấy balance (USD) của user
// Returns: "25000"
```

#### getTransactionHistory(userId, limit)
```javascript
// Lấy lịch giao dịch của user
// limit: số lượng records (default 50)
// Returns: []
```

## API Endpoints

### Authentication Endpoints

#### POST /auth/signup
**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "confirmPassword": "SecurePass123"
}
```

**Response (201):**
```json
{
  "success": true,
  "user": { "id": 1, "email": "...", "balance": "10000" },
  "token": "...",
  "message": "Registration successful!..."
}
```

**Error Responses:**
- 400: Email already registered / Invalid email / Weak password
- 500: Server error

#### POST /auth/login
**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "success": true,
  "user": { "id": 1, "email": "...", "balance": "..." },
  "token": "...",
  "message": "Login successful!"
}
```

**Error Responses:**
- 401: User not found / Invalid password
- 400: Missing email or password

#### GET /auth/verify
**Headers:**
```
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "balance": "10000",
    "createdAt": "2026-03-17T..."
  }
}
```

**Error Responses:**
- 401: Invalid or expired token
- 401: No token provided

### Trading Endpoints

#### GET /api/balance/:userId
**Response (200):**
```json
{
  "success": true,
  "balance": "25000"
}
```

#### GET /api/portfolio/:userId
**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "symbol": "BTC",
      "quantity": "1.5",
      "avgPrice": "49666.67",
      "currentPrice": 50000,
      "gainLoss": 500
    }
  ]
}
```

#### POST /api/trade
**Body:**
```json
{
  "userId": 1,
  "symbol": "BTC",
  "type": "BUY",
  "quantity": 1,
  "price": 50000
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "transactionId": 123,
    "type": "BUY",
    "symbol": "BTC",
    "quantity": "1",
    "price": "50000",
    "total": "50000",
    "newBalance": "25000"
  }
}
```

**Error Responses:**
- 400: Insufficient balance / Quantity must be > 0
- 404: User not found

#### GET /api/transactions/:userId?limit=50
**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "symbol": "BTC",
      "type": "BUY",
      "orderType": "MARKET",
      "price": "50000",
      "amount": "1",
      "status": "COMPLETED"
    }
  ]
}
```

### System Endpoints

#### GET /health
**Response (200):**
```json
{
  "status": "healthy",
  "timestamp": "2026-03-17T...",
  "database": "connected",
  "services": { "price": "active", "websocket": "active" }
}
```

#### GET /api/metrics
**Response (200):**
```json
{
  "success": true,
  "data": {
    "totalUsers": 100,
    "totalTrades": 500,
    "totalVolume": "1000000"
  }
}
```

## Socket.io Events

### Server → Client

#### prices:current
**Emitted:** Khi client kết nối lần đầu
**Data:**
```javascript
{
  BTC: "50000",
  ETH: "3000",
  SOL: "150"
}
```

#### prices:update
**Emitted:** Mỗi khi giá thay đổi
**Data:**
```javascript
{
  symbol: "BTC",
  price: "50100"
}
```

#### trade:executed
**Emitted:** Khi có trade execute từ user bất kỳ
**Data:**
```javascript
{
  success: true,
  transactionId: 123,
  type: "BUY",
  symbol: "BTC",
  quantity: "1",
  price: "50000",
  total: "50000",
  newBalance: "25000",
  userId: 1,
  portfolio: [
    { id: 1, userId: 1, symbol: "BTC", quantity: 1.5, avgPrice: 49666.67 }
  ]
}
```

### Client → Server

#### request:prices
**Sent By:** Client khi reconnect (WiFi)
**Purpose:** Request updated prices từ server

## Database Schema (Prisma)

### User Model
```prisma
model User {
  id           Int      @id @default(autoincrement())
  email        String   @unique
  password     String   // Bcryptjs hash
  balance      Decimal  @default(10000)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  Portfolio    Portfolio[]
  Transaction  Transaction[]
}
```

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

## Middleware

### authMiddleware.js

#### verifyToken
```javascript
// Verify JWT token từ Authorization header
// Kiểm tra: token exists, valid signature, not expired
// Attach decoded user info vào req.user
```

#### validateSignup
```javascript
// Validate signup request
// Kiểm tra: email, password, confirmPassword provided
// Kiểm tra: passwords match
```

#### validateLogin
```javascript
// Validate login request
// Kiểm tra: email, password provided
```

### validation.js

#### errorHandler
```javascript
// Global error handler
// Log errors
// Return JSON error response
```

#### asyncHandler
```javascript
// Wrap async route handlers
// Catch errors và pass tới error handler
```

#### validateTrade
```javascript
// Validate trade request
// Kiểm tra: userId, symbol, type, quantity, price provided
// Kiểm tra: quantity, price > 0
```

#### validateUserIdParam
```javascript
// Validate userId param
// Kiểm tra: userId là valid integer
```

## Authentication Flow

### Signup
```
POST /auth/signup
  ├─ validateSignup middleware
  │  ├─ Check email, password, confirmPassword
  │  └─ Check passwords match
  │
  └─ authService.register()
     ├─ Check email not duplicate
     ├─ Validate email format
     ├─ Validate password strength
     ├─ Hash password (bcryptjs, 10 rounds)
     ├─ Create user với balance = $10,000
     ├─ Generate JWT token
     └─ Return user + token
```

### Login
```
POST /auth/login
  ├─ validateLogin middleware
  │
  └─ authService.login()
     ├─ Find user by email
     ├─ Compare password (bcryptjs)
     ├─ Generate JWT token
     └─ Return user + token
```

### Token Verification
```
GET /api/protected-route
  ├─ Authorization header
  │  └─ Extract token from "Bearer <token>"
  │
  ├─ verifyToken middleware
  │  ├─ Verify signature
  │  ├─ Check expiration (7 days)
  │  └─ Attach user info to req.user
  │
  └─ Route handler (if token valid)
```

## Trade Execution Flow

### BUY Trade
```
POST /api/trade (type: BUY)
  │
  ├─ Validate input
  │
  ├─ Database Transaction:
  │  ├─ Get user
  │  ├─ Check balance
  │  ├─ Deduct balance
  │  ├─ Create/Update portfolio
  │  │  └─ Recalculate avgPrice if exists
  │  ├─ Create transaction record
  │  └─ Commit transaction
  │
  ├─ Fetch updated portfolio
  │
  ├─ Broadcast trade:executed event
  │  └─ Socket.io emit to all clients
  │
  └─ Return response
```

### SELL Trade
```
POST /api/trade (type: SELL)
  │
  ├─ Validate input
  │
  ├─ Database Transaction:
  │  ├─ Get user
  │  ├─ Check portfolio exists
  │  ├─ Check quantity enough
  │  ├─ Add proceeds to balance
  │  ├─ Update portfolio
  │  │  └─ Delete if quantity = 0
  │  ├─ Create transaction record
  │  └─ Commit transaction
  │
  ├─ Fetch updated portfolio
  │
  ├─ Broadcast trade:executed event
  │
  └─ Return response
```

## Error Handling

### Input Validation
```javascript
// Validate request body
// Validate URL parameters
// Return 400 with error message if invalid
```

### Authentication Errors
```javascript
// 401: Missing token
// 401: Invalid token
// 401: Token expired
// 401: Invalid credentials
```

### Business Logic Errors
```javascript
// 400: Insufficient balance
// 400: Insufficient quantity
// 404: User not found
// 404: Portfolio not found
// 409: Email already exists
```

### Server Errors
```javascript
// 500: Database error
// 500: Internal server error
// Log errors to console
// Return safe error message to client
```

## Security

### Password Security
- Hashed with bcryptjs (10 salt rounds)
- Never logged or displayed
- Secure comparison (bcryptjs.compare)

### Token Security
- JWT with HS256 algorithm
- Secret key from environment
- 7-day expiration
- Signed with unique claims (userId, email)

### Database Security
- Prisma ORM (prevents SQL injection)
- Parameterized queries
- Transactions for atomicity

### Input Validation
- Email format validation
- Password strength validation
- Numeric validation for amounts
- Enum validation for types

## Performance Optimizations

1. **Database Queries:**
   - Use transactions for atomicity
   - Select only needed fields
   - Index on frequently queried columns

2. **Caching:**
   - Cache current prices in memory
   - Avoid repeated database queries

3. **Socket.io:**
   - Efficient event broadcasting
   - Proper cleanup on disconnect
   - Automatic reconnection

## Decimal.js Usage

Sử dụng Decimal.js thay vì floating-point để tránh rounding errors:

```javascript
const balance = new Decimal('10000');
const price = new Decimal('50000');
const quantity = new Decimal('1.5');

const total = quantity.times(price);  // Accurate decimal multiplication
const newBalance = balance.minus(total); // Accurate subtraction

// Convert to string khi save vào database
await tx.user.update({
  data: { balance: newBalance }
});
```

## Environment Variables (.env)

```
DATABASE_URL=mysql://user:password@localhost:3306/crypto_trading
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_secret_key_here
```

## Development Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Run database migrations
npx prisma migrate deploy

# Open Prisma Studio
npx prisma studio

# Seed database
npm run seed
```

## Monitoring & Health Checks

- Health check endpoint: `GET /health`
- Metrics endpoint: `GET /api/metrics`
- Console logging for all operations
- Database connection monitoring

## Future Improvements

1. Add database indexes for performance
2. Add rate limiting for API endpoints
3. Add logging system (Winston, Morgan)
4. Add email notifications
5. Add limit order functionality
6. Add order history pagination
7. Add API documentation (Swagger)
8. Add integration tests
9. Add monitoring and alerting
10. Add caching layer (Redis)

