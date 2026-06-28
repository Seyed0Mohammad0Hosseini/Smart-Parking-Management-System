import { mockDelay } from './client';
import { mockDb } from './mockDb';
import { User, UserRole } from '../types';

export const usersApi = {
  getProfile: async (role: UserRole): Promise<User> => {
    const user = mockDb.getCurrentUser(role);
    return mockDelay(user);
  },

  updateProfile: async (role: UserRole, data: Partial<User>): Promise<User> => {
    const updatedUser = mockDb.updateCurrentUser(role, data);
    
    // If it's an operator, sync with operators list as well
    if (role === 'operator') {
      try {
        const ops = mockDb.getOperators();
        const opIndex = ops.findIndex(o => o.username === updatedUser.username);
        if (opIndex !== -1) {
          mockDb.updateOperator(ops[opIndex].id, {
            name: updatedUser.name,
            phone: updatedUser.phone,
            email: updatedUser.email
          });
        }
      } catch (e) {
        console.error(e);
      }
    }
    
    return mockDelay(updatedUser);
  }
};
