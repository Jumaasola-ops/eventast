"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton } from "@clerk/nextjs";

type Booking = {
  code: string;
  userEmail: string;
  userName?: string | null;
  tier: string;
  quantity: number;
  total: number;
};

type EventInfo = {
  title: string;
  date?: string;
  time?: string | null;
  venue?: string;
};

type ApiResponse = { booking: Booking; event: EventInfo };

function extractCodeFromText(text: string): string | null {
  try {
    const url = new URL(text);
    const m = url.pathname.match(/\/bookings\/([^/]+)/);
    if (m) return decodeURIComponent(m[1]);
  } catch {
    // not a URL
  }
  const m2 = text.match(/\bCODE:([A-Z0-9_-]+)/i);
  if (m2) return m2[1];
  const m3 = text.match(/\bTKT[_-][A-Z0-9]{3,}\b/);
  if (m3) return m3[0];
  return null;
}

export default function ScanPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [code, setCode] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    const stream = videoRef.current?.srcObject as MediaStream | null | undefined;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const fetchDetails = useCallback(async (foundCode: string) => {
    try {
      setError(null);
      setResult(null);
      const res = await fetch(`/api/bookings/${encodeURIComponent(foundCode)}`);
      const isJson = res.headers.get("content-type")?.includes("application/json");
      const json = isJson ? ((await res.json()) as ApiResponse) : null;
      if (!res.ok) throw new Error((json && (json as unknown as { error?: string }).error) || "Lookup failed");
      if (!isJson) throw new Error("Unexpected response");
      setResult(json);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Lookup failed";
      setError(msg);
    }
  }, []);

  const scanLoop = useCallback(async () => {
    const ctx = canvasRef.current?.getContext("2d");
    const video = videoRef.current;
    if (!ctx || !video) return;

    const DetectorCtor = (globalThis as unknown as { BarcodeDetector?: unknown }).BarcodeDetector as
      | (new (opts?: { formats?: string[] }) => { detect(image: CanvasImageSource): Promise<Array<{ rawValue: string }>> })
      | undefined;

    if (!DetectorCtor) {
      setError("QR scanning not supported in this browser. Paste your ticket URL or code below.");
      setScanning(false);
      return;
    }

    const detector = new DetectorCtor({ formats: ["qr_code"] });

    let stopped = false;
    const step = async () => {
      if (stopped) return;
      if (video.readyState >= 2) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w && h) {
          canvasRef.current!.width = w;
          canvasRef.current!.height = h;
          ctx.drawImage(video, 0, 0, w, h);
          try {
            const detections = await detector.detect(canvasRef.current!);
            if (detections && detections.length > 0) {
              const text = detections[0].rawValue;
              const extracted = extractCodeFromText(text);
              if (extracted) {
                setCode(extracted);
                setScanning(false);
                stopStream();
                await fetchDetails(extracted);
                return;
              }
            }
          } catch {
            // ignore per-frame errors
          }
        }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    return () => {
      stopped = true;
    };
  }, [fetchDetails, stopStream]);

  const start = useCallback(async () => {
    setError(null);
    setResult(null);
    setCode(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      await scanLoop();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Camera access failed";
      setError(msg);
      setScanning(false);
      stopStream();
    }
  }, [scanLoop, stopStream]);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <h1 className="text-2xl font-semibold">Scan Ticket</h1>

        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-3">
              <video ref={videoRef} className="w-full rounded-lg bg-emerald-900/10" muted playsInline />
              <div className="flex gap-3">
                <SignedIn>
                  <button onClick={start} disabled={scanning} className={`px-4 py-2 rounded-lg text-white ${scanning ? "bg-emerald-600/50" : "bg-emerald-600 hover:opacity-95"}`}>{scanning ? "Scanning…" : "Start scanning"}</button>
                </SignedIn>
                <SignedOut>
                  <SignInButton mode="modal" forceRedirectUrl="/scan">
                    <button className="px-4 py-2 rounded-lg bg-emerald-600 text-white">Start scanning</button>
                  </SignInButton>
                </SignedOut>
                <button onClick={() => { setScanning(false); stopStream(); }} className="px-4 py-2 rounded-lg border">Stop</button>
              </div>
              {error && <div className="text-sm text-red-600">{error}</div>}
              <div className="text-xs text-emerald-700/80">Tip: Use the rear camera for best results.</div>
            </div>
            <div>
              <canvas ref={canvasRef} className="w-full rounded-lg hidden" />
              <div className="text-sm text-emerald-800">This scanner reads EventAST ticket QR codes that contain the ticket URL or a booking code payload.</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
          <h2 className="text-lg font-semibold mb-3">Manual Paste</h2>
          <p className="text-sm text-emerald-800/80 mb-2">If scanning is unavailable, paste the ticket URL or booking code below.</p>
          <ManualLookup onFound={(c) => { setCode(c); fetchDetails(c); }} />
        </div>

        {result && (
          <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{result.event.title}</div>
              <div className="text-sm text-emerald-700">{result.event.date}{result.event.time ? ` • ${result.event.time}` : ''}</div>
            </div>
            <div className="text-sm text-emerald-700/90">{result.event.venue}</div>
            <div className="pt-2 grid grid-cols-2 gap-2 text-sm">
              <div><span className="font-medium">Code:</span> {result.booking.code}</div>
              <div><span className="font-medium">Name:</span> {result.booking.userName || '—'}</div>
              <div><span className="font-medium">Email:</span> {result.booking.userEmail}</div>
              <div><span className="font-medium">Tier:</span> {result.booking.tier}</div>
              <div><span className="font-medium">Quantity:</span> {result.booking.quantity}</div>
              <div><span className="font-medium">Total:</span> ${result.booking.total}</div>
            </div>
            <div className="mt-3 text-sm">
              <Link href={`/bookings/${encodeURIComponent(result.booking.code)}`} className="text-emerald-700 underline">Open ticket page →</Link>
            </div>
          </div>
        )}

        {!result && code && !error && (
          <div className="text-sm text-emerald-700">Found code: {code}. Looking up…</div>
        )}
      </div>
    </div>
  );
}

function ManualLookup({ onFound }: { onFound: (code: string) => void }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const c = extractCodeFromText(text.trim()) || text.trim(); if (!c) { setErr("Could not extract code"); return; } setErr(null); onFound(c); }} className="flex gap-2">
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste ticket URL or code" className="flex-1 px-3 py-2 rounded-lg border border-gray-200" />
      <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white">Lookup</button>
      {err && <span className="text-sm text-red-600 ml-2">{err}</span>}
    </form>
  );
}


