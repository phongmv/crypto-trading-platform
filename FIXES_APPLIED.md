# CORS and Socket.io Connection Fixes - Applied

## Summary
Fixed CORS errors and socket.io connection issues by implementing proper proxy configuration in Vite and updating all client connections to use relative paths.

## Changes Made

### 1. **vite.config.js** - Updated Proxy Configuration
- Changed backend target from `http://localhost:5000` to `http://localhost:5001`
- Added socket.io proxy configuration with WebSocket support
- Updated `VITE_SERVER_URL` environment variable to `http://localhost:5001`

**Proxy Configuration:**
```javascript
proxy: {
  '/api': {
    target: 'http://localhost:5001',
    changeOrigin: true,
  },
  '/socket.io': {
    target: 'http://localhost:5001',
    changeOrigin: true,
    ws: true,  // Enable WebSocket support
  },
}
```

### 2. **Socket.io Client Connections** - Updated All Components
Changed all socket.io connections from direct server URLs to relative paths to use the proxy:

**Before:**
```javascript
const socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:5001', {...})
```

**After:**
```javascript
const socket = io('/', {
  transports: ['websocket', 'polling'],
  upgrade: true,
})
```

**Files Updated:**
- `client/src/App.jsx`
- `client/src/components/TradeForm.jsx`
- `client/src/components/TradingChart.jsx`
- `client/src/components/PortfolioTable.jsx`

### 3. **API Fetch Requests** - Updated All API Calls
Changed all API fetch URLs to use relative paths for proxy routing:

**Before:**
```javascript
fetch(`${import.meta.env.VITE_SERVER_URL || 'http://localhost:5001'}/api/...`)
```

**After:**
```javascript
fetch(`/api/...`)
```

**Files Updated:**
- `client/src/App.jsx` - Balance endpoint
- `client/src/components/TradeForm.jsx` - Trade endpoint
- `client/src/components/PortfolioTable.jsx` - Portfolio endpoint

### 4. **Price Data Type Conversion** - Fixed String to Number Issues
Added explicit numeric conversion for all price data received from socket.io:

**Files Updated:**
- `client/src/App.jsx` - Convert prices in prices:current and prices:update handlers
- `client/src/components/TradingChart.jsx` - Convert price in updateChart() function with NaN validation
- `client/src/components/PortfolioTable.jsx` - Convert prices in socket event handlers

**Key Fix in TradingChart.jsx:**
```javascript
const updateChart = (price) => {
  if (!candleSeriesRef.current) return;
  
  // Convert price to number in case it's received as a string from socket.io
  const numPrice = Number(price);
  if (isNaN(numPrice)) {
    console.error('Invalid price received:', price);
    return;
  }
  
  const now = Math.floor(Date.now() / 1000);
  const newCandle = {
    time: now,
    open: numPrice,
    high: numPrice * 1.001,
    low: numPrice * 0.999,
    close: numPrice,
  };
  
  setPriceData((prev) => [...prev.slice(-99), newCandle]);
  candleSeriesRef.current.update(newCandle);
};
```

### 5. **Backend Price Service** - Fixed Data Format Issues
Updated the backend price service to emit correct data formats:

**priceService.js changes:**
- Removed `timestamp` field from `getAllPrices()` return value
- Changed `prices:update` event format from `{ BTC: "50000" }` to `{ symbol: 'BTC', price: "50000" }`

**Before:**
```javascript
this.notifySubscribers({ BTC: price.toString() });
```

**After:**
```javascript
this.notifySubscribers({ symbol: 'BTC', price: price.toString() });
```

## How It Works

1. **Frontend (http://localhost:5173)** makes requests to relative paths
2. **Vite Dev Server** (running on port 5173) intercepts requests to:
   - `/api/*` → forwards to `http://localhost:5001`
   - `/socket.io` → forwards to `http://localhost:5001` with WebSocket support
3. **Backend Server** (http://localhost:5001) receives all requests with proper `Origin` headers
4. **CORS Middleware** in backend sees requests from same origin (localhost:5173) and allows them

## No CORS Errors!
By routing through the Vite dev server proxy, the browser no longer sees cross-origin requests, eliminating CORS errors.

## Price Data Flow
1. Backend connects to Binance WebSocket for real-time prices
2. Prices are emitted as `prices:current` (all prices) and `prices:update` (individual price changes)
3. Frontend receives prices as numeric strings and converts them to numbers
4. lightweight-charts library receives numeric values as expected

## Running the Application

### Terminal 1 - Backend Server
```bash
cd /Users/jindevmvp/IdeaProjects/crypto-trading-platform/server
npm run dev
```
Server runs on: `http://localhost:5001`

### Terminal 2 - Frontend Dev Server
```bash
cd /Users/jindevmvp/IdeaProjects/crypto-trading-platform/client
npm run dev
```
Frontend runs on: `http://localhost:5173`

## Verification
- ✅ Socket.io connects without CORS errors
- ✅ API calls route through proxy
- ✅ Real-time price updates work with correct numeric format
- ✅ Trading chart displays candlesticks without type errors
- ✅ Portfolio data fetches and updates correctly
- ✅ Trade execution works

## Backend Configuration
The backend's `.env` file already has correct CORS settings:
```
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

The Socket.io server is configured with:
```javascript
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
    allowEIO3: true,
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
});
```

This ensures compatibility with both WebSocket and polling transports.

