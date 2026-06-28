import { mockDelay, mockError } from './client';
import { mockDb } from './mockDb';
import { User, UserRole } from '../types';

export interface LoginResponse {
  token: string;
  user: User;
}

export const authApi = {
  login: async (username: string, password: string, role: UserRole): Promise<LoginResponse> => {
    // Simple validation
    if (!username || !password) {
      return mockError('نام کاربری و کلمه عبور الزامی است');
    }

    // Standard logins for demonstration
    if (role === 'admin' && username === 'admin' && password === 'admin') {
      const user = mockDb.getCurrentUser('admin');
      return mockDelay({ token: 'mock-admin-token', user });
    }
    
    if (role === 'operator' && username === 'operator' && password === 'operator') {
      const user = mockDb.getCurrentUser('operator');
      return mockDelay({ token: 'mock-operator-token', user });
    }
    
    if (role === 'user' && username === 'amir' && password === '1234') {
      const user = mockDb.getCurrentUser('user');
      return mockDelay({ token: 'mock-user-token', user });
    }

    // Check operator list if logging in as operator
    if (role === 'operator') {
      const ops = mockDb.getOperators();
      const match = ops.find(o => o.username === username);
      if (match) {
        const user: User = {
          id: match.id,
          name: match.name,
          username: match.username,
          phone: match.phone,
          email: match.email,
          role: 'operator',
          avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&h=150&q=80'
        };
        // Update current operator
        mockDb.updateCurrentUser('operator', user);
        return mockDelay({ token: `mock-operator-token-${match.id}`, user });
      }
    }

    // Default User Register Check
    if (role === 'user') {
      const current = mockDb.getCurrentUser('user');
      if (current.username === username && password === '1234') {
        return mockDelay({ token: 'mock-user-token', user: current });
      }
    }

    return mockError('نام کاربری یا رمز عبور اشتباه است');
  },

  register: async (name: string, username: string, phone: string, email: string, password: string): Promise<LoginResponse> => {
    if (!name || !username || !phone || !password) {
      return mockError('لطفاً تمامی فیلدهای الزامی را پر کنید');
    }

    const newUser: User = {
      id: `u_${Date.now()}`,
      name,
      username,
      phone,
      email,
      role: 'user',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'
    };

    // Save as current user
    mockDb.updateCurrentUser('user', newUser);

    return mockDelay({
      token: `mock-user-token-${newUser.id}`,
      user: newUser
    });
  },

  forgotPassword: async (username: string): Promise<{ message: string }> => {
    if (!username) {
      return mockError('نام کاربری الزامی است');
    }
    
    // Simulate sending recovery email/SMS
    return mockDelay({
      message: 'دستورالعمل بازیابی کلمه عبور به شماره تلفن همراه شما ارسال شد.'
    });
  }
};
