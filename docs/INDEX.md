# CryptoTrade – Mục lục tài liệu

CryptoTrade là ứng dụng web mô phỏng giao dịch tiền mã hóa (paper trading). Giá lấy trực tiếp từ Binance, tiền là tiền ảo, mỗi tài khoản mới có 10.000 USDT.

| Tài liệu | Nội dung |
| --- | --- |
| [BUSINESS_LOGIC.md](BUSINESS_LOGIC.md) | Danh sách chức năng, quy tắc đặt và khớp lệnh, công thức tính |
| [BACKEND.md](BACKEND.md) | Cấu trúc server, service, REST API, sự kiện Socket.IO, API gọi ngoài |
| [FRONTEND.md](FRONTEND.md) | Cấu trúc client, component, context, luồng dữ liệu |
| [DATABASE.md](DATABASE.md) | 4 bảng, quan hệ, ràng buộc, transaction |
| [TECH_CONCEPTS.md](../TECH_CONCEPTS.md) | Giải thích công nghệ và lý do chọn |

## Kiến trúc

```
Giao diện   React + Vite + Tailwind (cổng 5173)
   │  REST/JSON + JWT          ▲ Socket.IO (giá, sự kiện lệnh)
   ▼                           │
API         Express + Socket.IO (cổng 5001): middleware, routes
   │ gọi hàm
   ▼
Nghiệp vụ   services: Auth, Order, Trade, Price, MarketData, Signal, PortfolioHealth, Translate
   │ Prisma                    └──► Binance (WebSocket, REST), Groq (REST)
   ▼
Dữ liệu     MySQL 8.0: User, Portfolio, PendingOrder, Transaction
```

## Cài đặt nhanh

Yêu cầu: Node.js 20.19+ (nhánh 20) hoặc 22.12+, Docker (hoặc MySQL 8.0 cài sẵn).

```bash
docker compose up -d          # MySQL

cd server
npm install
cp .env.example .env          # rồi sửa JWT_SECRET, GROQ_API_KEY
npm run setup-db              # tạo bảng và sinh Prisma Client
npm run seed                  # tài khoản mẫu: test@example.com / password123
npm run dev

# cửa sổ lệnh khác, tại thư mục gốc
cd client
npm install
npm run dev                   # mở http://localhost:5173
```

### Biến môi trường (`server/.env`)

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `DATABASE_URL` | Có | Chuỗi kết nối MySQL; giá trị mẫu khớp với `docker-compose.yml` |
| `JWT_SECRET` | Khi production | Khóa ký token |
| `PORT` | Không | Cổng backend, mặc định 5001 |
| `CLIENT_URL` | Không | Địa chỉ frontend được phép gọi API (CORS) |
| `GROQ_API_KEY` | Không | Để trống thì diễn giải theo quy tắc và không dịch được |
| `GROQ_MODEL` | Không | Mô hình Groq ưu tiên |

## Lưu ý

- Tạo bảng bằng `npm run setup-db`. Các file trong `prisma/migrations` là bản cũ, thiếu cột so với `schema.prisma`; không dùng `prisma migrate deploy`.
- Không đưa `.env` lên Git.
- Chỉ chạy một tiến trình backend: sổ lệnh và cache nằm trong bộ nhớ.
- MATIC không giao dịch được vì cặp MATICUSDT không còn dữ liệu mới; hệ thống chủ động từ chối lệnh.
