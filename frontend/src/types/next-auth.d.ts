import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    /** The OAuth access token for the signed-in provider (Google / Spotify) */
    accessToken?: string;
    /** Which provider was used: 'google' | 'spotify' */
    provider?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    provider?: string;
    expiresAt?: number;
  }
}
