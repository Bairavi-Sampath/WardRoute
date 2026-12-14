import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, QrCode, ScanLine } from 'lucide-react';
import { AlertBanner, Button, Input } from '@/components/ui';

interface QRScannerViewfinderProps {
  onDetected: (code: string) => void;
  isResolving?: boolean;
}

export function QRScannerViewfinder({
  onDetected,
  isResolving = false,
}: QRScannerViewfinderProps) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const submissionHandledRef = useRef(false);
  const readerId = 'wardroute-qr-reader';

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors on unmount
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, []);

  useEffect(() => {
    if (!isResolving) submissionHandledRef.current = false;
  }, [isResolving]);

  const startCamera = async () => {
    if (isResolving || cameraStarting || cameraActive) return;
    if (scannerRef.current) await stopScanner();
    setCameraError(null);
    setCameraStarting(true);
    try {
      const scanner = new Html5Qrcode(readerId);
      scannerRef.current = scanner;
      setCameraActive(true);
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (submissionHandledRef.current || isResolving) return;
          submissionHandledRef.current = true;
          void stopScanner();
          onDetected(decodedText);
        },
        () => {
          // Frame decode misses are normal while scanning
        },
      );
    } catch (error) {
      await stopScanner();
      const errorName =
        error instanceof DOMException || error instanceof Error
          ? error.name
          : '';
      setCameraError(
        errorName === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access in your browser settings, or enter the code below.'
          : errorName === 'NotFoundError'
            ? 'No camera was found on this device. Enter the code below or choose your starting location manually.'
            : 'The camera could not start. Check browser permissions and use a secure connection, or enter the code below.',
      );
    } finally {
      setCameraStarting(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim() || isResolving || submissionHandledRef.current) {
      return;
    }
    submissionHandledRef.current = true;
    onDetected(manualCode.trim());
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-brand-panel text-white shadow-lift">
        <div className="relative z-10 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-mint/80">
              <ScanLine className="h-3.5 w-3.5" />
              Camera scanner
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                cameraActive
                  ? 'bg-brand-mint/15 text-brand-mint'
                  : 'bg-white/10 text-white/50'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  cameraActive
                    ? 'animate-pulse-soft bg-brand-mint'
                    : 'bg-white/30'
                }`}
              />
              {cameraActive ? 'Scanning' : 'Idle'}
            </span>
          </div>

          <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black/25">
            <div
              id={readerId}
              className={cameraActive ? 'min-h-[300px] w-full' : 'hidden'}
            />

            {!cameraActive && (
              <div className="relative flex min-h-[300px] flex-col items-center justify-center gap-4 p-6 text-center">
                {/* Viewfinder corner brackets */}
                <div className="pointer-events-none absolute inset-8 sm:inset-12">
                  {[
                    'left-0 top-0 border-l-2 border-t-2 rounded-tl-xl',
                    'right-0 top-0 border-r-2 border-t-2 rounded-tr-xl',
                    'left-0 bottom-0 border-b-2 border-l-2 rounded-bl-xl',
                    'right-0 bottom-0 border-b-2 border-r-2 rounded-br-xl',
                  ].map((corner) => (
                    <span
                      key={corner}
                      className={`absolute h-8 w-8 border-brand-mint/50 ${corner}`}
                      aria-hidden="true"
                    />
                  ))}
                  <span className="absolute inset-x-6 top-1/2 h-px bg-brand-mint/20" />
                </div>

                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-brand-mint ring-1 ring-white/10">
                  <QrCode className="h-7 w-7" />
                </span>
                <div className="relative z-10 max-w-[260px] space-y-1.5">
                  <p className="text-[15px] font-bold text-white">
                    Point at a WardRoute sign
                  </p>
                  <p className="text-xs leading-relaxed text-white/50">
                    The code on the wall identifies your exact floor, wing, and
                    starting point.
                  </p>
                </div>
                <Button
                  variant="teal"
                  onClick={() => void startCamera()}
                  isLoading={cameraStarting}
                  disabled={isResolving}
                >
                  <Camera className="h-4 w-4" />
                  {cameraStarting ? 'Starting camera' : 'Enable camera'}
                </Button>
              </div>
            )}
          </div>

          {cameraActive && (
            <div className="mt-3 flex justify-center">
              <Button
                variant="outline"
                size="sm"
                className="border-white/15 bg-white/5 text-white hover:border-white/30 hover:bg-white/10 hover:text-white"
                onClick={() => void stopScanner()}
                disabled={isResolving}
              >
                <CameraOff className="h-4 w-4" />
                Stop camera
              </Button>
            </div>
          )}
        </div>
      </div>

      {cameraError && (
        <AlertBanner variant="warning" title="Camera unavailable">
          {cameraError}
        </AlertBanner>
      )}

      <form
        onSubmit={handleManualSubmit}
        className="rounded-2xl border border-slate-200/80 bg-surface-card p-4 shadow-soft sm:p-5"
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
          Or type the short code
        </p>
        <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-end">
          <Input
            aria-label="Manual QR code entry"
            placeholder="e.g. WR-F1-ENTRANCE or F1-ER"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            className="font-mono"
            disabled={isResolving}
          />
          <Button
            type="submit"
            isLoading={isResolving}
            disabled={!manualCode.trim()}
            className="shrink-0"
          >
            <QrCode className="h-4 w-4" />
            Identify location
          </Button>
        </div>
      </form>

    </div>
  );
}
