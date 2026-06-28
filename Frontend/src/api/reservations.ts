import { mockDelay } from './client';
import { mockDb } from './mockDb';
import { Reservation } from '../types';

export const reservationsApi = {
  list: async (): Promise<Reservation[]> => {
    // List only active reservations
    const list = mockDb.getReservations().filter(r => r.status === 'active');
    return mockDelay(list);
  },

  getHistory: async (): Promise<Reservation[]> => {
    // List history (completed, cancelled, or active)
    return mockDelay(mockDb.getReservations());
  },

  add: async (res: Omit<Reservation, 'id' | 'status'>): Promise<Reservation> => {
    const newRes = mockDb.addReservation(res);
    return mockDelay(newRes);
  },

  cancel: async (id: string): Promise<{ success: boolean }> => {
    mockDb.cancelReservation(id);
    return mockDelay({ success: true });
  }
};
