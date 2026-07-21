/**
 * ==========================================
 * CLASS 1: Room (客室 - Kyakushitsu)
 * Vai trò: Quản lý thông tin và trạng thái phòng.
 * ==========================================
 */
export class Room {
  // Private fields bảo vệ tuyệt đối tính toàn vẹn dữ liệu
  #basePrice;
  #isBooked;

  constructor(id, type, floor, basePrice, isBooked = false) {
    this.id = id;               // ID phòng (VD: "P101")
    this.type = type;           // Loại phòng (VD: "VIP", "Standard")
    this.floor = floor;         // Tầng
    
    // Sử dụng setter để validate ngay từ khi khởi tạo
    this.basePrice = basePrice; 
    this.#isBooked = isBooked; 
  }

  // --- GETTER & SETTER ---

  get basePrice() {
    return this.#basePrice;
  }

  set basePrice(newPrice) {
    if (typeof newPrice !== 'number' || newPrice < 0) {
      throw new Error(`[Lỗi Validation] Giá phòng không được là số âm hoặc sai định dạng: ${newPrice}`);
    }
    this.#basePrice = newPrice;
  }

  get isBooked() {
    return this.#isBooked;
  }

  // --- ACTION METHODS (HÀNH VI NGHIỆP VỤ) ---

  book() {
    if (this.#isBooked) {
      console.warn(`[Cảnh báo] Phòng ${this.id} đã có khách đặt trước đó!`);
      throw new Error(`Phòng ${this.id} đã bị đặt, không thể thực hiện giao dịch mới.`);
    }
    this.#isBooked = true;
    return true;
  }

  cancel() {
    if (!this.#isBooked) {
      console.warn(`[Cảnh báo] Phòng ${this.id} đang trống, không thể hủy đặt!`);
      return false;
    }
    this.#isBooked = false;
    return true;
  }

  // --- JSON SERIALIZATION & RE-INSTANTIATION ---
  
  // Bắt buộc có toJSON() để giải phóng private field (#isBooked, #basePrice) ra chuỗi JSON
  toJSON() {
    return {
      id: this.id,
      type: this.type,
      floor: this.floor,
      basePrice: this.#basePrice,
      isBooked: this.#isBooked
    };
  }

  // Khôi phục lại Instance từ Plain Object
  static fromJSON(rawObj) {
    if (!rawObj) return null;
    return new Room(rawObj.id, rawObj.type, rawObj.floor, rawObj.basePrice, rawObj.isBooked);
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
    this.id = id;                 // ID khách hàng (Ví dụ: "CUST-001")
    this.name = name;             // Tên khách hàng
    this.phone = phone;           // Số điện thoại
    this.referredBy = referredBy; // Instance của Customer giới thiệu (hoặc null)
    
    this.#validateCircularDependency();
  }

  #validateCircularDependency() {
    let current = this.referredBy;
    while (current !== null) {
      if (current.id === this.id) {
        throw new Error(`[Lỗi] Phát hiện tham chiếu vòng quanh! Khách hàng ${this.name} không thể được giới thiệu gián tiếp bởi chính mình.`);
      }
      current = current.referredBy; 
    }
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      phone: this.phone,
      // Khi serialize Customer, chỉ lưu ID người giới thiệu để tránh vòng lặp vô tận
      referredById: this.referredBy ? this.referredBy.id : null 
    };
  }

  static fromJSON(rawObj, customerList = []) {
    if (!rawObj) return null;
    // Tìm lại Instance của người giới thiệu dựa trên referredById
    const parent = customerList.find(c => c.id === rawObj.referredById) || null;
    return new Customer(rawObj.id, rawObj.name, rawObj.phone, parent);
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
    this.id = id; 
    this.customer = customer; 
    this.room = room; 
    this.checkInDate = new Date(checkInDate);
    this.checkOutDate = new Date(checkOutDate);
    this.finalPrice = finalPrice; 
    this.timestamp = new Date(); 
  }

  toJSON() {
    return {
      id: this.id,
      customerId: this.customer ? this.customer.id : null,
      roomId: this.room ? this.room.id : null,
      checkInDate: this.checkInDate.toISOString(),
      checkOutDate: this.checkOutDate.toISOString(),
      finalPrice: this.finalPrice,
      timestamp: this.timestamp.toISOString()
    };
  }

  static fromJSON(rawObj, customerList = [], roomMatrix = []) {
    if (!rawObj) return null;
    
    // Restore lại Instance Customer
    const customer = customerList.find(c => c.id === rawObj.customerId) || null;
    
    // Restore lại Instance Room từ Ma trận phòng 2D
    let room = null;
    for (const floor of roomMatrix) {
      const found = floor.find(r => r.id === rawObj.roomId);
      if (found) {
        room = found;
        break;
      }
    }

    const booking = new Booking(
      rawObj.id, 
      customer, 
      room, 
      rawObj.checkInDate, 
      rawObj.checkOutDate, 
      rawObj.finalPrice
    );
    booking.timestamp = new Date(rawObj.timestamp);
    return booking;
  }
}

/**
 * ==========================================
 * CLASS 4: BookingSystem (予約システム - Yoyaku Shisutemu)
 * Vai trò: Bộ nào điều phối phòng, khách hàng và lịch sử đặt phòng.
 * ==========================================
 */
export class BookingSystem {
  #bookings = [];

  constructor() {
    this.rooms = []; 
    this.customers = []; 
  }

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

  addBooking(booking) {
    if (!(booking instanceof Booking)) {
      throw new Error("Dữ liệu Booking không hợp lệ!");
    }
    this.#bookings.push(booking);
  }

  get bookings() {
    return [...this.#bookings];
  }

  // Phục hồi lại mảng private #bookings khi loadData
  restoreBookings(restoredBookings) {
    this.#bookings = restoredBookings;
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

      const roomInstance = new Room(roomId, roomType, f, basePrice);
      floorArray.push(roomInstance);
    }
    matrix.push(floorArray);
  }

  return matrix;
}