import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

const TARGET_SIZE = 400;

const cropAndCompressSource = (sourceWidth, sourceHeight, drawFn) => {
  const canvas = document.createElement('canvas');
  canvas.width = TARGET_SIZE;
  canvas.height = TARGET_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image processor.');
  }

  const minSide = Math.min(sourceWidth, sourceHeight);
  const sx = Math.max(0, (sourceWidth - minSide) / 2);
  const sy = Math.max(0, (sourceHeight - minSide) / 2);

  drawFn(ctx, sx, sy, minSide);
  return canvas.toDataURL('image/jpeg', 0.84);
};

const fileToCompressedDataUrl = (file) =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, or WEBP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image must be under 10 MB.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const dataUrl = cropAndCompressSource(
          img.naturalWidth || img.width,
          img.naturalHeight || img.height,
          (ctx, sx, sy, minSide) => {
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, TARGET_SIZE, TARGET_SIZE);
          }
        );
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load the selected image.'));
    };
    img.src = objectUrl;
  });

export const ProfilePhotoModal = ({
  isOpen,
  onClose,
  currentImage,
  userName,
  isUploading,
  onSavePhoto,
}) => {
  const [step, setStep] = useState('menu'); // 'menu' | 'camera'
  const [cameraError, setCameraError] = useState('');
  const [startingCamera, setStartingCamera] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const libraryInputRef = useRef(null);
  const nativeCameraInputRef = useRef(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopCameraStream();
    setStep('menu');
    setCameraError('');
    onClose();
  }, [onClose, stopCameraStream]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setStep('menu');
      setCameraError('');
    }
    return () => stopCameraStream();
  }, [isOpen, stopCameraStream]);

  const startLiveCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      nativeCameraInputRef.current?.click();
      return;
    }

    setStep('camera');
    setStartingCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access or use device camera / library below.'
          : 'No live camera detected on this browser. You can still use your device camera or choose from library.'
      );
    } finally {
      setStartingCamera(false);
    }
  };

  const handleCaptureAndUpload = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera preview is still loading. Please try again.');
      return;
    }
    try {
      const dataUrl = cropAndCompressSource(
        video.videoWidth,
        video.videoHeight,
        (ctx, sx, sy, minSide) => {
          // Mirror horizontally to match preview
          ctx.translate(TARGET_SIZE, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, TARGET_SIZE, TARGET_SIZE);
        }
      );
      stopCameraStream();
      await onSavePhoto(dataUrl);
      handleClose();
    } catch (err) {
      setCameraError(err?.message || 'Failed to capture photo.');
    }
  };

  const handleFilePicked = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      stopCameraStream();
      await onSavePhoto(dataUrl);
      handleClose();
    } catch (err) {
      setCameraError(err?.message || 'Could not process the selected image.');
    }
  };

  const handleRemovePhoto = async () => {
    await onSavePhoto('');
    handleClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={step === 'camera' ? 'Take Profile Photo' : 'Update Profile Picture'}
      subtitle={
        step === 'camera'
          ? 'Click "Capture & Upload" to take your picture and save it right away.'
          : 'Open your camera to snap a photo or upload an existing picture from your library.'
      }
      size="sm"
    >
      {/* Hidden File Inputs */}
      <input
        ref={libraryInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleFilePicked}
      />
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={handleFilePicked}
      />

      {step === 'menu' ? (
        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5E7EB] bg-[#F8F9FC] p-5 dark:border-slate-800 dark:bg-slate-800/40">
            <Avatar src={currentImage} name={userName} size="xl" className="h-24 w-24 text-2xl shadow-md" />
            <p className="mt-2.5 text-sm font-semibold text-[#172033] dark:text-white">
              {userName}
            </p>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Square center-cropped &amp; optimized automatically
            </p>
          </div>

          {cameraError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {cameraError}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isUploading}
              onClick={startLiveCamera}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF]/70 p-4 text-center transition-all hover:border-[#4338CA] hover:bg-[#EEF2FF] disabled:opacity-50 cursor-pointer dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:hover:bg-indigo-950/60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#4338CA] text-white shadow-xs">
                <Camera className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#172033] dark:text-white">
                  Open Camera
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                  Click &amp; upload live photo
                </p>
              </div>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => libraryInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-center transition-all hover:border-[#4338CA]/50 hover:bg-[#F8F9FC] disabled:opacity-50 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D] dark:bg-emerald-950/50 dark:text-emerald-400">
                {isUploading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <ImagePlus className="h-5 w-5" />
                )}
              </span>
              <div>
                <p className="text-sm font-semibold text-[#172033] dark:text-white">
                  Upload from Library
                </p>
                <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                  Choose existing picture
                </p>
              </div>
            </button>
          </div>

          {currentImage && (
            <button
              type="button"
              disabled={isUploading}
              onClick={handleRemovePhoto}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Current Photo
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-slate-950 dark:border-slate-800">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full -scale-x-100 object-cover"
            />
            {startingCamera && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 text-white">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="text-xs">Starting camera...</span>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p>{cameraError}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => nativeCameraInputRef.current?.click()}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Use Device Camera
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => libraryInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload from Library
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => {
                stopCameraStream();
                setCameraError('');
                setStep('menu');
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            <Button
              onClick={handleCaptureAndUpload}
              loading={isUploading}
              disabled={startingCamera || Boolean(cameraError)}
            >
              <Camera className="h-4 w-4" />
              Capture &amp; Upload
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};
