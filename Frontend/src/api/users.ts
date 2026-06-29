import { API_BASE_URL, fetchWithAuth } from './client';
import { User, UserRole } from '../types';

export const usersApi = {
  getProfile: async (role: UserRole): Promise<User> => {
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/profile/`);
      if (!response.ok) throw new Error('خطا در دریافت پروفایل');
      const resData = await response.json();
      const userData = resData.data;

      const backendRole = userData.role;
      let mappedRole: UserRole = 'user';
      if (backendRole === 'ADMIN' || backendRole === 'MANAGER') mappedRole = 'admin';
      else if (backendRole === 'OPERATOR') mappedRole = 'operator';

      const user: User = {
        id: userData.user_id.toString(),
        name: userData.first_name ? `${userData.first_name} ${userData.last_name}` : userData.username,
        username: userData.username,
        phone: userData.phone_number,
        email: userData.email,
        role: mappedRole,
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
      };
      
      return user;
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  updateProfile: async (role: UserRole, data: Partial<User>): Promise<User> => {
    try {
      const payload: any = {};
      if (data.name) {
          const nameParts = data.name.split(' ');
          payload.first_name = nameParts[0] || '';
          payload.last_name = nameParts.slice(1).join(' ') || '';
      }
      if (data.phone) payload.phone_number = data.phone;
      if (data.email) payload.email = data.email;
      if (data.username) payload.username = data.username;
      
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/profile/`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error('خطا در ویرایش پروفایل');
      
      return usersApi.getProfile(role);
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};
