import { API_BASE_URL, fetchWithAuth } from './client';
import { Reservation } from '../types';

export const reservationsApi = {
  /** Get active reservations (PENDING, CONFIRMED, ACTIVE) */
  list: async (): Promise<Reservation[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/my/active-reservations/`);
      if (!response.ok) throw new Error('خطا در دریافت لیست رزروهای فعال');
      const resData = await response.json();
      // Handle DRF paginated response
      return Array.isArray(resData) ? resData : (resData.results || []);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  /** Get all reservation history (all statuses including CANCELLED) */
  getHistory: async (): Promise<Reservation[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/my/reservations/history/`);
      if (!response.ok) throw new Error('خطا در دریافت تاریخچه رزروها');
      const resData = await response.json();
      // Handle DRF paginated response
      return Array.isArray(resData) ? resData : (resData.results || []);
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  /** Create a new reservation */
  add: async (parking_id: string, start_time: string, end_time: string, vehicle_id: string): Promise<Reservation> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/reservations/`, {
        method: 'POST',
        body: JSON.stringify({
          parking_id: parseInt(parking_id, 10),
          start_time,
          end_time,
          vehicle_id: parseInt(vehicle_id, 10)
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        // Extract backend error messages (DRF format)
        if (typeof resData === 'object' && !Array.isArray(resData)) {
          const firstKey = Object.keys(resData)[0];
          if (firstKey) {
            const val = resData[firstKey];
            const msg = Array.isArray(val) ? val[0] : (typeof val === 'string' ? val : null);
            if (msg) throw new Error(msg);
          }
        }
        throw new Error(resData.detail || resData.message || 'خطا در ثبت رزرو');
      }
      return resData;
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  /** Simulate paying a pending reservation */
  pay: async (reservation_id: number | string): Promise<any> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/reservations/${reservation_id}/pay/`, {
        method: 'POST'
      });
      if (!response.ok) {
        const resData = await response.json();
        throw new Error(resData.error || resData.detail || 'خطا در پرداخت رزرو');
      }
      return await response.json();
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  /** Cancel a reservation by setting status to CANCELLED (keeps it in history) */
  cancel: async (reservationId: string): Promise<{ success: boolean }> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/parking/reservations/${reservationId}/`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || data.message || 'خطا در لغو رزرو');
      }
      return { success: true };
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};
