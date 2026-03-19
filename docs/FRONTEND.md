# Frontend Documentation - CryptoTrade Platform

## Tổng Quan

Frontend của CryptoTrade Platform được xây dựng bằng **React.js** với **Vite** làm build tool. Ứng dụng cung cấp giao diện trực quan cho người dùng giao dịch tiền điện tử theo thời gian thực.

## Công Nghệ Sử Dụng

### Core Technologies
- **React 18.x** - UI Framework
- **Vite 4.x** - Build Tool & Dev Server
- **Tailwind CSS 3.x** - Styling Framework
- **Socket.io Client** - Real-time Communication
- **Lightweight-charts** - Interactive Price Charts

### Package Dependencies
```json
{
  "@vitejs/plugin-react": "^4.0.0",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "socket.io-client": "^4.5.4",
  "lightweight-charts": "^4.0.0"
}
```

## Cấu Trúc Folder

```
client/
├── src/
│   ├── App.jsx                    # Main App Component (Auth Logic)
│   ├── index.jsx                  # Entry Point
│   ├── index.css                  # Global Styles
│   ├── components/
│   │   ├── TradingChart.jsx       # Price Chart Component
│   │   ├── TradeForm.jsx          # Buy/Sell Form Component
│   │   └── PortfolioTable.jsx     # Portfolio Holdings Table
│   └── pages/
│       └── LoginPage.jsx          # Login/Signup Page
├── index.html                     # HTML Template
├── vite.config.js                 # Vite Configuration
├── tailwind.config.js             # Tailwind Configuration
├── postcss.config.js              # PostCSS Configuration
└── package.json                   # Dependencies
```

## Chi Tiết Components

### 1. LoginPage.jsx

**Mục đích:** Xử lý đăng ký (signup) và đăng nhập (login) người dùng

**Tính năng:**
- Chuyển đổi giữa mode Signup và Login
- Xác thực đầu vào (email format, mật khẩu độ mạnh)
- Kiểm tra nội dung (content-type) response
- Lưu token và user data vào localStorage
- Hiển thị error/success messages

**State Management:**
```javascript
const [isSignup, setIsSignup] = useState(false);      // Chế độ signup/login
const [email, setEmail] = useState('');               // Email người dùng
const [password, setPassword] = useState('');         // Mật khẩu
const [confirmPassword, setConfirmPassword] = useState(''); // Xác nhận mật khẩu
const [loading, setLoading] = useState(false);        // Loading state
const [message, setMessage] = useState({});           // Error/Success messages
```

**Yêu cầu Mật khẩu:**
- Tối thiểu 8 ký tự
- Có ít nhất 1 ký tự in hoa (A-Z)
- Có ít nhất 1 ký tự thường (a-z)
- Có ít nhất 1 chữ số (0-9)

**API Calls:**
- `POST /auth/signup` - Tạo tài khoản mới (balance = $10,000)
- `POST /auth/login` - Đăng nhập

### 2. App.jsx

**Mục đích:** Component chính, quản lý authentication state và routing

**Tính năng:**
- Kiểm tra session đã lưu (localStorage)
- Quản lý authentication state
- Hiển thị LoginPage hoặc Dashboard
- Kết nối Socket.io cho price updates
- Fetch balance sau khi trade execution

**State Management:**
```javascript
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [user, setUser] = useState(null);              // { id, email, balance }
const [userId, setUserId] = useState(null);
const [balance, setBalance] = useState(0);           // User's cash balance
const [selectedSymbol, setSelectedSymbol] = useState('BTC');
const [isConnected, setIsConnected] = useState(false); // Socket.io status
const [prices, setPrices] = useState({});            // Real-time prices
```

**Session Persistence:**
```javascript
// On mount, restore session from localStorage
const token = localStorage.getItem('token');
const storedUser = localStorage.getItem('user');
if (token && storedUser) {
  // Restore authentication
}
```

**Socket.io Events Handled:**
- `connect` - Socket.io connected
- `disconnect` - Socket.io disconnected
- `prices:current` - Initial prices (on connect/reconnect)
- `prices:update` - Individual price updates
- `trade:executed` - Trade executed (refresh balance)

**API Calls:**
- `GET /api/balance/:userId` - Fetch user balance

### 3. TradingChart.jsx

**Mục đích:** Hiển thị biểu đồ giá theo thời gian thực với nến (candlestick)

**Thư viện:** lightweight-charts (TradingView)

**Tính năng:**
- Hiển thị biểu đồ nến (candlestick chart)
- Cập nhật giá theo thời gian thực qua Socket.io
- Tự động điều chỉnh kích thước khi resize window
- Hiển thị timezone người dùng
- Reconnect handling (yêu cầu giá mới khi WiFi phục hồi)

**State Management:**
```javascript
const [priceData, setPriceData] = useState([]);    // Lịch sử giá (max 100 nến)
const [isConnected, setIsConnected] = useState(false); // Socket status
const [timezone, setTimezone] = useState('');     // Timezone thiết bị
const [localTime, setLocalTime] = useState('');   // Giờ hiện tại
```

**Timezone Detection:**
```javascript
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const locale = navigator.language || 'en-US';
// Chart sử dụng timezone và locale thiết bị
```

**Candlestick Data Structure:**
```javascript
const newCandle = {
  time: Math.floor(Date.now() / 1000),  // Unix timestamp (seconds)
  open: numPrice,                        // Giá mở
  high: numPrice * 1.001,               // Giá cao nhất
  low: numPrice * 0.999,                // Giá thấp nhất
  close: numPrice,                      // Giá đóng
};
```

**Socket.io Events:**
- `connect` - Socket connected → emit `request:prices`
- `disconnect` - Socket disconnected
- `prices:current` - Nhận giá hiện tại (lần đầu hoặc reconnect)
- `prices:update` - Cập nhật giá từng cái

### 4. TradeForm.jsx

**Mục đích:** Form để execute BUY/SELL trades

**Tính năng:**
- Chọn loại giao dịch (BUY/SELL)
- Chọn cryptocurrency (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
- Nhập số lượng
- Hiển thị giá hiện tại
- Tính toán tổng tiền
- Xác thực input

**State Management:**
```javascript
const [symbol, setSymbol] = useState('BTC');     // Cryptocurrency
const [type, setType] = useState('BUY');         // BUY hoặc SELL
const [amount, setAmount] = useState('');        // Số lượng
const [currentPrice, setCurrentPrice] = useState(0); // Giá hiện tại
const [estimatedTotal, setEstimatedTotal] = useState(0); // Tổng tiền
const [loading, setLoading] = useState(false);
const [message, setMessage] = useState({});
```

**Tính Toán:**
```
estimatedTotal = amount × currentPrice
```

**API Call:**
```javascript
POST /api/trade
Body: {
  userId: 1,
  symbol: "BTC",
  type: "BUY",
  quantity: 1.5,
  price: 50000
}
```

**Validation:**
- Amount > 0
- Content-type response phải là JSON

### 5. PortfolioTable.jsx

**Mục đích:** Hiển thị danh sách cryptocurrency được nắm giữ

**Tính năng:**
- Danh sách holdings (BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK)
- Cập nhật giá theo thời gian thực
- Tính toán giá trị hiện tại
- Tính toán gain/loss
- Cập nhật khi execute trade

**State Management:**
```javascript
const [portfolio, setPortfolio] = useState([]);   // Danh sách holdings
const [prices, setPrices] = useState({});        // Giá hiện tại
const [loading, setLoading] = useState(true);
const [totalValue, setTotalValue] = useState(0); // Tổng giá trị portfolio
```

**Portfolio Item Structure:**
```javascript
{
  id: 1,
  userId: 1,
  symbol: "BTC",
  quantity: "1.5",
  avgPrice: "49666.67",
  currentPrice: 50000,
  gainLoss: 500
}
```

**Tính Toán:**
```javascript
currentValue = quantity × currentPrice
gainLoss = quantity × (currentPrice - avgPrice)
gainLossPercent = (gainLoss / (quantity × avgPrice)) × 100
totalPortfolioValue = Sum(currentValue)
```

**API Calls:**
- `GET /api/portfolio/:userId` - Fetch portfolio holdings
- Socket.io: `prices:current`, `prices:update`, `trade:executed`

## Authentication Flow

### Signup Flow
```
User fills signup form
    ↓
Frontend validates:
  - Passwords match
  - Password strength
  - Email format
    ↓
POST /auth/signup
    ↓
Backend:
  - Create user with $10,000 balance
  - Hash password
  - Generate JWT token
    ↓
Frontend:
  - Save token to localStorage
  - Save user to localStorage
  - Update auth state
  - Redirect to dashboard
```

### Login Flow
```
User enters credentials
    ↓
Frontend validates input
    ↓
POST /auth/login
    ↓
Backend authenticates
    ↓
Frontend saves token & user
    ↓
Redirect to dashboard
```

### Session Persistence
```
App loads
    ↓
Check localStorage for token & user
    ↓
If found:
  - Restore auth state
  - Show dashboard
Else:
  - Show login page
```

### Logout Flow
```
User clicks logout
    ↓
Remove token from localStorage
    ↓
Remove user from localStorage
    ↓
Reset state
    ↓
Show login page
```

## Real-Time Features (Socket.io)

### Connection Establishment
```javascript
const socket = io('/', {
  transports: ['websocket', 'polling'],
  upgrade: true,
});
```

### Price Updates
1. **On Connect:** Server emits `prices:current` (tất cả giá)
2. **Continuously:** Server emits `prices:update` (từng giá)
3. **On Reconnect:** Client emits `request:prices` → Server responds

### Trade Execution
1. User submits trade form
2. Frontend POST to `/api/trade`
3. Backend executes trade & broadcasts `trade:executed`
4. All connected clients receive update
5. Frontend updates portfolio & balance

## Proxy Configuration (vite.config.js)

```javascript
proxy: {
  '/auth': {
    target: 'http://localhost:5001',
    changeOrigin: true,
  },
  '/api': {
    target: 'http://localhost:5001',
    changeOrigin: true,
  },
  '/socket.io': {
    target: 'http://localhost:5001',
    changeOrigin: true,
    ws: true,
  },
}
```

**Tác dụng:** 
- Frontend (port 5173) proxies requests tới Backend (port 5001)
- Giải quyết CORS issues
- Cho phép WebSocket connections

## Error Handling

### JSON Response Validation
```javascript
const contentType = response.headers.get('content-type');
if (!contentType || !contentType.includes('application/json')) {
  // Handle error
  return;
}
const data = await response.json();
```

### Network Errors
- Catch network errors trong try-catch
- Display user-friendly messages
- Log errors to console

## Data Flow Diagram

```
┌─────────────────┐
│  LoginPage      │
├─────────────────┤
│ Sign up / Login │
└────────┬────────┘
         │ POST /auth/signup or /auth/login
         ↓
┌─────────────────┐
│   App.jsx       │
├─────────────────┤
│ Auth State      │
│ Socket.io       │
└────────┬────────┘
         │
    ┌────┴─────┬──────────┬──────────────┐
    ↓          ↓          ↓              ↓
┌─────────┐ ┌──────┐ ┌────────┐ ┌────────────┐
│ Chart   │ │ Form │ │Portfolio│ │ Balance    │
├─────────┤ ├──────┤ ├────────┤ ├────────────┤
│ Prices  │ │Trade │ │Holdings│ │ USD Amount │
└─────────┘ └──────┘ └────────┘ └────────────┘
    ↑                                  ↑
    └──────────────┬───────────────────┘
                   │
           Socket.io Events
           - prices:update
           - trade:executed
```

## Styling

### Tailwind CSS
- Dark mode theme (slate-900, slate-800)
- Responsive design (sm, md, lg breakpoints)
- Gradient backgrounds
- Custom color palette

### Color Scheme
- Background: `#0f172a` (slate-900)
- Cards: `#1e293b` (slate-800)
- Text: `#d1d5db` (gray-100)
- Success: `#10b981` (emerald-500)
- Error: `#ef4444` (red-500)

## Performance Optimizations

1. **Component Splitting:** Separate components for different features
2. **Socket.io Optimization:**
   - Single socket instance per component
   - Proper cleanup on unmount
   - Automatic reconnection
3. **Price Updates:** Batch updates từ server
4. **Chart Optimization:** Giới hạn history data (max 100 nến)

## Browser Compatibility

- Modern browsers (Chrome, Firefox, Safari, Edge)
- ES6+ JavaScript support required
- localStorage support required
- WebSocket support for real-time features

## Development

### Start Dev Server
```bash
cd client
npm install
npm run dev
```

### Build for Production
```bash
npm run build
```

### Environment Variables
- `VITE_SERVER_URL` - Backend server URL (optional)

## Common Issues & Solutions

### CORS Errors
**Solution:** Ensure vite.config.js has proper proxy configuration

### Socket.io Connection Failed
**Solution:** Check backend is running on port 5001

### Chart Not Updating
**Solution:** Check Socket.io connection status (header indicator)

### WiFi Reconnect Not Working
**Solution:** Chart requests prices on reconnect automatically

## Future Improvements

1. Add chart zoom/pan features
2. Add technical indicators (moving averages, MACD)
3. Add order history details
4. Add user profile management
5. Add dark/light mode toggle
6. Add push notifications
7. Add offline mode with service workers

