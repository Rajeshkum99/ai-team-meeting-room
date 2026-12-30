import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus = 'loading' | 'active' | 'denied' | 'unavailable';
export type CameraFacing = 'user' | 'environment';

function isInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function useCamera(enabled: boolean) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<CameraFacing>('user');
  const [status, setStatus] = useState<CameraStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopTracks();
      setStatus('unavailable');
      setErrorMessage(null);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setStatus('unavailable');
      setErrorMessage(
        window.isSecureContext
          ? 'No camera API available in this browser.'
          : 'Camera requires HTTPS or localhost.'
      );
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setErrorMessage(null);

    const requestStream = async (): Promise<MediaStream> => {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (firstErr) {
        const name = firstErr instanceof DOMException ? firstErr.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          throw firstErr;
        }
        // Fallback for single-camera desktops/phones that reject facingMode/resolution hints
        return navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
    };

    const start = async () => {
      stopTracks();
      try {
        const stream = await requestStream();

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
          videoRef.current.playsInline = true;
          await videoRef.current.play().catch(() => {
            // Autoplay might wait for first interaction in strict browsers.
          });
        }
        setStatus('active');
        setErrorMessage(null);
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('denied');
          setErrorMessage(
            isInIframe()
              ? 'Camera blocked by embedded preview. Open the app on HTTPS or localhost.'
              : 'Camera permission denied. Allow camera in browser site settings.'
          );
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setStatus('unavailable');
          setErrorMessage('No camera detected on this device.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setStatus('unavailable');
          setErrorMessage('Camera is busy in another app or tab.');
        } else {
          setStatus('unavailable');
          setErrorMessage('Camera could not start. Tap to retry.');
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      stopTracks();
    };
  }, [enabled, facing, attempt, stopTracks]);

  const flipCamera = useCallback(() => {
    setFacing((prev) => (prev === 'user' ? 'environment' : 'user'));
  }, []);

  const retryCamera = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  return {
    videoRef,
    facing,
    status,
    errorMessage,
    flipCamera,
    retryCamera,
    stopCamera: stopTracks,
  };
}
