"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

type LocalUser = { name: string; email: string };

function SignUpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // If already signed in, go to next
    try {
      const raw = localStorage.getItem("eventast_user");
      if (raw) {
        router.replace(next);
      }
    } catch {}
  }, [next, router]);

  async function submit() {
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError("Name and email are required");
      return;
    }
    setSubmitting(true);
    try {
      const user: LocalUser = { name: name.trim(), email: email.trim().toLowerCase() };
      localStorage.setItem("eventast_user", JSON.stringify(user));
      router.replace(next);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to sign up";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      <div className="max-w-md mx-auto px-6 py-12">
        <h1 className="text-2xl font-semibold mb-6">Create your EventAST account</h1>
        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium">Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" placeholder="Your name" />
          </div>
          <div>
            <label className="block text-sm font-medium">Email</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" placeholder="asola@example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium">Password</label>
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200" placeholder="••••••••" />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button onClick={submit} disabled={submitting} className={`w-full px-4 py-2 rounded-lg text-white ${submitting ? 'bg-emerald-600/50' : 'bg-emerald-600 hover:opacity-95'}`}>{submitting ? 'Creating…' : 'Sign Up'}</button>
          <p className="text-xs text-emerald-700/80">Note: This lightweight sign‑up stores your profile locally so you can create events right away. We can switch to full email verification later.</p>
        </div>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[--background] text-[--foreground] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600 mx-auto mb-4"></div>
          <p className="text-emerald-600">Loading...</p>
        </div>
      </div>
    }>
      <SignUpForm />
    </Suspense>
  );
}


