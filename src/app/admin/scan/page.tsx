'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Smartphone, AlertCircle, Home, CheckCircle, AlertTriangle, Key } from 'lucide-react';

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
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);

  // Comprehensive mobile device detection
  function isMobileDevice() {
    if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
    
    // Check user agent for mobile indicators
    const ua = navigator.userAgent || '';
    const isUAMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Silk/i.test(ua);
    
    // Check userAgentData API (modern approach)
    const isUADataMobile = (navigator as any).userAgentData?.mobile === true;
    
    // Check touch capability
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const touchPoints = (navigator as any).maxTouchPoints || (navigator as any).msMaxTouchPoints || 0;
    
    // Check for orientation support (more reliable for mobile)
    const hasOrientation = 'orientation' in window && typeof window.orientation === 'number';
    
    // At least 2 of these checks should indicate mobile
    const mobileIndicators = [
      isUAMobile,
      isUADataMobile,
      isCoarse,
      touchPoints > 1,
      hasOrientation,
    ];
    
    const mobileScore = mobileIndicators.filter(Boolean).length;
    
    // Also check for common laptop/desktop patterns that should NOT match
    const isDesktop = /Windows|Macintosh|Linux|X11/i.test(ua) && !/Android|iPhone|iPad|iPod/i.test(ua);
    
    return mobileScore >= 2 && !isDesktop;
  }

  // Check for camera availability
  useEffect(() => {
    const checkCamera = async () => {
      try {
        const devices = navigator.mediaDevices ? 
          await navigator.mediaDevices.enumerateDevices() : 
          [];
        const hasVideoInput = devices.some(device => device.kind === 'videoinput');
        setHasCamera(hasVideoInput);
      } catch {
        setHasCamera(false);
      }
    };
    
    checkCamera();
  }, []);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.push('/sign-in');
    }
  }, [loading, user, router]);

  // Check device type on mount
  useEffect(() => {
    const mobileStatus = isMobileDevice();
    setIsMobile(mobileStatus);
  }, []);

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
      
      // Validate EventAST ticket format
      if (!isEventASTTicket(foundCode)) {
        setError('Invalid ticket format. Only EventAST (EVTAST_*) tickets are accepted.');
        return;
      }
      
      const url = `/backend/bookings/${encodeURIComponent(foundCode)}${performCheckIn ? '?checkIn=true' : ''}`;
      const res = await fetch(url, { method: 'GET' });
      const isJson = res.headers.get('content-type')?.includes('application/json');
      const json = isJson ? await res.json() : null;
      if (!res.ok) {
        const errorMsg = (json && (json as any).error) || 'Lookup failed';
        // Check if it's a not found error
        if (res.status === 404) {
          throw new Error('EventAST ticket not found. Please verify the ticket code.');
        }
        throw new Error(errorMsg);
      }
      if (!isJson) throw new Error('Unexpected response');

      if (performCheckIn && json.checkInResult) {
        if (json.checkInResult.previouslyCheckedIn) {
          setCheckInMessage(`Already checked in on ${new Date(json.checkInResult.checkedInAt).toLocaleString()}`);
        } else {
          setCheckInMessage('Checked in successfully!');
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
    
    // Check if mobile device
    if (!isMobile) {
      setError('QR scanning is only available on mobile devices. Please use a smartphone or tablet to scan tickets.');
      return;
    }
    
    // Check camera availability
    if (hasCamera === false) {
      setError('No camera found on this device. Please ensure you have a camera and granted permission.');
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
      
      // Provide specific error messages based on error type
      if (msg.includes('NotAllowedError') || msg.includes('PermissionDenied')) {
        setError('Camera permission denied. Please:\n1. Close any overlays or bubbles from other apps\n2. Go to Settings > Apps > Permissions > Camera and enable it\n3. Try again');
      } else if (msg.includes('NotFoundError') || msg.includes('NotAvailable')) {
        setError('No camera available on this device.');
      } else if (msg.includes('NotSupportedError') || msg.includes('cross-origin')) {
        setError('Camera access not supported. Please ensure:\n1. You\'re using HTTPS (not HTTP)\n2. Your browser is Chrome, Firefox, or Safari\n3. The page is fully loaded');
      } else {
        setError(`Camera error: ${msg}\n\nTry: Close other apps, ensure HTTPS, or use manual entry below.`);
      }
      
      setScanning(false);
      stopStream();
    }
  }, [scanLoop, stopStream, isMobile, hasCamera]);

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

  // Desktop access restriction - Primary check
  if (isMobile === null) {
    // Still determining device type
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
          </div>
          <p className="text-lg text-gray-600">Loading scanner...</p>
        </div>
      </div>
    );
  }

  if (!isMobile) {
    // Desktop-only message
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white flex items-center justify-center p-4">
        <div className="max-w-2xl w-full space-y-8">
          {/* Header */}
          <button
            onClick={() => router.push('/admin')}
            className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
          >
            <Home size={20} />
            Back to Admin
          </button>

          {/* Desktop-only Message */}
          <div className="bg-white rounded-2xl shadow-lg border-2 border-gray-200 p-8 md:p-12 space-y-6 text-center">
            {/* Icon */}
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-blue-100">
              <Smartphone size={40} className="text-blue-600" />
            </div>

            {/* Main Message */}
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                Mobile Device Required
              </h1>
              <p className="text-lg text-gray-600">
                The QR code scanner is only available on mobile devices and tablets. 
                This ensures the best experience for checking in attendees at your event.
              </p>
            </div>

            {/* Instructions */}
            <div className="bg-emerald-50 rounded-xl p-6 text-left space-y-4">
              <p className="text-sm font-semibold text-emerald-900 uppercase tracking-wide">How to scan:</p>
              <ol className="space-y-3 text-emerald-900/80">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-200 text-emerald-700 text-sm font-semibold">
                    1
                  </span>
                  <span>Open this page on your smartphone or tablet</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-200 text-emerald-700 text-sm font-semibold">
                    2
                  </span>
                  <span>Tap the &quot;Start Scanning&quot; button</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-200 text-emerald-700 text-sm font-semibold">
                    3
                  </span>
                  <span>Grant camera permission when prompted</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-200 text-emerald-700 text-sm font-semibold">
                    4
                  </span>
                  <span>Point your camera at QR codes on tickets</span>
                </li>
              </ol>
            </div>

            {/* Alternatives */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
              <div className="flex gap-3">
                <AlertCircle className="text-yellow-600 flex-shrink-0 mt-1" size={20} />
                <div className="text-left">
                  <p className="font-semibold text-yellow-900 mb-1">Alternative Option</p>
                  <p className="text-sm text-yellow-800">
                    If you don&apos;t have a mobile device nearby, you can enter ticket codes manually using the form below on any device.
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Supported Devices */}
            <div className="text-sm text-gray-600 space-y-2">
              <p className="font-semibold text-gray-700">Supported devices:</p>
              <div className="flex flex-wrap justify-center gap-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 text-gray-700">
                  ✓ iOS (iPhone, iPad)
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 text-gray-700">
                  ✓ Android
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 text-gray-700">
                  ✓ Samsung
                </span>
              </div>
            </div>
          </div>

          {/* Manual Entry as fallback */}
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Key size={20} />
              Manual Entry (Desktop-ready)
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              You can manually enter EventAST ticket codes on any device below. Alternatively, use a smartphone to access the full QR scanner.
            </p>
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
                placeholder="Paste EventAST ticket: EVTAST_abc1234"
                className="flex-1 px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 active:scale-95 transition-all whitespace-nowrap"
              >
                Check In
              </button>
            </form>

            {result && (
              <div className="mt-6 rounded-lg border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-emerald-900">{result.event?.title}</h3>
                    <p className="text-sm text-emerald-700/90">
                      {result.event?.date}{result.event?.time ? ` • ${result.event.time}` : ''}
                    </p>
                  </div>
                  {result.booking?.checkedInAt && (
                    <div className="text-right">
                      <CheckCircle size={24} className="text-emerald-600" />
                    </div>
                  )}
                </div>
                {checkInMessage && (
                  <div
                    className={`p-2 rounded text-sm flex items-start gap-2 ${
                      checkInMessage.includes('Already')
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {checkInMessage.includes('Already') ? (
                      <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle size={16} className="flex-shrink-0 mt-0.5" />
                    )}
                    <span>{checkInMessage}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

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
                {scanning ? 'Scanning...' : 'Start Scanning'}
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
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 space-y-3">
                <div className="flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 animate-pulse" />
                  <p className="text-sm text-red-700 whitespace-pre-wrap flex-1">{error}</p>
                </div>
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-6">
            <h2 className="text-lg font-semibold text-emerald-900 mb-3 flex items-center gap-2">
              <Key size={20} />
              Manual Entry
            </h2>
          <p className="text-sm text-emerald-700/80 mb-4">Paste EventAST ticket code to look up and check in attendees</p>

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
              placeholder="Paste EventAST ticket: EVTAST_abc1234"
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
                  <CheckCircle size={32} className="text-emerald-600" />
                  <div className="text-xs text-emerald-600 font-medium mt-1">Checked In</div>
                </div>
              )}
            </div>

            {checkInMessage && (
              <div
                className={`p-3 rounded-lg flex items-start gap-2 ${
                  checkInMessage.includes('Already')
                    ? 'bg-yellow-100 border border-yellow-300 text-yellow-800'
                    : 'bg-green-100 border border-green-300 text-green-800'
                }`}
              >
                {checkInMessage.includes('Already') ? (
                  <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle size={18} className="flex-shrink-0 mt-0.5" />
                )}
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

function isEventASTTicket(code: string): boolean {
  // EventAST tickets must match the pattern E_AST_xxxxx_xxxx
  return /^E_AST_[A-Z0-9]+_[A-Z0-9]+$/i.test(code);
}

function extractCodeFromText(text: string): string | null {
  // Look for EventAST ticket patterns: E_AST_xxxxx_xxxx
  const match = text.match(/E_AST_[A-Z0-9]+_[A-Z0-9]+/i);
  return match ? match[0].toUpperCase() : null;
}
