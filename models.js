/**
 * ==========================================
 * CLASS 1: Room (客室 - Kyakushitsu)
 * Vai trò: Quản lý thông tin và trạng thái phòng.
 * ==========================================
 */
/**
 * ==========================================
 * CLASS: Room (客室 - Kyakushitsu)
 * ==========================================
 */
export class Room {
  // Private fields bảo vệ tuyệt đối tính toàn vẹn dữ liệu
  #basePrice;
  #isBooked;

  constructor(id, type, floor, basePrice) {
    this.id = id;               // ID phòng (VD: "P101")
    this.type = type;           // Loại phòng (VD: "VIP", "Standard")
    this.floor = floor;         // Tầng
    
    // Sử dụng setter để validate ngay từ khi khởi tạo
    this.basePrice = basePrice; 
    
    // Mặc định phòng mới tạo chưa có ai đặt (isBooked = false)
    this.#isBooked = false;     
  }

  // --- GETTER & SETTER ---

  // Getter để đọc giá phòng (không cho sửa trực tiếp)
  get basePrice() {
    return this.#basePrice;
  }

  // Setter cho basePrice: BẮT BUỘC KHÔNG NHẬN GIÁ TRỊ ÂM
  set basePrice(newPrice) {
    if (typeof newPrice !== 'number' || newPrice < 0) {
      throw new Error(`[Lỗi Validation] Giá phòng không được là số âm hoặc sai định dạng: ${newPrice}`);
    }
    this.#basePrice = newPrice;
  }

  // Getter kiểm tra trạng thái phòng
  get isBooked() {
    return this.#isBooked;
  }

  // --- ACTION METHODS (HÀNH VI NGHIỆP VỤ) ---

  /**
   * Phương thức đặt phòng
   * @returns {boolean} true nếu đặt thành công, ném lỗi nếu phòng đã bị đặt
   */
  book() {
    // Nếu phòng ĐÃ BỊ ĐẶT rồi -> Ném lỗi & Trả về false
    if (this.#isBooked) {
      console.warn(`[Cảnh báo] Phòng ${this.id} đã có khách đặt trước đó!`);
      throw new Error(`Phòng ${this.id} đã bị đặt, không thể thực hiện giao dịch mới.`);
    }

    // Nếu phòng trống -> Khóa phòng lại
    this.#isBooked = true;
    return true;
  }

  /**
   * Phương thức hủy đặt phòng / Trả phòng
   * @returns {boolean}
   */
  cancel() {
    if (!this.#isBooked) {
      console.warn(`[Cảnh báo] Phòng ${this.id} đang trống, không thể hủy đặt!`);
      return false;
    }

    this.#isBooked = false;
    return true;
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
/**
 * ==========================================
 * HELPER FUNCTION: Sinh Ma trận Phòng 2D
 * ==========================================
 */
export function generateRoomMatrix(totalFloors = 3, roomsPerFloor = 5) {
  const matrix = [];

  for (let f = 1; f <= totalFloors; f++) {
    const floorArray = [];
    for (let r = 1; r <= roomsPerFloor; r++) {
      const roomId = `P${f * 100 + r}`;
      const roomType = f >= 3 ? "VIP" : "Standard";
      const basePrice = f >= 3 ? 1500000 : 800000;

      // Khởi tạo Instance mới
      const roomInstance = new Room(roomId, roomType, f, basePrice);
      floorArray.push(roomInstance);
    }
    matrix.push(floorArray);
  }

  return matrix;
}