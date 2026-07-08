import { mockDelay } from './client';
import { mockDb } from './mockDb';
import { SupportTicket } from '../types';

export const supportApi = {
  sendTicket: async (subject: string, message: string): Promise<SupportTicket> => {
    const ticket = mockDb.addTicket({ subject, message });
    return mockDelay(ticket);
  },

  listTickets: async (): Promise<SupportTicket[]> => {
    return mockDelay(mockDb.getTickets());
  }
};
