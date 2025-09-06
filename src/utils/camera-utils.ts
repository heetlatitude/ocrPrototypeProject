import { Alert, Platform, PermissionsAndroid } from "react-native";

/**
 * Camera Utilities for Document Scanner
 */

// Camera permission handling
export const requestCameraPermission = async (): Promise<boolean> => {
  if (Platform.OS === "ios") {
    // iOS permissions are handled automatically by VisionCamera
    return true;
  }

  if (Platform.OS === "android") {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: "Camera Permission",
          message: "This app needs access to your camera to scan documents.",
          buttonNeutral: "Ask Me Later",
          buttonNegative: "Cancel",
          buttonPositive: "OK",
        }
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.error("Camera permission error:", err);
      return false;
    }
  }

  return false;
};

// Storage permission for saving images
export const requestStoragePermission = async (): Promise<boolean> => {
  if (Platform.OS === "ios") {
    return true; // iOS handles this automatically
  }

  if (Platform.OS === "android") {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        {
          title: "Storage Permission",
          message:
            "This app needs access to your storage to save scanned documents.",
          buttonNeutral: "Ask Me Later",
          buttonNegative: "Cancel",
          buttonPositive: "OK",
        }
      );

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.error("Storage permission error:", err);
      return false;
    }
  }

  return false;
};

// Request all required permissions
export const requestAllPermissions = async (): Promise<boolean> => {
  const cameraPermission = await requestCameraPermission();
  const storagePermission = await requestStoragePermission();

  if (!cameraPermission) {
    Alert.alert(
      "Camera Permission Required",
      "Please enable camera access in your device settings to use the document scanner.",
      [{ text: "OK" }]
    );
    return false;
  }

  if (!storagePermission) {
    Alert.alert(
      "Storage Permission Required",
      "Please enable storage access in your device settings to save scanned documents.",
      [{ text: "OK" }]
    );
    return false;
  }

  return true;
};

// Check if camera is available
export const isCameraAvailable = (): boolean => {
  try {
    // This would normally check device cameras
    // For now, assume camera is available on mobile devices
    return Platform.OS === "ios" || Platform.OS === "android";
  } catch (error) {
    console.error("Camera availability check failed:", error);
    return false;
  }
};

// Get optimal camera format
export const getOptimalCameraFormat = (formats: any[]): any => {
  if (!formats || formats.length === 0) {
    return null;
  }

  // Find the best format for document scanning
  // Prefer formats with:
  // 1. High resolution (at least 1080p)
  // 2. 16:9 or 4:3 aspect ratio
  // 3. Good fps (30 or 60)

  const goodFormats = formats.filter((format) => {
    const { photoHeight, photoWidth, maxFps } = format;

    // Minimum resolution requirements
    if (photoHeight < 1080 || photoWidth < 1920) {
      return false;
    }

    // FPS requirements
    if (maxFps < 30) {
      return false;
    }

    return true;
  });

  if (goodFormats.length === 0) {
    // Return the highest resolution format available
    return formats.sort(
      (a, b) => b.photoHeight * b.photoWidth - a.photoHeight * a.photoWidth
    )[0];
  }

  // Return the best balanced format
  return goodFormats.sort((a, b) => {
    // Prefer higher resolution
    const aRes = a.photoHeight * a.photoWidth;
    const bRes = b.photoHeight * b.photoWidth;

    if (bRes !== aRes) {
      return bRes - aRes;
    }

    // Then prefer higher fps
    return b.maxFps - a.maxFps;
  })[0];
};

// Error handling utilities
export const handleCameraError = (
  error: any,
  fallbackCallback?: () => void
) => {
  console.error("Camera error:", error);

  let message = "An unknown camera error occurred.";

  if (error.code) {
    switch (error.code) {
      case "permission-denied":
        message =
          "Camera permission was denied. Please enable camera access in settings.";
        break;
      case "not-ready":
        message = "Camera is not ready. Please try again.";
        break;
      case "device-not-found":
        message = "No camera device found on this device.";
        break;
      case "format-not-supported":
        message = "The selected camera format is not supported.";
        break;
      case "session-not-ready":
        message = "Camera session is not ready. Please restart the scanner.";
        break;
      default:
        message = `Camera error: ${error.message || error.code}`;
    }
  }

  Alert.alert("Camera Error", message, [
    { text: "Cancel", style: "cancel" },
    ...(fallbackCallback
      ? [{ text: "Use Simple Scanner", onPress: fallbackCallback }]
      : []),
  ]);
};

// Camera configuration presets
export const CAMERA_CONFIGS = {
  DOCUMENT_SCAN: {
    enableZoomGesture: false,
    enablePinchGesture: false,
    enableTapGesture: false,
    photo: true,
    video: false,
    audio: false,
    preset: "high" as const,
    photoQuality: 100,
  },

  PREVIEW_ONLY: {
    enableZoomGesture: true,
    enablePinchGesture: true,
    enableTapGesture: true,
    photo: false,
    video: false,
    audio: false,
    preset: "medium" as const,
  },
} as const;
