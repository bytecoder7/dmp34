import crypto from 'crypto';
import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare against self to keep timing roughly uniform before returning false
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        const adminUsername = process.env.ADMIN_USERNAME;
        const adminPassword = process.env.ADMIN_PASSWORD;

        if (!adminUsername || !adminPassword) {
          console.error('[auth] ADMIN_USERNAME or ADMIN_PASSWORD environment variable is not set.');
          return null;
        }

        if (!safeStringEqual(credentials.username, adminUsername)) {
          return null;
        }

        let passwordValid = false;
        // Support bcrypt hashes ($2a$, $2b$, $2y$) and plain text fallback for local development
        if (/^\$2[aby]\$\d{2}\$/.test(adminPassword)) {
          passwordValid = await bcrypt.compare(credentials.password, adminPassword);
        } else {
          passwordValid = safeStringEqual(credentials.password, adminPassword);
        }

        if (!passwordValid) {
          return null;
        }

        return {
          id: 'admin-1',
          name: adminUsername,
          email: `${adminUsername}@melodx.local`,
          role: 'admin',
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    maxAge: 24 * 60 * 60,
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role ?? 'admin';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string }).role =
          typeof token.role === 'string' ? token.role : 'admin';
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url === baseUrl || url === `${baseUrl}/` || url === `${baseUrl}/admin/login`) {
        return `${baseUrl}/admin/dashboard`;
      }
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`;
      }
      if (url.startsWith(baseUrl)) {
        return url;
      }
      return `${baseUrl}/admin/dashboard`;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
