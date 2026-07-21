// ==========================================
// 1. IMPORT MODULES (Chỉ import 1 lần duy nhất ở đầu file)
// ==========================================
import { BookingSystem, Customer, Booking, Room, generateRoomMatrix } from './models.js';

// ==========================================
// 2. CONSTANTS & LOCALSTORAGE KEYS
// ==========================================
const STORAGE_KEYS = {
  ROOM_MATRIX: 'HOTEL_ROOM_MATRIX',
  BOOKING_HISTORY: 'HOTEL_BOOKING_HISTORY',
  CUSTOMERS_DATA: 'HOTEL_CUSTOMERS_DATA'
};

// Biến lưu trữ Chart Instance toàn cục để quản lý Lifecycle (Tránh lỗi Canvas already in use)
let revenueChartInstance = null;

// ==========================================
// 3. KHỞI TẠO STATE HỆ THỐNG (Chuyển sang let để có thể Re-instantiate khi F5)
// ==========================================
let bookingHistory = [];
let roomMatrix = [];
let customersData = [
  { id: 'CUST-001', name: 'Nguyễn Văn A', phone: '0901234567', referredBy: null },
  { id: 'CUST-002', name: 'Trần Thị B', phone: '0902222222', referredBy: 'CUST-001' },
  { id: 'CUST-003', name: 'Lê Văn C', phone: '0903333333', referredBy: 'CUST-002' },
  { id: 'CUST-004', name: 'Phạm Văn D', phone: '0904444444', referredBy: 'CUST-003' },
];

const system = new BookingSystem();
let selectedRoom = null; // Biến tạm lưu phòng đang được chọn đặt

// ==========================================
// 4. STORAGE PERSISTENCE (LƯU & KHÔI PHỤC DỮ LIỆU)
// ==========================================

/**
 * Hàm saveData(): Lưu toàn bộ state hiện tại xuống localStorage dưới dạng JSON string
 */
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEYS.ROOM_MATRIX, JSON.stringify(roomMatrix));
    localStorage.setItem(STORAGE_KEYS.BOOKING_HISTORY, JSON.stringify(bookingHistory));
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS_DATA, JSON.stringify(customersData));
    console.log("💾 [STORAGE] Đã lưu dữ liệu thành công xuống localStorage!");
  } catch (error) {
    console.error("❌ [STORAGE] Lỗi khi lưu dữ liệu xuống localStorage:", error);
  }
}

/**
 * Hàm loadData(): Đọc JSON từ localStorage & Re-instantiate lại Instance
 * @returns {boolean} True nếu khôi phục thành công, False nếu không có data cũ
 */
function loadData() {
  const rawMatrixJSON = localStorage.getItem(STORAGE_KEYS.ROOM_MATRIX);
  const rawHistoryJSON = localStorage.getItem(STORAGE_KEYS.BOOKING_HISTORY);
  const rawCustomersJSON = localStorage.getItem(STORAGE_KEYS.CUSTOMERS_DATA);

  if (!rawMatrixJSON) {
    return false; // Chưa từng có dữ liệu lưu trữ
  }

  try {
    // 1. Khôi phục Khách hàng
    if (rawCustomersJSON) {
      customersData = JSON.parse(rawCustomersJSON);
    }

    // 2. RE-INSTANTIATION MA TRẬN PHÒNG 2D (Chuyển Plain Object -> Instance của Room)
    const rawMatrix = JSON.parse(rawMatrixJSON);
    roomMatrix = rawMatrix.map(floor => {
      return floor.map(rawRoom => Room.fromJSON(rawRoom));
    });

    // 3. RE-INSTANTIATION LỊCH SỬ GIAO DỊCH (BOOKING HISTORY)
    if (rawHistoryJSON) {
      bookingHistory = JSON.parse(rawHistoryJSON);
    }

    console.log("🔄 [STORAGE] Đã khôi phục thành công các Instance từ localStorage!");
    return true;
  } catch (error) {
    console.error("❌ [STORAGE] Lỗi khi khôi phục dữ liệu từ localStorage:", error);
    return false;
  }
}

// ==========================================
// 5. LẤY CÁC PHẦN TỬ DOM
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

// Elements cho Task 11 (Dropdown Sắp xếp Doanh thu)
const selectSortRevenue = document.getElementById('select-sort-revenue');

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
  
  // Đảm bảo cập nhật Dashboard mỗi khi chuyển sang Admin View
  const currentSortOrder = selectSortRevenue ? selectSortRevenue.value : 'default';
  updateAdminDashboard(currentSortOrder);
});

// ==========================================
// FEATURE 2: RENDER MAP & CLICK CHỌN PHÒNG (BỔ SUNG HIGHLIGHT TASK 9)
// ==========================================
function renderHotelMap(matrix, highlightedRoomIds = []) {
  const container = document.getElementById('room-matrix-grid');
  if (!container) return;

  const htmlContent = matrix.map(floor => {
    return floor.map(room => {
      // Kiểm tra xem phòng có nằm trong danh sách gợi ý highlight không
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
// TASK 12: ĐỆ QUY TÍNH ĐIỂM THƯỞNG REFERRAL (RECURSION)
// ==========================================

function calculateReferralPoints(customerId, allCustomers) {
  const customer = allCustomers.find(c => c.id === customerId);

  // BASE CASE: Không tìm thấy khách hoặc không có người giới thiệu -> Trả về 0 điểm
  if (!customer || !customer.referredBy) {
    return 0;
  }

  // RECURSIVE STEP: 10 điểm + điểm đệ quy của người giới thiệu
  return 10 + calculateReferralPoints(customer.referredBy, allCustomers);
}

// Render Bảng Khách Hàng lên Admin Dashboard (Task 12)
function renderCustomerAdminTable() {
  const tbody = document.querySelector('#admin-customer-table tbody');
  if (!tbody) return;

  tbody.innerHTML = customersData.map(cust => {
    const points = calculateReferralPoints(cust.id, customersData);

    return `
      <tr>
        <td><strong>${cust.id}</strong></td>
        <td>${cust.name}</td>
        <td>${cust.phone}</td>
        <td>${cust.referredBy ? `<span class="badge warning">${cust.referredBy}</span>` : '<em>Không có</em>'}</td>
        <td><strong style="color: #2563eb; font-size: 1.05rem;">${points} pts</strong></td>
      </tr>
    `;
  }).join('');
}

// Tích hợp kiểm tra Referral real-time khi khách gõ Số Điện Thoại trên Form
if (inputPhone) {
  inputPhone.addEventListener('input', (e) => {
    const phoneVal = e.target.value.trim();
    const customer = customersData.find(c => c.phone === phoneVal);

    if (customer) {
      const points = calculateReferralPoints(customer.id, customersData);
      
      if (inputName && !inputName.value) {
        inputName.value = customer.name;
      }

      if (points >= 20) {
        showMessage(`🎉 Khách hàng ${customer.name} (${points} pts): Bạn được giảm 5% nhờ điểm thưởng referral!`, 'discount-badge');
        return;
      }
    }

    hideMessage();
  });
}

// ==========================================
// FEATURE 3: FORM VALIDATION & SUBMIT BOOKING (LƯU DỮ LIỆU TỰ ĐỘNG)
// ==========================================
bookingForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = inputName.value.trim();
  const phone = inputPhone.value.trim();

  if (!name || !phone) {
    showMessage('Vui lòng nhập đầy đủ Tên và Số điện thoại khách hàng!', 'error');
    return;
  }

  if (!/^[0-9]{10,11}$/.test(phone)) {
    showMessage('Số điện thoại không hợp lệ (Phải từ 10 - 11 chữ số)!', 'error');
    return;
  }

  try {
    let finalPrice = selectedRoom.basePrice;
    const existingCustomer = customersData.find(c => c.phone === phone);
    
    if (existingCustomer) {
      const points = calculateReferralPoints(existingCustomer.id, customersData);
      if (points >= 20) {
        finalPrice = finalPrice * 0.95; // Giảm 5%
      }
    }

    // 1. Thực thi khóa phòng gốc trên ma trận (Gọi phương thức của Instance)
    selectedRoom.book();

    // 2. Tạo Instance Customer & Booking cho hệ thống
    const customer = existingCustomer 
      ? new Customer(existingCustomer.id, existingCustomer.name, existingCustomer.phone)
      : new Customer(`CUST-${Date.now().toString().slice(-4)}`, name, phone);

    // Nếu là khách mới -> Đưa vào danh sách quản lý khách hàng
    if (!existingCustomer) {
      customersData.push({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        referredBy: null
      });
    }

    const booking = new Booking(
      `BK-${Date.now().toString().slice(-4)}`,
      customer,
      selectedRoom,
      new Date(),
      new Date(Date.now() + 86400000), 
      finalPrice
    );

    system.addBooking(booking);

    // 3. Snapshot Lịch sử Giao dịch
    const invoiceSnapshot = {
      bookingId: booking.id,
      createdDate: new Date().toISOString(),
      roomSnapshot: {
        id: selectedRoom.id,
        floor: selectedRoom.floor,
        type: selectedRoom.type,
        basePrice: selectedRoom.basePrice,
        isBooked: selectedRoom.isBooked
      },
      customerSnapshot: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone
      },
      totalAmount: finalPrice
    };

    bookingHistory.push(invoiceSnapshot);

    // 🌟 QUAN TRỌNG: LƯU TRẠNG THÁI MỚI VÀO LOCALSTORAGE
    saveData();

    // 4. Cập nhật UI
    showMessage(`Đặt phòng ${selectedRoom.id} thành công cho khách ${name}! Total: ${finalPrice.toLocaleString('vi-VN')} VNĐ`, 'success');
    renderHotelMap(roomMatrix); 
    
    const currentSortOrder = selectSortRevenue ? selectSortRevenue.value : 'default';
    updateAdminDashboard(currentSortOrder);

    // Reset Form
    setTimeout(() => {
      bookingForm.reset();
      bookingModal.classList.add('hidden');
      hideMessage();
    }, 1500);

  } catch (err) {
    showMessage(err.message, 'error');
  }
});

btnCancelBooking.addEventListener('click', () => {
  bookingModal.classList.add('hidden');
  bookingForm.reset();
  hideMessage();
});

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
// FEATURE 5: MODERN ARRAYS METHODS, TASK 14 & ADMIN DASHBOARD
// ==========================================

function getVipInvoices(history) {
  return history.filter(invoice => invoice.totalAmount > 2000000);
}

function calculateTotalRevenue(history) {
  return history.reduce((total, invoice) => total + invoice.totalAmount, 0);
}

function getCustomerNameList(history) {
  return history.map(invoice => invoice.customerSnapshot.name);
}

function getSortedInvoicesByRevenue(history, order = 'default') {
  if (order === 'default') {
    return history;
  }

  return history.toSorted((a, b) => {
    if (order === 'desc') {
      return b.totalAmount - a.totalAmount;
    } else {
      return a.totalAmount - b.totalAmount;
    }
  });
}

/**
 * Task ADM-01: Gom nhóm & tính tổng doanh thu theo từng loại phòng bằng reduce()
 * @param {Array} history - Mảng bookingHistory
 * @returns {Object} - Object chứa doanh thu từng loại { Standard, VIP, President }
 */
function calculateRevenueByRoomType(history) {
  const defaultRevenue = { Standard: 0, VIP: 0, President: 0 };

  return history.reduce((acc, invoice) => {
    const roomType = invoice.roomSnapshot?.type;
    if (roomType && acc.hasOwnProperty(roomType)) {
      acc[roomType] += invoice.totalAmount;
    }
    return acc;
  }, defaultRevenue);
}

/**
 * Task 14: Vẽ & Cập nhật Biểu đồ Doanh thu dạng Cột bằng Chart.js
 */
function renderRevenueChart(history) {
  const chartCanvas = document.getElementById('revenueChartCanvas');
  if (!chartCanvas) return;

  const revenueData = calculateRevenueByRoomType(history);
  const labels = Object.keys(revenueData);       // ['Standard', 'VIP', 'President']
  const dataValues = Object.values(revenueData);  // Giá trị doanh thu tương ứng

  // 1. TÁI SỬ DỤNG INSTANCE (Cập nhật dữ liệu cũ để tránh lỗi Canvas already in use)
  if (revenueChartInstance) {
    revenueChartInstance.data.labels = labels;
    revenueChartInstance.data.datasets[0].data = dataValues;
    revenueChartInstance.update();
    return;
  }

  // 2. KHỞI TẠO CHART MỚI
  const ctx = chartCanvas.getContext('2d');
  revenueChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Doanh thu (VNĐ)',
        data: dataValues,
        backgroundColor: [
          'rgba(54, 162, 235, 0.7)', // Standard - Xanh dương
          'rgba(255, 206, 86, 0.7)',  // VIP - Vàng
          'rgba(255, 99, 132, 0.7)'   // President - Đỏ
        ],
        borderColor: [
          'rgba(54, 162, 235, 1)',
          'rgba(255, 206, 86, 1)',
          'rgba(255, 99, 132, 1)'
        ],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function(value) {
              return value.toLocaleString('vi-VN') + ' VNĐ';
            }
          }
        }
      },
      plugins: {
        legend: {
          display: true,
          position: 'top'
        },
        title: {
          display: true,
          text: 'THỐNG KÊ DOANH THU THEO LOẠI PHÒNG'
        }
      }
    }
  });
}

function updateAdminDashboard(sortOrder = 'default') {
  const totalRooms = roomMatrix.flat().length;
  const occupiedRoomsCount = roomMatrix.flat().filter(room => room.isBooked).length;
  const totalRevenue = calculateTotalRevenue(bookingHistory);

  const statCards = document.querySelectorAll('#admin-view .stat-card .stat-number');
  if (statCards.length >= 3) {
    statCards[0].textContent = totalRooms;
    statCards[1].textContent = occupiedRoomsCount;
    statCards[2].textContent = `${totalRevenue.toLocaleString('vi-VN')} VNĐ`;
  }

  const displayedHistory = getSortedInvoicesByRevenue(bookingHistory, sortOrder);

  const tableBody = document.querySelector('#admin-view table.data-table tbody');
  if (tableBody) {
    if (displayedHistory.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;">Chưa có giao dịch nào</td></tr>`;
    } else {
      tableBody.innerHTML = displayedHistory.map(invoice => `
        <tr>
          <td>#${invoice.bookingId}</td>
          <td>${invoice.customerSnapshot.name}</td>
          <td>${invoice.customerSnapshot.phone}</td>
          <td>${invoice.roomSnapshot.id}</td>
          <td>${new Date(invoice.createdDate).toLocaleDateString('vi-VN')}</td>
          <td><strong>${invoice.totalAmount.toLocaleString('vi-VN')} VNĐ</strong></td>
          <td><span class="badge success">Thành công</span></td>
        </tr>
      `).join('');
    }
  }

  renderCustomerAdminTable();

  // 🌟 Render & Cập nhật Biểu đồ Chart.js tự động
  renderRevenueChart(bookingHistory);
}

if (selectSortRevenue) {
  selectSortRevenue.addEventListener('change', (e) => {
    const selectedOrder = e.target.value;
    updateAdminDashboard(selectedOrder);
  });
}

// ==========================================
// 6. KHỞI CHẠY LẦN ĐẦU & NỐI STATE TỪ STORAGE
// ==========================================

// Kiểm tra xem có dữ liệu trong localStorage không. 
// Nếu không có (loadData trả về false) mới khởi tạo ma trận phòng mặc định.
const isRestored = loadData();
if (!isRestored) {
  console.log("🆕 Không tìm thấy dữ liệu lưu trữ cũ. Khởi tạo ma trận phòng mặc định.");
  roomMatrix = generateRoomMatrix(3, 5);
}

// Render giao diện lần đầu tiên
renderHotelMap(roomMatrix);
updateAdminDashboard();