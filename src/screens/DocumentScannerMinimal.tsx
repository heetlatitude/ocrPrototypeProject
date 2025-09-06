import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Animated,
} from "react-native";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

// Calculate guide dimensions
const GUIDE_ASPECT_RATIO = 1.6;
const GUIDE_WIDTH_PERCENTAGE = 0.8;
const guideWidth = screenWidth * GUIDE_WIDTH_PERCENTAGE;
const guideHeight = guideWidth / GUIDE_ASPECT_RATIO;

interface DocumentScannerMinimalProps {
  onCapture?: (photoPath: string) => void;
  onClose?: () => void;
  enableDebug?: boolean;
}

const DocumentScannerMinimal: React.FC<DocumentScannerMinimalProps> = ({
  onCapture,
  onClose,
  enableDebug = true,
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [guideColor, setGuideColor] = useState("#FF4444");
  const [feedbackText, setFeedbackText] = useState("Place document in frame");
  const [pulseAnim] = useState(new Animated.Value(1));
  const [qualityScore, setQualityScore] = useState(0);
  const [captureCount, setCaptureCount] = useState(0);

  const [mockQuality, setMockQuality] = useState({
    documentDetected: false,
    sharp: false,
    aligned: false,
    noGlare: false,
  });

  // Pulse animation
  useEffect(() => {
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();
    return () => pulseAnimation.stop();
  }, [pulseAnim]);

  const handleSimulateDetection = () => {
    if (isScanning) return;

    setIsScanning(true);
    setFeedbackText("Detecting document...");
    setGuideColor("#FFD700");
    setQualityScore(25);

    // Step 1: Document detected
    setTimeout(() => {
      setMockQuality((prev) => ({ ...prev, documentDetected: true }));
      setFeedbackText("Document detected");
      setQualityScore(50);

      // Step 2: Check sharpness
      setTimeout(() => {
        setMockQuality((prev) => ({ ...prev, sharp: true }));
        setFeedbackText("Image is sharp");
        setQualityScore(70);

        // Step 3: Check alignment
        setTimeout(() => {
          setMockQuality((prev) => ({ ...prev, aligned: true }));
          setFeedbackText("Document aligned");
          setQualityScore(85);

          // Step 4: Check glare
          setTimeout(() => {
            setMockQuality((prev) => ({ ...prev, noGlare: true }));
            setGuideColor("#44FF44");
            setFeedbackText("Perfect! Auto-capturing...");
            setQualityScore(100);

            // Auto-capture
            setTimeout(() => {
              handleCapture();
            }, 1500);
          }, 800);
        }, 800);
      }, 800);
    }, 1000);
  };

  const handleCapture = () => {
    const mockPhotoPath = `document_${Date.now()}.jpg`;
    console.log("[DocumentScanner] Photo captured:", mockPhotoPath);

    setFeedbackText("📸 Photo captured!");
    setCaptureCount((prev) => prev + 1);
    onCapture?.(mockPhotoPath);

    setTimeout(() => {
      resetScanner();
    }, 2000);
  };

  const resetScanner = () => {
    setIsScanning(false);
    setGuideColor("#FF4444");
    setFeedbackText("Place document in frame");
    setQualityScore(0);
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
        <Text style={styles.mockCameraText}>
          📱 REACT NATIVE DOCUMENT SCANNER
        </Text>
        <Text style={styles.versionText}>
          v1.0.0 - Pure React Native Implementation
        </Text>
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>✅ No external dependencies</Text>
          <Text style={styles.statsText}>🚀 Lightweight & Fast</Text>
          <Text style={styles.statsText}>📐 Responsive Design</Text>
          <Text style={styles.statsText}>🎯 Mock Processing Pipeline</Text>
        </View>

        {captureCount > 0 && (
          <View style={styles.captureCounter}>
            <Text style={styles.captureCountText}>
              📸 Captured: {captureCount} photos
            </Text>
          </View>
        )}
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

      {/* Animated Guide Rectangle */}
      <Animated.View
        style={[
          styles.guide,
          {
            left: guideX,
            top: guideY,
            width: guideWidth,
            height: guideHeight,
            borderColor: guideColor,
            transform: [{ scale: pulseAnim }],
          },
        ]}
        pointerEvents="none"
      />

      {/* Top Controls */}
      <View style={styles.topControls}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.scoreContainer}>
          <Text style={styles.scoreText}>Quality: {qualityScore}%</Text>
        </View>
      </View>

      {/* Feedback Text */}
      <View style={styles.feedbackContainer}>
        <Text style={styles.feedbackText}>{feedbackText}</Text>
        {qualityScore === 100 && (
          <Text style={styles.successText}>🎉 Ready for capture!</Text>
        )}
      </View>

      {/* Quality Indicators */}
      <View style={styles.qualityIndicators}>
        <QualityIndicator
          label="Document"
          active={mockQuality.documentDetected}
          icon="📄"
        />
        <QualityIndicator label="Sharp" active={mockQuality.sharp} icon="🔍" />
        <QualityIndicator
          label="Aligned"
          active={mockQuality.aligned}
          icon="📐"
        />
        <QualityIndicator
          label="No Glare"
          active={mockQuality.noGlare}
          icon="💡"
        />
      </View>

      {/* Debug Overlay */}
      {enableDebug && (
        <View style={styles.debugOverlay}>
          <Text style={styles.debugTitle}>🔧 DEBUG INFO</Text>
          <Text style={styles.debugText}>Guide Color: {guideColor}</Text>
          <Text style={styles.debugText}>
            Scanning: {isScanning ? "YES" : "NO"}
          </Text>
          <Text style={styles.debugText}>Quality: {qualityScore}%</Text>
          <Text style={styles.debugText}>Captures: {captureCount}</Text>
          <Text style={styles.debugText}>Mode: Pure RN</Text>
        </View>
      )}

      {/* Bottom Controls */}
      <View style={styles.bottomControls}>
        <TouchableOpacity
          style={[styles.simulateButton, isScanning && styles.buttonDisabled]}
          onPress={handleSimulateDetection}
          disabled={isScanning}
        >
          <Text style={styles.simulateButtonText}>
            {isScanning ? "🔄 Processing..." : "🎯 Start Scanning"}
          </Text>
        </TouchableOpacity>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.captureButton, isScanning && styles.buttonDisabled]}
            onPress={handleCapture}
            disabled={isScanning}
          >
            <Text style={styles.captureButtonText}>📸 Manual</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.resetButton]} onPress={resetScanner}>
            <Text style={styles.resetButtonText}>🔄 Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

// Quality Indicator Component
interface QualityIndicatorProps {
  label: string;
  active: boolean;
  icon: string;
}

const QualityIndicator: React.FC<QualityIndicatorProps> = ({
  label,
  active,
  icon,
}) => (
  <View
    style={[styles.qualityIndicator, active && styles.qualityIndicatorActive]}
  >
    <Text style={styles.qualityIcon}>{icon}</Text>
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
    backgroundColor: "#1a1a1a",
    padding: 20,
  },
  mockCameraText: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  versionText: {
    color: "#888",
    fontSize: 12,
    marginBottom: 20,
    textAlign: "center",
  },
  statsContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  statsText: {
    color: "#4CAF50",
    fontSize: 14,
    marginVertical: 2,
  },
  captureCounter: {
    backgroundColor: "#333",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 10,
  },
  captureCountText: {
    color: "#4CAF50",
    fontSize: 14,
    fontWeight: "bold",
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
    borderRadius: 12,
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
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  scoreContainer: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
  scoreText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "white",
  },
  feedbackContainer: {
    position: "absolute",
    top: screenHeight * 0.25,
    left: 20,
    right: 20,
    alignItems: "center",
  },
  feedbackText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  successText: {
    color: "#4CAF50",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  qualityIndicators: {
    position: "absolute",
    bottom: 180,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  qualityIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    minWidth: 60,
  },
  qualityIndicatorActive: {
    backgroundColor: "#4CAF50",
    borderColor: "#4CAF50",
  },
  qualityIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  qualityIndicatorText: {
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: 9,
    fontWeight: "600",
  },
  qualityIndicatorTextActive: {
    color: "white",
  },
  debugOverlay: {
    position: "absolute",
    top: 100,
    left: 10,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    padding: 10,
    borderRadius: 8,
    minWidth: 160,
  },
  debugTitle: {
    color: "#4CAF50",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 5,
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
    left: 20,
    right: 20,
    alignItems: "center",
  },
  simulateButton: {
    backgroundColor: "#2196F3",
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 15,
  },
  simulateButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
  },
  captureButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  captureButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  resetButton: {
    backgroundColor: "#FF9800",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  resetButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "bold",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

export default DocumentScannerMinimal;
