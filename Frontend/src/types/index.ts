export type UserRole = 'user' | 'admin' | 'operator';

export interface User {
  id: string;
  name: string;
  username: string;
  phone: string;
  email: string;
  role: UserRole;
  avatar?: string;
  password?: string;
}

export interface Vehicle {
  vehicle_id: string; // From backend
  customer_username: string; // From backend owner
  plate_number: string; // Format: 12ب345-99
  brand: string;
  color: string;
  vehicle_type: string;
  is_default: boolean;
}

export interface ParkingLot {
  id: string;
  name: string;
  capacity: number;
  occupied: number;
  status: 'active' | 'inactive';
  pricing: number; // hourly rate in Tomans
  address: string;
  phone: string;
  operators: string[]; // Operator names or IDs
  coords: [number, number]; // Lat, Lng for Leaflet map
  image?: any; // URL from backend or File for upload
}

export interface Reservation {
  reservation_id: string;
  parking_name: string;
  parking_address: string;
  slot_number: string;
  vehicle_plate: string;
  vehicle_brand?: string;
  vehicle_type?: string;
  start_time: string; // ISO format or formatted
  end_time: string;
  status: 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
  final_price: number;
}

export interface Operator {
  id: string;
  name: string;
  username: string;
  phone: string;
  email: string;
  parkingLotId?: string; // assigned parking lot
  parkingLotName?: string;
  shift: 'morning' | 'evening' | 'night';
  rating: number; // 1-5
  startDate: string; // YYYY-MM-DD
  avatar?: string | null;
}

export interface LogRecord {
  id: string;
  plate: string;
  type: 'entry' | 'exit';
  timestamp: string;
  operatorName: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  date: string;
}

export interface DashboardStats {
  totalLots: number;
  totalCapacity: number;
  totalOccupied: number;
  totalOperators: number;
  totalRevenue: number;
  occupancyRate: number;
}
