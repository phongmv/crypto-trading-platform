# TECH_CONCEPTS.md — Giải thích công nghệ/khái niệm trong dự án CryptoTrade (và lý do chọn)

Tài liệu này tổng hợp **tất cả công nghệ & khái niệm** đang được sử dụng trong dự án `crypto-trading-platform`, kèm theo:

- **Khái niệm là gì?**
- **Dự án dùng ở đâu?** (trỏ file/thành phần)
- **Vì sao chọn?** (trade-offs, lợi ích cho bài toán paper trading realtime)

> Ngày cập nhật: 26/12/2026

---

## 1) Bức tranh tổng thể (System Overview)

Hệ thống gồm 2 phần chính:

- **Frontend (client/):** React SPA chạy trên Vite, giao diện dashboard giao dịch (chart, ticker, portfolio, orders, AI insights).
- **Backend (server/):** Node.js + Express cung cấp REST API + Socket.IO realtime, kết nối DB MySQL qua Prisma, lấy giá từ Binance (WebSocket + REST fallback), và tích hợp AI qua Groq.

Mục tiêu kiến trúc:

- **Realtime**: cập nhật giá liên tục mà không polling nặng
- **Atomicity**: trade phải cập nhật balance/portfolio/transaction nhất quán
- **Dễ mở rộng**: tách lớp service, dễ bổ sung queue/cache

---

## 2) Ngôn ngữ & Runtime

### 2.1 JavaScript (ES Modules)
**Là gì?** JavaScript là ngôn ngữ chính của cả frontend và backend. ES Modules (ESM) dùng `import/export`.

**Dự án dùng ở đâu?**
- Backend: `server/src/*.js`
- Frontend: `client/src/*.jsx`

**Vì sao chọn?**
- Một ngôn ngữ xuyên suốt full-stack → giảm chi phí học & đồng nhất code.
- Hệ sinh thái Node.js mạnh cho web + realtime + AI API.

### 2.2 Node.js
**Là gì?** Runtime chạy JavaScript phía server.

**Dự án dùng ở đâu?** `server/` (Express server) + các service thực thi nghiệp vụ.

**Vì sao chọn?**
- Mạnh về I/O, phù hợp realtime websockets.
- NPM ecosystem: express, socket.io, prisma, bcrypt, jwt...

---

## 3) Backend Framework & cấu trúc tầng

### 3.1 Express.js
**Là gì?** Web framework tối giản cho Node.js để xây REST API (routing + middleware).

**Dự án dùng ở đâu?**
- `server/src/routes/`: `auth.js`, `orders.js`, `portfolio.js`, `translate.js` (ví dụ `/auth/login`, `/api/orders`)
- `server/src/server.js`: gắn routes và middleware

**Vì sao chọn?**
- Nhẹ, phổ biến, dễ trình bày kiến trúc theo “route → middleware → service → DB”.
- Phù hợp đồ án vì rõ ràng luồng request/response.

### 3.2 Middleware Pattern
**Là gì?** Chuỗi hàm chạy trước handler chính để xử lý cross-cutting concerns (auth, validation, logging, error handling).

**Dự án dùng ở đâu?**
- `server/src/middleware/authMiddleware.js`: `verifyToken`, `validateSignup`, `validateLogin`
- `server/src/middleware/validation.js`: `validateUserIdParam`, `errorHandler`, `requestLogger`, `asyncHandler`

**Vì sao chọn?**
- Tách trách nhiệm rõ ràng: validation/auth không trộn vào business logic.
- Dễ test và dễ mở rộng.

### 3.3 Service Layer (Business Logic Layer)
**Là gì?** Lớp chứa nghiệp vụ (trade, orders, auth) tách khỏi route/controller.

**Dự án dùng ở đâu?** `server/src/services/*.js`

**Vì sao chọn?**
- Dễ đọc và phù hợp báo cáo phân tích–thiết kế hệ thống.
- Tránh “fat controller”: route chỉ điều phối, còn logic nằm trong service.

---

## 4) Realtime: WebSocket, Socket.IO và kiến trúc sự kiện

### 4.1 WebSocket (khái niệm)
**Là gì?** Kết nối 2 chiều giữa client-server, server có thể chủ động push dữ liệu.

**Dự án dùng ở đâu?**
- Backend kết nối tới Binance WebSocket qua thư viện `ws`.

**Vì sao chọn?**
- Dữ liệu giá là “stream”, phù hợp mô hình push.

### 4.2 Socket.IO
**Là gì?** Thư viện realtime xây trên WebSocket, có fallback polling, hỗ trợ reconnect, event-based.

**Dự án dùng ở đâu?**
- Server: `server/src/server.js` tạo `io` và `io.emit(...)`
- Client: `client/src/utils/socket.js` tạo singleton socket

**Các event quan trọng trong dự án**
- Giá:
  - `prices:current`: server gửi snapshot giá hiện tại cho client khi connect
  - `prices:update`: server broadcast từng tick `{symbol, price}`
  - `request:prices`: client yêu cầu gửi lại snapshot (khi reconnect)
- Sự kiện riêng, chỉ gửi vào phòng `user:<id>` của chủ lệnh:
  - `order:created`, `order:updated`, `order:cancelled`, `order:filled`, `order:rejected`
  - `transaction:created`: đẩy transaction mới vào UI realtime
  - `account:updated`: báo client tải lại số dư và lệnh chờ
- Xác thực socket: client gửi `auth` (JWT), server trả `auth:ok` hoặc `auth:error`

**Vì sao chọn?**
- So với WebSocket thuần: Socket.IO dễ xử lý reconnect, event names rõ ràng.
- Phù hợp dashboard realtime và trình bày kiến trúc event-driven.

### 4.3 Event-driven Architecture (EDA)
**Là gì?** Kiến trúc trong đó các component giao tiếp bằng “sự kiện” thay vì gọi trực tiếp.

**Dự án dùng ở đâu?**
- PriceService phát event giá → server broadcast → client cập nhật UI.
- Lệnh khớp tạo transaction → server emit event → transaction history cập nhật ngay.

**Vì sao chọn?**
- UI realtime phản ứng theo sự kiện, không cần reload/polling.
- Dễ mở rộng thêm consumer (notification, analytics...).

---

## 5) Dữ liệu thị trường: Binance API (WS + REST fallback)

### 5.1 Binance WebSocket Streams
**Là gì?** Luồng dữ liệu realtime ticker/candlestick của Binance.

**Dự án dùng ở đâu?**
- `server/src/services/priceService.js`:
  - `connect()` tạo URL multiplex stream
  - `handleMessage()` đọc message, `setPrice()` lưu giá và báo cho các bên đăng ký

**Vì sao chọn?**
- Binance là nguồn phổ biến, free/public endpoint.
- Realtime phù hợp demo đồ án.

### 5.2 REST seeding / fallback strategy
**Là gì?** Lấy giá bằng REST lúc khởi động và khi WebSocket lỗi/bị block, để luôn có dữ liệu.

**Dự án dùng ở đâu?**
- `priceService.start()` gọi `seedFromRest()` một lần, sau đó chỉ gọi lại khi WebSocket im lặng quá 5 giây

**Vì sao chọn?**
- Tăng độ ổn định: UI không “đứng giá”.
- Dễ giải thích trong báo cáo: “WS primary + REST backup”.

---

## 6) Database & ORM

### 6.1 MySQL
**Là gì?** CSDL quan hệ (RDBMS).

**Dự án dùng ở đâu?**
- Schema trong `server/schema.prisma`
- `docker-compose.yml` dựng MySQL 8

**Vì sao chọn?**
- Phổ biến trong trường/đồ án, dễ triển khai.
- Phù hợp dữ liệu quan hệ: User–Portfolio–PendingOrder–Transaction.

### 6.2 Prisma ORM
**Là gì?** ORM/Query builder type-safe cho Node.js, định nghĩa schema + generate Prisma Client.

**Dự án dùng ở đâu?**
- `server/schema.prisma` định nghĩa models/enums
- Services dùng `PrismaClient` để query

**Vì sao chọn?**
- Dễ đọc schema (giống tài liệu ERD).
- Hỗ trợ đồng bộ schema (`prisma db push`), relation, index.
- Code truy vấn rõ ràng, giảm SQL viết tay.

### 6.3 Transaction / Atomicity (`prisma.$transaction`)
**Là gì?** Nhóm thao tác DB phải “tất cả cùng thành công hoặc rollback”.

**Dự án dùng ở đâu?**
- `server/src/services/orderService.js`: `placeOrder()`, `fillOrder()` mở transaction
- `server/src/services/tradeService.js`: `applyFill()` quyết toán bên trong transaction đó

**Vì sao chọn?**
- Trade bắt buộc nhất quán:
  - BUY: trừ balance + tăng holdings + tạo transaction
  - SELL: tăng balance + giảm holdings + tạo transaction
- Nếu không transaction, có thể xảy ra lỗi “trừ tiền nhưng portfolio không tăng” khi crash giữa chừng.

---

## 7) Kiểu dữ liệu Decimal và bài toán chính xác tài chính

### 7.1 Decimal (Prisma Decimal + MySQL DECIMAL)
**Là gì?** Kiểu số thập phân chính xác (khác float/double).

**Dự án dùng ở đâu?**
- Schema: `balance`, `quantity`, `avgPrice`, `price`, `total`, `fee`, `locked` đều là Decimal

**Vì sao chọn?**
- Tài chính cần chính xác: float gây sai số.

### 7.2 decimal.js
**Là gì?** Thư viện JS cho phép tính toán decimal chính xác tùy ý.

**Dự án dùng ở đâu?**
- `tradeService.js`, `orderService.js`, `priceService.js`.

**Vì sao chọn?**
- JS number là float; decimal.js giúp tính totalCost/avgPrice chính xác.

---

## 8) Authentication & Security

### 8.1 Hash mật khẩu (bcryptjs)
**Là gì?** Thuật toán băm mật khẩu có salt và cost factor.

**Dự án dùng ở đâu?**
- `server/src/services/authService.js`: `bcryptjs.hash`, `bcryptjs.compare`

**Vì sao chọn?**
- Không lưu mật khẩu plaintext.
- bcrypt là chuẩn phổ biến.

### 8.2 JWT (JSON Web Token)
**Là gì?** Token dạng JSON được ký (sign) để xác thực stateless.

**Dự án dùng ở đâu?**
- `authService.generateToken()`
- Middleware `verifyToken` kiểm tra token

**Vì sao chọn?**
- Stateless: không cần session store.
- Dễ demo và phù hợp SPA.

### 8.3 CORS
**Là gì?** Chính sách trình duyệt chặn cross-origin request.

**Dự án dùng ở đâu?**
- `server/src/server.js` dùng `cors(corsConfig)`

**Vì sao chọn?**
- Cho phép client (Vite dev server) gọi API backend.

> Ghi chú học thuật: lưu token trong `localStorage` dễ demo nhưng có rủi ro XSS; production nên cân nhắc HttpOnly cookies.

---

## 9) AI Integration (Groq API)

### 9.1 Groq (OpenAI-compatible Chat Completions)
**Là gì?** Dịch vụ cung cấp mô hình LLM, hỗ trợ endpoint tương tự OpenAI.

**Dự án dùng ở đâu?**
- `server/src/services/portfolioHealthService.js`: gọi Groq để viết nhận xét và gợi ý; điểm rủi ro và VaR do hệ thống tính
- `server/src/services/signalService.js`: gọi Groq để diễn giải; tín hiệu do quy tắc (xu hướng, RSI, đà 7 ngày) quyết định
- `server/src/services/translateService.js`: dịch nội dung AI sang tiếng Việt
- `server/src/services/groqClient.js`: hàm gọi chung, tự đổi mô hình khi lỗi

**Vì sao chọn?**
- Dễ tích hợp qua REST (fetch).
- Đầu ra dùng để demo AI Insights trong dashboard.

### 9.2 Caching (TTL cache trong memory)
**Là gì?** Lưu kết quả trong Map trong thời gian nhất định.

**Dự án dùng ở đâu?**
- `portfolioHealthService` cache 5 phút
- `marketDataService` cache chỉ báo 5 phút; `signalService` dùng lại phần diễn giải cho tới khi có bộ chỉ báo mới
- `translateService` cache tối đa 1.000 câu

**Vì sao chọn?**
- Giảm số lần gọi AI (tiết kiệm quota, tăng tốc).
- Đảm bảo dữ liệu “đủ mới” cho UI.

---

## 10) Frontend stack

### 10.1 React
**Là gì?** Thư viện UI dựa trên component + state.

**Dự án dùng ở đâu?** `client/src`.

**Vì sao chọn?**
- Phù hợp dashboard nhiều component realtime.
- Hook/useEffect thuận tiện để subscribe socket events.

### 10.2 Vite
**Là gì?** Tool build/dev server nhanh cho frontend.

**Dự án dùng ở đâu?** `client/vite.config.js`.

**Vì sao chọn?**
- Dev experience tốt, build nhanh.

### 10.3 Tailwind CSS
**Là gì?** Utility-first CSS framework.

**Dự án dùng ở đâu?**
- `client/tailwind.config.js`, `client/src/index.css` và classes trong JSX.

**Vì sao chọn?**
- UI dashboard cần nhiều style; Tailwind giúp viết UI nhanh và đồng bộ.

### 10.4 Lightweight Charts
**Là gì?** Thư viện chart tài chính nhẹ (candlestick/line).

**Dự án dùng ở đâu?**
- `client/src/components/TradingChart.jsx` (biểu đồ vùng/đường). `MiniPriceChart.jsx` tự vẽ bằng SVG.

**Vì sao chọn?**
- Phù hợp biểu đồ trading; render nhanh.

### 10.5 SPA (Single Page Application)
**Là gì?** App tải một lần, điều hướng bằng state/router (dự án hiện điều hướng bằng auth state).

**Dự án dùng ở đâu?**
- `App.jsx`: nếu chưa auth → LoginPage, nếu auth → Dashboard.

**Vì sao chọn?**
- UX mượt, phù hợp realtime.

---

## 11) DevOps / Tooling

### 11.1 Docker Compose
**Là gì?** Công cụ khai báo và chạy nhiều container.

**Dự án dùng ở đâu?** `docker-compose.yml` tạo MySQL.

**Vì sao chọn?**
- Setup DB nhất quán, dễ demo (giảng viên chạy nhanh).

### 11.2 dotenv (.env)
**Là gì?** Quản lý biến môi trường.

**Dự án dùng ở đâu?** backend đọc `process.env.*`.

**Vì sao chọn?**
- Tách config khỏi code, tránh hardcode secrets.

### 11.3 nodemon
**Là gì?** Auto-reload backend khi code thay đổi.

**Dự án dùng ở đâu?** `server/nodemon.json`.

**Vì sao chọn?**
- Tăng tốc phát triển.

---

## 12) Các khái niệm nghiệp vụ (Business Concepts) trong dự án

### 12.1 Paper Trading
**Là gì?** Giao dịch mô phỏng bằng tiền ảo.

**Trong dự án:** user mới được cấp `$10,000`, giao dịch chỉ cập nhật DB; phí 0,1% mỗi lần khớp, lệnh tối thiểu 5 USDT.

**Vì sao có trong đồ án?**
- An toàn, phục vụ học tập/thử nghiệm.

### 12.2 Portfolio
**Là gì?** Danh mục nắm giữ, gồm symbol + quantity + avgPrice.

**Trong dự án:** bảng `Portfolio`, hiển thị `PortfolioTable.jsx`.

### 12.3 P/L (Profit/Loss)
**Là gì?** Lãi/lỗ tạm tính theo giá hiện tại.

**Trong dự án:**
- `TradeService.getPortfolio()` trả gainLoss.
- Frontend tính thêm phần trăm và hiển thị.

### 12.4 Lệnh Limit và Stop (PendingOrder)
**Là gì?** Lệnh chờ kích hoạt theo điều kiện giá.

**Trong dự án:** bảng `PendingOrder`; tiền hoặc coin của lệnh chờ bị khóa, lệnh tự khớp khi giá chạm mức đặt.

---

## 13) Vì sao không dùng một số lựa chọn khác? (Trade-offs)

### 13.1 Vì sao không dùng REST polling cho giá?
- Polling tốn request và không realtime.
- Socket.IO push phù hợp hơn.

### 13.2 Vì sao không dùng MongoDB?
- Data có quan hệ chặt (User–Portfolio–Transaction), RDBMS phù hợp và dễ đảm bảo consistency.

### 13.3 Vì sao chưa dùng Redis/Queue?
- Đồ án mức vừa: in-memory cache đủ.
- Hướng phát triển: Redis cache + BullMQ cho job (AI calls, analytics, matching cải tiến).

---

## 14) Checklist “bạn có thể trình bày khi bảo vệ”

- Nêu rõ luồng realtime: Binance WS → PriceService → Socket.IO → UI update.
- Nêu rõ atomic trade: `$transaction` đảm bảo nhất quán.
- Nêu rõ lệnh Limit/Stop: khóa số dư, tự khớp theo từng nhịp giá.
- Nêu rõ security: bcrypt + JWT.
- Nêu rõ AI: hệ thống tính số liệu, Groq chỉ diễn giải; có cache.

---

## 15) Liên kết nhanh (trong repo)

- Backend entry: `server/src/server.js`
- DB schema: `server/schema.prisma`
- Price feed: `server/src/services/priceService.js`
- Trading core: `server/src/services/tradeService.js`
- Orders: `server/src/services/orderService.js`
- AI: `server/src/services/signalService.js`, `server/src/services/portfolioHealthService.js`
- Frontend entry: `client/src/App.jsx`
- Socket client: `client/src/utils/socket.js`
- Tài liệu chi tiết: `docs/INDEX.md`

