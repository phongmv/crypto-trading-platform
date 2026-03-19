# Business Logic Documentation - CryptoTrade Platform

## Tổng Quan Dự Án

CryptoTrade Platform là một ứng dụng giao dịch tiền điện tử (cryptocurrency) theo thời gian thực. Người dùng có thể đăng ký, đăng nhập, xem giá tiền điện tử real-time, và thực hiện các giao dịch BUY/SELL.

## Vision & Mission

### Vision
Cung cấp một nền tảng giao dịch tiền điện tử an toàn, dễ sử dụng, với giá cả real-time cho các nhà đầu tư.

### Mission
- Giúp người dùng quản lý portfolio tiền điện tử một cách hiệu quả
- Cung cấp dữ liệu giá real-time từ Binance
- Đảm bảo tính chính xác và bảo mật của dữ liệu giao dịch

## Core Business Features

### 1. User Authentication & Account Management

#### Signup (Đăng Ký)
**Mục đích:** Người dùng tạo tài khoản mới để bắt đầu giao dịch

**Quy Trình:**
1. Người dùng nhập email và mật khẩu
2. System xác thực:
   - Email phải có format hợp lệ
   - Mật khẩu phải đủ mạnh (8+ chars, uppercase, lowercase, digits)
   - Email không được trùng với tài khoản khác
3. Nếu hợp lệ:
   - Hash password với bcryptjs
   - Tạo user mới trong database
   - **Cấp $10,000 USD balance ban đầu** (key feature)
   - Generate JWT token (7 ngày hết hạn)
4. Return token + user info cho client
5. Client lưu token vào localStorage

**Business Rule:**
- Mỗi email chỉ tạo được 1 tài khoản
- Mỗi user mới tự động nhận $10,000 để bắt đầu
- Không cần email verification (simplified)

#### Login (Đăng Nhập)
**Mục đích:** Người dùng đăng nhập vào tài khoản hiện có

**Quy Trình:**
1. Người dùng nhập email và mật khẩu
2. System:
   - Tìm user theo email
   - So sánh mật khẩu đã nhập với hash trong database
   - Nếu match: Generate JWT token (7 ngày)
   - Nếu không match: Return error
3. Return token + user info
4. Client lưu token và sử dụng cho requests tiếp theo

**Business Rule:**
- Token có hiệu lực 7 ngày
- Nếu token hết hạn, user phải login lại
- Token được gửi trong Authorization header: "Bearer <token>"

#### Session Persistence
**Mục đích:** User không phải login lại sau khi refresh page

**Cơ Chế:**
1. Khi app load, check localStorage có token không
2. Nếu có token:
   - Xác thực token với backend
   - Restore user state
   - Hiển thị dashboard
3. Nếu không có token hoặc hết hạn:
   - Hiển thị login page
   - Require user login lại

**Business Rule:**
- Token lưu ở client-side (localStorage)
- Token xác thực mỗi lần app load
- Nếu token invalid hoặc expired, clear localStorage

### 2. Portfolio Management (Quản Lý Danh Mục)

#### Portfolio Structure
**Mục đích:** Lưu trữ thông tin cryptocurrency mà user nắm giữ

**Dữ Liệu:**
```
User Portfolio:
- BTC: 1.5 (Số lượng), Giá trung bình: $49,666.67
- ETH: 2.0, Giá trung bình: $3,000.00
- SOL: 10.0, Giá trung bình: $150.00
```

**Tính Toán:**
```
Portfolio Value = Σ (Quantity × Current Price)
Gain/Loss = Σ (Quantity × (Current Price - Avg Price))
Gain/Loss % = (Gain/Loss / Investment Cost) × 100%
```

**Business Logic:**
- Mỗi user có 1 entry cho mỗi cryptocurrency symbol
- Average price được tính lại mỗi lần buy (không thay đổi khi sell)
- Khi quantity = 0 (bán hết), xóa portfolio entry

#### Average Price Calculation
**Công Thức:**
```
newAvgPrice = (oldQty × oldAvgPrice + newQty × currentPrice) 
            / (oldQty + newQty)
```

**Ví Dụ:**
```
Lần 1: Buy 1.5 BTC at $50,000
  avgPrice = 50,000

Lần 2: Buy 1.0 BTC at $50,100
  newAvgPrice = (1.5 × 50000 + 1.0 × 50100) / (1.5 + 1.0)
              = (75000 + 50100) / 2.5
              = 125100 / 2.5
              = 50,040

Lần 3: Sell 0.5 BTC at $50,200
  avgPrice vẫn = 50,040 (không thay đổi)
  quantity = 2.0
```

**Business Rule:**
- Average price chỉ được recalculate khi BUY
- Sell không ảnh hưởng đến average price
- Nếu quantity = 0, xóa portfolio entry

### 3. Trading Operations (Giao Dịch)

#### Market Order (BUY)
**Mục đích:** Người dùng mua cryptocurrency tại giá hiện tại

**Quy Trình:**
1. User nhập:
   - Symbol (BTC, ETH, hoặc SOL)
   - Quantity (số lượng muốn mua)
2. System:
   - Lấy giá hiện tại từ Binance
   - Tính total cost = quantity × currentPrice
   - Kiểm tra balance >= total cost
   - Nếu đủ:
     - Trừ balance
     - Update/Create portfolio entry
     - Tạo transaction record
     - Broadcast update via Socket.io
   - Nếu không đủ: Return error "Insufficient balance"
3. Portfolio được update instantly trên UI

**Database Changes (trong 1 transaction):**
```
1. User balance: 10000 → 10000 - (qty × price)
2. Portfolio: Create/Update entry
   - Symbol: BTC
   - Quantity: 1.5
   - Average Price: 50000 (or recalculate if exists)
3. Transaction: Create record
   - Type: BUY
   - OrderType: MARKET
   - Status: COMPLETED
```

**Validation:**
- Quantity > 0
- Price > 0
- Balance >= total cost
- Symbol trong danh sách hỗ trợ (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)

**Business Rule:**
- BUY orders execute ngay tức thì (market price)
- Không có minimum/maximum quantity (tuy nhiên có thể add sau)
- Balance được trừ ngay tức thì

#### Market Order (SELL)
**Mục đích:** Người dùng bán cryptocurrency tại giá hiện tại

**Quy Trình:**
1. User nhập:
   - Symbol (BTC, ETH, hoặc SOL)
   - Quantity (số lượng muốn bán)
2. System:
   - Kiểm tra portfolio có entry cho symbol không
   - Kiểm tra quantity nắm giữ >= quantity bán
   - Nếu hợp lệ:
     - Tính proceeds = quantity × currentPrice
     - Cộng proceeds vào balance
     - Giảm quantity trong portfolio
     - Nếu quantity = 0, xóa portfolio entry
     - Tạo transaction record
     - Broadcast update
   - Nếu không hợp lệ: Return error
3. Portfolio được update instantly

**Database Changes:**
```
1. User balance: balance → balance + (qty × price)
2. Portfolio:
   - If newQty > 0: Update quantity
   - If newQty = 0: Delete entry
3. Transaction: Create record
   - Type: SELL
   - OrderType: MARKET
   - Status: COMPLETED
```

**Validation:**
- Portfolio entry exists for symbol
- Current quantity >= sell quantity
- Quantity > 0
- Price > 0

**Business Rule:**
- SELL orders execute ngay tức thì
- Average price không thay đổi khi sell
- Nếu bán hết (quantity = 0), xóa portfolio entry

#### Transaction Record
**Mục đích:** Lưu lịch sử tất cả giao dịch

**Dữ Liệu:**
```
Transaction:
- ID: Unique identifier
- User ID: Chỉ định user
- Symbol: BTC, ETH, hoặc SOL
- Type: BUY hoặc SELL
- OrderType: MARKET (LIMIT dành cho future)
- Price: Giá giao dịch
- Amount: Số lượng giao dịch
- Status: COMPLETED, PENDING, hoặc CANCELLED
- Timestamp: Khi giao dịch
```

**Business Rule:**
- Mỗi giao dịch tạo 1 transaction record
- Transaction record immutable (không thay đổi sau tạo)
- Dùng cho audit trail và history

### 4. Real-Time Price Feed

#### Price Data Source
**Mục đích:** Cung cấp giá tiền điện tử real-time

**Source:** Binance WebSocket API
```
- BTC/USDT: btcusdt@ticker
- ETH/USDT: ethusdt@ticker
- SOL/USDT: solusdt@ticker
```

**Update Frequency:** Mỗi 1 giây (hoặc khi giá thay đổi)

**Data Flow:**
```
Binance WebSocket
    ↓ (price update)
Backend (priceService)
    ↓ (Socket.io)
Frontend (all connected clients)
    ↓ (update state)
UI (chart, form, portfolio)
```

#### Real-Time Broadcasting
**Cơ Chế:**
1. Backend kết nối Binance WebSocket
2. Nhận price updates mỗi 1 giây
3. Cache giá mới nhất trong memory
4. Broadcast tới tất cả connected clients via Socket.io
5. Clients nhận event `prices:update` và update state
6. UI re-render tự động

**Business Value:**
- User thấy giá gần real-time (latency < 1 giây)
- Không cần polling (no unnecessary requests)
- Efficient bandwidth usage

#### Price Caching
**Tác dụng:**
- Lưu giá hiện tại trong memory (server)
- Tránh call Binance API quá nhiều
- Nhanh hơn khi user refresh hoặc reconnect

**Khi Client Reconnect:**
- Client emit `request:prices` event
- Server respond với cached prices: `prices:current` event
- Client nhận và update state ngay

### 5. Balance Management (Quản Lý Số Dư)

#### Initial Balance
**Quy Tắc:** Mỗi user mới được cấp $10,000

**Mục đích:** Cho phép user practice giao dịch mà không cần tiền thực

**Business Logic:**
```
Signup
  ↓
Create User
  ↓
Set balance = $10,000
  ↓
User ready to trade
```

#### Balance Updates
**Khi BUY:**
```
balance = balance - (quantity × price)
```

**Khi SELL:**
```
balance = balance + (quantity × price)
```

**Atomic Update:**
- Balance update xảy ra trong database transaction
- Nếu transaction fail, balance không thay đổi
- Không thể có race condition

#### Insufficient Balance Check
**Quy Trình:**
1. User submit BUY order
2. System kiểm tra: `balance >= (quantity × currentPrice)`
3. Nếu không đủ: Return error immediately
4. Nếu đủ: Proceed với trade

**Business Rule:**
- User không được phép negative balance
- Không có "margin" hoặc "leverage" (simplified)

### 6. Data Accuracy & Precision

#### Decimal Precision
**Tại sao quan trọng:**
```
Float: 0.1 + 0.2 = 0.30000000000000004 ❌
Decimal: 0.1 + 0.2 = 0.3 ✓
```

**Ứng dụng trong CryptoTrade:**
- Balance: $10,000.00 (2 decimal places)
- Quantity: 1.50 BTC (2-8 decimal places)
- Average Price: $49,666.67 (2 decimal places)
- Price: $50,000.12 (2-8 decimal places)

**Implementation:**
- Database: DECIMAL(65, 30)
- Backend: Decimal.js library
- Tất cả tính toán dùng Decimal class
- Không dùng floating-point arithmetic

**Example:**
```javascript
const Decimal = require('decimal.js');

// Tính total cost
const qty = new Decimal('1.5');
const price = new Decimal('50000');
const total = qty.times(price);  // 75000.00 (exact)

// Update balance
const balance = new Decimal('10000');
const newBalance = balance.minus(total);  // 9925000.00 (wait, this should be negative for example)
```

### 7. Security Considerations

#### Password Security
**Hashing:**
- Algorithm: Bcryptjs
- Salt rounds: 10
- Hash comparison: Secure constant-time comparison

**Process:**
```
Signup:
  plaintext password
  ↓
  bcryptjs.hash(password, 10 rounds)
  ↓
  hashed password (stored in DB)

Login:
  plaintext password (input)
  ↓
  bcryptjs.compare(plaintext, hash)
  ↓
  true/false
```

#### Token Security
**JWT Token:**
- Algorithm: HS256
- Secret: Environment variable
- Expiration: 7 days
- Payload: userId, email

**Usage:**
- Client sends in Authorization header
- Backend verifies signature and expiration
- If valid, process request
- If invalid or expired, return 401 Unauthorized

#### API Security
**CORS:**
- Only allow http://localhost:5173 (client)
- Prevent unauthorized origins

**Input Validation:**
- All inputs validated on backend
- Email format check
- Password strength check
- Numeric values validation

**SQL Injection Prevention:**
- Use Prisma ORM (parameterized queries)
- Never construct SQL strings manually

### 8. Error Handling & User Experience

#### Error Scenarios

**Authentication Errors:**
- User not found: "User not found"
- Invalid password: "Invalid password"
- Token expired: "Session expired, please login again"
- Missing token: "Unauthorized"

**Trading Errors:**
- Insufficient balance: "Insufficient balance. Required: $75,000, Available: $25,000"
- Insufficient quantity: "Insufficient BTC quantity. Available: 0.5, Required: 1.0"
- User not found: "User not found"
- Invalid input: "Quantity must be greater than 0"

**Network Errors:**
- Connection timeout: "Connection timeout. Please check your internet."
- Server error: "Server error. Please try again later."

#### User Feedback
**In-App Messages:**
- Success message after trade execution
- Error message with reason if trade fails
- Loading state during transaction
- Real-time balance update after trade

### 9. Concurrency & Race Conditions

#### Problem
```
User A balance: $10,000
User A submits 2 BUY orders simultaneously:
  Order 1: Buy 1 BTC at $5,000
  Order 2: Buy 1 BTC at $5,000

Without transaction:
  Order 1 checks: $10,000 >= $5,000 ✓ → Deduct → balance = $5,000
  Order 2 checks: $5,000 >= $5,000 ✓ → Deduct → balance = $0
  Result: Both orders execute (incorrect - should one fail)

With transaction:
  Order 1 locks user record → execute → release
  Order 2 waits for lock → checks updated balance
  Result: One order succeeds, one fails (correct)
```

#### Solution
**Database Transactions:**
- All trade operations wrapped in transaction
- Ensures atomicity: all steps succeed or all rollback
- Prevents race conditions

### 10. Audit Trail

#### Purpose
**Mục đích:** Lưu lịch sử tất cả hoạt động để:
- Audit (kiểm toán)
- Debugging
- User inquiry resolution

#### Data Captured
**Transaction Record:**
- User ID
- Symbol, Type, Amount, Price
- Status (COMPLETED/PENDING/CANCELLED)
- Timestamp

**User Account:**
- Created timestamp
- Updated timestamp

#### Business Rules
- All trades create transaction records
- Records are immutable (never modified/deleted except in extreme cases)
- Kept indefinitely for audit purposes

## Business Metrics & Reporting

### Key Metrics
1. **Total Users:** Number of registered users
2. **Total Trades:** Number of transactions executed
3. **Total Volume:** Total USD value traded
4. **Average Trade Size:** Total volume / Total trades

### Reporting Features (Future)
- User trading statistics
- Portfolio performance tracking
- Performance leaderboards
- Trading activity analytics

## Compliance & Regulations

### Current Status
- **Simplified Model:** No KYC/AML verification
- **Educational Purpose:** Platform is for learning/testing
- **No Real Transactions:** Uses simulated balance

### Future Considerations
- Add KYC verification
- Add transaction limits
- Add fraud detection
- Add regulatory compliance (if becoming production)

## Business Model

### Revenue Model (Future)
Possible revenue streams:
1. Trading fees (% of each trade)
2. Premium features subscription
3. Premium portfolio analytics
4. API access for developers

### Current Status
- **Free Platform:** No fees currently
- **Focus on Users:** Build user base first

## Roadmap & Future Features

### Phase 1 (Current)
- ✅ User authentication
- ✅ BUY/SELL market orders
- ✅ Real-time prices
- ✅ Portfolio tracking

### Phase 2 (Next)
- Add limit orders
- Add price alerts
- Add trading analytics
- Add advanced charts

### Phase 3
- Add mobile app
- Add push notifications
- Add social trading
- Add copy trading

### Phase 4+
- Integration with real exchanges
- Real money trading
- More cryptocurrencies
- Advanced trading tools

## KPI & Success Metrics

### Technical KPIs
- System uptime: > 99%
- Price update latency: < 1 second
- Trade execution time: < 500ms
- Page load time: < 2 seconds

### Business KPIs
- User retention rate: > 80%
- Daily active users: Growing
- Trade volume: Growing
- User satisfaction: > 4.5/5

## Summary

CryptoTrade Platform cung cấp một nền tảng giao dịch tiền điện tử đơn giản nhưng chức năng đầy đủ. Các tính năng chính bao gồm:

1. **Secure Authentication** - Đăng ký/đăng nhập an toàn
2. **Real-Time Trading** - Giao dịch với giá real-time
3. **Portfolio Management** - Quản lý danh mục giao dịch
4. **Real-Time Prices** - Giá tiền điện tử cập nhật liên tục
5. **Accurate Calculations** - Tính toán chính xác với Decimal.js
6. **Data Integrity** - Database transactions đảm bảo consistency

Platform được thiết kế để:
- ✅ Dễ sử dụng cho người mới bắt đầu
- ✅ An toàn và bảo mật
- ✅ Chính xác trong tính toán tiền tệ
- ✅ Scalable cho tương lai
- ✅ Có thể mở rộng với nhiều features mới

