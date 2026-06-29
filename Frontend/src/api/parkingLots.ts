import { API_BASE_URL, fetchWithAuth } from './client';
import { ParkingLot } from '../types';

// Helper to map backend Parking object to frontend ParkingLot object
const mapParkingLot = (data: any): ParkingLot => {
  return {
    id: data.parking_id.toString(),
    name: data.parking_name,
    capacity: data.total_capacity,
    occupied: data.occupied_capacity || 0,
    floors: data.floors_count || 1,
    status: data.is_open ? 'active' : 'inactive',
    pricing: data.pricing || 5000,
    address: data.address,
    phone: data.phone_number || 'نامشخص',
    operators: [], // Could be fetched separately if needed
    coords: [parseFloat(data.latitude || '35.6997'), parseFloat(data.longitude || '51.3380')],
    image: data.image || 'https://images.unsplash.com/photo-1506521788723-8681148d29bf?auto=format&fit=crop&w=600&h=400&q=80'
  };
};

export const parkingLotsApi = {
  list: async (): Promise<ParkingLot[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/`);
      if (!response.ok) throw new Error('خطا در دریافت لیست پارکینگ‌ها');
      const resData = await response.json();
      return (resData.data || []).map(mapParkingLot);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  get: async (id: string): Promise<ParkingLot> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/${id}/`);
      if (!response.ok) throw new Error('پارکینگ یافت نشد');
      const resData = await response.json();
      return mapParkingLot(resData.data);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  add: async (lot: Omit<ParkingLot, 'id' | 'occupied'>): Promise<ParkingLot> => {
    try {
      const payload = {
        parking_name: lot.name,
        address: lot.address,
        total_capacity: lot.capacity,
        latitude: lot.coords[0],
        longitude: lot.coords[1],
        is_open: lot.status === 'active',
        phone_number: lot.phone,
        image: lot.image
      };
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('خطا در ثبت پارکینگ');
      const resData = await response.json();
      return mapParkingLot(resData.data);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  update: async (id: string, lot: Partial<ParkingLot>): Promise<ParkingLot> => {
    try {
      const payload: any = {};
      if (lot.name !== undefined) payload.parking_name = lot.name;
      if (lot.address !== undefined) payload.address = lot.address;
      if (lot.capacity !== undefined) payload.total_capacity = lot.capacity;
      if (lot.coords) {
        payload.latitude = lot.coords[0];
        payload.longitude = lot.coords[1];
      }
      if (lot.status !== undefined) payload.is_open = lot.status === 'active';
      if (lot.phone !== undefined) payload.phone_number = lot.phone;
      if (lot.image !== undefined) payload.image = lot.image;

      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('خطا در ویرایش پارکینگ');
      const resData = await response.json();
      return mapParkingLot(resData.data);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  getNearby: async (): Promise<ParkingLot[]> => {
    try {
      // For simplicity, just call list() since we don't pass lat/lng here
      return await parkingLotsApi.list();
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};
