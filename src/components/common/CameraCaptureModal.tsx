import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, X, AlertTriangle } from 'lucide-react';
import { OptimizedPhotoResult, optimizePhotoAndComputeHash } from '../../lib/dhash';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (result: OptimizedPhotoResult) => void;
  title?: string;
  guideText?: string;
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  title = 'Verify Visit Premises Photo',
  guideText = 'Position the customer entrance door, house number, or electricity meter in frame.',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [hasStream, setHasStream] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [computedResult, setComputedResult] = useState<OptimizedPhotoResult | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setCapturedPreview(null);
      setComputedResult(null);
      setErrorMsg(null);
      return;
    }

    startCamera();

    return () => {
      stopStream();
    };
  }, [isOpen]);

  const startCamera = async () => {
    setErrorMsg(null);
    setCapturedPreview(null);
    setComputedResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Direct video streaming not supported in this browser environment. Using native camera capture.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setHasStream(true);
    } catch (err: any) {
      console.warn('Camera stream error:', err);
      setErrorMsg(
        err.name === 'NotAllowedError'
          ? 'Camera permission was denied. Please allow camera access in browser permissions or use native camera capture below.'
          : 'Unable to start camera stream. Use standard device camera capture.'
      );
      setHasStream(false);
    }
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setHasStream(false);
  };

  const handleSnap = async () => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    setIsProcessing(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 800;
      canvas.height = video.videoHeight || 600;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const rawDataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedPreview(rawDataUrl);

      // Stop camera stream while reviewing preview
      stopStream();

      // Optimize down to 800px and compute dHash
      const optimized = await optimizePhotoAndComputeHash(rawDataUrl, 800, 0.82);
      setComputedResult(optimized);
    } catch (err: any) {
      setErrorMsg('Failed to process image: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNativeCameraChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const optimized = await optimizePhotoAndComputeHash(file, 800, 0.82);
      setCapturedPreview(optimized.dataUrl);
      setComputedResult(optimized);
    } catch (err: any) {
      setErrorMsg('Failed to process camera photo: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = () => {
    if (computedResult) {
      onCapture(computedResult);
      onClose();
    }
  };

  const handleRetake = () => {
    setCapturedPreview(null);
    setComputedResult(null);
    startCamera();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-white">
          <div>
            <h3 className="text-base font-bold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">In-app camera only · Gallery picker disabled</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Close Camera"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder / Preview Body */}
        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[340px] overflow-hidden">
          {capturedPreview ? (
            <div className="relative w-full h-full flex items-center justify-center bg-black">
              <img
                src={capturedPreview}
                alt="Captured premises"
                className="max-h-[380px] w-auto object-contain"
              />
              {computedResult && (
                <div className="absolute bottom-3 left-3 right-3 bg-black/75 backdrop-blur-md rounded-lg p-2.5 text-white text-xs border border-white/10 space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-emerald-400 font-semibold">dHash Fingerprint:</span>
                    <span className="text-amber-300 tracking-wider">{computedResult.dHash}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300 text-[11px]">
                    <span>Resolution: {computedResult.width}×{computedResult.height}px</span>
                    <span>Ready for anti-tamper verification</span>
                  </div>
                </div>
              )}
            </div>
          ) : hasStream ? (
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover max-h-[420px]"
              />
              {/* Guidelines reticle */}
              <div className="absolute inset-8 border-2 border-dashed border-white/60 rounded-xl pointer-events-none flex flex-col justify-between p-3">
                <div className="flex justify-between text-white/70 text-[10px] font-mono tracking-wider uppercase">
                  <span>PTCL KnockTrace Lens</span>
                  <span>Live Stream</span>
                </div>
                <div className="text-center text-white/90 text-xs bg-black/40 backdrop-blur-xs py-1 rounded px-2 self-center">
                  {guideText}
                </div>
                <div className="flex justify-between text-white/70 text-[10px] font-mono">
                  <span>800px Auto-Resize</span>
                  <span>dHash Active</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-white space-y-4 max-w-sm">
              <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-sm text-slate-200">{errorMsg || 'Initializing camera...'}</p>
              
              {/* Native Camera input fallback with capture="environment" to prohibit gallery */}
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#00843D] text-white rounded-xl text-sm font-semibold cursor-pointer shadow-lg hover:bg-[#006B32] transition-colors w-full">
                <Camera className="w-4 h-4" />
                Launch Native Device Camera
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleNativeCameraChange}
                />
              </label>
              <p className="text-[11px] text-slate-400">Forces device camera shutter · No photo album allowed</p>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="p-4 bg-white border-t border-slate-200">
          {capturedPreview ? (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleRetake}
                disabled={isProcessing}
                className="flex-1 py-3 px-4 border border-slate-300 rounded-xl font-semibold text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Retake Photo
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isProcessing || !computedResult}
                className="flex-1 py-3 px-4 bg-[#00843D] text-white rounded-xl font-semibold text-sm hover:bg-[#006B32] flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Check className="w-4 h-4" />
                Confirm & Attach Photo
              </button>
            </div>
          ) : hasStream ? (
            <div className="flex items-center justify-center py-2">
              <button
                type="button"
                onClick={handleSnap}
                disabled={isProcessing}
                className="w-18 h-18 rounded-full border-4 border-[#00843D] p-1 flex items-center justify-center bg-white shadow-lg active:scale-95 transition-transform"
                aria-label="Capture Shutter"
              >
                <div className="w-14 h-14 rounded-full bg-[#00843D] flex items-center justify-center">
                  <Camera className="w-6 h-6 text-white" />
                </div>
              </button>
            </div>
          ) : (
            <div className="text-center">
              <button
                type="button"
                onClick={onClose}
                className="text-xs text-slate-500 hover:text-slate-800 underline"
              >
                Cancel and return to form
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
