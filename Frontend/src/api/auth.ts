import { API_BASE_URL, mockDelay, mockError } from './client';
import { User, UserRole } from '../types';

export interface LoginResponse {
  token: string;
  user: User;
}

export const authApi = {
  login: async (username: string, password: string, role: UserRole): Promise<LoginResponse> => {
    if (!username || !password) {
      return Promise.reject(new Error('نام کاربری و کلمه عبور الزامی است'));
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password, role }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.detail || 'نام کاربری یا رمز عبور اشتباه است');
      }

      const data = await response.json();
      
      const backendRole = data.user.role;
      let mappedRole: UserRole = 'user';
      if (backendRole === 'ADMIN' || backendRole === 'MANAGER') mappedRole = 'admin';
      else if (backendRole === 'OPERATOR') mappedRole = 'operator';
      
      if (role === 'admin' && mappedRole !== 'admin') {
          throw new Error('شما دسترسی مدیریت ندارید');
      }
      if (role === 'operator' && mappedRole !== 'operator') {
          throw new Error('شما اپراتور نیستید');
      }

      const user: User = {
        id: data.user.user_id.toString(),
        name: data.user.first_name ? `${data.user.first_name} ${data.user.last_name}`.trim() : '',
        username: data.user.username,
        phone: data.user.phone_number,
        email: data.user.email,
        role: mappedRole,
        avatar: data.user.avatar ? (data.user.avatar.startsWith('http') ? data.user.avatar : `${API_BASE_URL.replace('/api', '')}${data.user.avatar}`) : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
      };

      return {
        token: data.access,
        user
      };
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  register: async (name: string, username: string, phone: string, email: string, password: string): Promise<LoginResponse> => {
    if (!name || !username || !phone || !password) {
      return Promise.reject(new Error('لطفاً تمامی فیلدهای الزامی را پر کنید'));
    }

    const nameParts = name.split(' ');
    const first_name = nameParts[0] || '';
    const last_name = nameParts.slice(1).join(' ') || '';

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
          email,
          phone_number: phone,
          first_name,
          last_name
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        let errorMsg = 'خطا در ثبت نام';
        if (errData) {
            const firstKey = Object.keys(errData)[0];
            if (firstKey) {
                errorMsg = Array.isArray(errData[firstKey]) ? errData[firstKey][0] : errData[firstKey];
            }
        }
        throw new Error(errorMsg);
      }

      return authApi.login(username, password, 'user');
    } catch (error: any) {
      return Promise.reject(error);
    }
  },

  forgotPassword: async (username: string): Promise<{ message: string }> => {
    if (!username) {
      return Promise.reject(new Error('نام کاربری الزامی است'));
    }
    
    // Simulate sending recovery email/SMS
    return mockDelay({
      message: 'دستورالعمل بازیابی کلمه عبور به شماره تلفن همراه شما ارسال شد.'
    });
  }
};
