import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Alert,
} from "react-native";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

// Calculate guide dimensions
const GUIDE_ASPECT_RATIO = 1.6;
const GUIDE_WIDTH_PERCENTAGE = 0.8;
const guideWidth = screenWidth * GUIDE_WIDTH_PERCENTAGE;
const guideHeight = guideWidth / GUIDE_ASPECT_RATIO;

interface DocumentScannerSimpleProps {
  onCapture?: (photoPath: string) => void;
  onClose?: () => void;
  enableDebug?: boolean;
}

const DocumentScannerSimple: React.FC<DocumentScannerSimpleProps> = ({
  onCapture,
  onClose,
  enableDebug = true,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [guideColor, setGuideColor] = useState("#FF4444");
  const [feedbackText, setFeedbackText] = useState("Place document in frame");
  const [mockQuality, setMockQuality] = useState({
    documentDetected: false,
    sharp: false,
    aligned: false,
    noGlare: false,
  });

  const handleSimulateDetection = () => {
    setIsScanning(true);
    setFeedbackText("Document detected...");
    setGuideColor("#FFD700");

    setTimeout(() => {
      setMockQuality({
        documentDetected: true,
        sharp: true,
        aligned: true,
        noGlare: true,
      });
      setGuideColor("#44FF44");
      setFeedbackText("Perfect! Hold steady...");

      setTimeout(() => {
        handleCapture();
      }, 2000);
    }, 1500);
  };

  const handleCapture = () => {
    const mockPhotoPath = `photo_${Date.now()}.jpg`;
    console.log("[DocumentScanner] Photo captured:", mockPhotoPath);

    setFeedbackText("Photo captured!");
    onCapture?.(mockPhotoPath);

    setTimeout(() => {
      resetScanner();
    }, 2000);
  };

  const resetScanner = () => {
    setIsScanning(false);
    setGuideColor("#FF4444");
    setFeedbackText("Place document in frame");
    setMockQuality({
      documentDetected: false,
      sharp: false,
      aligned: false,
      noGlare: false,
    });
  };

  const guideX = (screenWidth - guideWidth) / 2;
  const guideY = (screenHeight - guideHeight) / 2;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="black" />

      {/* Mock Camera View */}
      <View style={styles.cameraContainer}>
        <Text style={styles.mockCameraText}>📱 MOCK CAMERA VIEW</Text>
        <Text style={styles.instructionText}>
          This is a simplified version without camera dependencies.
          {"\n"}Tap "Simulate Detection" to test the workflow.
        </Text>
      </View>

      {/* Overlay */}
      <View style={styles.overlay} pointerEvents="none">
        {/* Dark overlay with transparent guide area */}
        <View style={styles.overlayTop} />
        <View style={styles.overlayMiddle}>
          <View style={styles.overlayLeft} />
          <View style={styles.guideArea} />
          <View style={styles.overlayRight} />
        </View>
        <View style={styles.overlayBottom} />
      </View>

      {/* Guide Rectangle */}
      <View
        style={[
          styles.guide,
          {
            left: guideX,
            top: guideY,
            width: guideWidth,
            height: guideHeight,
            borderColor: guideColor,
          },
        ]}
        pointerEvents="none"
      />

      {/* Top Controls */}
      <View style={styles.topControls}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.autoToggle}>
          <Text style={styles.autoToggleText}>MOCK MODE</Text>
        </View>
      </View>

      {/* Feedback Text */}
      <View style={styles.feedbackContainer}>
        <Text style={styles.feedbackText}>{feedbackText}</Text>
      </View>

      {/* Quality Indicators */}
      <View style={styles.qualityIndicators}>
        <QualityIndicator
          label="Document"
          active={mockQuality.documentDetected}
        />
        <QualityIndicator label="Sharp" active={mockQuality.sharp} />
        <QualityIndicator label="Aligned" active={mockQuality.aligned} />
        <QualityIndicator label="No Glare" active={mockQuality.noGlare} />
      </View>

      {/* Debug Overlay */}
      {enableDebug && (
        <View style={styles.debugOverlay}>
          <Text style={styles.debugText}>🔧 DEBUG MODE</Text>
          <Text style={styles.debugText}>Guide Color: {guideColor}</Text>
          <Text style={styles.debugText}>
            Scanning: {isScanning ? "YES" : "NO"}
          </Text>
          <Text style={styles.debugText}>
            Quality Score:{" "}
            {Object.values(mockQuality).filter(Boolean).length * 25}%
          </Text>
        </View>
      )}

      {/* Bottom Controls */}
      <View style={styles.bottomControls}>
        <TouchableOpacity
          style={styles.simulateButton}
          onPress={handleSimulateDetection}
          disabled={isScanning}
        >
          <Text style={styles.simulateButtonText}>
            {isScanning ? "Processing..." : "Simulate Detection"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.captureButton,
            isScanning && styles.captureButtonDisabled,
          ]}
          onPress={handleCapture}
          disabled={isScanning}
        >
          <View style={styles.captureButtonInner} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// Quality Indicator Component
interface QualityIndicatorProps {
  label: string;
  active: boolean;
}

const QualityIndicator: React.FC<QualityIndicatorProps> = ({
  label,
  active,
}) => (
  <View
    style={[styles.qualityIndicator, active && styles.qualityIndicatorActive]}
  >
    <Text
      style={[
        styles.qualityIndicatorText,
        active && styles.qualityIndicatorTextActive,
      ]}
    >
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  cameraContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#333",
  },
  mockCameraText: {
    color: "white",
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  instructionText: {
    color: "#ccc",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  overlayTop: {
    width: "100%",
    height: (screenHeight - guideHeight) / 2,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  overlayMiddle: {
    flexDirection: "row",
    width: "100%",
    height: guideHeight,
  },
  overlayLeft: {
    width: (screenWidth - guideWidth) / 2,
    height: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  guideArea: {
    width: guideWidth,
    height: guideHeight,
  },
  overlayRight: {
    width: (screenWidth - guideWidth) / 2,
    height: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  overlayBottom: {
    width: "100%",
    height: (screenHeight - guideHeight) / 2,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  guide: {
    position: "absolute",
    borderWidth: 3,
    borderRadius: 8,
    borderStyle: "solid",
  },
  topControls: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  autoToggle: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  autoToggleText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#FFD700",
  },
  feedbackContainer: {
    position: "absolute",
    top: screenHeight * 0.3,
    left: 20,
    right: 20,
    alignItems: "center",
  },
  feedbackText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  qualityIndicators: {
    position: "absolute",
    bottom: 160,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  qualityIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  qualityIndicatorActive: {
    backgroundColor: "#44FF44",
    borderColor: "#44FF44",
  },
  qualityIndicatorText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 10,
    fontWeight: "600",
  },
  qualityIndicatorTextActive: {
    color: "white",
  },
  debugOverlay: {
    position: "absolute",
    top: 100,
    left: 10,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    padding: 8,
    borderRadius: 4,
    minWidth: 150,
  },
  debugText: {
    color: "white",
    fontSize: 10,
    fontFamily: "monospace",
    marginBottom: 2,
  },
  bottomControls: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  simulateButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 20,
  },
  simulateButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: "white",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  captureButtonDisabled: {
    borderColor: "rgba(255, 255, 255, 0.5)",
  },
  captureButtonInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "white",
  },
});

export default DocumentScannerSimple;
