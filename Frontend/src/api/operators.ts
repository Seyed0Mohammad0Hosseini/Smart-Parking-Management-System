import { API_BASE_URL, fetchWithAuth } from './client';
import { Operator } from '../types';

export const operatorsApi = {
  list: async (): Promise<Operator[]> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/operators/`);
      if (!response.ok) throw new Error('خطا در دریافت لیست اپراتورها');
      const resData = await response.json();
      const ops = resData.data || [];
      return ops.map((op: any) => {
        if (op.startDate && op.startDate.includes('-')) {
          // If it's Gregorian (YYYY-MM-DD)
          op.startDate = new Date(op.startDate).toLocaleDateString('fa-IR');
        }
        return op;
      });
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  add: async (op: Omit<Operator, 'id' | 'rating' | 'startDate'> & { password?: string }): Promise<Operator> => {
    try {
      // Backend expects: username, password, first_name, last_name, email, phone_number, shift_work, parking_id
      const nameParts = op.name.split(' ');
      const payload = {
        username: op.username,
        password: op.password || (op.username + '123!'), // Use provided password or default
        first_name: nameParts[0] || '',
        last_name: nameParts.slice(1).join(' ') || '',
        email: op.email,
        phone_number: op.phone,
        shift_work: op.shift.toUpperCase(),
        ...(op.parkingLotId ? { parking_id: parseInt(op.parkingLotId, 10) } : {})
      };
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/create-operator/`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error('خطا در افزودن اپراتور');
      const resData = await response.json();
      
      // Assign operator to parking if specified
      if (op.parkingLotId && resData.data && resData.data.user_id) {
        await fetchWithAuth(`${API_BASE_URL}/auth/managed-parkings/${op.parkingLotId}/assign-operator/`, {
            method: 'POST',
            body: JSON.stringify({ operator_id: resData.data.user_id })
        });
      }
      
      return {
        ...op,
        id: (resData.data?.user_id || Date.now()).toString(),
        rating: 5.0,
        startDate: new Date().toLocaleDateString('fa-IR')
      };
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  update: async (id: string, op: Partial<Operator>): Promise<Operator> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/operator/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
            name: op.name,
            phone: op.phone,
            email: op.email,
            username: op.username,
            shift: op.shift,
            parkingLotId: op.parkingLotId
        })
      });
      if (!response.ok) throw new Error('خطا در ویرایش اپراتور');
      
      return { id, ...op } as Operator;
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  delete: async (id: string): Promise<{ success: boolean }> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/delete-operator/${id}/`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('خطا در حذف اپراتور');
      return { success: true };
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};
