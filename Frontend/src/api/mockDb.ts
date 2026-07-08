// @ts-nocheck
import { User, Vehicle, ParkingLot, Reservation, Operator, LogRecord, SupportTicket, DashboardStats } from '../types';

// Helper to load/save JSON from localStorage
const load = <T>(key: string, defaultValue: T): T => {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  }
  try {
    return JSON.parse(data) as T;
  } catch {
    return defaultValue;
  }
};

const save = <T>(key: string, data: T): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Initial Mock Data
const INITIAL_USER: User = {
  id: 'u1',
  name: 'امیرحسین رضایی',
  username: 'amir',
  phone: '09123456789',
  email: 'amir@example.com',
  role: 'user',
  avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
};

const INITIAL_ADMIN: User = {
  id: 'a1',
  name: 'مدیر کل سامانه (احمدی)',
  username: 'admin',
  phone: '09129876543',
  email: 'admin@parkyar.ir',
  role: 'admin',
  avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&h=150&q=80'
};

const INITIAL_OPERATOR_USER: User = {
  id: 'o1',
  name: 'علیرضا حسینی',
  username: 'operator',
  phone: '09121112233',
  email: 'operator1@parkyar.ir',
  role: 'operator',
  avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&h=150&q=80'
};

const INITIAL_VEHICLES: Vehicle[] = [
  { id: 'v1', name: 'پژو ۲۰۷', plate: 'ایران ۶۸ - ۷۴۵ ب ۱۲', owner: 'امیرحسین رضایی', debt: 15000, status: 'approved' },
  { id: 'v2', name: 'دنا پلاس', plate: 'ایران ۹۹ - ۵۱۲ ج ۴۵', owner: 'امیرحسین رضایی', debt: 0, status: 'approved' },
  { id: 'v3', name: 'پراید ۱۱۱', plate: 'ایران ۲۲ - ۳۸۹ د ۸۷', owner: 'مینا رضایی', debt: 45000, status: 'pending' }
];

const INITIAL_PARKING_LOTS: ParkingLot[] = [
  {
    id: 'p1',
    name: 'پارکینگ طبقاتی میلاد',
    capacity: 250,
    occupied: 182,
    floors: 5,
    status: 'active',
    pricing: 8000, // per hour
    address: 'تهران، خیابان ولیعصر، بالاتر از میدان ونک، کوچه بابک',
    phone: '۰۲۱-۸۸۷۷۶۶۵۵',
    operators: ['علیرضا حسینی', 'محمد کریمی'],
    coords: [35.7725, 51.4116],
    image: 'https://images.unsplash.com/photo-1506521788723-8681148d29bf?auto=format&fit=crop&w=600&h=400&q=80'
  },
  {
    id: 'p2',
    name: 'پارکینگ بزرگ آزادی',
    capacity: 500,
    occupied: 310,
    floors: 1,
    status: 'active',
    pricing: 5000,
    address: 'تهران، میدان آزادی، ضلع شمال غربی، محوطه پارک‌سوار',
    phone: '۰۲۱-۶۶۰۵۰۴۰۳',
    operators: ['رضا محمدی'],
    coords: [35.6997, 51.3380],
    image: 'https://images.unsplash.com/photo-1573348722427-f1d6819fdf98?auto=format&fit=crop&w=600&h=400&q=80'
  },
  {
    id: 'p3',
    name: 'پارکینگ پاساژ علاءالدین',
    capacity: 120,
    occupied: 115,
    floors: 3,
    status: 'active',
    pricing: 12000,
    address: 'تهران، خیابان جمهوری، تقاطع حافظ، جنب مجتمع علاءالدین',
    phone: '۰۲۱-۶۶۷۸۹۰۱۲',
    operators: ['سعید صادقی'],
    coords: [35.6924, 51.4093],
    image: 'https://images.unsplash.com/photo-1526626605944-1a65be33616b?auto=format&fit=crop&w=600&h=400&q=80'
  },
  {
    id: 'p4',
    name: 'پارکینگ اندیشه',
    capacity: 180,
    occupied: 45,
    floors: 2,
    status: 'active',
    pricing: 6000,
    address: 'تهران، خیابان شریعتی، نرسیده به پل سیدخندان، پارک اندیشه',
    phone: '۰۲۱-۸۸۵۰۴۰۳۰',
    operators: ['امیر رضایی'],
    coords: [35.7412, 51.4452],
    image: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=600&h=400&q=80'
  },
  {
    id: 'p5',
    name: 'پارکینگ بزرگ پارک ملت',
    capacity: 400,
    occupied: 400, // full
    floors: 1,
    status: 'active',
    pricing: 7000,
    address: 'تهران، خیابان ولیعصر، جنب ورودی اصلی پارک ملت',
    phone: '۰۲۱-۲۲۰۴۰۳۰۲',
    operators: ['حامد عباسی'],
    coords: [35.7794, 51.4098],
    image: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=600&h=400&q=80'
  }
];

const INITIAL_RESERVATIONS: Reservation[] = [
  {
    id: 'r1',
    parkingLotId: 'p1',
    parkingLotName: 'پارکینگ طبقاتی میلاد',
    vehicleId: 'v1',
    vehiclePlate: 'ایران ۶۸ - ۷۴۵ ب ۱۲',
    date: '۱۴۰۵/۰۴/۰۵',
    timeRange: '۱۲:۰۰ - ۱۵:۰۰',
    cost: 24000,
    status: 'active',
    spotDetails: 'طبقه: ۳ | جایگاه: A-27'
  },
  {
    id: 'r2',
    parkingLotId: 'p2',
    parkingLotName: 'پارکینگ بزرگ آزادی',
    vehicleId: 'v2',
    vehiclePlate: 'ایران ۹۹ - ۵۱۲ ج ۴۵',
    date: '۱۴۰۵/۰۴/۰۴',
    timeRange: '۰۹:۰۰ - ۱۱:۰۰',
    cost: 10000,
    status: 'completed',
    spotDetails: 'محوطه اصلی | جایگاه: B-12'
  },
  {
    id: 'r3',
    parkingLotId: 'p3',
    parkingLotName: 'پارکینگ پاساژ علاءالدین',
    vehicleId: 'v1',
    vehiclePlate: 'ایران ۶۸ - ۷۴۵ ب ۱۲',
    date: '۱۴۰۵/۰۴/۰۱',
    timeRange: '۱۸:۰۰ - ۲۰:۳۰',
    cost: 30000,
    status: 'completed',
    spotDetails: 'طبقه ۱- | جایگاه: C-05'
  }
];

const INITIAL_OPERATORS: Operator[] = [
  {
    id: 'op1',
    name: 'علیرضا حسینی',
    username: 'operator',
    phone: '09121112233',
    email: 'hosseini@parkyar.ir',
    parkingLotId: 'p1',
    parkingLotName: 'پارکینگ طبقاتی میلاد',
    shift: 'morning',
    rating: 4.8,
    startDate: '۱۴۰۳/۱۲/۰۱'
  },
  {
    id: 'op2',
    name: 'رضا محمدی',
    username: 'reza_op',
    phone: '09124445566',
    email: 'mohammadi@parkyar.ir',
    parkingLotId: 'p2',
    parkingLotName: 'پارکینگ بزرگ آزادی',
    shift: 'evening',
    rating: 4.5,
    startDate: '۱۴۰۴/۰۲/۱۵'
  },
  {
    id: 'op3',
    name: 'محمد کریمی',
    username: 'karimi_op',
    phone: '09127778899',
    email: 'karimi@parkyar.ir',
    parkingLotId: 'p1',
    parkingLotName: 'پارکینگ طبقاتی میلاد',
    shift: 'night',
    rating: 4.2,
    startDate: '۱۴۰۴/۰۵/۱۰'
  },
  {
    id: 'op4',
    name: 'سعید صادقی',
    username: 'sadeghi_op',
    phone: '09129990011',
    email: 'sadeghi@parkyar.ir',
    parkingLotId: 'p3',
    parkingLotName: 'پارکینگ پاساژ علاءالدین',
    shift: 'morning',
    rating: 4.9,
    startDate: '۱۴۰۳/۱۰/۲۰'
  }
];

const INITIAL_LOG_RECORDS: LogRecord[] = [
  { id: 'l1', plate: 'ایران ۶۸ - ۷۴۵ ب ۱۲', type: 'entry', timestamp: '۱۴۰۵/۰۴/۰۶ - ۱۰:۱۵', operatorName: 'علیرضا حسینی' },
  { id: 'l2', plate: 'ایران ۹۹ - ۵۱۲ ج ۴۵', type: 'entry', timestamp: '۱۴۰۵/۰۴/۰۶ - ۱۰:۳۰', operatorName: 'علیرضا حسینی' },
  { id: 'l3', plate: 'ایران ۶۸ - ۷۴۵ ب ۱۲', type: 'exit', timestamp: '۱۴۰۵/۰۴/۰۶ - ۱۱:۴۵', operatorName: 'علیرضا حسینی' },
  { id: 'l4', plate: 'ایران ۲۲ - ۳۸۹ د ۸۷', type: 'entry', timestamp: '۱۴۰۵/۰۴/۰۶ - ۱۲:۰۰', operatorName: 'علیرضا حسینی' }
];

const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  { id: 't1', subject: 'مشکل در پرداخت رزرو', message: 'مبلغ ۲۴,۰۰۰ تومان از حساب من کسر شد اما رزرو همچنان در حالت تعلیق نشان داده می‌شود.', date: '۱۴۰۵/۰۴/۰۵' }
];

// DB Implementation
export const mockDb = {
  // Current user state
  getCurrentUser: (role: 'user' | 'admin' | 'operator'): User => {
    if (role === 'admin') return load('parkyar_admin_me', INITIAL_ADMIN);
    if (role === 'operator') return load('parkyar_operator_me', INITIAL_OPERATOR_USER);
    return load('parkyar_user_me', INITIAL_USER);
  },
  
  updateCurrentUser: (role: 'user' | 'admin' | 'operator', updated: Partial<User>): User => {
    const key = role === 'admin' ? 'parkyar_admin_me' : role === 'operator' ? 'parkyar_operator_me' : 'parkyar_user_me';
    const current = mockDb.getCurrentUser(role);
    const result = { ...current, ...updated };
    save(key, result);
    return result;
  },

  // Vehicles
  getVehicles: (): Vehicle[] => load('parkyar_vehicles_v2', INITIAL_VEHICLES),
  
  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'status' | 'debt'>): Vehicle => {
    const list = mockDb.getVehicles();
    const newVehicle: Vehicle = {
      ...vehicle,
      id: `v_${Date.now()}`,
      status: 'approved', // Automatically approved for easier testing
      debt: 0
    };
    list.push(newVehicle);
    save('parkyar_vehicles_v2', list);
    return newVehicle;
  },

  deleteVehicle: (id: string): void => {
    const list = mockDb.getVehicles();
    const filtered = list.filter(v => v.id !== id);
    save('parkyar_vehicles_v2', filtered);
  },

  // Parking Lots
  getParkingLots: (): ParkingLot[] => load('parkyar_parking_lots', INITIAL_PARKING_LOTS),

  getParkingLotById: (id: string): ParkingLot | undefined => {
    return mockDb.getParkingLots().find(p => p.id === id);
  },
  
  addParkingLot: (lot: Omit<ParkingLot, 'id' | 'occupied'>): ParkingLot => {
    const list = mockDb.getParkingLots();
    const newLot: ParkingLot = {
      ...lot,
      id: `p_${Date.now()}`,
      occupied: 0
    };
    list.push(newLot);
    save('parkyar_parking_lots', list);
    return newLot;
  },

  updateParkingLot: (id: string, updated: Partial<ParkingLot>): ParkingLot => {
    const list = mockDb.getParkingLots();
    const index = list.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Parking lot not found');
    list[index] = { ...list[index], ...updated };
    save('parkyar_parking_lots', list);
    return list[index];
  },

  // Reservations
  getReservations: (): Reservation[] => load('parkyar_reservations', INITIAL_RESERVATIONS),
  
  addReservation: (res: Omit<Reservation, 'id' | 'status'>): Reservation => {
    const list = mockDb.getReservations();
    const newRes: Reservation = {
      ...res,
      id: `r_${Date.now()}`,
      status: 'active'
    };
    list.push(newRes);
    save('parkyar_reservations', list);

    // Increment occupied slots in target parking lot
    try {
      const lot = mockDb.getParkingLotById(res.parkingLotId);
      if (lot && lot.occupied < lot.capacity) {
        mockDb.updateParkingLot(res.parkingLotId, { occupied: lot.occupied + 1 });
      }
    } catch (e) {
      console.error(e);
    }

    return newRes;
  },

  cancelReservation: (id: string): void => {
    const list = mockDb.getReservations();
    const index = list.findIndex(r => r.id === id);
    if (index !== -1) {
      list[index].status = 'cancelled';
      save('parkyar_reservations', list);

      // Decrement occupied slots
      try {
        const lot = mockDb.getParkingLotById(list[index].parkingLotId);
        if (lot && lot.occupied > 0) {
          mockDb.updateParkingLot(list[index].parkingLotId, { occupied: lot.occupied - 1 });
        }
      } catch (e) {
        console.error(e);
      }
    }
  },

  // Operators
  getOperators: (): Operator[] => load('parkyar_operators', INITIAL_OPERATORS),

  addOperator: (op: Omit<Operator, 'id' | 'rating' | 'startDate'>): Operator => {
    const list = mockDb.getOperators();
    
    // Find parking lot name
    let parkingLotName = undefined;
    if (op.parkingLotId) {
      const lot = mockDb.getParkingLotById(op.parkingLotId);
      if (lot) parkingLotName = lot.name;
    }

    const newOp: Operator = {
      ...op,
      id: `op_${Date.now()}`,
      parkingLotName,
      rating: 5.0,
      startDate: new Date().toLocaleDateString('fa-IR')
    };
    list.push(newOp);
    save('parkyar_operators', list);
    return newOp;
  },

  updateOperator: (id: string, updated: Partial<Operator>): Operator => {
    const list = mockDb.getOperators();
    const index = list.findIndex(o => o.id === id);
    if (index === -1) throw new Error('Operator not found');
    
    let parkingLotName = list[index].parkingLotName;
    if (updated.parkingLotId && updated.parkingLotId !== list[index].parkingLotId) {
      const lot = mockDb.getParkingLotById(updated.parkingLotId);
      if (lot) parkingLotName = lot.name;
    }

    list[index] = { ...list[index], ...updated, parkingLotName };
    save('parkyar_operators', list);
    return list[index];
  },

  deleteOperator: (id: string): void => {
    const list = mockDb.getOperators();
    const filtered = list.filter(o => o.id !== id);
    save('parkyar_operators', filtered);
  },

  // Log Records (Entry/Exit)
  getLogRecords: (): LogRecord[] => load('parkyar_log_records', INITIAL_LOG_RECORDS),

  registerEntry: (plate: string, operatorName: string): LogRecord => {
    const list = mockDb.getLogRecords();
    const newRecord: LogRecord = {
      id: `log_${Date.now()}`,
      plate,
      type: 'entry',
      timestamp: new Date().toLocaleDateString('fa-IR') + ' - ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      operatorName
    };
    list.unshift(newRecord); // add to top of list
    save('parkyar_log_records', list);
    return newRecord;
  },

  registerExit: (plate: string, operatorName: string): LogRecord => {
    const list = mockDb.getLogRecords();
    const newRecord: LogRecord = {
      id: `log_${Date.now()}`,
      plate,
      type: 'exit',
      timestamp: new Date().toLocaleDateString('fa-IR') + ' - ' + new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      operatorName
    };
    list.unshift(newRecord);
    save('parkyar_log_records', list);
    return newRecord;
  },

  // Support Tickets
  getTickets: (): SupportTicket[] => load('parkyar_tickets', INITIAL_SUPPORT_TICKETS),

  addTicket: (ticket: Omit<SupportTicket, 'id' | 'date'>): SupportTicket => {
    const list = mockDb.getTickets();
    const newTicket: SupportTicket = {
      ...ticket,
      id: `ticket_${Date.now()}`,
      date: new Date().toLocaleDateString('fa-IR')
    };
    list.push(newTicket);
    save('parkyar_tickets', list);
    return newTicket;
  },

  // Admin Stats
  getAdminStats: (): DashboardStats => {
    const lots = mockDb.getParkingLots();
    const operators = mockDb.getOperators();
    
    let totalCapacity = 0;
    let totalOccupied = 0;
    lots.forEach(l => {
      if (l.status === 'active') {
        totalCapacity += l.capacity;
        totalOccupied += l.occupied;
      }
    });

    const reservations = mockDb.getReservations();
    const totalRevenue = reservations
      .filter(r => r.status === 'completed')
      .reduce((sum, r) => sum + r.cost, 0);

    return {
      totalLots: lots.length,
      totalCapacity,
      totalOccupied,
      totalOperators: operators.length,
      totalRevenue,
      occupancyRate: totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0
    };
  }
};
