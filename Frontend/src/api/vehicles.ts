import { API_BASE_URL, fetchWithAuth } from './client';
import { Vehicle } from '../types';

export const vehiclesApi = {
  list: async (): Promise<Vehicle[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/vehicles/my/`);
      if (!response.ok) throw new Error('خطا در دریافت لیست خودروها');
      const data = await response.json();
      // Handle DRF paginated response
      return Array.isArray(data) ? data : (data.results || []);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  add: async (brand: string, color: string, plate_number: string, vehicle_type: string = 'CAR', is_default: boolean = false): Promise<Vehicle> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/vehicles/my/`, {
        method: 'POST',
        body: JSON.stringify({ brand, color, plate_number, vehicle_type, is_default })
      });
      
      let data: any = null;
      try {
        data = await response.json();
      } catch (e) {
        if (!response.ok) throw new Error('خطای سرور (500) در ثبت خودرو');
      }

      if (!response.ok) {
        if (data && typeof data === 'object') {
          const firstKey = Object.keys(data)[0];
          const msg = Array.isArray(data[firstKey]) ? data[firstKey][0] : (data.detail || data.message || 'خطا در افزودن خودرو');
          throw new Error(msg);
        }
        throw new Error('خطا در افزودن خودرو');
      }
      return data;
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  delete: async (id: string): Promise<{ success: boolean }> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/vehicles/${id}/`, {
        method: 'DELETE'
      });
      if (!response.ok) {
         let errorMsg = 'خطا در حذف خودرو';
         try {
             const data = await response.json();
             errorMsg = data.detail || data.message || errorMsg;
         } catch (e) {}
         throw new Error(errorMsg);
      }
      return { success: true };
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};

