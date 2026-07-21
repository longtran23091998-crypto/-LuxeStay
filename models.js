/**
 * ==========================================
 * CLASS 1: Room (客室 - Kyakushitsu)
 * Vai trò: Quản lý thông tin và trạng thái phòng.
 * ==========================================
 */
export class Room {
  // Đóng gói an toàn bằng Private Fields (プライベートプロパティ)
  #basePrice;
  #isAvailable;

  constructor(id, type, floor, basePrice) {
    this.id = id;               // ID phòng (Ví dụ: "P101")
    this.type = type;           // Loại phòng (Ví dụ: "Standard", "VIP")
    this.floor = floor;         // Tầng mấy (Số nguyên)
    
    // Sử dụng setter để lọc và gán giá trị hợp lệ
    this.basePrice = basePrice; 
    this.#isAvailable = true;   // Mặc định phòng mới tạo luôn sẵn sàng đón khách
  }

  // Getter/Setter cho basePrice để lọc dữ liệu đầu vào
  get basePrice() {
    return this.#basePrice;
  }

  set basePrice(newPrice) {
    if (typeof newPrice !== 'number' || newPrice < 0) {
      throw new Error(`[Lỗi] Giá phòng không hợp lệ: ${newPrice}. Phải là số dương!`);
    }
    this.#basePrice = newPrice;
  }

  // Getter cho trạng thái phòng (Chỉ cho phép đọc từ bên ngoài)
  get isAvailable() {
    return this.#isAvailable;
  }

  // Phương thức đổi trạng thái phòng (Hành vi nghiệp vụ rõ ràng)
  book() {
    if (!this.#isAvailable) {
      return false; // Phòng đã bị đặt trước đó
    }
    this.#isAvailable = false;
    return true;
  }

  release() {
    this.#isAvailable = true;
  }
}

/**
 * ==========================================
 * CLASS 2: Customer (顧客 - Kokyaku)
 * Vai trò: Quản lý thông tin khách hàng và cây giới thiệu.
 * ==========================================
 */
export class Customer {
  constructor(id, name, phone, referredBy = null) {
    this.id = id;                                 // ID khách hàng (Ví dụ: "CUST-001")
    this.name = name;                             // Tên khách hàng
    this.phone = phone;                           // Số điện thoại
    this.referredBy = referredBy;                 // Instance của Customer giới thiệu (hoặc null)
    
    this.#validateCircularDependency();
  }

  // Kiểm tra lỗi Tham chiếu vòng quanh (Circular Dependency)
  #validateCircularDependency() {
    let current = this.referredBy;
    while (current !== null) {
      if (current.id === this.id) {
        throw new Error(`[Lỗi] Phát hiện tham chiếu vòng quanh! Khách hàng ${this.name} không thể được giới thiệu gián tiếp bởi chính mình.`);
      }
      current = current.referredBy; // Đi ngược lên cây giới thiệu
    }
  }
}

/**
 * ==========================================
 * CLASS 3: Booking (予約 - Yoyaku)
 * Vai trò: Lưu trữ thông tin một giao dịch đặt phòng cụ thể.
 * ==========================================
 */
export class Booking {
  constructor(id, customer, room, checkInDate, checkOutDate, finalPrice) {
    this.id = id;                     // ID đặt phòng (Ví dụ: "BK-89A1")
    this.customer = customer;         // Instance của Customer đặt phòng
    this.room = room;                 // Instance của Room được đặt
    this.checkInDate = new Date(checkInDate);
    this.checkOutDate = new Date(checkOutDate);
    this.finalPrice = finalPrice;     // Giá tiền cuối cùng sau khi áp dụng các khuyến mãi
    this.timestamp = new Date();      // Thời điểm thực hiện giao dịch
  }
}

/**
 * ==========================================
 * CLASS 4: BookingSystem (予約システム - Yoyaku Shisutemu)
 * Vai trò: Bộ não điều phối phòng, khách hàng và lịch sử đặt phòng.
 * ==========================================
 */
export class BookingSystem {
  // Lịch sử booking cần đóng gói bảo mật tuyệt đối
  #bookings = [];

  constructor() {
    this.rooms = [];                  // Danh sách phòng trong hệ thống (Mảng 1D tạm thời)
    this.customers = [];              // Danh sách khách hàng đã đăng ký
  }

  // Thêm phòng vào hệ thống
  addRoom(room) {
    if (!(room instanceof Room)) {
      throw new Error("Phòng thêm vào không hợp lệ!");
    }
    const isExist = this.rooms.some(r => r.id === room.id);
    if (isExist) {
      console.warn(`[Cảnh báo] Phòng có ID ${room.id} đã tồn tại trong hệ thống.`);
      return false;
    }
    this.rooms.push(room);
    return true;
  }

  // Đăng ký khách hàng mới
  registerCustomer(customer) {
    if (!(customer instanceof Customer)) {
      throw new Error("Thông tin khách hàng không hợp lệ!");
    }
    const isExist = this.customers.some(c => c.id === customer.id);
    if (isExist) {
      console.warn(`[Cảnh báo] Khách hàng có ID ${customer.id} đã tồn tại.`);
      return false;
    }
    this.customers.push(customer);
    return true;
  }

  // Lưu biên lai đặt phòng thành công
  addBooking(booking) {
    if (!(booking instanceof Booking)) {
      throw new Error("Dữ liệu Booking không hợp lệ!");
    }
    this.#bookings.push(booking);
  }

  // Getter để lấy danh sách bookings (Deep clone nhẹ bằng cách copy mảng để tránh sửa trực tiếp từ ngoài)
  get bookings() {
    return [...this.#bookings];
  }
}