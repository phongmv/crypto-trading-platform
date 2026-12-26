# Frontend

React 18, Vite 8, Tailwind CSS 3, lightweight-charts 4, socket.io-client 4.

## Cấu trúc

```
client/src/
├── index.jsx                 # Khởi động, bọc PriceProvider
├── App.jsx                   # Phiên đăng nhập và bố cục dashboard
├── pages/LoginPage.jsx       # Đăng nhập, đăng ký
├── contexts/                 # PriceContext.jsx, TradingContext.jsx
├── components/               # Các khối trên dashboard
└── utils/                    # apiHelper.js, socket.js, constants.js, cryptoIcons.jsx
```

## Trạng thái dùng chung

| Context | Dữ liệu | Cập nhật khi |
| --- | --- | --- |
| `PriceContext` (`usePrices`) | `prices`, `isConnected` | `prices:current`, `prices:update` |
| `TradingContext` (`useTrading`) | `account`, `openOrders`, `refresh`, `version` | `account:updated`, kết nối lại, hoặc gọi `refresh()` |

## Component

| Component | Chức năng | API / sự kiện |
| --- | --- | --- |
| `LoginPage` | Đăng nhập, đăng ký | `POST /auth/login`, `/auth/signup` |
| `TradingChart` | Biểu đồ vùng hoặc đường, vạch giá lệnh chờ | `prices:current`, `prices:update` |
| `LivePricesTicker`, `MiniPriceChart` | Bảng giá và biểu đồ nhỏ của 8 coin | `PriceContext` |
| `OrderPanel` | Đặt lệnh Market, Limit, Stop | `POST /api/orders` |
| `OrdersList` | Lệnh chờ và lịch sử lệnh; sửa, hủy | `/api/orders` |
| `PortfolioTable` | Danh mục và lãi/lỗ | `GET /api/portfolio/:userId` |
| `TransactionHistory` | Lịch sử giao dịch, lọc, phân trang | `GET /api/transactions`, `transaction:created` |
| `AIInsightsTabs` | Chuyển tab và ngôn ngữ EN/VI | – |
| `SmartSignalCard` | Tín hiệu từng coin | `GET /api/signal` |
| `PortfolioHealthCard` | Điểm rủi ro và gợi ý | `GET /api/portfolio/:userId/health` |
| `NotificationCenter` | Thông báo trong trang và của trình duyệt | `order:created`, `order:filled`, `order:rejected` |
| `useAiTranslation` | Hook dịch nội dung AI | `POST /api/translate` |
| `useAnimatedNumber` | Hook hiệu ứng đổi số | – |

## Các luồng chính

**Đăng nhập.** Token và người dùng được lưu trong `localStorage`. Khi tải lại trang, `App` khôi phục phiên và gửi token qua sự kiện `auth` để socket vào phòng riêng.

**Đặt lệnh.**

1. `OrderPanel` kiểm tra nhanh rồi gọi `POST /api/orders`. Server kiểm tra lại toàn bộ.
2. Server phát `order:created` hoặc `order:filled`, kèm `account:updated`.
3. `TradingContext` tải lại số dư và lệnh chờ; `PortfolioTable` tải lại danh mục; `NotificationCenter` hiện thông báo.

**Gọi API.** `apiJson` tự gắn JWT và trả `{ ok, status, data }` hoặc `{ ok, status, error }`.

## Chạy và build

```bash
npm run dev      # http://localhost:5173, chuyển tiếp /auth, /api, /socket.io tới cổng 5001
npm run build    # tạo client/dist
```

Khi triển khai, máy chủ web phải chuyển tiếp `/auth`, `/api` và `/socket.io` (có WebSocket) tới backend.
