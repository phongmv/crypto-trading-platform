# BÁO CÁO ĐỒ ÁN TỐT NGHIỆP (CHUẨN PHÂN TÍCH & THIẾT KẾ HỆ THỐNG)

**Tên đề tài:** Xây dựng ứng dụng web mô phỏng giao dịch tiền mã hóa theo thời gian thực (Paper Trading) tích hợp AI Insights

**Tên hệ thống:** CryptoTrade Platform (Crypto Trading Simulation Platform)

**Phiên bản mã nguồn tham chiếu:** Repo `crypto-trading-platform` (Node.js/Express + Prisma/MySQL + React/Vite + Socket.IO)

---

## MỤC LỤC

- [PHẦN 1. MỞ ĐẦU](#phần-1-mở-đầu)
  - [1.1 Lý do chọn đề tài](#11-lý-do-chọn-đề-tài)
  - [1.2 Mục tiêu đề tài](#12-mục-tiêu-đề-tài)
  - [1.3 Đối tượng và phạm vi nghiên cứu](#13-đối-tượng-và-phạm-vi-nghiên-cứu)
  - [1.4 Phương pháp nghiên cứu và quy trình thực hiện](#14-phương-pháp-nghiên-cứu-và-quy-trình-thực-hiện)
  - [1.5 Bố cục báo cáo](#15-bố-cục-báo-cáo)
- [PHẦN 2. CƠ SỞ LÝ THUYẾT](#phần-2-cơ-sở-lý-thuyết)
  - [2.1 Tổng quan lĩnh vực giao dịch tài sản số](#21-tổng-quan-lĩnh-vực-giao-dịch-tài-sản-số)
  - [2.2 Khái niệm Market/Limit order và vòng đời lệnh](#22-khái-niệm-marketlimit-order-và-vòng-đời-lệnh)
  - [2.3 Dữ liệu giá theo thời gian thực: WebSocket/Socket.IO](#23-dữ-liệu-giá-theo-thời-gian-thực-websocketsocketio)
  - [2.4 Bài toán độ chính xác số học tài chính (Decimal)](#24-bài-toán-độ-chính-xác-số-học-tài-chính-decimal)
  - [2.5 Tổng quan về JWT, bcrypt và bảo mật cơ bản](#25-tổng-quan-về-jwt-bcrypt-và-bảo-mật-cơ-bản)
  - [2.6 Tổng quan kiến trúc web hiện đại áp dụng trong dự án](#26-tổng-quan-kiến-trúc-web-hiện-đại-áp-dụng-trong-dự-án)
- [PHẦN 3. PHÂN TÍCH HỆ THỐNG](#phần-3-phân-tích-hệ-thống)
  - [3.1 Khảo sát hệ thống tương tự](#31-khảo-sát-hệ-thống-tương-tự)
  - [3.2 Mô tả bài toán và nghiệp vụ hệ thống](#32-mô-tả-bài-toán-và-nghiệp-vụ-hệ-thống)
  - [3.3 Các tác nhân (Actors) và mục tiêu](#33-các-tác-nhân-actors-và-mục-tiêu)
  - [3.4 Yêu cầu chức năng (FR)](#34-yêu-cầu-chức-năng-fr)
  - [3.5 Yêu cầu phi chức năng (NFR)](#35-yêu-cầu-phi-chức-năng-nfr)
  - [3.6 Mô hình Use Case tổng quát](#36-mô-hình-use-case-tổng-quát)
  - [3.7 Đặc tả Use Case quan trọng (đầy đủ)](#37-đặc-tả-use-case-quan-trọng-đầy-đủ)
- [PHẦN 4. THIẾT KẾ HỆ THỐNG](#phần-4-thiết-kế-hệ-thống)
  - [4.1 Thiết kế kiến trúc tổng thể](#41-thiết-kế-kiến-trúc-tổng-thể)
  - [4.2 Thiết kế kiến trúc module / layer theo code](#42-thiết-kế-kiến-trúc-module--layer-theo-code)
  - [4.3 Thiết kế dữ liệu](#43-thiết-kế-dữ-liệu)
    - [4.3.1 ERD (mô tả)](#431-erd-mô-tả)
    - [4.3.2 Từ điển dữ liệu (Data Dictionary)](#432-từ-điển-dữ-liệu-data-dictionary)
    - [4.3.3 Ràng buộc toàn vẹn và chỉ mục](#433-ràng-buộc-toàn-vẹn-và-chỉ-mục)
  - [4.4 Thiết kế API (REST) và Realtime events](#44-thiết-kế-api-rest-và-realtime-events)
  - [4.5 Thiết kế luồng xử lý (Sequence/Activity – mô tả văn bản)](#45-thiết-kế-luồng-xử-lý-sequenceactivity--mô-tả-văn-bản)
  - [4.6 Thiết kế giao diện người dùng (UI) và mapping component](#46-thiết-kế-giao-diện-người-dùng-ui-và-mapping-component)
  - [4.7 Thiết kế bảo mật và phân quyền](#47-thiết-kế-bảo-mật-và-phân-quyền)
  - [4.8 Một số quyết định thiết kế quan trọng (Design Decisions)](#48-một-số-quyết-định-thiết-kế-quan-trọng-design-decisions)
- [PHẦN 5. CÀI ĐẶT VÀ THỬ NGHIỆM](#phần-5-cài-đặt-và-thử-nghiệm)
  - [5.1 Môi trường triển khai](#51-môi-trường-triển-khai)
  - [5.2 Hướng dẫn cài đặt & chạy hệ thống](#52-hướng-dẫn-cài-đặt--chạy-hệ-thống)
  - [5.3 Mô tả hiện thực hoá theo module (backend/frontend)](#53-mô-tả-hiện-thực-hoá-theo-module-backendfrontend)
  - [5.4 Kiểm thử hệ thống](#54-kiểm-thử-hệ-thống)
    - [5.4.1 Chiến lược kiểm thử](#541-chiến-lược-kiểm-thử)
    - [5.4.2 Danh sách test case chi tiết](#542-danh-sách-test-case-chi-tiết)
    - [5.4.3 Kết quả và đánh giá](#543-kết-quả-và-đánh-giá)
- [PHẦN 6. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN](#phần-6-kết-luận-và-hướng-phát-triển)
  - [6.1 Kết quả đạt được](#61-kết-quả-đạt-được)
  - [6.2 Hạn chế](#62-hạn-chế)
  - [6.3 Hướng phát triển](#63-hướng-phát-triển)
- [TÀI LIỆU THAM KHẢO](#tài-liệu-tham-khảo)
- [PHỤ LỤC](#phụ-lục)
  - [A. Danh mục file và vai trò (theo repo)](#a-danh-mục-file-và-vai-trò-theo-repo)
  - [B. API Contract chi tiết (Request/Response/Errors)](#b-api-contract-chi-tiết-requestresponseerrors)
  - [C. Data shapes (JSON mẫu)](#c-data-shapes-json-mẫu)
  - [D. Luồng code chi tiết theo “đường đi request”](#d-luồng-code-chi-tiết-theo-đường-đi-request)
  - [E. Gợi ý nội dung thuyết trình (slide outline)](#e-gợi-ý-nội-dung-thuyết-trình-slide-outline)

---

# PHẦN 1. MỞ ĐẦU

## 1.1 Lý do chọn đề tài

1) **Tính cấp thiết và nhu cầu thực tế**
- Tiền mã hóa (crypto assets) phát triển mạnh, kéo theo nhu cầu học tập và thử nghiệm chiến lược giao dịch.
- Giao dịch thật tiềm ẩn rủi ro tài chính; vì vậy mô hình **paper trading** (giao dịch mô phỏng) là cách tiếp cận an toàn để đào tạo.

2) **Tính học thuật của đề tài**
- Bài toán kết hợp đồng thời các chủ đề cốt lõi của Phân tích & Thiết kế hệ thống:
  - Hệ thống đa tầng (client–server), thiết kế API
  - Xử lý realtime (WebSocket/Socket.IO)
  - Giao dịch & cập nhật dữ liệu cần tính nhất quán (transaction/atomicity)
  - Bảo mật cơ bản (JWT, băm mật khẩu)
  - Tích hợp dịch vụ AI bên thứ ba (Groq API)

3) **Tính thực tiễn của sản phẩm**
- Người dùng có thể quan sát giá realtime, giao dịch BUY/SELL, đặt lệnh điều kiện (threshold/limit-like), theo dõi portfolio và lịch sử giao dịch.
- AI Insights hỗ trợ: Smart Signal (BUY/SELL/HOLD) và Portfolio Health (đánh giá rủi ro).

## 1.2 Mục tiêu đề tài

### Mục tiêu tổng quát
Xây dựng hệ thống web mô phỏng giao dịch tiền mã hóa theo thời gian thực, cho phép người dùng đăng nhập, nhận giá realtime, thực hiện giao dịch mô phỏng và theo dõi danh mục đầu tư kèm phân tích AI.

### Mục tiêu cụ thể (bám sát code hiện có)
- **Đăng ký/Đăng nhập**:
  - Đăng ký user mới với **$10,000** số dư khởi tạo.
  - Đăng nhập và nhận JWT token để xác thực.
- **Realtime pricing**:
  - Nhận giá từ **Binance WebSocket** (stream ticker) và có cơ chế fallback bằng REST seed định kỳ.
  - Broadcast giá qua Socket.IO event: `prices:update`, `prices:current`.
- **Trading (Market)**:
  - Thực thi lệnh BUY/SELL bằng `POST /api/trade` hoặc `POST /api/orders/market`.
  - Cập nhật **User.balance**, **Portfolio**, ghi **Transaction**.
- **Orders (Threshold / Limit-like)**:
  - Đặt lệnh tự động: mua/bán khi giá **ABOVE/BELOW targetPrice**.
  - Dữ liệu lưu bảng `PendingOrder`, tự động kiểm tra khi giá cập nhật.
- **Portfolio & Transaction History**:
  - Lấy portfolio, tính P/L dựa trên current price.
  - Xem lịch sử giao dịch có **phân trang**.
- **AI Insights**:
  - Smart Signal dựa trên snapshot thị trường 24h (BTC/ETH) + Groq.
  - Portfolio Health: tính phân bổ tài sản + Groq đánh giá rủi ro, có cache 5 phút.

## 1.3 Đối tượng và phạm vi nghiên cứu

### Đối tượng sử dụng
- Người dùng cuối (sinh viên/nhà phát triển) muốn mô phỏng giao dịch.

### Phạm vi hệ thống
- Nghiệp vụ được hỗ trợ (trong code):
  - 8 symbol: `BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK`.
  - Market trade + threshold orders (tương đương Limit/Stop đơn giản).
  - Portfolio valuation và transaction history.
  - AI endpoints `/api/signal`, `/api/portfolio/:userId/health`.

### Những phần *không* nằm trong phạm vi
- Không kết nối tài khoản sàn thật, không nạp/rút tiền thật.
- Không có order book, matching engine, partial fill.
- Không có KYC, quản trị người dùng nâng cao, rate limit.

## 1.4 Phương pháp nghiên cứu và quy trình thực hiện

### Phương pháp
- **Khảo sát – phân tích nghiệp vụ**: xác định actor, dữ liệu, quy trình mua/bán và đặt lệnh.
- **Phân tích yêu cầu**: FR/NFR.
- **Thiết kế**: kiến trúc, ERD, API, sequence/activity.
- **Hiện thực**: đối chiếu trực tiếp theo mã nguồn.
- **Kiểm thử**: xây dựng test case manual dựa trên endpoint và luồng UI.

### Quy trình phát triển tham chiếu
Dự án có cấu trúc giống Agile/Iterative, nhưng báo cáo trình bày theo chuẩn môn học:
- Khảo sát / yêu cầu → Use Case → Thiết kế dữ liệu & kiến trúc → Cài đặt → Kiểm thử.

## 1.5 Bố cục báo cáo
Báo cáo gồm 6 phần chính + phụ lục: mô tả chi tiết nhất có thể để phục vụ đọc hiểu và thuyết trình.

---

# PHẦN 2. CƠ SỞ LÝ THUYẾT

## 2.1 Tổng quan lĩnh vực giao dịch tài sản số
- Tài sản số (crypto) giao dịch theo cặp với tiền định giá (USDT).
- Đây là hệ thống mô phỏng: mọi buy/sell chỉ cập nhật số dư ảo trong DB.

## 2.2 Khái niệm Market/Limit order và vòng đời lệnh

### Market order
- Lệnh khớp ngay tại giá thị trường hiện tại.
- Trong hệ thống: `executeTrade()` và `executeMarketOrder()` đều ghi `orderType = MARKET` trong bảng `Transaction`.

### Threshold/Limit-like order (PendingOrder)
- Người dùng đặt điều kiện:
  - `ABOVE`: giá hiện tại >= targetPrice thì thực thi.
  - `BELOW`: giá hiện tại <= targetPrice thì thực thi.
- Vòng đời: `ACTIVE → FILLED` hoặc `ACTIVE → CANCELLED`.

## 2.3 Dữ liệu giá theo thời gian thực: WebSocket/Socket.IO
- **Binance WebSocket** dùng cho server để nhận tick cập nhật.
- **Socket.IO** dùng giữa server và client để broadcast realtime.

Ưu điểm:
- Client không cần polling liên tục.
- Dễ mở rộng nhiều sự kiện: price update, trade executed, transaction created.

## 2.4 Bài toán độ chính xác số học tài chính (Decimal)
- Số thực IEEE-754 gây sai số khi cộng/trừ/nhân chia.
- Dự án dùng `decimal.js` trên backend và Prisma field `Decimal` trong MySQL.

Điểm đặt biệt quan trọng trong code:
- `TradeService.executeTrade()` dùng `Decimal` cho:
  - totalCost/proceeds
  - cập nhật balance
  - tính avgPrice mới.

## 2.5 Tổng quan về JWT, bcrypt và bảo mật cơ bản
- Password không lưu plaintext; băm bằng `bcryptjs`.
- JWT encode `userId, email` (hạn 7 ngày).
- Middleware `verifyToken` lấy token từ `Authorization: Bearer <token>`.

## 2.6 Tổng quan kiến trúc web hiện đại áp dụng trong dự án
- SPA React (Vite) + REST + Socket.IO.
- Backend Express tổ chức theo service layer.
- Data layer dùng Prisma ORM.

---

# PHẦN 3. PHÂN TÍCH HỆ THỐNG

## 3.1 Khảo sát hệ thống tương tự

### Sàn giao dịch thật (Binance/Coinbase)
- Có order book, matching engine, risk engine, KYC.
- Độ phức tạp cao, khó phù hợp cho đồ án môn học.

### Paper trading platforms
- Tập trung mô phỏng, không cần tiền thật.
- Thường có realtime chart, đặt lệnh điều kiện, thống kê hiệu suất.

### Kết luận định hướng
- Hệ thống này chọn hướng **mô phỏng học thuật**:
  - tối giản matching, tập trung vào realtime + cập nhật danh mục + dữ liệu nhất quán.

## 3.2 Mô tả bài toán và nghiệp vụ hệ thống

### Nghiệp vụ cốt lõi
1) Tạo tài khoản và nhận số dư ảo.
2) Nhận giá thị trường realtime.
3) Thực hiện BUY/SELL:
   - BUY: trừ balance, cộng holdings, tính avgPrice.
   - SELL: cộng balance, trừ holdings (xóa nếu về 0).
4) Đặt lệnh tự động:
   - Tạo `PendingOrder`.
   - Khi có tick giá, hệ thống kiểm tra điều kiện, thực thi và chuyển status.
5) Theo dõi:
   - Portfolio, P/L.
   - Transaction History có phân trang.
6) AI:
   - Smart Signal dựa BTC/ETH 24h.
   - Portfolio Health đánh giá phân bổ và rủi ro.

## 3.3 Các tác nhân (Actors) và mục tiêu

- **Guest (khách)**:
  - Đăng ký tài khoản.
  - Đăng nhập.
- **User (người dùng đã đăng nhập)**:
  - Xem giá realtime.
  - Trade BUY/SELL.
  - Đặt / huỷ / cập nhật lệnh tự động.
  - Xem portfolio và giao dịch.
  - Xem AI insights.
- **Admin/System Monitor** (giám sát hệ thống – dạng endpoint):
  - `/health`, `/api/metrics`, `/api/admin/*`.

## 3.4 Yêu cầu chức năng (FR)

FR1. Quản lý tài khoản
- FR1.1 Đăng ký.
- FR1.2 Đăng nhập.
- FR1.3 Xác thực token và lấy dữ liệu user.

FR2. Giá realtime
- FR2.1 Lấy giá hiện tại qua REST: `GET /api/prices`.
- FR2.2 Nhận broadcast qua Socket.IO.

FR3. Giao dịch
- FR3.1 Giao dịch market BUY/SELL.
- FR3.2 Ghi transaction.
- FR3.3 Lấy balance.

FR4. Quản lý danh mục
- FR4.1 Xem portfolio.
- FR4.2 Tính P/L.

FR5. Lệnh tự động
- FR5.1 Tạo lệnh.
- FR5.2 Huỷ lệnh.
- FR5.3 Cập nhật lệnh.
- FR5.4 Tự động trigger theo giá.

FR6. Lịch sử giao dịch
- FR6.1 Lấy transactions phân trang.
- FR6.2 Filter theo symbol/type.

FR7. AI
- FR7.1 Smart Signal.
- FR7.2 Portfolio Health.

## 3.5 Yêu cầu phi chức năng (NFR)

NFR1. Hiệu năng
- Socket.IO nhiều kết nối; broadcasting nhanh.

NFR2. Chính xác
- Dùng Decimal; tránh float trong nghiệp vụ tiền.

NFR3. Bảo mật
- JWT auth; password hash.
- Không lộ secrets; biến môi trường.

NFR4. Tính sẵn sàng
- `/health` để kiểm tra DB và price service.

NFR5. Khả năng mở rộng
- Tách service, dễ bổ sung features (order book, caching, queue).

## 3.6 Mô hình Use Case tổng quát

### Danh sách Use Case
- UC01: Đăng ký
- UC02: Đăng nhập
- UC03: Xác thực token
- UC04: Xem giá realtime
- UC05: Trade market (BUY/SELL)
- UC06: Đặt lệnh tự động (ABOVE/BELOW)
- UC07: Huỷ lệnh
- UC08: Cập nhật lệnh
- UC09: Xem portfolio
- UC10: Xem balance
- UC11: Xem transaction history (phân trang + lọc)
- UC12: Xem Smart Signal (AI)
- UC13: Xem Portfolio Health (AI)
- UC14: Health/Metrics (giám sát)

### Use Case diagram (mô tả chữ)
- Actor Guest → UC01, UC02
- Actor User → UC03..UC13
- Actor Admin/Monitor → UC14

## 3.7 Đặc tả Use Case quan trọng (đầy đủ)

> Ghi chú: phần đặc tả cố gắng bám sát hành vi thực tế của code (routes/services/events).

### UC01 — Đăng ký
**Actor:** Guest

**Tiền điều kiện:** Chưa có tài khoản với email này.

**Luồng chính:**
1. Người dùng nhập email, password, confirmPassword trên `client/src/pages/LoginPage.jsx`.
2. Client gọi `POST /auth/signup` với JSON body.
3. Server `validateSignup` kiểm tra bắt buộc và password confirm.
4. `authService.register()`:
   - kiểm tra email trùng
   - validate email regex
   - validate password strength (>=8, có hoa/thường/số)
   - bcrypt hash
   - tạo user với balance=10000
   - sinh JWT
5. Trả kết quả `{ success, user, token, message }`.
6. Client lưu `token` và `user` vào localStorage → chuyển vào dashboard.

**Luồng thay thế / lỗi:**
- Email đã tồn tại → lỗi 400/500 với message “Email already registered”.
- Password không đủ mạnh → lỗi.
- ConfirmPassword không khớp → lỗi 400.

**Hậu điều kiện:** user mới được tạo, có token.

---

### UC05 — Trade market (BUY/SELL)
**Actor:** User

**Tiền điều kiện:** Đã có userId, có balance hoặc holdings phù hợp.

**Luồng chính (BUY):**
1. Người dùng chọn symbol, nhập amount trên `TradeForm.jsx`.
2. Client nhận `currentPrice` realtime từ Socket.IO `prices:update`.
3. Client gọi `POST /api/trade` body `{ userId, symbol, type: 'BUY', quantity, price: currentPrice }`.
4. Server `validateTrade` (kiểm tra userId integer, symbol hợp lệ, type hợp lệ, quantity/price > 0).
5. `tradeService.executeTrade()` chạy trong `prisma.$transaction()`:
   - đọc user balance
   - tính totalCost = quantity * price
   - nếu balance < totalCost → throw
   - update user.balance
   - upsert portfolio: create nếu chưa có, nếu có thì cộng qty và tính avgPrice.
   - create transaction (COMPLETED)
6. `server.js` clear cache PortfolioHealth (`portfolioHealthService.clearCache(userId)`).
7. Fetch portfolio mới từ DB và broadcast:
   - `io.emit('trade:executed', {...result, userId, portfolio})`
   - `io.emit('transaction:created', {...})`
8. Client nhận events:
   - `App.jsx` refresh balance
   - `PortfolioTable.jsx` cập nhật holdings
   - `TransactionHistory.jsx` prepend transaction nếu đang ở page 1.

**Luồng chính (SELL):** tương tự BUY, khác:
- kiểm tra `Portfolio` có symbol
- kiểm tra quantity đủ
- cộng balance bằng proceeds
- trừ qty, nếu 0 then delete row.

**Luồng lỗi:**
- Insufficient balance/quantity.
- User không tồn tại.

**Hậu điều kiện:** Portfolio/Balance/Transaction được cập nhật nhất quán.

---

### UC06 — Đặt lệnh tự động (PendingOrder)
**Actor:** User

**Tiền điều kiện:** User đăng nhập và có token.

**Luồng chính:**
1. Từ UI `OrderForm.jsx`, user chọn:
   - symbol
   - tradeType BUY/SELL
   - condition ABOVE/BELOW
   - targetPrice
   - quantity
2. Client gọi `POST /api/set-order` bằng `apiPost()`, kèm Authorization header.
3. Server `verifyToken` gắn `req.user.id`.
4. Server validate input (symbol/tradeType/condition/targetPrice/quantity).
5. `orderService.createOrder()` tạo record `PendingOrder` (status ACTIVE).
6. Server cố gắng “immediate evaluation”:
   - lấy current price từ priceService
   - gọi `orderService.checkAndExecuteOrders(symbol, currentPrice)`
7. Server broadcast `order:created`.

**Luồng tự động khi có tick giá:**
- `priceService.notifySubscribers()` gọi `orderChecker(symbol, price)` nếu đã set.
- orderChecker được set trong quá trình start server (xem Phụ lục D).
- `orderService.checkAndExecuteOrders()`:
  - lấy tất cả `PendingOrder` ACTIVE theo symbol
  - kiểm tra điều kiện
  - update status FILLED trước để tránh double execute
  - gọi `tradeService.executeTrade()` với giá thị trường hiện tại
  - nếu fail → revert status ACTIVE

**Hậu điều kiện:** Order được lưu và sẽ tự động thực thi khi điều kiện thoả.

---

# PHẦN 4. THIẾT KẾ HỆ THỐNG

## 4.1 Thiết kế kiến trúc tổng thể

### Mô hình 3 lớp (Presentation – Business – Data)
- Presentation: React SPA
- Business: Express API + services
- Data: Prisma ORM + MySQL

### Thành phần realtime
- Binance WebSocket → PriceService (server)
- PriceService → Socket.IO server → Socket.IO client (React)

### Thành phần AI
- Groq API (OpenAI-compatible) qua REST `fetch()`.

## 4.2 Thiết kế kiến trúc module / layer theo code

### Backend (server)
- `server/src/server.js`: composition root, routes + Socket.IO.
- Middleware:
  - `middleware/authMiddleware.js`: verify JWT
  - `middleware/validation.js`: validate payload + error handler
- Services:
  - `authService.js`: register/login/verify
  - `priceService.js`: Binance WS + REST seed + subscribers
  - `tradeService.js`: executeTrade/market order + portfolio + transactions
  - `orderService.js`: PendingOrder CRUD + auto execution
  - `portfolioHealthService.js`: allocation + cache + Groq
  - `signalService.js`: market snapshot + Groq JSON signal
- Utils:
  - `healthCheck.js`: health & metrics

### Frontend (client)
- `App.jsx`: auth state + layout + socket listeners.
- `pages/LoginPage.jsx`: login/signup.
- `utils/socket.js`: singleton Socket.IO client.
- `utils/apiHelper.js`: fetch wrapper for auth headers.
- Components:
  - Trading: `TradeForm`, `OrderForm`, `OrdersList`
  - Portfolio: `PortfolioTable`, `PortfolioHealthCard`
  - AI: `AIInsightsTabs`, `SmartSignalCard`
  - Ledger: `TransactionHistory`
  - Market display: `LivePricesTicker`, `TradingChart`, ...

## 4.3 Thiết kế dữ liệu

### 4.3.1 ERD (mô tả)
- `User (1) — (N) Portfolio`
- `User (1) — (N) Transaction`
- `User (1) — (N) PendingOrder`

### 4.3.2 Từ điển dữ liệu (Data Dictionary)

#### Bảng `User`
- `id` (Int, PK, auto increment)
- `email` (String, unique)
- `password` (String, bcrypt hash)
- `balance` (Decimal, default 10000)
- `createdAt`, `updatedAt`

#### Bảng `Portfolio`
- `id` (Int, PK)
- `userId` (Int, FK → User.id)
- `symbol` (String)
- `quantity` (Decimal)
- `avgPrice` (Decimal)
- unique(userId, symbol)

#### Bảng `PendingOrder`
- `id` (Int, PK)
- `userId` (Int, FK)
- `symbol` (String)
- `type` (enum OrderType, default LIMIT)
- `tradeType` (enum TradeType BUY/SELL)
- `condition` (enum OrderCondition ABOVE/BELOW)
- `targetPrice` (Decimal)
- `quantity` (Decimal)
- `status` (enum OrderStatus ACTIVE/FILLED/CANCELLED)

#### Bảng `Transaction`
- `id` (String UUID)
- `userId` (Int, FK)
- `symbol` (String)
- `type` (enum TradeType)
- `orderType` (enum OrderType)
- `price` (Decimal)
- `amount` (Decimal)
- `total` (Decimal)
- `status` (enum TransactionStatus)

### 4.3.3 Ràng buộc toàn vẹn và chỉ mục
- Unique: `User.email`, `Portfolio(userId, symbol)`.
- Index: transaction có index theo userId, symbol, status, createdAt… (xem `schema.prisma`).

## 4.4 Thiết kế API (REST) và Realtime events

### REST endpoints chính (tóm tắt)
- Auth:
  - `POST /auth/signup`
  - `POST /auth/login`
  - `GET /auth/verify`
- Market:
  - `GET /api/prices`
- Trading:
  - `POST /api/trade`
  - `POST /api/orders/market`
  - `GET /api/balance/:userId`
  - `GET /api/portfolio/:userId`
  - `GET /api/transactions?page=&limit=&symbol=&type=`
- Orders:
  - `POST /api/set-order`
  - `GET /api/orders`
  - `PUT /api/orders/:orderId`
  - `POST /api/orders/:orderId/cancel`
  - `GET /api/orders/history/:limit?`
- AI:
  - `GET /api/signal`
  - `GET /api/portfolio/:userId/health`
- Monitor:
  - `GET /health`
  - `GET /api/metrics`

### Socket.IO events
- Price:
  - server → client: `prices:current` (object giá hiện tại)
  - server → client: `prices:update` ({symbol, price})
  - client → server: `request:prices`
- Trading:
  - server → client: `trade:executed`
  - server → client: `transaction:created`
- Orders:
  - server → client: `order:created`, `order:updated`, `order:executed`, `order:cancelled`, `orders:updated` (được dùng ở UI refresh)

> Lưu ý: Một số event hiện tại được emit trong code, nhưng refresh ở UI chủ yếu dựa `orders:updated` và trigger state.

## 4.5 Thiết kế luồng xử lý (Sequence/Activity – mô tả văn bản)

### 4.5.1 Sequence — Realtime pricing
1. `server/src/services/priceService.js` mở Binance WS và đồng thời seed REST 2s/lần.
2. Khi có tick:
   - parse message → map symbol → update `this.prices[symbol]`.
   - `notifySubscribers({symbol, price})`.
3. `server/src/server.js` đã `priceService.subscribe()` và emit `io.emit('prices:update', priceUpdate)`.
4. Client `socket.js` tự emit `request:prices` khi connect/reconnect.
5. Server trả `prices:current`.

### 4.5.2 Sequence — Trade market (BUY/SELL)
(Đã mô tả UC05; bổ sung thêm điểm nhất quán)
- Điểm quan trọng: `tradeService.executeTrade()` dùng `prisma.$transaction()` để đảm bảo cập nhật balance/portfolio/transaction là atomic.

### 4.5.3 Sequence — Auto execute PendingOrder
1. Price tick → `notifySubscribers`.
2. Nếu đã set `orderChecker`, gọi `orderChecker(symbol, currentPrice)`.
3. orderChecker chạy `orderService.checkAndExecuteOrders(symbol, price)`.
4. orderService:
   - query ACTIVE orders
   - match condition
   - update FILLED trước
   - gọi `tradeService.executeTrade()`.

### 4.5.4 Activity — Login/Logout
- Login: nhập credential → `POST /auth/login` → lưu token + user → App set state.
- Logout: xoá localStorage → reset state.

## 4.6 Thiết kế giao diện người dùng (UI) và mapping component

### Screen 1 — Login/Signup
- File: `client/src/pages/LoginPage.jsx`
- Chức năng:
  - Toggle login/signup
  - validate input
  - call REST
  - store token + user

### Screen 2 — Dashboard
- File: `client/src/App.jsx`
- Layout:
  - Header: email + balance (animated)
  - Main: TradingChart, AIInsights, PortfolioTable, OrdersList, TransactionHistory
  - Sidebar: LivePricesTicker

### Mapping UI → API/events
- PortfolioTable:
  - initial fetch `/api/portfolio/:userId`
  - listens `prices:update` + `trade:executed` + `portfolio:updated`
- TradeForm:
  - listens `prices:update` cho symbol hiện tại
  - POST `/api/trade`
- OrdersList:
  - GET `/api/orders`
  - POST `/api/orders/:id/cancel`
- TransactionHistory:
  - GET `/api/transactions` (pagination)
  - listens `transaction:created`
- AI:
  - SmartSignalCard GET `/api/signal`
  - PortfolioHealthCard GET `/api/portfolio/:id/health`

## 4.7 Thiết kế bảo mật và phân quyền

- Auth dựa JWT.
- Những endpoint yêu cầu xác thực:
  - `/api/set-order`, `/api/orders`, `/api/orders/*`, `/api/transactions`.
- Một số endpoint hiện tại **chưa** bắt buộc token (ví dụ `/api/portfolio/:userId`, `/api/balance/:userId`, `/api/trade`), đây là điểm có thể cải tiến trong hướng phát triển.

## 4.8 Một số quyết định thiết kế quan trọng (Design Decisions)

1) **Socket singleton ở frontend**
- `client/src/utils/socket.js` tạo singleton để tránh multiple connections do React StrictMode.

2) **REST seed fallback cho giá**
- `priceService.seedFromRest()` chạy 2s/lần để tránh UI “đứng” nếu WS bị chặn.

3) **Cache AI Portfolio Health 5 phút**
- Giảm chi phí gọi AI và tránh spam API.
- Có `clearCache(userId)` sau trade để kết quả luôn đúng.

4) **Đảm bảo atomicity bằng prisma.$transaction**
- `tradeService.executeTrade()` và `executeMarketOrder()` đều dùng transaction.

---

# PHẦN 5. CÀI ĐẶT VÀ THỬ NGHIỆM

## 5.1 Môi trường triển khai

### Phần mềm
- Node.js (>= 18; khuyến nghị 20)
- MySQL 8
- npm

### Database qua Docker (có sẵn)
- File `docker-compose.yml` dựng MySQL 8.

### Biến môi trường (server/.env)
- `DATABASE_URL=mysql://user:password@localhost:3306/crypto_trading`
- `PORT=5001`
- `CLIENT_URL=http://localhost:5173`
- `JWT_SECRET=...`
- `GROQ_API_KEY=...` (tuỳ chọn)
- `GROQ_MODEL=llama-3.1-8b-instant` (tuỳ chọn)

## 5.2 Hướng dẫn cài đặt & chạy hệ thống

### Chạy DB bằng Docker
```bash
docker compose up -d
```

### Backend
```bash
cd server
npm install
npx prisma db push
npm run dev
```

### Frontend
```bash
cd client
npm install
npm run dev
```

## 5.3 Mô tả hiện thực hoá theo module (backend/frontend)

### Backend
- Auth: `authService.js`, `authMiddleware.js`
- Trade: `tradeService.js` + routes trong `server.js`
- Orders: `orderService.js`
- Prices: `priceService.js` (Binance WS + REST)
- AI: `portfolioHealthService.js`, `signalService.js`

### Frontend
- Auth UI: `LoginPage.jsx`
- Main orchestration: `App.jsx`
- Trading: `TradeForm`, `OrderForm`
- Portfolio: `PortfolioTable`
- Ledger: `TransactionHistory`
- AI: `AIInsightsTabs`, `SmartSignalCard`, `PortfolioHealthCard`

## 5.4 Kiểm thử hệ thống

## 5.4.1 Chiến lược kiểm thử
- Manual test theo Use Case (vì repo chưa có test automation).
- Ưu tiên test dữ liệu/logic: balance, portfolio qty, transaction created.

## 5.4.2 Danh sách test case chi tiết

### TC01 — Signup thành công
- Input: email hợp lệ, password mạnh, confirm đúng.
- Expected:
  - HTTP 201
  - user.balance = 10000
  - token có

### TC02 — Signup fail do password yếu
- Expected: message “Password must be at least 8 characters with uppercase, lowercase, and numbers”.

### TC03 — Login thành công
- Expected: token + user.

### TC04 — Trade BUY đủ tiền
- Pre: balance >= qty*price
- Expected:
  - balance giảm đúng
  - portfolio tạo/cập nhật đúng
  - transaction created.

### TC05 — Trade BUY thiếu tiền
- Expected: lỗi “Insufficient balance for this trade”.

### TC06 — Trade SELL đủ holdings
- Expected: balance tăng, holdings giảm.

### TC07 — Trade SELL vượt holdings
- Expected: lỗi “Insufficient <symbol> quantity”.

### TC08 — Tạo PendingOrder
- Expected: order status ACTIVE, hiển thị OrdersList.

### TC09 — Auto execute PendingOrder
- Cách làm: đặt targetPrice gần giá hiện tại để dễ trigger.
- Expected: status FILLED và transaction created.

### TC10 — Portfolio Health khi chưa cấu hình GROQ_API_KEY
- Expected: HTTP 401 với hint link groq.

### TC11 — Smart Signal khi có GROQ_API_KEY
- Expected: JSON signal BUY/SELL/HOLD.

## 5.4.3 Kết quả và đánh giá
- Các API chính hoạt động đúng theo yêu cầu.
- Tính nhất quán dữ liệu đạt được nhờ transaction.

---

# PHẦN 6. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

## 6.1 Kết quả đạt được
- Hoàn thiện hệ thống paper trading với realtime market data.
- Có PendingOrder threshold execution.
- Có portfolio, lịch sử giao dịch phân trang.
- Có tích hợp AI insights.

## 6.2 Hạn chế
- Một số endpoint trade/portfolio/balance chưa bắt buộc JWT (cần harden).
- Chưa có cơ chế order book/matching engine.
- Chưa có automated tests.
- HealthCheck/trading stats admin hiện trả số 0 ở một số mục do logic “history removed”.

## 6.3 Hướng phát triển
- Bổ sung RBAC (User/Admin), rate limit.
- Hoàn thiện event “orders:updated” khi auto-execute để UI refresh mượt.
- Thêm order book và partial fill.
- Thêm test automation (Jest + supertest) và CI.
- Cache/queue: Redis + BullMQ.

---

# TÀI LIỆU THAM KHẢO

> Ghi chú: Danh mục dưới đây gồm **nguồn tài liệu kỹ thuật** mà đồ án/dự án và phần báo cáo này dựa vào để thiết kế – hiện thực – kiểm thử. Các URL mang tính tham khảo, có thể thay đổi theo thời gian; ngày truy cập: **29/03/2026**.

## 1) Tài liệu nền tảng về nghiệp vụ & khái niệm

1. Investopedia — *Market Order Definition* (khái niệm lệnh Market)
   - https://www.investopedia.com/terms/m/marketorder.asp
2. Investopedia — *Limit Order Definition* (khái niệm lệnh Limit)
   - https://www.investopedia.com/terms/l/limitorder.asp
3. Investopedia — *Stop-Loss Order* (liên hệ với lệnh điều kiện/threshold)
   - https://www.investopedia.com/terms/s/stop-lossorder.asp

## 2) Tài liệu API dữ liệu thị trường (Binance)

4. Binance — *Spot API Documentation* (REST endpoints như ticker/price)
   - https://developers.binance.com/docs/binance-spot-api-docs/rest-api
5. Binance — *WebSocket Streams* (ticker stream, multiplex streams)
   - https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams

## 3) Tài liệu realtime & networking

6. Socket.IO — *Server API* (broadcast event, namespaces, transports)
   - https://socket.io/docs/v4/server-api/
7. Socket.IO — *Client API* (connect/reconnect, event handlers)
   - https://socket.io/docs/v4/client-api/
8. MDN Web Docs — *WebSocket API* (khái niệm nền cho realtime)
   - https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API

## 4) Tài liệu Backend Framework & middleware

9. Express.js — *API Reference*
   - https://expressjs.com/en/4x/api.html
10. cors (npm) — *CORS middleware usage*
   - https://www.npmjs.com/package/cors
11. dotenv (npm) — *Environment variables*
   - https://www.npmjs.com/package/dotenv

## 5) Tài liệu về Authentication & Security

12. RFC 7519 — *JSON Web Token (JWT)*
   - https://www.rfc-editor.org/rfc/rfc7519
13. jsonwebtoken (npm) — *JWT sign/verify*
   - https://www.npmjs.com/package/jsonwebtoken
14. bcryptjs (npm) — *Password hashing*
   - https://www.npmjs.com/package/bcryptjs
15. OWASP Cheat Sheet Series — *Authentication Cheat Sheet* (nguyên tắc thực hành tốt)
   - https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html

## 6) Tài liệu Database/ORM

16. Prisma — *Prisma Schema Reference* (model, enum, relation)
   - https://www.prisma.io/docs/orm/reference/prisma-schema-reference
17. Prisma — *Transactions* (`$transaction`)
   - https://www.prisma.io/docs/orm/prisma-client/queries/transactions
18. MySQL 8.0 Reference Manual — *Data Types (DECIMAL)*
   - https://dev.mysql.com/doc/refman/8.0/en/precision-math-decimal-characteristics.html

## 7) Tài liệu tính toán số thập phân chính xác

19. decimal.js — *Arbitrary-precision Decimal type for JavaScript*
   - https://www.npmjs.com/package/decimal.js

## 8) Tài liệu Frontend

20. React — *Main Concepts / Hooks API*
   - https://react.dev/
21. Vite — *Guide*
   - https://vitejs.dev/guide/
22. Tailwind CSS — *Documentation*
   - https://tailwindcss.com/docs
23. TradingView Lightweight Charts — *API Docs*
   - https://tradingview.github.io/lightweight-charts/

## 9) Tài liệu tích hợp AI (Groq)

24. Groq Console — *API Keys & Docs*
   - https://console.groq.com/docs
25. Groq — *Chat Completions (OpenAI-compatible endpoint)*
   - https://console.groq.com/docs/openai

---

# PHỤ LỤC

## A. Danh mục file và vai trò (theo repo)

### Backend
- `server/src/server.js`: router + Socket.IO + start services.
- `server/src/services/*.js`: business logic.
- `server/schema.prisma`: DB schema.
- `server/prisma/migrations/*`: migrations.

### Frontend
- `client/src/App.jsx`: main app.
- `client/src/pages/LoginPage.jsx`: login/signup.
- `client/src/components/*`: UI modules.
- `client/src/utils/*`: socket + api helper.

## A.1 Tài liệu nội bộ trong repo (đã tham khảo khi viết báo cáo)

> Đây là các file trong thư mục `docs/` mô tả nghiệp vụ/thiết kế, được dùng để đối chiếu và hoàn thiện phần trình bày trong báo cáo.

- `docs/INDEX.md`: chỉ mục tài liệu dự án
- `docs/BUSINESS_LOGIC.md`: mô tả nghiệp vụ (auth, portfolio, trading, realtime flow)
- `docs/BACKEND.md`: mô tả backend (services, dependency, endpoints)
- `docs/FRONTEND.md`: mô tả frontend (components, socket flow)
- `docs/DATABASE.md`: mô tả database, schema, ràng buộc

Ngoài ra:
- `REALTIME_PRICING_FIX.txt`: ghi chú sửa lỗi/điều chỉnh realtime pricing (được dùng làm tài liệu tham chiếu khi mô tả cơ chế seed REST + WS)

## A.2 Danh sách file mã nguồn chính đã phân tích để trích xuất kiến trúc/luồng xử lý

### Backend
- `server/src/server.js` — entrypoint HTTP + Socket.IO, routing, broadcast events
- `server/src/services/priceService.js` — Binance WS + REST seed fallback + publish/subscribe
- `server/src/services/tradeService.js` — nghiệp vụ BUY/SELL, update balance/portfolio, ghi transaction (atomic transaction)
- `server/src/services/orderService.js` — quản lý PendingOrder, auto-execution theo tick giá
- `server/src/services/authService.js` — đăng ký/đăng nhập, hash password, JWT
- `server/src/services/portfolioHealthService.js` — tính allocation + gọi Groq, cache TTL 5 phút
- `server/src/services/signalService.js` — lấy snapshot BTC/ETH 24h từ Binance + gọi Groq trả JSON signal
- `server/src/middleware/authMiddleware.js` — verify token, normalize payload
- `server/src/middleware/validation.js` — validate request + error handler + request logger
- `server/src/utils/healthCheck.js` — health endpoint + metrics
- `server/schema.prisma` — mô hình dữ liệu DB và enum

### Frontend
- `client/src/App.jsx` — quản lý session/token, lắng nghe socket events trade/order/portfolio
- `client/src/utils/socket.js` — singleton Socket.IO client, tự request giá khi connect/reconnect
- `client/src/utils/apiHelper.js` — wrapper thêm Authorization header
- `client/src/pages/LoginPage.jsx` — login/signup, lưu token/user localStorage
- `client/src/components/TradingChart.jsx` — biểu đồ realtime (lightweight-charts)
- `client/src/components/LivePricesTicker.jsx` — ticker giá realtime
- `client/src/components/TradeForm.jsx` — form buy/sell + validation theo balance/holdings
- `client/src/components/OrderForm.jsx` — tạo PendingOrder (ABOVE/BELOW)
- `client/src/components/OrdersList.jsx` — hiển thị orders + cancel
- `client/src/components/PortfolioTable.jsx` — hiển thị holdings + P/L và hiệu ứng cập nhật giá
- `client/src/components/TransactionHistory.jsx` — phân trang + filter + realtime prepend qua `transaction:created`
- `client/src/components/AIInsightsTabs.jsx`, `SmartSignalCard.jsx`, `PortfolioHealthCard.jsx` — UI AI Insights

## B. API Contract chi tiết (Request/Response/Errors)

> Mô tả chi tiết được rút từ code trong `server/src/server.js`.

### B.1 POST /auth/signup
- Request:
  - `{ email, password, confirmPassword }`
- Response 201:
  - `{ success, user: {id,email,balance}, token, message }`
- Errors:
  - 400: thiếu field / password mismatch
  - 500: email exist / password weak / invalid email

### B.2 POST /auth/login
- Request: `{ email, password }`
- Response: `{ success, user, token }`

### B.3 GET /api/prices
- Response: `{ BTC: "...", ETH: "...", ... }`

### B.4 POST /api/trade
- Request: `{ userId (int), symbol, type (BUY|SELL), quantity, price }`
- Response 201: `{ success: true, data: { transactionId, ... } }`

### B.5 POST /api/set-order (auth)
- Request: `{ symbol, tradeType, condition, targetPrice, quantity }`
- Response 201: `{ success: true, data: PendingOrder }`

### B.6 GET /api/transactions (auth)
- Query: `page, limit, symbol?, type?`
- Response: `{ success: true, data: { page, limit, totalCount, totalPages, data: Transaction[] } }`

## C. Data shapes (JSON mẫu)

### PendingOrder
```json
{
  "id": 1,
  "userId": 1,
  "symbol": "BTC",
  "type": "LIMIT",
  "tradeType": "BUY",
  "condition": "ABOVE",
  "targetPrice": "80000",
  "quantity": "0.01",
  "status": "ACTIVE",
  "createdAt": "2026-03-29T10:00:00.000Z"
}
```

### Transaction (paginated row)
```json
{
  "id": "uuid",
  "symbol": "ETH",
  "type": "SELL",
  "orderType": "MARKET",
  "price": "3500",
  "amount": "0.2",
  "total": "700",
  "status": "COMPLETED",
  "createdAt": "2026-03-29T10:00:00.000Z"
}
```

## D. Luồng code chi tiết theo “đường đi request”

### D.1 “Đường đi” của một trade từ UI đến DB rồi về UI
1. `TradeForm.jsx` submit → `fetch('/api/trade')`.
2. `server.js` route `/api/trade`:
   - `validateTrade` → `tradeService.executeTrade`.
3. `tradeService.executeTrade()`:
   - `prisma.$transaction` update User/Portfolio/Transaction.
4. `server.js`:
   - clear cache portfolio health
   - query portfolio mới
   - `io.emit('trade:executed')` + `io.emit('transaction:created')`
5. `App.jsx` nhận `trade:executed` → fetch balance.
6. `PortfolioTable.jsx` nhận `trade:executed` → setPortfolio.
7. `TransactionHistory.jsx` nhận `transaction:created` → prepend.

### D.2 “Đường đi” của một tick giá
1. Binance WS message → `priceService.handleMessage()`.
2. Map symbol → update Decimal price.
3. `notifySubscribers`:
   - gọi subscriber của server → `io.emit('prices:update')`
   - gọi orderChecker nếu có.

> Ghi chú kỹ thuật: `seedFromRest()` cũng gọi `notifySubscribers()`; do đó UI vẫn có tick đều 2s kể cả WS lỗi.

## E. Gợi ý nội dung thuyết trình (slide outline)

1. Đặt vấn đề + lý do chọn đề tài
2. Mục tiêu & phạm vi
3. Kiến trúc tổng thể (Client/Server/DB/Realtime/AI)
4. Mô hình dữ liệu (ERD)
5. Use case chính (Signup/Login/Trade/Order/Portfolio/AI)
6. Demo luồng realtime pricing
7. Demo trade và cập nhật portfolio & transaction history
8. Demo pending order auto execution
9. AI insights demo + cache + lỗi missing key
10. Kết luận + hướng phát triển
