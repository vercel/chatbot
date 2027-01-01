import type { OAuthConfig } from "next-auth/providers";

export const ANYOAUTH_PROVIDER_ID = "anyoauth";

export type AnyOAuthProviderName = "google" | "github" | "email";

export type AnyOAuthProfile = {
  subject: string;
  name?: string | null;
  username?: string | null;
  email?: string | null;
  emailVerified?: boolean;
  avatarUrl?: string | null;
  provider?: string;
};

export type AnyOAuthEnvironment = {
  clientId?: string;
  clientSecret?: string;
  provider?: string;
};

const normalizeProvider = (provider?: string): AnyOAuthProviderName =>
  provider === "github" || provider === "email" ? provider : "google";

export const isAnyOAuthConfigured = (
  env: AnyOAuthEnvironment = {
    clientId: process.env.ANYOAUTH_CLIENT_ID,
    clientSecret: process.env.ANYOAUTH_CLIENT_SECRET,
    provider: process.env.ANYOAUTH_PROVIDER,
  }
) => Boolean(env.clientId && env.clientSecret);

export const buildAnyOAuthProvider = (
  env: AnyOAuthEnvironment = {
    clientId: process.env.ANYOAUTH_CLIENT_ID,
    clientSecret: process.env.ANYOAUTH_CLIENT_SECRET,
    provider: process.env.ANYOAUTH_PROVIDER,
  }
): OAuthConfig<AnyOAuthProfile> | null => {
  if (!env.clientId || !env.clientSecret) {
    return null;
  }

  const provider: OAuthConfig<AnyOAuthProfile> & {
    authorization: { params: Record<string, string>; url: string };
  } = {
    authorization: {
      params: {
        provider: normalizeProvider(env.provider),
        scope: "profile",
      },
      url: "https://api.anyoauth.com/authorize",
    },
    checks: ["pkce", "state"],
    clientId: env.clientId,
    clientSecret: env.clientSecret,
    id: ANYOAUTH_PROVIDER_ID,
    name: "AnyOAuth",
    profile(profile) {
      const subject =
        typeof profile.subject === "string" ? profile.subject.trim() : "";
      if (!subject) {
        throw new Error("AnyOAuth profile is missing subject");
      }

      const email =
        typeof profile.email === "string" ? profile.email.trim() : "";
      if (!email) {
        throw new Error("AnyOAuth profile is missing email");
      }

      const name = profile.name || profile.username || email;

      return {
        email,
        emailVerified: profile.emailVerified === true,
        id: subject,
        image: profile.avatarUrl || null,
        name,
        type: "regular",
      };
    },
    token: "https://api.anyoauth.com/v1/token",
    type: "oauth",
    userinfo: "https://api.anyoauth.com/v1/profile",
  };

  return provider;
};
