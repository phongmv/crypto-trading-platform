# Nghiệp vụ

## Danh sách chức năng

| Mã | Chức năng |
| --- | --- |
| F01 | Đăng ký, đăng nhập, đăng xuất |
| F02 | Giá thời gian thực của 8 coin: BTC, ETH, SOL, XRP, ADA, DOGE, MATIC, LINK |
| F03 | Biểu đồ giá (vùng, đường) kèm vạch giá của lệnh chờ |
| F04 | Lệnh Market |
| F05 | Lệnh Limit |
| F06 | Lệnh Stop |
| F07 | Sửa, hủy, hủy tất cả lệnh chờ; lịch sử lệnh |
| F08 | Khóa số dư cho lệnh chờ |
| F09 | Danh mục đầu tư |
| F10 | Lịch sử giao dịch |
| F11 | Thông báo khi lệnh được đặt, khớp hoặc bị từ chối |
| F12 | Smart Signal |
| F13 | Portfolio Health |
| F14 | Dịch nội dung AI sang tiếng Việt |
| F15 | Giám sát hệ thống |

## Tài khoản

- Mỗi email một tài khoản, số dư ban đầu 10.000 USDT.
- Mật khẩu tối thiểu 8 ký tự, có chữ hoa, chữ thường và chữ số; lưu dạng băm bcrypt.
- Token JWT có hạn 7 ngày. Sai email hay sai mật khẩu đều trả cùng một thông báo.

## Quy tắc giao dịch

- Phí 0,1% mỗi lần khớp; giá trị lệnh tối thiểu 5 USDT.
- Không cho số dư âm, không có đòn bẩy.
- Số lượng làm tròn xuống 8 chữ số thập phân.
- Người dùng nhập số coin hoặc số USDT. Khi mua theo USDT, số tiền nhập đã gồm phí.

| Loại lệnh | Mua khi | Bán khi | Giá khớp |
| --- | --- | --- | --- |
| Market | Ngay | Ngay | Giá thị trường |
| Limit | Giá ≤ giá đặt | Giá ≥ giá đặt | Giá đặt; nếu khớp ngay lúc đặt thì theo giá thị trường |
| Stop | Giá ≥ giá dừng | Giá ≤ giá dừng | Giá thị trường tại lúc kích hoạt |

Giá dừng khi mua phải cao hơn, khi bán phải thấp hơn giá thị trường lúc đặt.

### Vòng đời lệnh

```
             ┌─► FILLED     đã khớp
ACTIVE ──────┼─► CANCELLED  người dùng hủy
             └─► REJECTED   khớp thất bại, có rejectReason
Lệnh Market vào thẳng FILLED.
```

### Khóa số dư

- Lệnh mua khóa `số lượng × giá × (1 + phí)` USDT; lệnh bán khóa số coin.
- `Khả dụng = số dư − phần đang khóa`. Lệnh mới chỉ dùng được phần khả dụng.
- Khớp, hủy hoặc từ chối lệnh đều giải phóng phần khóa.

### Quyết toán

```
Mua:  chi phí   = số lượng × giá + phí
      giá vốn   = (SL cũ × giá vốn cũ + chi phí) / (SL cũ + SL mua)
Bán:  tiền nhận = số lượng × giá − phí
      giá vốn giữ nguyên; bán hết thì xóa dòng trong Portfolio
Lãi/lỗ tạm tính = số lượng × (giá hiện tại − giá vốn)
```

Mọi thay đổi của một lần khớp nằm trong một database transaction: cùng thành công hoặc cùng hủy. Các thao tác trên cùng một coin được xếp hàng để không tranh nhau.

## Smart Signal

Tính từ 200 nến 1 giờ. Mỗi yếu tố cho +1, 0 hoặc −1:

| Yếu tố | +1 | −1 |
| --- | --- | --- |
| Xu hướng (SMA20, SMA50) | Tăng | Giảm |
| RSI(14) | Dưới 30 | Trên 70 |
| Thay đổi 7 ngày | Trên +3% | Dưới −3% |

Tổng từ +2 là BUY, từ −2 trở xuống là SELL, còn lại HOLD. AI chỉ diễn giải, không quyết định tín hiệu.

## Portfolio Health

```
Điểm rủi ro = 50% biến động + 30% tập trung + 20% tương quan với BTC
LOW < 30 ≤ MEDIUM < 60 ≤ HIGH
VaR 95% một ngày = 1,65 × biến động ngày của danh mục × tổng tài sản
```

Nhận xét và gợi ý do AI viết; khi không có AI, hệ thống dùng câu chữ theo quy tắc. Kết quả cache 5 phút và được xóa sau mỗi lần khớp lệnh.

## Giới hạn hiện tại

- Chưa có vai trò quản trị: các API `/api/admin` chỉ yêu cầu đăng nhập và trả số liệu tổng hợp.
- Khớp lệnh theo giá Binance, không mô phỏng độ sâu thị trường hay trượt giá.
- Nội dung AI chỉ để tham khảo, không phải lời khuyên đầu tư.
