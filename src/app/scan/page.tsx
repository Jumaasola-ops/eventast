'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function ScanTicketsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [code, setCode] = useState<string | null>(null);
  const [checkInMessage, setCheckInMessage] = useState<string | null>(null);
  const [scannedCount, setScannedCount] = useState(0);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push('/sign-in');
    }
  }, [loading, user, router]);

  function isMobileDevice() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isUAMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
      ((navigator as any).userAgentData && (navigator as any).userAgentData.mobile);
    const isCoarse = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
    const touchPoints = (navigator as any).maxTouchPoints || 0;
    return Boolean(isUAMobile || isCoarse || touchPoints > 1);
  }

  const stopStream = useCallback(() => {
    const stream = videoRef.current?.srcObject as MediaStream | null | undefined;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const fetchDetails = useCallback(async (foundCode: string, performCheckIn = false) => {
    try {
      setError(null);
      setCheckInMessage(null);
      setResult(null);
      const url = `/backend/bookings/${encodeURIComponent(foundCode)}${performCheckIn ? '?checkIn=true' : ''}`;
      const res = await fetch(url, { method: 'GET' });
      const isJson = res.headers.get('content-type')?.includes('application/json');
      const json = isJson ? await res.json() : null;
      if (!res.ok) throw new Error((json && (json as any).error) || 'Lookup failed');
      if (!isJson) throw new Error('Unexpected response');

      if (performCheckIn && json.checkInResult) {
        if (json.checkInResult.previouslyCheckedIn) {
          setCheckInMessage(`⚠️ Already checked in on ${new Date(json.checkInResult.checkedInAt).toLocaleString()}`);
        } else {
          setCheckInMessage('✅ Checked in successfully!');
          setScannedCount((c) => c + 1);
        }
      }

      setResult(json);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Lookup failed';
      setError(msg);
    }
  }, []);

  const scanLoop = useCallback(async () => {
    const ctx = canvasRef.current?.getContext('2d');
    const video = videoRef.current;
    if (!ctx || !video) return;

    const DetectorCtor = (globalThis as unknown as { BarcodeDetector?: unknown }).BarcodeDetector as
      | (new (opts?: { formats?: string[] }) => {
          detect(image: CanvasImageSource): Promise<Array<{ rawValue: string }>>;
        })
      | undefined;

    if (!DetectorCtor) {
      setError('QR scanning not supported in this browser. Paste the ticket code below.');
      setScanning(false);
      return;
    }

    const detector = new DetectorCtor({ formats: ['qr_code'] });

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
              const extracted = extractCodeFromText(text) || text.trim();
              if (extracted) {
                setCode(extracted);
                setScanning(false);
                stopStream();
                await fetchDetails(extracted, true);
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
    if (!isMobileDevice()) {
      setError('The QR scanner requires a mobile device with a camera.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      await scanLoop();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Camera access failed';
      setError(msg);
      setScanning(false);
      stopStream();
    }
  }, [scanLoop, stopStream]);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-emerald-900">Scan Tickets</h1>
            <p className="text-sm text-emerald-700/80">Check in attendees at your event</p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-emerald-600">{scannedCount}</div>
            <div className="text-xs text-emerald-700">Checked In</div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Scanner Section */}
        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-6 space-y-4">
          <h2 className="text-lg font-semibold text-emerald-900">QR Code Scanner</h2>

          <div className="space-y-3">
            <video
              ref={videoRef}
              className="w-full rounded-lg bg-emerald-900/10 aspect-video object-cover"
              muted
              playsInline
            />
            <div className="flex gap-3">
              <button
                onClick={start}
                disabled={scanning}
                className={`flex-1 px-4 py-3 rounded-lg text-white font-medium transition-all ${
                  scanning ? 'bg-emerald-600/50 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95'
                }`}
              >
                {scanning ? '● Scanning…' : 'Start Scanning'}
              </button>
              <button
                onClick={() => {
                  setScanning(false);
                  stopStream();
                }}
                className="px-4 py-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium transition-all"
              >
                Stop
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />
          </div>
        </div>

        {/* Manual Lookup Section */}
        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-6">
          <h2 className="text-lg font-semibold text-emerald-900 mb-3">Manual Entry</h2>
          <p className="text-sm text-emerald-700/80 mb-4">Paste ticket code to look up and check in</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.querySelector('input') as HTMLInputElement;
              const text = input.value.trim();
              const c = extractCodeFromText(text) || text;
              if (c) {
                setCode(c);
                fetchDetails(c, true);
                input.value = '';
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Paste ticket code (e.g., TKT_abc1234)"
              className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 active:scale-95 transition-all"
            >
              Check In
            </button>
          </form>
        </div>

        {/* Result Section */}
        {result && (
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 shadow-sm p-6 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-emerald-900">{result.event?.title}</h3>
                <p className="text-sm text-emerald-700/90">
                  {result.event?.date}{result.event?.time ? ` • ${result.event.time}` : ''}
                </p>
                <p className="text-sm text-emerald-700/80">{result.event?.venue}</p>
              </div>
              {result.booking?.checkedInAt && (
                <div className="text-right">
                  <div className="text-3xl">✓</div>
                  <div className="text-xs text-emerald-600 font-medium">Checked In</div>
                </div>
              )}
            </div>

            {checkInMessage && (
              <div
                className={`p-3 rounded-lg ${
                  checkInMessage.includes('Already')
                    ? 'bg-yellow-100 border border-yellow-300 text-yellow-800'
                    : 'bg-green-100 border border-green-300 text-green-800'
                }`}
              >
                <p className="text-sm font-medium">{checkInMessage}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-emerald-200">
              <div>
                <span className="text-emerald-700/80">Name:</span>
                <p className="font-medium text-emerald-900">{result.booking?.userName || 'Not provided'}</p>
              </div>
              <div>
                <span className="text-emerald-700/80">Tier:</span>
                <p className="font-medium text-emerald-900">{result.booking?.tier}</p>
              </div>
              <div>
                <span className="text-emerald-700/80">Quantity:</span>
                <p className="font-medium text-emerald-900">{result.booking?.quantity} ticket(s)</p>
              </div>
              <div>
                <span className="text-emerald-700/80">Amount:</span>
                <p className="font-medium text-emerald-900">KES {result.booking?.total}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-emerald-200">
              <code className="text-xs text-emerald-700 bg-emerald-100/60 px-2 py-1 rounded-md">
                {result.booking?.code}
              </code>
            </div>
          </div>
        )}

        {!result && code && !error && (
          <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
            <p className="text-sm text-blue-700">Looking up code: {code}</p>
          </div>
        )}
      </main>
    </div>
  );
}

function extractCodeFromText(text: string): string | null {
  // Look for patterns like TKT_xxxxx or similar
  const match = text.match(/TKT_[A-Z0-9]+/i);
  return match ? match[0].toUpperCase() : null;
}
