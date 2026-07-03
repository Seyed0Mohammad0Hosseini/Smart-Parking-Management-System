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
        name: userData.first_name ? `${userData.first_name} ${userData.last_name}`.trim() : '',
        username: userData.username,
        phone: userData.phone_number,
        email: userData.email,
        role: mappedRole,
        avatar: userData.avatar ? `${API_BASE_URL.replace('/api', '')}${userData.avatar}` : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
      };
      
      return user;
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  updateProfile: async (role: UserRole, data: Partial<User>): Promise<User> => {
    try {
      const payload: any = {};
      if (data.name !== undefined) {
          if (data.name) {
              const nameParts = data.name.trim().split(' ');
              payload.first_name = nameParts[0] || '';
              payload.last_name = nameParts.slice(1).join(' ') || '';
          } else {
              payload.first_name = '';
              payload.last_name = '';
          }
      }
      if (data.phone !== undefined) payload.phone_number = data.phone;
      if (data.email !== undefined) payload.email = data.email;
      if (data.username !== undefined) payload.username = data.username;
      if (data.password) payload.password = data.password;
      if (data.avatar) payload.avatar = data.avatar;
      
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/profile/`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        let errorMessage = 'خطا در ویرایش پروفایل';
        try {
          const errorData = await response.json();
          if (errorData) {
            const firstError = Object.values(errorData)[0];
            if (Array.isArray(firstError)) {
              errorMessage = firstError[0];
            } else if (typeof firstError === 'string') {
              errorMessage = firstError;
            }
          }
        } catch (e) {
          // Ignore JSON parsing errors
        }
        throw new Error(errorMessage);
      }
      
      return usersApi.getProfile(role);
    } catch (error: any) {
      return Promise.reject(error);
    }
  }
};
