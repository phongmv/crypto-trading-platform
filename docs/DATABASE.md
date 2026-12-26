# Cơ sở dữ liệu

MySQL 8.0, truy cập qua Prisma 5. Cấu trúc gốc nằm ở [server/schema.prisma](../server/schema.prisma).

## Quan hệ

```
User 1 ──── 0..n Portfolio
User 1 ──── 0..n PendingOrder
User 1 ──── 0..n Transaction
PendingOrder ┄┄ Transaction   (Transaction.orderId, liên kết logic, không có khóa ngoại)
```

Xóa User thì các dòng liên quan bị xóa theo (`onDelete: Cascade`).

## Bảng

### User – tài khoản

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | INT | Khóa chính, tự tăng |
| `email` | VARCHAR | Duy nhất |
| `password` | VARCHAR | Chuỗi băm bcrypt |
| `balance` | DECIMAL | Mặc định 10000, gồm cả phần đang khóa |
| `createdAt`, `updatedAt` | DATETIME | |

### Portfolio – coin đang nắm giữ

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | INT | Khóa chính |
| `userId` | INT | Khóa ngoại tới User |
| `symbol` | VARCHAR | Duy nhất cùng với `userId` |
| `quantity` | DECIMAL | Gồm cả phần đang khóa |
| `avgPrice` | DECIMAL | Giá vốn trung bình, đã gồm phí |
| `createdAt`, `updatedAt` | DATETIME | |

### PendingOrder – mọi lệnh đã đặt, kể cả đã khớp

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | INT | Khóa chính |
| `userId` | INT | Khóa ngoại tới User |
| `symbol` | VARCHAR | |
| `type` | ENUM | MARKET, LIMIT, STOP |
| `tradeType` | ENUM | BUY, SELL |
| `condition` | ENUM | ABOVE, BELOW: hướng kích hoạt |
| `targetPrice` | DECIMAL | Giá đặt hoặc giá dừng |
| `quantity` | DECIMAL | |
| `locked` | DECIMAL | USDT (mua) hoặc coin (bán) đang khóa |
| `status` | ENUM | ACTIVE, FILLED, CANCELLED, REJECTED |
| `filledPrice`, `filledAt`, `fee` | DECIMAL, DATETIME, DECIMAL | NULL khi chưa khớp |
| `rejectReason` | VARCHAR(255) | Lý do từ chối, cho phép NULL |
| `createdAt`, `updatedAt` | DATETIME | |

Chỉ mục: `userId`, `symbol`, `status`.

### Transaction – các lần khớp lệnh

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | VARCHAR(36) | Khóa chính, UUID |
| `userId` | INT | Khóa ngoại tới User |
| `symbol` | VARCHAR | |
| `type` | ENUM | BUY, SELL |
| `orderType` | ENUM | MARKET, LIMIT, STOP |
| `price`, `amount` | DECIMAL | Giá khớp, số lượng |
| `total` | DECIMAL | Giá trị trước phí |
| `fee` | DECIMAL | Mặc định 0 |
| `orderId` | INT | Lệnh gốc, cho phép NULL |
| `status` | ENUM | COMPLETED, PENDING, CANCELLED (hiện chỉ dùng COMPLETED) |
| `createdAt`, `updatedAt` | DATETIME | |

Chỉ mục: `userId`, `symbol`, `type`, `status`, `createdAt`.

## Số thập phân

Tiền và số lượng dùng `DECIMAL(65,30)` trong MySQL và `decimal.js` trong code, không dùng số thực. API trả các giá trị này dạng chuỗi.

## Transaction

Mỗi lần khớp lệnh chạy trong một `prisma.$transaction`:

1. Đánh dấu lệnh FILLED và đặt `locked = 0`.
2. Kiểm tra số dư khả dụng.
3. Cập nhật Portfolio.
4. Cập nhật `User.balance`.
5. Thêm dòng vào Transaction.

Một bước lỗi thì tất cả được hủy.

## Lệnh thường dùng (trong `server/`)

```bash
npm run setup-db     # tạo hoặc cập nhật bảng theo schema.prisma
npm run seed         # dữ liệu mẫu
npm run db:studio    # xem dữ liệu
```

Không dùng `prisma migrate deploy`: các file trong `prisma/migrations` là bản cũ, thiếu cột so với `schema.prisma`.
