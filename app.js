// Nạp các module cần thiết từ file models.js
import { BookingSystem, generateRoomMatrix } from './models.js';

console.log("🚀 --- BẮT ĐẦU CHẠY ỨNG DỤNG LUXESTAY (APP.JS) --- 🚀\n");

// 1. Khởi tạo hệ thống
const system = new BookingSystem();

// 2. Sinh ma trận phòng 2D (3 tầng, mỗi tầng 5 phòng) cho Task 4
const roomMatrix = generateRoomMatrix(3, 5);

console.log("=== THÔNG TIN MA TRẬN PHÒNG (2D ARRAY) ===");
console.log(`- Tổng số tầng: ${roomMatrix.length}`);
console.log(`- Số phòng mỗi tầng: ${roomMatrix[0].length}\n`);

// 3. Test truy xuất phòng 203 (Tầng 2, phòng 3 -> Index [1][2])
const room203 = roomMatrix[1][2];
console.log("[Test truy xuất 2D Array] Thông tin phòng 203:");
console.log(`- Mã phòng: ${room203.id}`);
console.log(`- Tầng: ${room203.floor}`);
console.log(`- Loại phòng: ${room203.type}`);
console.log(`- Giá gốc: ${room203.basePrice.toLocaleString('vi-VN')} VND`);
console.log(`- Trạng thái isBooked: ${room203.isBooked}`);