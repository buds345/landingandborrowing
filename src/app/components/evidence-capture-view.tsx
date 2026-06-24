import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Camera, MapPin, Clock, CheckCircle2, Upload, X, RefreshCw } from 'lucide-react';
import { Evidence } from '../App';
import { Button } from './ui/button';

interface EvidenceCaptureViewProps {
  type: 'handover' | 'return';
  onBack: () => void;
  onCapture: (evidence: Evidence) => void;
}

export function EvidenceCaptureView({ type, onBack, onCapture }: EvidenceCaptureViewProps) {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isCapturing, setIsCapturing] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [capturedAt, setCapturedAt] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFromCamera, setIsFromCamera] = useState(false);
  const [conditionChecked, setConditionChecked] = useState(false);
  const [notes, setNotes] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Grab GPS as soon as component mounts
  useEffect(() => {
    getLocation();
  }, []);

  // returns a promise that resolves once location state is updated (or error)
  const getLocation = (): Promise<void> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setLocationError('Geolocation not supported by your browser');
        resolve();
        return;
      }
      setIsLocating(true);
      setLocationError('');
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          let address = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          // Try reverse geocoding via a free public API
          try {
            const resp = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
            );
            if (resp.ok) {
              const data = await resp.json();
              address = data.display_name?.split(',').slice(0, 3).join(',') || address;
            }
          } catch {
            // Fall back to coordinates
          }
          setLocation({ lat: latitude, lng: longitude, address });
          setIsLocating(false);
          resolve();
        },
        (err) => {
          setLocationError(`Location unavailable: ${err.message}`);
          setIsLocating(false);
          resolve();
        },
        { timeout: 10000, maximumAge: 30000 }
      );
    });
  };

  // --- Camera ---
  const openCamera = async () => {
    setCameraError('');
    setShowCamera(true);
    setIsCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => setIsCameraReady(true);
      }
    } catch (err: any) {
      setCameraError('Camera access denied. Please use "Upload Photo" instead.');
    }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setShowCamera(false);
    setIsCameraReady(false);
    setCameraError('');
  };

  const captureSnapshot = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    setIsCapturing(true);
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImage(dataUrl);
    setCapturedAt(new Date().toISOString());
    setIsFromCamera(true);
    closeCamera();
    setIsCapturing(false);
  };

  // --- Gallery file picker ---
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCapturedImage(ev.target?.result as string);
      setCapturedAt(new Date().toISOString());
      setIsFromCamera(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // --- Submit ---
  const handleConfirm = async () => {
    if (!capturedImage || isSubmitting) return;
    setIsSubmitting(true);

    // ensure we have a recent location before sending
    if (!location) {
      await getLocation();
    }

    const evidence: Evidence = {
      id: `ev${Date.now()}`,
      type,
      imageUrl: capturedImage,
      timestamp: capturedAt || new Date().toISOString(),
      location: location ?? { lat: 0, lng: 0, address: 'Location unavailable' },
      conditionChecked,
      notes,
      isFromCamera,
    };

    onCapture(evidence);
    setIsSubmitting(false);
  };

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-ZA', {
        dateStyle: 'medium', timeStyle: 'short'
      });
    } catch {
      return iso;
    }
  };

  // ---- Camera overlay ----
  if (showCamera) {
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col">
        <div className="flex items-center justify-between p-4 bg-black/80">
          <h2 className="text-white font-semibold">
            {type === 'handover' ? 'Handover Photo' : 'Return Photo'}
          </h2>
          <button onClick={closeCamera} className="text-white hover:text-gray-300 p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        {cameraError ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <Camera className="w-16 h-16 text-gray-500 mb-4" />
            <p className="text-white mb-6">{cameraError}</p>
            <Button onClick={closeCamera} variant="outline" className="text-white border-white hover:bg-white/10">
              Back
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 relative min-h-0 overflow-hidden">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              {!isCameraReady && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
              {/* Viewfinder guide */}
              {isCameraReady && (
                <div className="absolute inset-8 border-2 border-white/40 rounded-lg pointer-events-none" />
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <div className="p-6 bg-black flex items-center justify-center gap-10">
              <button onClick={closeCamera} className="text-gray-400 hover:text-white transition-colors">
                <X className="w-8 h-8" />
              </button>
              <button
                onClick={captureSnapshot}
                disabled={!isCameraReady || isCapturing}
                className="w-20 h-20 rounded-full bg-white border-4 border-gray-300 hover:bg-gray-100 disabled:opacity-40 transition-all active:scale-90 shadow-lg"
                aria-label="Capture photo"
              />
              <button onClick={openCamera} className="text-gray-400 hover:text-white transition-colors">
                <RefreshCw className="w-8 h-8" />
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // ---- Main View ----
  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />

      {/* Header */}
      <div className="bg-gray-800 text-white p-4 flex items-center gap-3">
        <button onClick={onBack} className="hover:bg-gray-700 rounded-full p-1 transition-colors">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h2 className="text-white font-semibold">
            {type === 'handover' ? 'Item Handover' : 'Item Return'}
          </h2>
          <p className="text-sm text-gray-300">Capture evidence photo</p>
        </div>
      </div>

      {/* Image Preview / Placeholder */}
      <div className="flex-1 flex items-center justify-center bg-gray-900 relative min-h-0">
        {capturedImage ? (
          <div className="w-full h-full relative">
            <img src={capturedImage} alt="Captured evidence" className="w-full h-full object-contain" />
            {/* Timestamp overlay */}
            {capturedAt && (
              <div className="absolute bottom-3 left-3 bg-black/70 rounded-lg px-3 py-1.5 text-white text-xs flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3" />
                  {formatTimestamp(capturedAt)}
                </div>
                {isFromCamera && (
                  <div className="flex items-center gap-1.5 text-green-400 font-medium">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified Live Camera
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="text-center px-6">
            <Camera className="w-24 h-24 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-6">Take or upload a clear photo of the item</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl px-5 py-3 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload
              </button>
              <button
                onClick={openCamera}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-5 py-3 transition-colors"
              >
                <Camera className="w-4 h-4" />
                Camera
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* Info & Actions Panel */}
      <div className="bg-white p-4 space-y-3" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
        {/* Condition Confirmation */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-3">
          <label className="flex items-start gap-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={conditionChecked}
              onChange={(e) => setConditionChecked(e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 font-medium">
              I confirm the item condition matches the photo provided
            </span>
          </label>
          
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Condition Notes / Damages
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. slight scratch on handle, missing 1 glass from crate..."
              className="w-full bg-white border border-gray-200 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none min-h-[60px]"
            />
          </div>
        </div>

        {/* Evidence Requirements Checklist */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
          <h3 className="text-blue-900 font-semibold text-sm mb-2">Evidence Requirements</h3>
          <div className="space-y-1.5 text-sm text-blue-800">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <span>Clear photo of the item</span>
              {capturedImage && <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto" />}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <span>
                {capturedAt
                  ? <span className="font-medium text-green-700">{formatTimestamp(capturedAt)}</span>
                  : 'Automatic timestamp'}
              </span>
              {capturedAt && <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto" />}
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <span className="flex-1 truncate">
                {isLocating
                  ? <span className="text-gray-500 italic">Getting location...</span>
                  : location
                    ? <span className="font-medium text-green-700">{location.address}</span>
                    : locationError
                      ? <span className="text-red-500 text-xs">{locationError}</span>
                      : 'GPS location capture'}
              </span>
              {location && <CheckCircle2 className="w-4 h-4 text-green-600 ml-auto" />}
              {locationError && (
                <button onClick={getLocation} className="text-xs text-blue-600 underline ml-auto whitespace-nowrap">
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          {!capturedImage ? (
            <div className="flex gap-2">
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="flex-1 h-12"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Photo
              </Button>
              <Button
                onClick={openCamera}
                className="flex-1 bg-blue-600 hover:bg-blue-700 h-12"
              >
                <Camera className="w-4 h-4 mr-2" />
                Take Photo
              </Button>
            </div>
          ) : (
            <>
              <Button
                onClick={handleConfirm}
                disabled={isSubmitting || !conditionChecked}
                className={`w-full h-12 ${conditionChecked ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-300'}`}
              >
                <CheckCircle2 className="w-5 h-5 mr-2" />
                {isSubmitting ? 'Submitting...' : 'Confirm & Submit Evidence'}
              </Button>
              <div className="flex gap-2">
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="flex-1 h-10 text-sm"
                >
                  <Upload className="w-4 h-4 mr-1" /> Gallery
                </Button>
                <Button
                  onClick={openCamera}
                  variant="outline"
                  className="flex-1 h-10 text-sm"
                >
                  <Camera className="w-4 h-4 mr-1" /> Retake
                </Button>
              </div>
            </>
          )}
        </div>

        {/* GPS status note */}
        {!location && !isLocating && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3">
            <p className="text-sm text-yellow-800">
              📍 Allow location access for GPS evidence. Evidence can still be submitted without it.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
