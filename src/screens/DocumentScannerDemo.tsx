import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Dimensions,
} from "react-native";
import {
  Camera,
  useCameraDevices,
  useCameraPermission,
} from "react-native-vision-camera";
import GuideOverlay from "../components/GuideOverlay";
import FeedbackDisplay from "../components/FeedbackDisplay";
import { COLORS } from "../constants";
import { FrameQuality } from "../types/declarations";

interface DocumentScannerSimpleProps {
  onPhotoCapture?: (photoPath: string) => void;
  onError?: (error: Error) => void;
  style?: any;
}

export const DocumentScannerSimple: React.FC<DocumentScannerSimpleProps> = ({
  onPhotoCapture,
  onError,
  style,
}) => {
  const cameraRef = useRef<Camera>(null);
  const [isActive, setIsActive] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [mockQuality, setMockQuality] = useState<FrameQuality | null>(null);

  // Camera setup
  const { hasPermission, requestPermission } = useCameraPermission();
  const devices = useCameraDevices();
  const device = devices.find((d) => d.position === "back");

  // Mock quality simulation
  useEffect(() => {
    const interval = setInterval(() => {
      const mockQuality: FrameQuality = {
        blur: Math.random() > 0.7,
        glare: Math.random() > 0.8,
        alignment: Math.random() > 0.6,
        areaScope: Math.random() > 0.7,
        textDetected: Math.random() > 0.4,
        mrzDetected: Math.random() > 0.5,
        blurScore: Math.random() * 150 + 50,
        glarePercentage: Math.random() * 20,
        alignmentAngle: (Math.random() - 0.5) * 30,
        coveragePercentage: Math.random() * 40 + 60,
        documentDetected: Math.random() > 0.3,
        qualityScore: Math.floor(Math.random() * 60 + 40),
        textBlocks: [],
      };
      setMockQuality(mockQuality);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Initialize camera
  useEffect(() => {
    initializeCamera();
  }, []);

  const initializeCamera = async () => {
    try {
      if (!hasPermission) {
        const granted = await requestPermission();
        if (!granted) {
          throw new Error("Camera permission denied");
        }
      }

      setIsActive(true);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error(String(error)));
    }
  };

  const handleCapture = useCallback(async () => {
    if (!cameraRef.current || isCapturing) {
      return;
    }

    try {
      setIsCapturing(true);

      const photo = await cameraRef.current.takePhoto({
        enableShutterSound: false,
      });

      // Generate timestamp for filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `passport_simple_${timestamp}.jpg`;

      // Move to documents directory (simplified)
      const RNFS = require("react-native-fs");
      const documentsPath = RNFS.DocumentDirectoryPath;
      const destinationPath = `${documentsPath}/${filename}`;

      await RNFS.moveFile(photo.path, destinationPath);

      onPhotoCapture?.(destinationPath);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setIsCapturing(false);
    }
  }, [isCapturing, onPhotoCapture, onError]);

  const getGuideColor = (): "red" | "yellow" | "green" => {
    if (!mockQuality) return "red";
    if (isCapturing) return "green";
    if (!mockQuality.documentDetected) return "red";
    if (mockQuality.qualityScore >= 80) return "green";
    return "yellow";
  };

  // Loading state
  if (!device || !hasPermission) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.loadingText}>
          {!hasPermission ? "Camera permission required" : "Loading camera..."}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      {/* Camera View */}
      <Camera
        ref={cameraRef}
        style={styles.camera}
        device={device}
        isActive={isActive}
        photo={true}
        enableZoomGesture={false}
      />

      {/* Guide Overlay */}
      <GuideOverlay
        color={getGuideColor()}
        pulse={
          mockQuality?.qualityScore ? mockQuality.qualityScore >= 80 : false
        }
        visible={isActive}
      />

      {/* Feedback Display */}
      <View style={styles.feedbackContainer}>
        <FeedbackDisplay
          quality={mockQuality}
          isCapturing={isCapturing}
          countdown={0}
        />
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[
            styles.captureButton,
            {
              backgroundColor: isCapturing ? COLORS.RED : COLORS.WHITE,
            },
          ]}
          onPress={handleCapture}
          activeOpacity={0.7}
          disabled={isCapturing}
        >
          <Text
            style={[
              styles.captureButtonText,
              {
                color: isCapturing ? COLORS.WHITE : COLORS.BLACK,
              },
            ]}
          >
            {isCapturing ? "Capturing..." : "Capture"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.BLACK,
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: COLORS.WHITE,
    fontSize: 16,
    textAlign: "center",
  },
  camera: {
    flex: 1,
  },
  feedbackContainer: {
    position: "absolute",
    top: 100,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  controlsContainer: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: COLORS.WHITE,
  },
  captureButtonText: {
    fontSize: 14,
    fontWeight: "bold",
  },
});

export default DocumentScannerSimple;
