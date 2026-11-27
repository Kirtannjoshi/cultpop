import NextAuth, { AuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { authenticateCredentials } from '@/lib/auth/userService';

export const dynamic = 'force-dynamic';

const authOptions: AuthOptions = {
  session: {
    strategy: 'jwt',
  },
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'CultPop Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, req) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error('Invalid username or password.');
        }

        // Extract client IP address for IP-level rate limiting
        const rawForwarded = req?.headers ? (req.headers as any)['x-forwarded-for'] : undefined;
        const ip =
          typeof rawForwarded === 'string'
            ? rawForwarded.split(',')[0].trim()
            : (req?.headers ? (req.headers as any)['x-real-ip'] : undefined) || '127.0.0.1';

        const authResult = await authenticateCredentials(
          credentials.username,
          credentials.password,
          ip
        );

        if (!authResult.success || !authResult.user) {
          throw new Error(authResult.error || 'Invalid username or password.');
        }

        return {
          id: authResult.user._id!.toString(),
          name: authResult.user.username,
          username: authResult.user.username,
          role: authResult.user.role || 'user',
        };
      },
    }),

    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      authorization: {
        params: {
          scope: 'openid email profile',
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],

  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,

  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google') {
        const googleProfile = profile as { email_verified?: boolean } | undefined;
        // Reject sign-in if email_verified is explicitly false
        if (
          googleProfile &&
          (googleProfile.email_verified === false ||
            (googleProfile as any).email_verified === 'false')
        ) {
          console.warn(
            `[NextAuth] Rejected sign-in for unverified email: ${user.email}`
          );
          return false;
        }
      }
      return true;
    },

    async jwt({ token, user, account }) {
      // Persist the provider's access_token and refresh_token to the JWT
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.provider = account.provider;
        token.expiresAt = account.expires_at;
      }

      if (user) {
        token.id = user.id;
        token.username = (user as any).username || user.name;
        token.role = (user as any).role || 'user';
      }

      // Check admin status server-side
      const adminEmails = [
        process.env.ADMIN_EMAIL?.toLowerCase(),
        'kirtanjoshi2004@gmail.com',
        'admin@cultpop.com',
      ].filter(Boolean);

      if (token.email && adminEmails.includes(token.email.toLowerCase())) {
        token.role = 'admin';
      }

      return token;
    },

    async session({ session, token }) {
      // Expose tokens and role to the client session
      session.accessToken = token.accessToken as string;
      session.provider = token.provider as string;
      if (session.user) {
        session.user.id = (token.id as string) || (token.sub as string);
        session.user.username = token.username as string;
        session.user.role = token.role || 'user';
        if (token.username && !session.user.name) {
          session.user.name = token.username;
        }
      }
      return session;
    },

    async redirect({ url, baseUrl }) {
      // Keep sign-in / sign-out redirects on the active domain (e.g. cultpop.me instead of *.vercel.app)
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`;
      }
      try {
        const parsed = new URL(url);
        const allowedHosts = new Set([
          'cultpop.me',
          'www.cultpop.me',
          'cultpop.vercel.app',
          'localhost',
          '127.0.0.1',
        ]);
        if (allowedHosts.has(parsed.hostname) || parsed.origin === baseUrl) {
          return url;
        }
      } catch {}
      return baseUrl;
    },
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
