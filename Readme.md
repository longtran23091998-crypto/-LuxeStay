# 🏨 LuxeStay - Hệ thống Quản lý & Đặt phòng Khách sạn Toàn diện
> **Môi trường phát triển:** JavaScript (ES6+ / ES Modules)
> **Phân nhánh:** `feature/oop-models` (Dành cho việc thiết lập cấu trúc dữ liệu lõi)

Tài liệu này hướng dẫn chi tiết về cấu trúc lớp (Class Architecture), các tính năng bảo mật đóng gói dữ liệu, và kịch bản chạy thử nghiệm hệ thống lõi cho dự án LuxeStay.

---

## 🧠 1. Kiến trúc Hệ thống Lõi (System Architecture - システム構成)

Hệ thống được thiết kế theo nguyên lý đơn nhiệm **SRP (Single Responsibility Principle)** với 4 lớp đối tượng cốt lõi:

| Tên Lớp (Class) | Thuật ngữ Nhật | Vai trò chính |
| :--- | :--- | :--- |
| **`Room`** | 客室 (Kyakushitsu) | Quản lý thông tin chi tiết từng phòng và trạng thái trống/bận. |
| **`Customer`** | 顧客 (Kokyaku) | Lưu trữ thông tin khách hàng và liên kết cây giới thiệu thành viên. |
| **`Booking`** | 予約 (Yoyaku) | Đóng vai trò như một hóa đơn/giao dịch đặt phòng thành công. |
| **`BookingSystem`** | 予約システム | Bộ điều phối trung tâm quản lý danh sách phòng, khách hàng và lịch sử. |

---

## 🛡️ 2. Tính năng Bảo mật & Thiết kế Đóng gói (Encapsulation - カプセル化)

Để đảm bảo dữ liệu vận hành và tài chính của khách sạn không bị can thiệp sai lệch từ bên ngoài, hệ thống áp dụng nghiêm ngặt các cơ chế bảo mật sau:

*   **Private Fields (`#basePrice`, `#isAvailable`, `#bookings`):** Khóa bảo vệ giá phòng và trạng thái phòng. Tuyệt đối không cho phép gán trực tiếp ngoài luồng hệ thống (tránh lỗi over-booking hoặc thất thoát doanh thu).
*   **Validation (Kiểm duyệt đầu vào):** Giá phòng bắt buộc phải là số dương (`newPrice >= 0`), nếu truyền sai hệ thống sẽ ném lỗi ngay lập tức.
*   **Circular Dependency Check (Tham chiếu vòng quanh):** Thuộc tính `referredBy` (người giới thiệu) dạng Instance được kiểm tra đệ quy bằng vòng lặp để chặn đứng việc khách hàng tự điền người giới thiệu là chính mình (tránh lỗi treo bộ nhớ `Maximum call stack size exceeded`).
*   **Deep-copy Getter:** Phương thức truy cập lịch sử đặt phòng `get bookings()` trả về một bản sao mảng (`[...this.#bookings]`) để ngăn chặn việc sửa đổi mảng gốc từ bên ngoài.

---

## 🧪 3. Kịch bản Kiểm thử Hệ thống Lõi (Test Cases - テストケース)

Để chạy thử nghiệm hệ thống lõi trên nhánh này, chú tạo file `app.js` và dán đoạn mã script thử nghiệm sau để kiểm tra:

```javascript
import { Room, Customer, BookingSystem } from './models.js';

// 1. Khởi tạo hệ thống trung tâm
const system = new BookingSystem();

try {
  console.log("--- BẮT ĐẦU KIỂM THỬ HỆ THỐNG ---");

  // 2. Tạo phòng và đăng ký vào hệ thống
  const room1 = new Room("P101", "VIP", 1, 1500000);
  const room2 = new Room("P102", "Standard", 1, 800000);
  system.addRoom(room1);
  system.addRoom(room2);
  console.log("✓ Đăng ký phòng thành công!");

  // 3. Đăng ký khách hàng và xử lý cây giới thiệu
  const customerA = new Customer("C-001", "Nguyễn Văn A", "0901234567");
  const customerB = new Customer("C-002", "Trần Thị B", "0907654321", customerA); // A giới thiệu B
  
  system.registerCustomer(customerA);
  system.registerCustomer(customerB);
  console.log("✓ Đăng ký danh sách khách hàng thành công!");

  // 4. Thử nghiệm lỗi bảo mật: Đặt giá phòng âm
  console.log("\n[Test Case] Thử nghiệm thay đổi giá phòng không hợp lệ:");
  try {
    room1.basePrice = -500; // Sẽ ném ra lỗi
  } catch (err) {
    console.log(`✓ Chặn thành công lỗi bảo mật: "${err.message}"`);
  }

  // 5. Thử nghiệm lỗi bảo mật: Tham chiếu vòng quanh (Circular Dependency)
  console.log("\n[Test Case] Thử nghiệm lỗi tham chiếu vòng quanh:");
  try {
    const customerC = new Customer("C-003", "Lê Văn C", "0911223344");
    // Tạo vòng lặp: C giới thiệu D, D giới thiệu C
    const customerD = new Customer("C-004", "Phạm Văn D", "0922334455", customerC);
    customerC.referredBy = customerD; // Gây ra lỗi vòng lặp
    new Customer("C-003", "Lê Văn C", "0911223344", customerD);
  } catch (err) {
    console.log(`✓ Chặn thành công lỗi tham chiếu vòng quanh: "${err.message}"`);
  }

} catch (globalError) {
  console.error("❌ Phát hiện lỗi nghiêm trọng hệ thống:", globalError.message);
}