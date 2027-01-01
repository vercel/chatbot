"use client";

import { loginWithAnyOAuth } from "@/app/(auth)/actions";

import { Button } from "../ui/button";

export function AnyOAuthButton() {
  if (process.env.NEXT_PUBLIC_ANYOAUTH_ENABLED !== "true") {
    return null;
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="flex items-center gap-3 text-muted-foreground text-xs">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <form action={loginWithAnyOAuth}>
        <Button className="w-full" type="submit" variant="outline">
          Continue with AnyOAuth
        </Button>
      </form>
    </div>
  );
}
