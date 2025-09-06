import { useState, useCallback, useRef } from "react";
import { Camera } from "react-native-vision-camera";
import RNFS from "react-native-fs";
import { FrameQuality } from "../types/declarations";
import { DocumentProcessor } from "../utils/documentProcessor";

export interface UseCaptureConfig {
  camera: React.RefObject<Camera>;
  quality?: number;
  enableRevalidation?: boolean;
  onCaptureSuccess?: (path: string, quality: FrameQuality) => void;
  onCaptureError?: (error: Error) => void;
}

export const useCapture = (config: UseCaptureConfig) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [lastCapturedPhoto, setLastCapturedPhoto] = useState<string | null>(
    null
  );

  const countdownIntervalRef = useRef<NodeJS.Timeout>();

  const capturePhoto = useCallback(
    async (
      autoCapture = false,
      expectedQuality?: FrameQuality
    ): Promise<string | null> => {
      if (!config.camera.current || isCapturing) {
        return null;
      }

      try {
        setIsCapturing(true);

        // Start countdown for auto-capture
        if (autoCapture) {
          await startCountdown(3);
        }

        // Take photo
        const photo = await config.camera.current.takePhoto({
          enableShutterSound: false,
        });

        // Generate unique filename with timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const filename = `passport_${timestamp}.jpg`;
        const documentsPath = RNFS.DocumentDirectoryPath;
        const destinationPath = `${documentsPath}/${filename}`;

        // Move photo to documents directory
        await RNFS.moveFile(photo.path, destinationPath);

        // Revalidate captured photo if enabled
        if (config.enableRevalidation) {
          const isValid = await revalidateCapturedPhoto(
            destinationPath,
            expectedQuality
          );
          if (!isValid) {
            // Delete invalid photo
            await RNFS.unlink(destinationPath);
            throw new Error("Captured photo failed quality validation");
          }
        }

        setLastCapturedPhoto(destinationPath);

        // Get final quality score for filename
        let qualityScore = expectedQuality?.qualityScore || 0;
        if (config.enableRevalidation && destinationPath) {
          const imageData = await getImageDataFromPath(destinationPath);
          const revalidatedQuality = await DocumentProcessor.processFrame(
            imageData,
            1920, // Assume high-res capture
            1080,
            {}
          );
          qualityScore = revalidatedQuality.qualityScore;
        }

        // Rename file with quality score
        const qualityFilename = `passport_${timestamp}_q${qualityScore}.jpg`;
        const qualityPath = `${documentsPath}/${qualityFilename}`;
        await RNFS.moveFile(destinationPath, qualityPath);

        config.onCaptureSuccess?.(
          qualityPath,
          expectedQuality || {
            blur: false,
            glare: false,
            alignment: false,
            areaScope: false,
            textDetected: true,
            mrzDetected: true,
            blurScore: 100,
            glarePercentage: 5,
            alignmentAngle: 0,
            coveragePercentage: 85,
            documentDetected: true,
            qualityScore,
            textBlocks: [],
          }
        );

        return qualityPath;
      } catch (error) {
        const errorObj =
          error instanceof Error ? error : new Error(String(error));
        config.onCaptureError?.(errorObj);
        return null;
      } finally {
        setIsCapturing(false);
        setCountdown(0);
      }
    },
    [config, isCapturing]
  );

  const startCountdown = useCallback(async (seconds: number): Promise<void> => {
    return new Promise((resolve) => {
      setCountdown(seconds);

      countdownIntervalRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (countdownIntervalRef.current) {
              clearInterval(countdownIntervalRef.current);
            }
            resolve();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    });
  }, []);

  const revalidateCapturedPhoto = useCallback(
    async (
      photoPath: string,
      expectedQuality?: FrameQuality
    ): Promise<boolean> => {
      try {
        // Read captured photo and convert to base64
        const imageData = await getImageDataFromPath(photoPath);

        // Re-analyze the captured photo
        const quality = await DocumentProcessor.processFrame(
          imageData,
          1920, // High-res capture dimensions
          1080,
          {}
        );

        // Check if quality meets minimum standards
        const isValid =
          quality.documentDetected &&
          quality.textDetected &&
          quality.mrzDetected &&
          !quality.blur &&
          !quality.glare &&
          quality.qualityScore >= 70; // Minimum quality for saved photos

        return isValid;
      } catch (error) {
        console.error("Photo revalidation failed:", error);
        return false;
      }
    },
    []
  );

  const getImageDataFromPath = useCallback(
    async (path: string): Promise<string> => {
      try {
        const base64 = await RNFS.readFile(path, "base64");
        return `data:image/jpeg;base64,${base64}`;
      } catch (error) {
        console.error("Failed to read image file:", error);
        return "";
      }
    },
    []
  );

  const cancelCapture = useCallback(() => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
    }
    setIsCapturing(false);
    setCountdown(0);
  }, []);

  const clearLastPhoto = useCallback(() => {
    setLastCapturedPhoto(null);
  }, []);

  const deletePhoto = useCallback(
    async (path: string): Promise<boolean> => {
      try {
        await RNFS.unlink(path);
        if (lastCapturedPhoto === path) {
          setLastCapturedPhoto(null);
        }
        return true;
      } catch (error) {
        console.error("Failed to delete photo:", error);
        return false;
      }
    },
    [lastCapturedPhoto]
  );

  return {
    capturePhoto,
    isCapturing,
    countdown,
    lastCapturedPhoto,
    cancelCapture,
    clearLastPhoto,
    deletePhoto,
    revalidateCapturedPhoto,
  };
};
