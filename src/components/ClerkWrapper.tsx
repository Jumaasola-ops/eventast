"use client";
import { ClerkProvider, useUser } from "@clerk/nextjs";
import { useEffect } from "react";

function SyncUser() {
  const { user, isSignedIn } = useUser();
  useEffect(() => {
    if (!isSignedIn || !user) return;
    const email = user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress;
    const body = {
      externalId: user.id,
      email,
      name: user.fullName || [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
      imageUrl: user.imageUrl,
    };
    fetch("/api/users/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
  }, [isSignedIn, user]);
  return null;
}

function hasValidClerkKey(key: string | undefined): boolean {
  if (!key) return false;
  return /^pk_(test|live)_/.test(key) && key !== "pk_test_dummy";
}

export default function ClerkWrapper({ children }: { children: React.ReactNode }) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!hasValidClerkKey(publishableKey)) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <SyncUser />
      {children}
    </ClerkProvider>
  );
}



