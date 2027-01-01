import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ANYOAUTH_PROVIDER_ID,
  type AnyOAuthProfile,
  buildAnyOAuthProvider,
  isAnyOAuthConfigured,
} from "../../app/(auth)/anyoauth";

describe("AnyOAuth provider", () => {
  it("is disabled unless both client credentials are set", () => {
    assert.equal(isAnyOAuthConfigured({}), false);
    assert.equal(isAnyOAuthConfigured({ clientId: "id" }), false);
    assert.equal(isAnyOAuthConfigured({ clientSecret: "secret" }), false);
    assert.equal(
      isAnyOAuthConfigured({ clientId: "id", clientSecret: "secret" }),
      true
    );
    assert.equal(buildAnyOAuthProvider({ clientId: "id" }), null);
    assert.equal(buildAnyOAuthProvider({}), null);
  });

  it("builds the AnyOAuth OAuth2 config with PKCE and defaults", () => {
    const provider = buildAnyOAuthProvider({
      clientId: "client-id",
      clientSecret: "client-secret",
    });
    assert.ok(provider);
    assert.equal(provider.id, ANYOAUTH_PROVIDER_ID);
    assert.equal(provider.name, "AnyOAuth");
    assert.equal(provider.type, "oauth");
    assert.equal(provider.token, "https://api.anyoauth.com/v1/token");
    assert.equal(provider.userinfo, "https://api.anyoauth.com/v1/profile");
    assert.deepEqual(provider.checks, ["pkce", "state"]);
    const authorization = provider.authorization as {
      params: Record<string, string>;
      url: string;
    };
    assert.equal(authorization.url, "https://api.anyoauth.com/authorize");
    assert.deepEqual(authorization.params, {
      provider: "google",
      scope: "profile",
    });
  });

  it("normalizes the upstream provider and ignores invalid values", () => {
    for (const [provider, expected] of [
      ["github", "github"],
      ["email", "email"],
      ["invalid", "google"],
      [undefined, "google"],
    ] as const) {
      const config = buildAnyOAuthProvider({
        clientId: "client-id",
        clientSecret: "client-secret",
        provider,
      });
      const authorization = config?.authorization as {
        params: Record<string, string>;
      };
      assert.equal(authorization.params.provider, expected);
    }
  });

  it("maps the AnyOAuth profile", () => {
    const provider = buildAnyOAuthProvider({
      clientId: "client-id",
      clientSecret: "client-secret",
    });
    assert.ok(provider?.profile);
    const profile = provider.profile as unknown as (
      profile: AnyOAuthProfile
    ) => {
      email: string;
      emailVerified: boolean;
      id: string;
      image: string | null;
      name: string;
      type: string;
    };

    assert.deepEqual(
      profile({
        avatarUrl: "https://example.com/ada.png",
        email: "ada@example.com",
        emailVerified: true,
        name: "Ada Lovelace",
        subject: "sub_123",
        username: "ada",
      }),
      {
        email: "ada@example.com",
        emailVerified: true,
        id: "sub_123",
        image: "https://example.com/ada.png",
        name: "Ada Lovelace",
        type: "regular",
      }
    );
    assert.deepEqual(
      profile({
        email: "ada@example.com",
        subject: "sub_123",
        username: "ada",
      }),
      {
        email: "ada@example.com",
        emailVerified: false,
        id: "sub_123",
        image: null,
        name: "ada",
        type: "regular",
      }
    );
    assert.equal(
      profile({ email: "ada@example.com", subject: "sub_123" }).name,
      "ada@example.com"
    );
    assert.throws(
      () => profile({ email: "ada@example.com", subject: "  " }),
      /subject/
    );
    assert.throws(() => profile({ subject: "sub_123" }), /email/);
  });
});
