// ==========================================
// 1. IMPORT MODULES (Chỉ import 1 lần duy nhất ở đầu file)
// ==========================================
import { BookingSystem, Customer, Booking, generateRoomMatrix } from './models.js';

// ==========================================
// 2. KHỞI TẠO STATE HỆ THỐNG
// ==========================================
// Mảng lưu lịch sử giao dịch (Hóa đơn)
const bookingHistory = [];
const system = new BookingSystem();
const roomMatrix = generateRoomMatrix(3, 5);
let selectedRoom = null; // Biến tạm lưu phòng đang được chọn đặt

// ==========================================
// 3. LẤY CÁC PHẦN TỬ DOM
// ==========================================
const clientView = document.getElementById('client-view');
const adminView = document.getElementById('admin-view');
const btnViewClient = document.getElementById('btn-view-client');
const btnViewAdmin = document.getElementById('btn-view-admin');

const bookingModal = document.getElementById('booking-modal');
const modalRoomId = document.getElementById('modal-room-id');
const bookingForm = document.getElementById('booking-form');
const inputName = document.getElementById('customer-name');
const inputPhone = document.getElementById('customer-phone');
const formMessage = document.getElementById('form-message');
const btnCancelBooking = document.getElementById('btn-cancel-booking');

// Elements cho Task 9 (Tìm phòng nhóm)
const inputGroupQuantity = document.getElementById('group-quantity');
const btnSuggestGroup = document.getElementById('btn-suggest-group');
const btnResetHighlight = document.getElementById('btn-reset-highlight');

// ==========================================
// FEATURE 1: SPA NAVIGATION (CHUYỂN VIEW CLIENT / ADMIN)
// ==========================================
btnViewClient.addEventListener('click', () => {
  clientView.classList.remove('hidden');
  adminView.classList.add('hidden');
  btnViewClient.classList.add('active');
  btnViewAdmin.classList.remove('active');
});

btnViewAdmin.addEventListener('click', () => {
  adminView.classList.remove('hidden');
  clientView.classList.add('hidden');
  btnViewAdmin.classList.add('active');
  btnViewClient.classList.remove('active');
});

// ==========================================
// FEATURE 2: RENDER MAP & CLICK CHỌN PHÒNG (BỔ SUNG HIGHLIGHT TASK 9)
// ==========================================
function renderHotelMap(matrix, highlightedRoomIds = []) {
  const container = document.getElementById('room-matrix-grid');
  if (!container) return;

  const htmlContent = matrix.map(floor => {
    return floor.map(room => {
      // Kiếm tra xem phòng có nằm trong danh sách gợi ý highlight không
      const isHighlighted = highlightedRoomIds.includes(room.id);
      
      let statusClass = room.isBooked ? 'booked bg-red' : 'available bg-green';
      let statusText = room.isBooked ? 'Đã đặt' : 'Trống';

      if (isHighlighted) {
        statusClass = 'highlight bg-highlight';
        statusText = '⭐ Gợi ý';
      }

      return `
        <div class="room-card ${statusClass}" data-id="${room.id}" style="cursor: pointer;">
          <h3>${room.id}</h3>
          <p class="room-type">${room.type}</p>
          <p class="room-price">${room.basePrice.toLocaleString('vi-VN')} VNĐ</p>
          <span class="status-badge">${statusText}</span>
        </div>
      `;
    }).join('');
  }).join('');

  container.innerHTML = htmlContent;

  // Lắng nghe sự kiện click trên từng card phòng
  const roomCards = container.querySelectorAll('.room-card');
  roomCards.forEach(card => {
    card.addEventListener('click', (e) => {
      const roomId = e.currentTarget.dataset.id;
      
      // Lấy Instance của Room từ ma trận 2D
      const roomObj = matrix.flat().find(r => r.id === roomId);

      if (roomObj.isBooked) {
        showMessage(`Phòng ${roomId} đã có khách đặt! Vui lòng chọn phòng trống khác.`, 'error');
        bookingModal.classList.add('hidden');
        return;
      }

      // Lưu phòng chọn vào biến tạm & Hiển thị Form Đặt Phòng
      selectedRoom = roomObj;
      modalRoomId.textContent = roomObj.id;
      hideMessage();
      bookingModal.classList.remove('hidden');
    });
  });
}

// ==========================================
// FEATURE 3: FORM VALIDATION & SUBMIT BOOKING (TASK 8)
// ==========================================
bookingForm.addEventListener('submit', (e) => {
  // Chặn hành vi reload trang mặc định của form
  e.preventDefault();

  const name = inputName.value.trim();
  const phone = inputPhone.value.trim();

  // Validation Dữ liệu bằng DOM (Không dùng alert)
  if (!name || !phone) {
    showMessage('Vui lòng nhập đầy đủ Tên và Số điện thoại khách hàng!', 'error');
    return;
  }

  if (!/^[0-9]{10,11}$/.test(phone)) {
    showMessage('Số điện thoại không hợp lệ (Phải từ 10 - 11 chữ số)!', 'error');
    return;
  }

  try {
    // 1. Thực thi khóa phòng gốc trên ma trận
    selectedRoom.book();

    // 2. Tạo Instance Customer & Booking cho hệ thống
    const customer = new Customer(`CUST-${Date.now().toString().slice(-4)}`, name, phone);
    const booking = new Booking(
      `BK-${Date.now().toString().slice(-4)}`,
      customer,
      selectedRoom,
      new Date(),
      new Date(Date.now() + 86400000), // 1 ngày sau
      selectedRoom.basePrice
    );

    system.addBooking(booking);

    // =========================================================
    // TASK 8: DEEP CLONE ĐỂ LƯU LỊCH SỬ GIAO DỊCH (GHOST CART TRAP)
    // =========================================================
    const invoiceSnapshot = {
      bookingId: booking.id,
      createdDate: new Date().toISOString(),
      roomSnapshot: structuredClone({
        id: selectedRoom.id,
        floor: selectedRoom.floor,
        type: selectedRoom.type,
        basePrice: selectedRoom.basePrice,
        isBooked: selectedRoom.isBooked
      }),
      customerSnapshot: structuredClone({
        id: customer.id,
        name: customer.name,
        phone: customer.phone
      }),
      totalAmount: selectedRoom.basePrice
    };

    bookingHistory.push(invoiceSnapshot);

    // TEST CASE CHỨNG MINH TASK 8
    console.log("--------------------------------------------------");
    console.log("📸 [TASK 8 TEST] Hóa đơn snapshot vừa lưu vào bookingHistory:");
    console.dir(bookingHistory[bookingHistory.length - 1]);

    const originalPrice = selectedRoom.basePrice;
    selectedRoom.basePrice = 99999999; 
    console.warn(`⚠️ [HỆ THỐNG] Cố tình tăng giá phòng ${selectedRoom.id} trên sơ đồ thành: 99.999.999 VNĐ`);

    const savedInvoice = bookingHistory[bookingHistory.length - 1];
    console.log(`✅ [KIỂM TRA] Giá phòng trong Hóa đơn cũ: ${savedInvoice.roomSnapshot.basePrice.toLocaleString('vi-VN')} VNĐ`);
    console.log(`🔥 Kết luận: Giá trong hóa đơn ${savedInvoice.roomSnapshot.basePrice !== selectedRoom.basePrice ? 'KHÔNG BỊ BẮN/BIẾN ĐỔI THEO (THÀNH CÔNG!)' : 'BỊ LỖI THAM CHIẾU!'}`);

    selectedRoom.basePrice = originalPrice;
    console.log("--------------------------------------------------");

    // 3. Cập nhật UI
    showMessage(`Đặt phòng ${selectedRoom.id} thành công cho khách ${name}!`, 'success');
    renderHotelMap(roomMatrix); 

    // Reset Form sau 1.5s
    setTimeout(() => {
      bookingForm.reset();
      bookingModal.classList.add('hidden');
      hideMessage();
    }, 1500);

  } catch (err) {
    showMessage(err.message, 'error');
  }
});

// Nút Hủy Form
btnCancelBooking.addEventListener('click', () => {
  bookingModal.classList.add('hidden');
  bookingForm.reset();
  hideMessage();
});

// Helper Functions hiển thị thông báo
function showMessage(msg, type) {
  formMessage.textContent = msg;
  formMessage.className = `alert-message ${type}`;
  formMessage.classList.remove('hidden');
}

function hideMessage() {
  formMessage.classList.add('hidden');
}

// ==========================================
// FEATURE 4: THUẬT TOÁN GỢI Ý PHÒNG LIỀN KỀ (TASK 9)
// ==========================================
function suggestAdjacentRooms(matrix, quantity) {
  const roomsPerFloor = matrix[0]?.length || 0;

  if (!quantity || quantity <= 0 || isNaN(quantity)) {
    throw new Error('Số lượng phòng cần tìm phải là một số nguyên dương!');
  }

  if (quantity > roomsPerFloor) {
    throw new Error(`Mỗi tầng chỉ có tối đa ${roomsPerFloor} phòng. Không thể tìm ${quantity} phòng liền kề!`);
  }

  for (let floorIndex = 0; floorIndex < matrix.length; floorIndex++) {
    const currentFloor = matrix[floorIndex];

    for (let i = 0; i <= currentFloor.length - quantity; i++) {
      const window = currentFloor.slice(i, i + quantity);
      const isAllAvailable = window.every(room => !room.isBooked);

      if (isAllAvailable) {
        return window;
      }
    }
  }

  return null;
}

// ==========================================
// BẮT SỰ KIỆN TÌM PHÒNG NHÓM (TASK 9)
// ==========================================
if (btnSuggestGroup) {
  btnSuggestGroup.addEventListener('click', () => {
    const quantity = parseInt(inputGroupQuantity.value, 10);

    try {
      const suggestedRooms = suggestAdjacentRooms(roomMatrix, quantity);

      if (!suggestedRooms) {
        alert(`Rất tiếc! Không tìm thấy ${quantity} phòng trống liền kề nào trên cùng một tầng.`);
        renderHotelMap(roomMatrix);
        return;
      }

      const highlightedIds = suggestedRooms.map(r => r.id);
      console.log(`🎯 [TASK 9] Gợi ý dãy phòng liền kề:`, highlightedIds);

      // Render lại và truyền mảng ID để tô màu vàng cam
      renderHotelMap(roomMatrix, highlightedIds);

    } catch (err) {
      alert(`⚠️ Lỗi: ${err.message}`);
    }
  });
}

if (btnResetHighlight) {
  btnResetHighlight.addEventListener('click', () => {
    if (inputGroupQuantity) inputGroupQuantity.value = '';
    renderHotelMap(roomMatrix);
  });
}

// ==========================================
// 4. KHỞI CHẠY LẦN ĐẦU (Luôn ở dòng cuối cùng)
// ==========================================
renderHotelMap(roomMatrix);