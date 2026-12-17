"use client";

import { useEffect, useRef, useState } from "react";

/** Live camera scanner. Calls `onScan` once, with the first QR code it reads. */
export function QrScanner({ onScan }: { onScan: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  const [error, setError] = useState<string>();

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;

    async function start() {
      try {
        const [{ default: jsQR }, media] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment", width: { ideal: 1280 } },
          }),
        ]);
        stream = media;
        const video = videoRef.current;
        if (stopped || !video) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = media;
        await video.play();

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });

        const tick = () => {
          if (stopped || !context) return;
          if (video.videoWidth) {
            // 800px is plenty for a QR code and keeps older phones quick.
            const scale = Math.min(1, 800 / video.videoWidth);
            canvas.width = video.videoWidth * scale;
            canvas.height = video.videoHeight * scale;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const frame = context.getImageData(0, 0, canvas.width, canvas.height);
            const found = jsQR(frame.data, frame.width, frame.height, {
              inversionAttempts: "dontInvert",
            });
            if (found?.data) {
              stopped = true;
              onScanRef.current(found.data);
              return;
            }
          }
          timer = setTimeout(tick, 120);
        };
        tick();
      } catch {
        if (!stopped) {
          setError("The camera is not available. Allow camera access, or type the code below.");
        }
      }
    }
    void start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  if (error) return <p role="alert" className="text-sm text-amber-300">{error}</p>;
  return (
    <video
      ref={videoRef}
      muted
      playsInline
      aria-label="Camera view. Point it at the customer's QR code."
      className="bg-ink-950 aspect-square w-full rounded-xl object-cover"
    />
  );
}
