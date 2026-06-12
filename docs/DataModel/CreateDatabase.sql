-- ======================================================
-- 1. ROLES (نقش‌های کاربری)
-- ======================================================
CREATE TABLE roles (
    role_id INT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(30) NOT NULL UNIQUE COMMENT 'ADMIN, MANAGER, OPERATOR, CUSTOMER',
    description VARCHAR(255) COMMENT 'توضیحات نقش و دسترسی‌ها',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ======================================================
-- 2. USERS (کاربران اصلی)
-- ======================================================
CREATE TABLE users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone_number VARCHAR(15) NOT NULL,
    role_id INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (role_id) REFERENCES roles(role_id) ON DELETE RESTRICT
);

-- ======================================================
-- 3. VEHICLES (خودروهای مشتریان - هر مشتری چند خودرو)
-- ======================================================
CREATE TABLE vehicles (
    vehicle_id INT PRIMARY KEY AUTO_INCREMENT,
    customer_id INT NOT NULL,
    plate_number VARCHAR(20) NOT NULL COMMENT 'شماره پلاک خودرو',
    vehicle_type VARCHAR(20) DEFAULT 'CAR' COMMENT 'CAR, MOTORCYCLE, TRUCK',
    color VARCHAR(30),
    brand VARCHAR(50),
    is_default BOOLEAN DEFAULT FALSE COMMENT 'خودرو پیش‌فرض برای رزرو',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY unique_plate (plate_number)
);

-- ======================================================
-- 4. CUSTOMER_PROFILE (پروفایل اختصاصی مشتریان)
-- ======================================================
CREATE TABLE customer_profile (
    user_id INT PRIMARY KEY,
    wallet_balance DECIMAL(15,2) DEFAULT 0.00 COMMENT 'موجودی کیف پول',
    loyalty_points INT DEFAULT 0 COMMENT 'امتیاز وفاداری',
    tier VARCHAR(20) DEFAULT 'BRONZE' COMMENT 'BRONZE, SILVER, GOLD, PLATINUM',
    preferred_vehicle_id INT COMMENT 'خودرو پیش‌فرض مشتری',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (preferred_vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE SET NULL
);

-- ======================================================
-- 5. MANAGER_PROFILE (پروفایل اختصاصی مدیران)
-- ======================================================
CREATE TABLE manager_profile (
    user_id INT PRIMARY KEY,
    bonus_points INT DEFAULT 0 COMMENT 'امتیازات عملکرد',
    department VARCHAR(100) COMMENT 'بخش مدیریتی',
    hire_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ======================================================
-- 6. OPERATOR_PROFILE (پروفایل اختصاصی اپراتورها)
-- ======================================================
CREATE TABLE operator_profile (
    user_id INT PRIMARY KEY,
    salary DECIMAL(12,2) COMMENT 'حقوق پایه',
    shift_work VARCHAR(20) COMMENT 'MORNING, EVENING, NIGHT',
    hire_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- ======================================================
-- 7. PARKINGS (پارکینگ‌ها)
-- ======================================================
CREATE TABLE parkings (
    parking_id INT PRIMARY KEY AUTO_INCREMENT,
    parking_name VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    total_capacity INT NOT NULL COMMENT 'ظرفیت کل',
    manager_id INT COMMENT 'مدیر مسئول پارکینگ',
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    is_open BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (manager_id) REFERENCES users(user_id) ON DELETE SET NULL
);

-- ======================================================
-- 8. MANAGED_PARKING (ارتباط مدیران با پارکینگ‌ها - چند به چند)
-- ======================================================
CREATE TABLE managed_parking (
    managed_parking_id INT PRIMARY KEY AUTO_INCREMENT,
    manager_id INT NOT NULL,
    parking_id INT NOT NULL,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (manager_id) REFERENCES manager_profile(user_id) ON DELETE CASCADE,
    FOREIGN KEY (parking_id) REFERENCES parkings(parking_id) ON DELETE CASCADE,
    UNIQUE KEY unique_manager_parking (manager_id, parking_id)
);

-- ======================================================
-- 9. SLOTS (جایگاه‌های پارک)
-- ======================================================
CREATE TABLE slots (
    slot_id INT PRIMARY KEY AUTO_INCREMENT,
    parking_id INT NOT NULL,
    slot_number VARCHAR(20) NOT NULL COMMENT 'شماره جای پارک مثل A12',
    zone_name VARCHAR(50) COMMENT 'طبقه یا زون مثل طبقه -۱',
    status VARCHAR(20) DEFAULT 'AVAILABLE' COMMENT 'AVAILABLE, OCCUPIED, RESERVED, MAINTENANCE',
    slot_type VARCHAR(20) DEFAULT 'STANDARD' COMMENT 'STANDARD, HANDICAP, EV_CHARGING, VIP',
    width DECIMAL(5,2) COMMENT 'عرض جای پارک به متر',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (parking_id) REFERENCES parkings(parking_id) ON DELETE CASCADE,
    UNIQUE KEY unique_parking_slot (parking_id, slot_number)
);

-- ======================================================
-- 10. SENSORS (سنسورهای هوشمند)
-- ======================================================
CREATE TABLE sensors (
    sensor_id INT PRIMARY KEY AUTO_INCREMENT,
    slot_id INT NOT NULL UNIQUE COMMENT 'هر جای پارک حداکثر یک سنسور',
    sensor_type VARCHAR(30) DEFAULT 'ULTRASONIC' COMMENT 'ULTRASONIC, CAMERA, INFRARED',
    is_online BOOLEAN DEFAULT TRUE,
    battery_level INT DEFAULT 100 COMMENT 'درصد باتری',
    last_maintenance DATE,
    last_reading TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (slot_id) REFERENCES slots(slot_id) ON DELETE CASCADE
);

-- ======================================================
-- 11. PRICING_RULES (قوانین قیمت‌گذاری)
-- ======================================================
CREATE TABLE pricing_rules (
    rule_id INT PRIMARY KEY AUTO_INCREMENT,
    parking_id INT NOT NULL,
    day_of_week INT COMMENT '0=شنبه تا 6=جمعه، NULL برای همه روزها',
    hour_start TIME NOT NULL,
    hour_end TIME NOT NULL,
    price_per_hour DECIMAL(10,2) NOT NULL,
    peak_factor DECIMAL(3,2) DEFAULT 1.00 COMMENT 'ضریب ساعات اوج',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (parking_id) REFERENCES parkings(parking_id) ON DELETE CASCADE,
    CHECK (hour_start < hour_end)
);

-- ======================================================
-- 12. RESERVATIONS (رزروهای مشتریان)
-- ======================================================
CREATE TABLE reservations (
    reservation_id INT PRIMARY KEY AUTO_INCREMENT,
    customer_id INT NOT NULL,
    vehicle_id INT NOT NULL COMMENT 'خودرویی که رزرو شده',
    slot_id INT NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' COMMENT 'PENDING, CONFIRMED, ACTIVE, COMPLETED, CANCELLED, EXPIRED',
    total_price DECIMAL(10,2) DEFAULT 0.00,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    final_price DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE RESTRICT,
    FOREIGN KEY (slot_id) REFERENCES slots(slot_id) ON DELETE RESTRICT,
    INDEX idx_reservation_time (start_time, end_time),
    INDEX idx_customer_status (customer_id, status),
    CHECK (end_time > start_time)
);

-- ======================================================
-- 13. GATE_TRAFFIC (ترددهای واقعی از گیت)
-- ======================================================
CREATE TABLE gate_traffic (
    traffic_id INT PRIMARY KEY AUTO_INCREMENT,
    slot_id INT NOT NULL,
    reservation_id INT NULL COMMENT 'اگر با رزرو وارد شده باشد',
    operator_id INT NULL COMMENT 'اگر اپراتور ورود را ثبت کرده باشد',
    plate_number VARCHAR(20) NOT NULL COMMENT 'پلاک خوانده شده توسط دوربین یا وارد شده توسط اپراتور',
    arrival_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    departure_time DATETIME NULL,
    is_auto_detected BOOLEAN DEFAULT TRUE COMMENT 'تشخیص خودکار توسط دوربین یا دستی',
    status VARCHAR(20) DEFAULT 'PARKED' COMMENT 'PARKED, LEFT, OVERSTAY',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (slot_id) REFERENCES slots(slot_id) ON DELETE RESTRICT,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE SET NULL,
    FOREIGN KEY (operator_id) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_arrival_time (arrival_time),
    INDEX idx_plate (plate_number),
    CHECK (departure_time IS NULL OR departure_time > arrival_time)
);

-- ======================================================
-- 14. PAYMENTS (تراکنش‌های مالی)
-- ======================================================
CREATE TABLE payments (
    payment_id INT PRIMARY KEY AUTO_INCREMENT,
    traffic_id INT NOT NULL UNIQUE COMMENT 'هر تردد یک پرداخت دارد',
    customer_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    discount_amount DECIMAL(12,2) DEFAULT 0.00,
    penalty_amount DECIMAL(12,2) DEFAULT 0.00,
    final_amount DECIMAL(12,2) NOT NULL,
    payment_method VARCHAR(30) NOT NULL COMMENT 'ONLINE, WALLET, CASH, CARD',
    payment_status VARCHAR(20) DEFAULT 'PENDING' COMMENT 'PENDING, PAID, FAILED, REFUNDED',
    transaction_id VARCHAR(100) COMMENT 'شناسه تراکنش درگاه پرداخت',
    paid_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (traffic_id) REFERENCES gate_traffic(traffic_id) ON DELETE RESTRICT,
    FOREIGN KEY (customer_id) REFERENCES users(user_id) ON DELETE RESTRICT,
    INDEX idx_customer_payments (customer_id),
    INDEX idx_payment_status (payment_status)
);

-- ======================================================
-- 15. NOTIFICATIONS (قالب‌های نوتیفیکیشن)
-- ======================================================
CREATE TABLE notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(30) COMMENT 'REMINDER, ALERT, PROMOTION, BILLING',
    icon_url VARCHAR(255),
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ======================================================
-- 16. USER_NOTIFICATION (نوتیفیکیشن‌های ارسال شده به کاربران)
-- ======================================================
CREATE TABLE user_notification (
    user_notification_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    notification_id INT NOT NULL,
    reservation_id INT NULL COMMENT 'اگر مرتبط با رزرو خاصی باشد',
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP NULL,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (notification_id) REFERENCES notifications(notification_id) ON DELETE CASCADE,
    FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id) ON DELETE SET NULL,
    INDEX idx_user_read (user_id, is_read)
);