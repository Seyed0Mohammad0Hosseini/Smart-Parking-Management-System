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
