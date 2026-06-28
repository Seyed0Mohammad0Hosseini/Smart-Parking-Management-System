import { mockDelay } from './client';
import { mockDb } from './mockDb';
import { Operator } from '../types';

export const operatorsApi = {
  list: async (): Promise<Operator[]> => {
    return mockDelay(mockDb.getOperators());
  },

  add: async (op: Omit<Operator, 'id' | 'rating' | 'startDate'>): Promise<Operator> => {
    const newOp = mockDb.addOperator(op);
    return mockDelay(newOp);
  },

  update: async (id: string, op: Partial<Operator>): Promise<Operator> => {
    const updatedOp = mockDb.updateOperator(id, op);
    return mockDelay(updatedOp);
  },

  delete: async (id: string): Promise<{ success: boolean }> => {
    mockDb.deleteOperator(id);
    return mockDelay({ success: true });
  }
};
