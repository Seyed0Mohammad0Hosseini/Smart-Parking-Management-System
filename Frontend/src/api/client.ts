export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:10450/api';

// Simulated API network latency helper
export const mockDelay = <T>(data: T, delayMs = 400): Promise<T> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(data);
    }, delayMs);
  });
};

export const mockError = (message: string, delayMs = 400): Promise<never> => {
  return new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(message));
    }, delayMs);
  });
};

export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('parkyar_token');
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {})
  };
  
  // Only set application/json if we are not sending FormData
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return fetch(url, { ...options, headers });
};
