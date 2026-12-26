# Backend

Node.js (ES Modules), Express 4, Socket.IO 4, Prisma 5, MySQL 8.0.

## Cấu trúc

```
server/
├── schema.prisma             # Cấu trúc CSDL
├── seed.js                   # Tài khoản mẫu
└── src/
    ├── server.js             # Khởi động, nối các service, Socket.IO
    ├── db.js                 # Prisma Client dùng chung
    ├── config/               # index.js (cấu hình), symbols.js (8 coin)
    ├── middleware/           # authMiddleware.js, validation.js
    ├── routes/               # auth.js, orders.js, portfolio.js, translate.js
    ├── services/             # Nghiệp vụ
    └── utils/                # healthCheck.js, logger.js
```

Luồng một request: `route → middleware (JWT, kiểm tra) → service → Prisma → MySQL`.

## Service

| File | Hàm chính | Vai trò |
| --- | --- | --- |
| `authService.js` | `register`, `login`, `verifyToken`, `getUserById` | Tài khoản và JWT |
| `orderService.js` | `init`, `placeOrder`, `updateOrder`, `cancelOrder`, `cancelAll`, `getOrders`, `checkOrders`, `fillOrder` | Đặt, sửa, hủy và khớp lệnh |
| `tradeService.js` | `getAvailability`, `applyFill`, `getPortfolio`, `getAccount`, `getTransactionsPaginated` | Số dư, quyết toán, danh mục, lịch sử |
| `priceService.js` | `start`, `connect`, `seedFromRest`, `getPrice`, `subscribe` | Giá mới nhất từ Binance |
| `marketDataService.js` | `getSnapshot`, `computeIndicators` | SMA, RSI, biến động, tương quan BTC |
| `signalService.js` | `getSmartSignal` | Tín hiệu BUY/SELL/HOLD |
| `portfolioHealthService.js` | `getPortfolioHealth`, `clearCache` | Điểm rủi ro, VaR, gợi ý |
| `translateService.js` | `translate` | Dịch sang tiếng Việt, có cache |
| `groqClient.js` | `chatJson`, `isGroqConfigured` | Gọi Groq, tự đổi mô hình khi lỗi |

### Khớp lệnh tự động

1. `priceService` nhận giá và gọi `orderService.checkOrders(symbol, price)`.
2. `checkOrders` so giá với các lệnh ACTIVE trong bộ nhớ; không có lệnh nào chạm thì dừng, không truy cập CSDL.
3. `fillOrder` mở transaction: chuyển lệnh sang FILLED, gọi `tradeService.applyFill`.
4. Thành công thì phát `order:filled`; lỗi thì hủy transaction, chuyển lệnh sang REJECTED.

`withSymbolLock` xếp hàng các thao tác trên cùng một coin.

## REST API

| Phương thức | Đường dẫn | JWT | Chức năng |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Không | Đăng ký: `{ email, password, confirmPassword }` |
| POST | `/auth/login` | Không | Đăng nhập: `{ email, password }` |
| GET | `/auth/verify` | Có | Người dùng của token |
| GET | `/api/prices` | Không | Giá 8 coin |
| GET | `/api/account` | Có | Số dư, khả dụng, phần khóa, coin nắm giữ |
| POST | `/api/orders` | Có | Đặt lệnh |
| GET | `/api/orders?status=open\|history&limit=100` | Có | Danh sách lệnh |
| PUT | `/api/orders/:orderId` | Có | Sửa: `{ price?, quantity? }` |
| POST | `/api/orders/:orderId/cancel` | Có | Hủy một lệnh |
| POST | `/api/orders/cancel-all?symbol=BTC` | Có | Hủy tất cả (hoặc theo coin) |
| GET | `/api/portfolio/:userId` | Có | Danh mục |
| GET | `/api/portfolio/:userId/summary` | Có | Tổng hợp tài khoản |
| GET | `/api/portfolio/:userId/health` | Có | Portfolio Health |
| GET | `/api/balance/:userId` | Có | Số dư tiền mặt |
| GET | `/api/transactions?page&limit&symbol&type` | Có | Lịch sử giao dịch |
| GET | `/api/signal` | Có | Smart Signal |
| POST | `/api/translate` | Có | `{ texts: string[], target: "vi" }` |
| GET | `/api/metrics`, `/api/admin/pending-orders`, `/api/admin/trading-stats` | Có | Thống kê |
| GET | `/health`, `/api/debug/db-check` | Không | Kiểm tra máy chủ và CSDL |

Id người dùng luôn lấy từ token, không lấy từ tham số `:userId`.

### Ví dụ đặt lệnh

```http
POST /api/orders
Authorization: Bearer <token>
Content-Type: application/json

{ "symbol": "BTC", "side": "BUY", "type": "LIMIT", "price": 48000, "quoteAmount": 500 }
```

Dùng `quantity` thay `quoteAmount` để nhập số coin; lệnh STOP dùng `stopPrice`. Kết quả là `201 { success, data: { order, fill } }`, với `fill` bằng `null` khi lệnh còn chờ.

### Lỗi

Dạng chung: `{ "success": false, "error": "..." }`.

| Mã | Khi nào |
| --- | --- |
| 400 | Dữ liệu sai, không đủ số dư, giá trị lệnh dưới 5 USDT |
| 401 | Thiếu token, token sai, sai email hoặc mật khẩu |
| 404 | Không tìm thấy đường dẫn hoặc người dùng |
| 409 | Email đã đăng ký |
| 502, 503 | Dịch vụ dịch lỗi hoặc chưa cấu hình Groq |
| 500 | Lỗi khác |

## Socket.IO

| Sự kiện | Chiều | Nội dung |
| --- | --- | --- |
| `prices:current` | Server → mọi client | Giá của tất cả coin |
| `prices:update` | Server → mọi client | `{ symbol, price }` |
| `order:created`, `order:updated`, `order:cancelled`, `order:rejected` | Server → chủ lệnh | Lệnh |
| `order:filled` | Server → chủ lệnh | `{ order, fill }` |
| `transaction:created` | Server → chủ lệnh | `{ userId, transaction }` |
| `account:updated` | Server → chủ lệnh | `{ userId }`, báo client tải lại tài khoản |
| `auth:ok`, `auth:error` | Server → client | Kết quả xác thực socket |
| `auth` | Client → server | JWT, để vào phòng `user:<id>` |
| `auth:logout` | Client → server | Rời phòng |
| `request:prices` | Client → server | Xin lại toàn bộ giá |

## API gọi ngoài

| Dịch vụ | Địa chỉ | Dùng cho |
| --- | --- | --- |
| Binance WebSocket | `wss://stream.binance.com:9443/stream` | Giá tức thời (`<pair>@ticker`) |
| Binance REST | `GET /api/v3/ticker/price` | Giá ban đầu và khi WebSocket im lặng quá 5 giây |
| Binance REST | `GET /api/v3/klines` | 200 nến 1 giờ, cache 5 phút |
| Groq | `POST /openai/v1/chat/completions` | Diễn giải và dịch; cần `GROQ_API_KEY` |

Mất kết nối WebSocket thì thử lại, giãn cách tăng dần tới tối đa 60 giây.

## Lệnh thường dùng

| Lệnh | Tác dụng |
| --- | --- |
| `npm run dev` / `npm start` | Chạy máy chủ (có / không tự khởi động lại) |
| `npm run setup-db` | Tạo bảng và sinh Prisma Client |
| `npm run seed` | Tạo tài khoản mẫu |
| `npm run db:studio` | Xem dữ liệu bằng Prisma Studio |
