import { API_BASE_URL, fetchWithAuth } from './client';
import { ParkingLot } from '../types';

// Helper to map backend Parking object to frontend ParkingLot object
const mapParkingLot = (data: any): ParkingLot => {
  return {
    id: data.parking_id.toString(),
    name: data.parking_name,
    capacity: data.total_capacity,
    occupied: data.occupied_capacity || 0,
    status: data.is_open ? 'active' : 'inactive',
    pricing: data.pricing || 5000,
    address: data.address,
    phone: data.phone_number || 'نامشخص',
    operators: data.operators || [],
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
      const list = resData.results !== undefined ? resData.results : resData;
      return (list || []).map(mapParkingLot);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  get: async (id: string): Promise<ParkingLot> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/${id}/`);
      if (!response.ok) throw new Error('پارکینگ یافت نشد');
      const resData = await response.json();
      return mapParkingLot(resData);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  add: async (lot: Omit<ParkingLot, 'id' | 'occupied'>): Promise<ParkingLot> => {
    try {
      let bodyData: any;
      
      if ((lot as any).image instanceof File) {
        const formData = new FormData();
        formData.append('parking_name', lot.name);
        formData.append('address', lot.address);
        formData.append('total_capacity', lot.capacity.toString());
        if (lot.pricing) formData.append('pricing_amount', lot.pricing.toString());
        formData.append('latitude', Number(lot.coords[0]).toFixed(8));
        formData.append('longitude', Number(lot.coords[1]).toFixed(8));
        formData.append('is_open', (lot.status === 'active').toString());
        formData.append('phone_number', lot.phone);
        formData.append('image', lot.image as File);
        bodyData = formData;
      } else {
        bodyData = JSON.stringify({
          parking_name: lot.name,
          address: lot.address,
          total_capacity: lot.capacity,
          pricing_amount: lot.pricing,
          latitude: Number(lot.coords[0]).toFixed(8),
          longitude: Number(lot.coords[1]).toFixed(8),
          is_open: lot.status === 'active',
          phone_number: lot.phone,
          ...(lot.image ? { image: lot.image } : {})
        });
      }

      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/`, {
        method: 'POST',
        body: bodyData
      });
      if (!response.ok) throw new Error('خطا در ثبت پارکینگ');
      const resData = await response.json();
      return mapParkingLot(resData);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  update: async (id: string, lot: Partial<ParkingLot>): Promise<ParkingLot> => {
    try {
      let bodyData: any;

      if ((lot as any).image instanceof File) {
        const formData = new FormData();
        if (lot.name !== undefined) formData.append('parking_name', lot.name);
        if (lot.address !== undefined) formData.append('address', lot.address);
        if (lot.capacity !== undefined) formData.append('total_capacity', lot.capacity.toString());
        if (lot.pricing !== undefined) formData.append('pricing_amount', lot.pricing.toString());
        if (lot.coords) {
          formData.append('latitude', Number(lot.coords[0]).toFixed(8));
          formData.append('longitude', Number(lot.coords[1]).toFixed(8));
        }
        if (lot.status !== undefined) formData.append('is_open', (lot.status === 'active').toString());
        if (lot.phone !== undefined) formData.append('phone_number', lot.phone);
        formData.append('image', lot.image as File);
        bodyData = formData;
      } else {
        const payload: any = {};
        if (lot.name !== undefined) payload.parking_name = lot.name;
        if (lot.address !== undefined) payload.address = lot.address;
        if (lot.capacity !== undefined) payload.total_capacity = lot.capacity;
        if (lot.pricing !== undefined) payload.pricing_amount = lot.pricing;
        if (lot.coords) {
          payload.latitude = Number(lot.coords[0]).toFixed(8);
          payload.longitude = Number(lot.coords[1]).toFixed(8);
        }
        if (lot.status !== undefined) payload.is_open = lot.status === 'active';
        if (lot.phone !== undefined) payload.phone_number = lot.phone;
        // Don't override image if it's not provided or is just the old string, unless it's explicitly cleared
        if (lot.image === '') payload.image = ''; 
        bodyData = JSON.stringify(payload);
      }

      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/${id}/`, {
        method: 'PATCH',
        body: bodyData
      });
      if (!response.ok) throw new Error('خطا در ویرایش پارکینگ');
      const resData = await response.json();
      return mapParkingLot(resData);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  getNearby: async (lat?: number, lng?: number, radius: number = 3): Promise<ParkingLot[]> => {
    try {
      if (lat === undefined || lng === undefined) {
        // Fallback to listing all if coordinates aren't provided
        return await parkingLotsApi.list();
      }
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/parkings/nearby/?lat=${lat}&lng=${lng}&radius=${radius}`);
      if (!response.ok) throw new Error('خطا در دریافت لیست پارکینگ‌های اطراف');
      const resData = await response.json();
      const list = resData.data !== undefined ? resData.data : (resData.results !== undefined ? resData.results : resData);
      return (list || []).map(mapParkingLot);
    } catch (error: any) {
      console.error(error);
      return Promise.reject(error);
    }
  }
};
