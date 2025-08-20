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

export default function ClerkWrapper({ children }: { children: React.ReactNode }) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "pk_test_dummy";
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <SyncUser />
      {children}
    </ClerkProvider>
  );
}



