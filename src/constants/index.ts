import { ProcessingConfig } from "../types/declarations";

// Processing Configuration
export const DEFAULT_PROCESSING_CONFIG: ProcessingConfig = {
  frameProcessingFPS: 4, // Process 4 frames per second to reduce CPU load
  blurThreshold: 100, // Variance of Laplacian threshold for blur detection
  glareThreshold: 15, // Percentage of overexposed pixels threshold
  alignmentThreshold: 15, // Maximum rotation angle in degrees
  areaThreshold: 60, // Minimum coverage percentage of guide area
  rollingWindowSize: 8, // Number of frames to keep in rolling window
  consecutiveGoodFrames: 3, // Minimum consecutive good frames before auto-capture
  qualityPassPercentage: 80, // Percentage of frames that must pass quality checks
  useMockProcessing: false, // Toggle between mock and real OpenCV processing
  debugMode: __DEV__, // Enable debug overlay in development
};

// UI Constants
export const GUIDE_ASPECT_RATIO = 1.42; // Passport aspect ratio (width:height)
export const GUIDE_WIDTH_PERCENTAGE = 0.8; // Guide width as percentage of screen width
export const CAPTURE_COUNTDOWN_DURATION = 3000; // Countdown duration in milliseconds

// Colors
export const COLORS = {
  RED: "#FF4444",
  YELLOW: "#FFD700",
  GREEN: "#44FF44",
  WHITE: "#FFFFFF",
  BLACK: "#000000",
  OVERLAY: "rgba(0, 0, 0, 0.5)",
  GUIDE_GOOD: "#44FF44",
  GUIDE_WARNING: "#FFD700",
  GUIDE_ERROR: "#FF4444",
  TEXT_PRIMARY: "#FFFFFF",
  TEXT_SECONDARY: "rgba(255, 255, 255, 0.8)",
  DEBUG_BACKGROUND: "rgba(0, 0, 0, 0.7)",
} as const;

// Animation durations
export const ANIMATION_DURATION = {
  GUIDE_PULSE: 1500,
  COLOR_TRANSITION: 300,
  FEEDBACK_FADE: 200,
  COUNTDOWN: 100,
} as const;

// OpenCV constants
export const OPENCV_CONSTANTS = {
  // Image processing
  BLUR_KERNEL_SIZE: 5,
  CANNY_THRESHOLD_1: 50,
  CANNY_THRESHOLD_2: 150,
  CONTOUR_APPROXIMATION_EPSILON: 0.02,

  // Document detection
  MIN_CONTOUR_AREA: 1000,
  ASPECT_RATIO_TOLERANCE: 0.1, // ±10% for passport aspect ratio

  // Glare detection
  OVEREXPOSED_THRESHOLD: 240, // Pixel values above this are considered overexposed

  // Frame conversion
  NV21_Y_SIZE_FACTOR: 1,
  NV21_UV_SIZE_FACTOR: 0.5,
} as const;

// MRZ Detection Constants
export const MRZ_CONSTANTS = {
  MRZ_LINE_COUNT: 2, // Passport MRZ has 2 lines
  MRZ_LINE_LENGTH: 44, // Each line has 44 characters
  MRZ_VALID_CHARS: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<",
  MRZ_WIDTH_PERCENTAGE: 0.9, // MRZ should be ~90% of document width
  MRZ_HEIGHT_PERCENTAGE: 0.15, // MRZ should be ~15% of document height
  MRZ_BOTTOM_OFFSET: 0.1, // MRZ is located in bottom 10% of document
  MIN_CONFIDENCE: 0.8, // Minimum confidence for MRZ detection
} as const;

// Feedback messages
export const FEEDBACK_MESSAGES = {
  DOCUMENT_NOT_DETECTED: "Point camera at a passport",
  ALIGN_DOCUMENT: "Align passport within box",
  HOLD_STILL: "Hold still, image blurry",
  AVOID_GLARE: "Avoid glare, adjust angle",
  MOVE_CLOSER: "Move closer to passport",
  MRZ_NOT_DETECTED: "MRZ not detected",
  TEXT_NOT_DETECTED: "Text not detected",
  IMPROVING: "Document detected, improving...",
  PERFECT: "Perfect! Auto-capture in 3 seconds",
  CAPTURING: "Capturing...",
  PROCESSING: "Processing...",
} as const;

// Debug info labels
export const DEBUG_LABELS = {
  BOUNDARY_DETECTED: "Boundary",
  GLARE_PERCENTAGE: "Glare",
  BLUR_SCORE: "Blur Score",
  ALIGNMENT_ANGLE: "Angle",
  COVERAGE_PERCENTAGE: "Coverage",
  FRAME_RATE: "FPS",
  ROLLING_WINDOW: "Good Frames",
  MRZ_DETECTED: "MRZ",
  TEXT_DETECTED: "Text",
  QUALITY_SCORE: "Quality",
} as const;

// Camera settings
export const CAMERA_SETTINGS = {
  TARGET_FPS: 30,
  VIDEO_STABILIZATION: "auto" as const,
  AUTO_FOCUS: true,
  FLASH: "auto" as const,
  PHOTO_QUALITY_BALANCE: "balanced" as const,
} as const;

// Permissions
export const PERMISSIONS = {
  CAMERA: "camera" as const,
  MICROPHONE: "microphone" as const,
} as const;
