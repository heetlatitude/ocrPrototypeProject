import { useState, useCallback, useRef, useEffect } from "react";
import { FrameQuality } from "../types/declarations";
import { DEFAULT_PROCESSING_CONFIG } from "../constants";
import { DocumentProcessor } from "../utils/documentProcessor";

export interface UseFrameProcessorConfig {
  frameProcessingFPS?: number;
  rollingWindowSize?: number;
  consecutiveGoodFrames?: number;
  qualityPassPercentage?: number;
  debugMode?: boolean;
  onAutoCapture?: () => void;
  onQualityUpdate?: (quality: FrameQuality) => void;
}

export const useFrameProcessor = (config: UseFrameProcessorConfig = {}) => {
  const processingConfig = { ...DEFAULT_PROCESSING_CONFIG, ...config };

  const [isProcessing, setIsProcessing] = useState(false);
  const [currentQuality, setCurrentQuality] = useState<FrameQuality | null>(
    null
  );
  const [rollingWindow, setRollingWindow] = useState<FrameQuality[]>([]);
  const [consecutiveGoodCount, setConsecutiveGoodCount] = useState(0);
  const [frameRate, setFrameRate] = useState(0);

  const lastProcessTimeRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const frameRateIntervalRef = useRef<NodeJS.Timeout>();

  // Calculate frame rate
  useEffect(() => {
    frameRateIntervalRef.current = setInterval(() => {
      setFrameRate(frameCountRef.current);
      frameCountRef.current = 0;
    }, 1000);

    return () => {
      if (frameRateIntervalRef.current) {
        clearInterval(frameRateIntervalRef.current);
      }
    };
  }, []);

  const processFrame = useCallback(
    async (
      imageData: string,
      width: number,
      height: number
    ): Promise<FrameQuality | null> => {
      const now = Date.now();
      const timeSinceLastProcess = now - lastProcessTimeRef.current;
      const minProcessInterval = 1000 / processingConfig.frameProcessingFPS;

      // Throttle processing based on FPS
      if (timeSinceLastProcess < minProcessInterval) {
        return currentQuality;
      }

      if (isProcessing) {
        return currentQuality;
      }

      try {
        setIsProcessing(true);
        frameCountRef.current++;
        lastProcessTimeRef.current = now;

        // Process frame for quality metrics
        const quality = await DocumentProcessor.processFrame(
          imageData,
          width,
          height,
          processingConfig
        );

        setCurrentQuality(quality);
        config.onQualityUpdate?.(quality);

        // Update rolling window
        setRollingWindow((prev) => {
          const newWindow = [...prev, quality];
          if (newWindow.length > processingConfig.rollingWindowSize) {
            newWindow.shift();
          }
          return newWindow;
        });

        // Check for auto-capture conditions
        checkAutoCapture(quality);

        return quality;
      } catch (error) {
        if (processingConfig.debugMode) {
          console.error("Frame processing error:", error);
        }
        return null;
      } finally {
        setIsProcessing(false);
      }
    },
    [isProcessing, currentQuality, processingConfig, config]
  );

  const checkAutoCapture = useCallback(
    (quality: FrameQuality) => {
      const isGoodFrame = isFrameGoodForCapture(quality);

      if (isGoodFrame) {
        setConsecutiveGoodCount((prev) => {
          const newCount = prev + 1;

          // Trigger auto-capture if we have enough consecutive good frames
          if (newCount >= processingConfig.consecutiveGoodFrames) {
            config.onAutoCapture?.();
            return 0; // Reset after capture
          }

          return newCount;
        });
      } else {
        setConsecutiveGoodCount(0);
      }
    },
    [processingConfig.consecutiveGoodFrames, config]
  );

  const isFrameGoodForCapture = useCallback(
    (quality: FrameQuality): boolean => {
      return (
        quality.documentDetected &&
        quality.textDetected &&
        quality.mrzDetected &&
        !quality.blur &&
        !quality.glare &&
        !quality.alignment &&
        !quality.areaScope &&
        quality.qualityScore >= processingConfig.qualityPassPercentage
      );
    },
    [processingConfig.qualityPassPercentage]
  );

  const getRollingWindowStats = useCallback(() => {
    if (rollingWindow.length === 0) {
      return {
        goodFrames: 0,
        totalFrames: 0,
        passPercentage: 0,
        averageQuality: 0,
      };
    }

    const goodFrames = rollingWindow.filter(isFrameGoodForCapture).length;
    const totalFrames = rollingWindow.length;
    const passPercentage = (goodFrames / totalFrames) * 100;
    const averageQuality =
      rollingWindow.reduce((sum, q) => sum + q.qualityScore, 0) / totalFrames;

    return {
      goodFrames,
      totalFrames,
      passPercentage,
      averageQuality,
    };
  }, [rollingWindow, isFrameGoodForCapture]);

  const reset = useCallback(() => {
    setCurrentQuality(null);
    setRollingWindow([]);
    setConsecutiveGoodCount(0);
    frameCountRef.current = 0;
    lastProcessTimeRef.current = 0;
  }, []);

  const getDebugInfo = useCallback(() => {
    const stats = getRollingWindowStats();

    return {
      frameRate,
      consecutiveGoodCount,
      rollingWindow: stats,
      isProcessing,
      currentQuality,
      lastProcessTime: lastProcessTimeRef.current,
    };
  }, [
    frameRate,
    consecutiveGoodCount,
    getRollingWindowStats,
    isProcessing,
    currentQuality,
  ]);

  return {
    processFrame,
    currentQuality,
    isProcessing,
    consecutiveGoodCount,
    rollingWindow,
    frameRate,
    getRollingWindowStats,
    getDebugInfo,
    reset,
    isFrameGoodForCapture,
  };
};
