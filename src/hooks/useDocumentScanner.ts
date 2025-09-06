import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  FrameQuality,
  ProcessingConfig,
  CaptureState,
  GuideState,
  VisionCameraFrame,
} from "../types/declarations";
import { FrameProcessor } from "../utils/frame-processor";
import {
  DEFAULT_PROCESSING_CONFIG,
  COLORS,
  FEEDBACK_MESSAGES,
} from "../constants";

interface UseDocumentScannerOptions {
  config?: Partial<ProcessingConfig>;
  onCapture?: (photoPath: string) => void;
  onQualityChange?: (quality: FrameQuality) => void;
  onAutoCapture?: () => void;
}

interface UseDocumentScannerReturn {
  // State
  frameQuality: FrameQuality | null;
  captureState: CaptureState;
  guideState: GuideState;

  // Computed values
  feedbackMessage: string;
  qualityScore: number;
  canAutoCapture: boolean;

  // Actions
  processFrame: (frame: VisionCameraFrame, guideRect: any) => Promise<void>;
  triggerManualCapture: () => void;
  resetCapture: () => void;
  toggleAutoCapture: () => void;

  // Debug
  rollingWindow: boolean[];
  consecutiveGoodFrames: number;
}

export const useDocumentScanner = (
  options: UseDocumentScannerOptions = {}
): UseDocumentScannerReturn => {
  const {
    config: configOverride,
    onCapture,
    onQualityChange,
    onAutoCapture,
  } = options;

  // Configuration
  const [config] = useState<ProcessingConfig>({
    ...DEFAULT_PROCESSING_CONFIG,
    ...configOverride,
  });

  // Core state
  const [frameQuality, setFrameQuality] = useState<FrameQuality | null>(null);
  const [captureState, setCaptureState] = useState<CaptureState>({
    isCapturing: false,
    countdown: 0,
    autoCapture: true,
    manualCapture: false,
  });
  const [guideState, setGuideState] = useState<GuideState>({
    color: "red",
    pulse: true,
    visible: true,
  });

  // Rolling window for auto-capture logic
  const rollingWindow = useRef<boolean[]>([]);
  const consecutiveGoodFrames = useRef(0);
  const lastProcessTime = useRef(0);
  const frameProcessingInterval = useRef(1000 / config.frameProcessingFPS);

  // Auto-capture timer
  const autoCaptureTimer = useRef<NodeJS.Timeout>();
  const countdownTimer = useRef<NodeJS.Timeout>();

  // Initialize OpenCV
  useEffect(() => {
    FrameProcessor.initializeOpenCV().then((success) => {
      console.log("[useDocumentScanner] OpenCV initialization:", success);
    });
  }, []);

  // Update configuration
  useEffect(() => {
    FrameProcessor.updateConfig(config);
    frameProcessingInterval.current = 1000 / config.frameProcessingFPS;
  }, [config]);

  // Process frame with throttling
  const processFrame = useCallback(
    async (frame: VisionCameraFrame, guideRect: any) => {
      const now = Date.now();

      // Throttle frame processing to target FPS
      if (now - lastProcessTime.current < frameProcessingInterval.current) {
        return;
      }
      lastProcessTime.current = now;

      try {
        // Process frame
        const quality = await FrameProcessor.processFrame(frame, guideRect);
        setFrameQuality(quality);

        // Update rolling window
        updateRollingWindow(quality);

        // Update guide color based on quality
        updateGuideState(quality);

        // Check for auto-capture
        if (captureState.autoCapture && !captureState.isCapturing) {
          checkAutoCapture();
        }

        // Notify quality change
        onQualityChange?.(quality);
      } catch (error) {
        console.error("[useDocumentScanner] Error processing frame:", error);
      }
    },
    [captureState.autoCapture, captureState.isCapturing, onQualityChange]
  );

  // Update rolling window for auto-capture logic
  const updateRollingWindow = useCallback(
    (quality: FrameQuality) => {
      const isGoodFrame = FrameProcessor.meetsQualityRequirements(quality);

      // Add to rolling window
      rollingWindow.current.push(isGoodFrame);

      // Maintain window size
      if (rollingWindow.current.length > config.rollingWindowSize) {
        rollingWindow.current.shift();
      }

      // Update consecutive good frames counter
      if (isGoodFrame) {
        consecutiveGoodFrames.current++;
      } else {
        consecutiveGoodFrames.current = 0;
      }

      if (config.debugMode) {
        const goodFrameCount = rollingWindow.current.filter(Boolean).length;
        const goodFramePercentage =
          (goodFrameCount / rollingWindow.current.length) * 100;
        console.log(
          `[useDocumentScanner] Rolling window: ${goodFrameCount}/${rollingWindow.current.length} (${goodFramePercentage.toFixed(1)}%), Consecutive: ${consecutiveGoodFrames.current}`
        );
      }
    },
    [config.rollingWindowSize, config.debugMode]
  );

  // Update guide state based on quality
  const updateGuideState = useCallback((quality: FrameQuality) => {
    let color: "red" | "yellow" | "green" = "red";

    if (FrameProcessor.meetsQualityRequirements(quality)) {
      color = "green";
    } else if (quality.documentDetected) {
      color = "yellow";
    }

    setGuideState((prev) => ({
      ...prev,
      color,
    }));
  }, []);

  // Check if conditions are met for auto-capture
  const checkAutoCapture = useCallback(() => {
    if (rollingWindow.current.length < config.rollingWindowSize) {
      return; // Not enough frames yet
    }

    const goodFrameCount = rollingWindow.current.filter(Boolean).length;
    const goodFramePercentage =
      (goodFrameCount / rollingWindow.current.length) * 100;

    const shouldAutoCapture =
      goodFramePercentage >= config.qualityPassPercentage &&
      consecutiveGoodFrames.current >= config.consecutiveGoodFrames;

    if (shouldAutoCapture) {
      console.log("[useDocumentScanner] Auto-capture triggered!", {
        goodFramePercentage: goodFramePercentage.toFixed(1),
        consecutiveGoodFrames: consecutiveGoodFrames.current,
      });

      triggerCapture(true);
      onAutoCapture?.();
    }
  }, [
    config.qualityPassPercentage,
    config.consecutiveGoodFrames,
    onAutoCapture,
  ]);

  // Trigger capture (auto or manual)
  const triggerCapture = useCallback(
    (isAuto: boolean = false) => {
      if (captureState.isCapturing) {
        return; // Already capturing
      }

      console.log(
        `[useDocumentScanner] ${isAuto ? "Auto" : "Manual"} capture triggered`
      );

      setCaptureState((prev) => ({
        ...prev,
        isCapturing: true,
        countdown: isAuto ? 0 : 1, // No countdown for auto-capture
      }));

      // Start countdown for manual capture
      if (!isAuto) {
        startCountdown();
      } else {
        // Immediate capture for auto
        performCapture();
      }

      // Reset rolling window after capture
      rollingWindow.current = [];
      consecutiveGoodFrames.current = 0;
    },
    [captureState.isCapturing]
  );

  // Start capture countdown
  const startCountdown = useCallback(() => {
    let count = 1;

    countdownTimer.current = setInterval(() => {
      count--;
      setCaptureState((prev) => ({ ...prev, countdown: count }));

      if (count <= 0) {
        clearInterval(countdownTimer.current);
        performCapture();
      }
    }, 100); // 100ms intervals for smooth countdown
  }, []);

  // Perform the actual capture
  const performCapture = useCallback(() => {
    try {
      // In real implementation, call camera.takePhoto()
      const mockPhotoPath = `photo_${Date.now()}.jpg`;

      console.log("[useDocumentScanner] Photo captured:", mockPhotoPath);

      setCaptureState((prev) => ({
        ...prev,
        isCapturing: false,
        countdown: 0,
        lastCapturedPhoto: mockPhotoPath,
      }));

      onCapture?.(mockPhotoPath);
    } catch (error) {
      console.error("[useDocumentScanner] Error capturing photo:", error);
      resetCapture();
    }
  }, [onCapture]);

  // Manual capture trigger
  const triggerManualCapture = useCallback(() => {
    triggerCapture(false);
  }, [triggerCapture]);

  // Reset capture state
  const resetCapture = useCallback(() => {
    clearTimeout(autoCaptureTimer.current);
    clearInterval(countdownTimer.current);

    setCaptureState((prev) => ({
      ...prev,
      isCapturing: false,
      countdown: 0,
    }));

    rollingWindow.current = [];
    consecutiveGoodFrames.current = 0;
  }, []);

  // Toggle auto-capture
  const toggleAutoCapture = useCallback(() => {
    setCaptureState((prev) => ({
      ...prev,
      autoCapture: !prev.autoCapture,
    }));

    if (!captureState.autoCapture) {
      // Reset when enabling auto-capture
      resetCapture();
    }
  }, [captureState.autoCapture, resetCapture]);

  // Generate feedback message
  const feedbackMessage = useMemo(() => {
    if (captureState.isCapturing) {
      return captureState.countdown > 0
        ? `${FEEDBACK_MESSAGES.CAPTURING} ${captureState.countdown}`
        : FEEDBACK_MESSAGES.CAPTURING;
    }

    if (!frameQuality) {
      return FEEDBACK_MESSAGES.PROCESSING;
    }

    if (!frameQuality.documentDetected) {
      return FEEDBACK_MESSAGES.DOCUMENT_NOT_DETECTED;
    }

    if (frameQuality.blur) {
      return FEEDBACK_MESSAGES.HOLD_STILL;
    }

    if (frameQuality.glare) {
      return FEEDBACK_MESSAGES.AVOID_GLARE;
    }

    if (!frameQuality.alignment) {
      return FEEDBACK_MESSAGES.ALIGN_DOCUMENT;
    }

    if (!frameQuality.areaScope) {
      return FEEDBACK_MESSAGES.MOVE_CLOSER;
    }

    return FEEDBACK_MESSAGES.PERFECT;
  }, [frameQuality, captureState]);

  // Calculate quality score
  const qualityScore = useMemo(() => {
    return frameQuality
      ? FrameProcessor.calculateQualityScore(frameQuality)
      : 0;
  }, [frameQuality]);

  // Check if can auto-capture
  const canAutoCapture = useMemo(() => {
    if (
      !frameQuality ||
      !captureState.autoCapture ||
      captureState.isCapturing
    ) {
      return false;
    }

    const goodFrameCount = rollingWindow.current.filter(Boolean).length;
    const goodFramePercentage =
      rollingWindow.current.length > 0
        ? (goodFrameCount / rollingWindow.current.length) * 100
        : 0;

    return (
      goodFramePercentage >= config.qualityPassPercentage &&
      consecutiveGoodFrames.current >= config.consecutiveGoodFrames
    );
  }, [frameQuality, captureState, config]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimeout(autoCaptureTimer.current);
      clearInterval(countdownTimer.current);
    };
  }, []);

  return {
    // State
    frameQuality,
    captureState,
    guideState,

    // Computed values
    feedbackMessage,
    qualityScore,
    canAutoCapture,

    // Actions
    processFrame,
    triggerManualCapture,
    resetCapture,
    toggleAutoCapture,

    // Debug
    rollingWindow: rollingWindow.current,
    consecutiveGoodFrames: consecutiveGoodFrames.current,
  };
};
