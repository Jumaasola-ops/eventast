"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function PaystackReturnInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [message, setMessage] = useState("Verifying payment…");

  useEffect(() => {
    const reference = params.get('reference');
    if (!reference) {
      setMessage('Missing reference');
      return;
    }
    async function finalize() {
      try {
        const res = await fetch('/backend/payments/verify/paystack', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reference }) });
        const json = await res.json();
        const code = json?.booking?.code as string | undefined;
        if (code) {
          router.replace(`/bookings/${encodeURIComponent(code)}`);
        } else {
          setMessage('Payment recorded, awaiting confirmation email.');
        }
      } catch {
        setMessage('Failed to verify payment. If you were charged, you will receive an email shortly.');
      }
    }
    finalize();
  }, [params, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="rounded-xl border p-6 bg-white text-emerald-800">{message}</div>
    </div>
  );
}

export default function PaystackReturnPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="rounded-xl border p-6 bg-white text-emerald-800">Loading…</div>
      </div>
    }>
      <PaystackReturnInner />
    </Suspense>
  );
}


