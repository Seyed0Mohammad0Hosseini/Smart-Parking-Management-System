export type UserRole = 'user' | 'admin' | 'operator';

export interface User {
  id: string;
  name: string;
  username: string;
  phone: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface Vehicle {
  id: string;
  name: string;
  plate: string; // Format: 12ب345-99 (standard Persian plate format)
  owner: string;
  debt: number; // in Tomans
  status: 'approved' | 'pending';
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
  image?: string;
}

export interface Reservation {
  id: string;
  parkingLotId: string;
  parkingLotName: string;
  vehicleId: string;
  vehiclePlate: string;
  date: string; // YYYY-MM-DD
  timeRange: string; // e.g. "08:00 - 10:00"
  cost: number; // in Tomans
  status: 'active' | 'completed' | 'cancelled';
  spotDetails?: string; // e.g. "طبقه ۳ - جایگاه A-27"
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
