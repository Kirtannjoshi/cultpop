const isServer = typeof window === 'undefined';
export const API_URL = isServer 
  ? (process.env.INTERNAL_API_URL || process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') 
  : (process.env.NEXT_PUBLIC_API_URL || '/backend');
