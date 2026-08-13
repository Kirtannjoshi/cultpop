const isServer = typeof window === 'undefined';
const isAbsolute = (url?: string) => !!(url && (url.startsWith('http://') || url.startsWith('https://')));

export const API_URL = isServer 
  ? (
      isAbsolute(process.env.INTERNAL_API_URL) ? process.env.INTERNAL_API_URL :
      isAbsolute(process.env.BACKEND_URL) ? process.env.BACKEND_URL :
      isAbsolute(process.env.NEXT_PUBLIC_API_URL) ? process.env.NEXT_PUBLIC_API_URL :
      'http://localhost:5000'
    )
  : (process.env.NEXT_PUBLIC_API_URL || '/backend');
