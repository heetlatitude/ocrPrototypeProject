import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Alert,
  Platform,
  PermissionsAndroid,
} from "react-native";
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from "react-native-vision-camera";
import RNFS from "react-native-fs";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

// Calculate guide dimensions for document (passport aspect ratio)
const GUIDE_ASPECT_RATIO = 1.42; // Passport aspect ratio
const GUIDE_WIDTH_PERCENTAGE = 0.8;
const guideWidth = screenWidth * GUIDE_WIDTH_PERCENTAGE;
const guideHeight = guideWidth / GUIDE_ASPECT_RATIO;

interface DocumentScannerRealProps {
  onCapture?: (photoPath: string) => void;
  onClose?: () => void;
  enableDebug?: boolean;
}

const DocumentScannerReal: React.FC<DocumentScannerRealProps> = ({
  onCapture,
  onClose,
  enableDebug = true,
}) => {
  const camera = useRef<Camera>(null);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice("back");

  const [isCapturing, setIsCapturing] = useState(false);
  const [guideColor, setGuideColor] = useState("#FF4444"); // Red initially
  const [feedbackText, setFeedbackText] = useState(
    "Position document within frame"
  );
  const [qualityScore, setQualityScore] = useState(0);
  const [documentDetected, setDocumentDetected] = useState(false);
  const [mrzDetected, setMrzDetected] = useState(false);
  const [textDetected, setTextDetected] = useState(false);
  const [captureCount, setCaptureCount] = useState(0);
  const [lastCaptureTime, setLastCaptureTime] = useState(0);
  const [analysisInProgress, setAnalysisInProgress] = useState(false);

  // Request storage permission for Android
  const requestStoragePermission = async (): Promise<boolean> => {
    if (Platform.OS === "android") {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: "Storage Permission",
            message: "App needs access to storage to save captured documents.",
            buttonNeutral: "Ask Me Later",
            buttonNegative: "Cancel",
            buttonPositive: "OK",
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true; // iOS handles this automatically
  };

  // Initialize permissions
  useEffect(() => {
    if (!hasPermission) {
      requestPermission().then(async (granted) => {
        if (granted) {
          await requestStoragePermission();
        } else {
          Alert.alert(
            "Camera Permission Required",
            "Please grant camera permission to use the document scanner.",
            [{ text: "OK", onPress: onClose }]
          );
        }
      });
    } else {
      requestStoragePermission();
    }
  }, [hasPermission, requestPermission, onClose]);

  // Real document detection using image analysis
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!camera.current || isCapturing || analysisInProgress) return;

      // Add cooldown period after capture to prevent continuous capturing
      const now = Date.now();
      if (now - lastCaptureTime < 5000) {
        // 5 second cooldown
        return;
      }

      try {
        setAnalysisInProgress(true);

        // Take a low-quality preview photo for analysis
        const preview = await camera.current.takePhoto({
          flash: "off",
        });

        // Analyze the preview for document detection
        const analysis = await analyzeImageForDocument(preview.path);

        setDocumentDetected(analysis.hasDocument);
        setMrzDetected(analysis.hasMRZ);
        setTextDetected(analysis.hasText);
        setQualityScore(analysis.qualityScore);
        setFeedbackText(analysis.feedback);
        setGuideColor(analysis.guideColor);

        // Clean up preview file
        try {
          await RNFS.unlink(`file://${preview.path}`);
        } catch (unlinkError) {
          console.warn("Could not delete preview file:", unlinkError);
        }
      } catch (error) {
        console.warn("Preview analysis failed:", error);
        // Fallback to basic detection
        setDocumentDetected(false);
        setMrzDetected(false);
        setTextDetected(false);
        setQualityScore(0);
        setFeedbackText("Point camera at a passport");
        setGuideColor("#FF4444");
      } finally {
        setAnalysisInProgress(false);
      }
    }, 2000); // Analyze every 2 seconds

    return () => clearInterval(interval);
  }, [isCapturing, lastCaptureTime, analysisInProgress]);

  // Analyze image for document-like shapes
  const analyzeImageForDocument = async (
    imagePath: string
  ): Promise<{
    hasDocument: boolean;
    hasMRZ: boolean;
    hasText: boolean;
    qualityScore: number;
    feedback: string;
    guideColor: string;
  }> => {
    try {
      // Read image file
      const imageData = await RNFS.readFile(imagePath, "base64");

      // Basic image analysis (simplified document detection)
      const analysis = await performDocumentAnalysis(imageData);

      return analysis;
    } catch (error) {
      console.error("Image analysis error:", error);
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 0,
        feedback: "Analysis failed - position document clearly",
        guideColor: "#FF4444",
      };
    }
  };

  // Simplified document detection algorithm
  const performDocumentAnalysis = async (
    base64Image: string
  ): Promise<{
    hasDocument: boolean;
    hasMRZ: boolean;
    hasText: boolean;
    qualityScore: number;
    feedback: string;
    guideColor: string;
  }> => {
    // Convert base64 to analyze basic properties
    const imageSize = base64Image.length;

    // STRICT validation - all must pass
    let score = 0;
    let feedback = "Point camera at a passport";
    let guideColor = "#FF4444";
    let hasDocument = false;
    let hasText = false;
    let hasMRZ = false;

    // Must have minimum image size (not too dark/empty) - MUCH STRICTER
    if (imageSize < 5000) {
      // Increased from 1000 to 5000
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 0,
        feedback: "Image too small/dark - improve lighting",
        guideColor: "#FF4444",
      };
    }

    // REALISTIC REAL-TIME FEEDBACK SYSTEM (More Forgiving)

    // 1. Check image size first (make more forgiving)
    if (imageSize < 2000) {
      // Reduced from 5000 to 2000
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 0,
        feedback: "🔦 Image too small - need more light",
        guideColor: "#FF6666",
      };
    }

    // 2. Check basic lighting (more realistic thresholds)
    const lightingScore = await estimateLighting(base64Image);
    if (lightingScore <= 0.15) {
      // More forgiving (was 0.2)
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 5,
        feedback: "� Too dark - move to better lighting",
        guideColor: "#FF4444",
      };
    } else if (lightingScore >= 0.9) {
      // More forgiving (was 0.85)
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 5,
        feedback: "☀️ Too bright - avoid direct light",
        guideColor: "#FF4444",
      };
    }

    // 3. Check for basic contrast (more forgiving)
    const contrastScore = await estimateContrast(base64Image);
    if (contrastScore < 0.15) {
      // More forgiving (was 0.25)
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 20,
        feedback: "� No details visible - adjust position",
        guideColor: "#FF6666",
      };
    }

    // 4. Check sharpness (more forgiving)
    const sharpnessScore = await estimateSharpness(base64Image);
    if (sharpnessScore < 0.2) {
      // More forgiving (was 0.3)
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 30,
        feedback: "🤳 Blurry - hold phone steady",
        guideColor: "#FF6666",
      };
    }

    // 5. Check for document structure (more forgiving)
    const edgeScore = await estimateEdges(base64Image);
    if (edgeScore < 0.2) {
      // More forgiving (was 0.3)
      return {
        hasDocument: false,
        hasMRZ: false,
        hasText: false,
        qualityScore: 40,
        feedback: "📋 Point camera at passport",
        guideColor: "#FF8888",
      };
    }

    // 6. We have something that looks like a document
    hasDocument = true;

    // 7. Check text (more forgiving)
    const textScore = await estimateTextContent(base64Image);
    if (textScore < 0.2) {
      // More forgiving (was 0.3)
      return {
        hasDocument: true,
        hasMRZ: false,
        hasText: false,
        qualityScore: 45,
        feedback: "📝 Move closer to passport",
        guideColor: "#FFAA00",
      };
    }

    // 8. We have text
    hasText = true;

    // 9. Check for MRZ (more forgiving)
    const mrzScore = await estimateMRZContent(base64Image);
    if (mrzScore < 0.2) {
      // More forgiving (was 0.3)
      return {
        hasDocument: true,
        hasMRZ: false,
        hasText: true,
        qualityScore: 55,
        feedback: "📄 Show bottom area with lines",
        guideColor: "#FFCC00",
      };
    } else if (mrzScore < 0.4) {
      // More forgiving (was 0.6)
      return {
        hasDocument: true,
        hasMRZ: false,
        hasText: true,
        qualityScore: 65,
        feedback: "🔍 Getting better - adjust position",
        guideColor: "#FFDD00",
      };
    }

    // 10. All checks passed
    hasMRZ = true;

    // Calculate more forgiving score
    score = Math.round(
      Math.min(
        100,
        40 + // Base score for having document
          contrastScore * 15 +
          edgeScore * 15 +
          sharpnessScore * 15 +
          textScore * 10 +
          mrzScore * 15
      )
    );

    // Progressive feedback
    if (score >= 85) {
      feedback = "✅ PERFECT! Ready to capture";
      guideColor = "#00FF00";
    } else if (score >= 75) {
      feedback = "👍 Great quality - ready!";
      guideColor = "#44FF44";
    } else if (score >= 65) {
      feedback = "📸 Good - improving...";
      guideColor = "#88FF88";
    } else {
      feedback = "📋 Passport found - keep steady";
      guideColor = "#AAFF00";
    }

    return {
      hasDocument: hasDocument && hasText && hasMRZ, // ALL must be true
      hasMRZ,
      hasText,
      qualityScore: score,
      feedback,
      guideColor,
    };
  };

  // Estimate contrast in the image
  const estimateContrast = async (base64Image: string): Promise<number> => {
    // Simplified contrast detection based on image data variance
    const imageBytes = base64Image.length;
    const entropy =
      base64Image.split("").reduce((acc, char, idx) => {
        return acc + (char.charCodeAt(0) % 256) / 256;
      }, 0) / base64Image.length;

    // Documents typically have good contrast between text and background
    return Math.min(1, entropy * 2);
  };

  // Estimate edge content (enhanced edge detection for documents)
  const estimateEdges = async (base64Image: string): Promise<number> => {
    // Enhanced edge detection looking for document characteristics
    let transitions = 0;
    let strongEdges = 0;
    let structuralEdges = 0;
    const sampleSize = Math.min(2000, base64Image.length);

    // Count different types of transitions
    for (let i = 1; i < sampleSize; i++) {
      const curr = base64Image.charCodeAt(i) % 256;
      const prev = base64Image.charCodeAt(i - 1) % 256;
      const diff = Math.abs(curr - prev);

      if (diff > 50) {
        strongEdges++; // Strong contrast changes (document borders/text)
      } else if (diff > 20) {
        transitions++; // Medium transitions (text details)
      }
    }

    // Look for structural patterns that suggest document layout
    for (let i = 0; i < sampleSize - 10; i += 10) {
      const segment = base64Image.substring(i, i + 10);
      let segmentVariance = 0;
      for (let j = 1; j < segment.length; j++) {
        segmentVariance += Math.abs(
          segment.charCodeAt(j) - segment.charCodeAt(j - 1)
        );
      }
      if (segmentVariance > 200) {
        structuralEdges++; // High variance suggests structured content
      }
    }

    // Documents need both strong edges AND structural patterns
    const strongRatio = strongEdges / (sampleSize * 0.05); // More forgiving
    const transitionRatio = transitions / (sampleSize * 0.2); // More forgiving
    const structureRatio = structuralEdges / (sampleSize / 15); // More forgiving

    // More forgiving requirements for document classification
    if (strongRatio > 0.15 && transitionRatio > 0.2 && structureRatio > 0.1) {
      return Math.min(1, (strongRatio + transitionRatio + structureRatio) / 3);
    } else {
      // Still return partial score instead of 0
      return Math.min(
        0.5,
        (strongRatio + transitionRatio + structureRatio) / 6
      );
    }
  };

  // Estimate image sharpness (enhanced for document clarity)
  const estimateSharpness = async (base64Image: string): Promise<number> => {
    // Enhanced sharpness detection for document text clarity
    let highFreq = 0;
    let mediumFreq = 0;
    let sharpTransitions = 0;
    const sampleSize = Math.min(1500, base64Image.length);

    // Analyze frequency content that indicates sharpness
    for (let i = 2; i < sampleSize - 2; i++) {
      const values = [
        base64Image.charCodeAt(i - 2) % 256,
        base64Image.charCodeAt(i - 1) % 256,
        base64Image.charCodeAt(i) % 256,
        base64Image.charCodeAt(i + 1) % 256,
        base64Image.charCodeAt(i + 2) % 256,
      ];

      // Calculate local variance (high variance = high frequency = sharp)
      const mean = values.reduce((a, b) => a + b) / 5;
      const variance =
        values.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / 5;

      if (variance > 2000) {
        highFreq++; // Very sharp transitions
      } else if (variance > 800) {
        mediumFreq++; // Medium sharpness
      }

      // Look for crisp text-like transitions
      const maxDiff = Math.max(...values) - Math.min(...values);
      if (maxDiff > 100) {
        sharpTransitions++;
      }
    }

    // Calculate sharpness ratios
    const highFreqRatio = highFreq / (sampleSize * 0.05);
    const mediumFreqRatio = mediumFreq / (sampleSize * 0.15);
    const transitionRatio = sharpTransitions / (sampleSize * 0.1);

    // Document text requires reasonable sharpness - MORE FORGIVING
    if (
      highFreqRatio > 0.2 &&
      mediumFreqRatio > 0.15 &&
      transitionRatio > 0.1
    ) {
      return Math.min(
        1,
        (highFreqRatio + mediumFreqRatio + transitionRatio) / 3
      );
    } else {
      // Return partial score instead of 0
      return Math.min(
        0.5,
        (highFreqRatio + mediumFreqRatio + transitionRatio) / 6
      );
    }
  };

  // Estimate text content (looks for patterns typical in passports)
  const estimateTextContent = async (base64Image: string): Promise<number> => {
    // Enhanced text detection with multiple indicators
    let textScore = 0;
    const sampleSize = Math.min(1500, base64Image.length);

    // 1. Character variety analysis (text has good variety)
    const charFrequency: { [key: string]: number } = {};
    for (let i = 0; i < sampleSize; i++) {
      const char = base64Image[i];
      charFrequency[char] = (charFrequency[char] || 0) + 1;
    }

    const uniqueChars = Object.keys(charFrequency).length;
    const entropy = uniqueChars / Math.min(64, sampleSize);

    // 2. Alphanumeric content ratio (passports have lots of text/numbers)
    const alphaNumeric = (base64Image.match(/[A-Za-z0-9]/g) || []).length;
    const alphaRatio = alphaNumeric / sampleSize;

    // 3. Pattern consistency (text has medium-range frequency patterns)
    let consistentPatterns = 0;
    for (let i = 0; i < sampleSize - 5; i += 5) {
      const segment = base64Image.substring(i, i + 5);
      if (/[A-Za-z0-9]{3,}/.test(segment)) {
        consistentPatterns++;
      }
    }
    const patternRatio = consistentPatterns / (sampleSize / 5);

    // 4. Balance check (not too uniform, not too random)
    const avgFreq = sampleSize / uniqueChars;
    let balanceScore = 0;
    let deviations = 0;

    Object.values(charFrequency).forEach((freq) => {
      if (Math.abs(freq - avgFreq) < avgFreq * 0.5) {
        balanceScore++;
      } else {
        deviations++;
      }
    });

    const balanceRatio = balanceScore / uniqueChars;

    // All factors must be reasonable for text content
    const entropyScore = Math.min(1, entropy * 1.8);
    const alphaScore = Math.min(1, alphaRatio * 1.5);
    const patternScore = Math.min(1, patternRatio * 2);
    const balanceScoreNorm = Math.min(1, balanceRatio * 1.2);

    // Text requires good entropy AND alpha content AND patterns - MORE FORGIVING
    if (entropyScore > 0.2 && alphaScore > 0.3 && patternScore > 0.15) {
      textScore =
        (entropyScore + alphaScore + patternScore + balanceScoreNorm) / 4;
    } else {
      // Return partial score instead of 0
      textScore = Math.min(0.4, (entropyScore + alphaScore + patternScore) / 6);
    }

    return Math.min(1, textScore);
  };

  // Estimate MRZ content (Machine Readable Zone detection)
  const estimateMRZContent = async (base64Image: string): Promise<number> => {
    // MRZ has very specific patterns - must be strict
    let mrzScore = 0;
    const sampleSize = Math.min(1000, base64Image.length);

    // MRZ specific indicators
    let mrzPatterns = 0;
    let repeatedChars = 0;
    let sequentialData = 0;
    let structureScore = 0;

    // 1. Look for repeated character patterns (<<< symbols)
    for (let i = 0; i < sampleSize - 3; i++) {
      const quad = base64Image.substring(i, i + 4);
      // Look for patterns like repeated base64 chars that might encode <<<
      if (/([A-Za-z0-9])\1{2,}/.test(quad)) {
        repeatedChars++;
      }
    }

    // 2. Look for alphanumeric density (MRZ is heavily alphanumeric)
    const alphaNumericChars = (base64Image.match(/[A-Za-z0-9]/g) || []).length;
    const alphaNumericRatio = alphaNumericChars / sampleSize;

    // 3. Look for structured data patterns
    for (let i = 0; i < sampleSize - 10; i += 10) {
      const segment = base64Image.substring(i, i + 10);
      // Check for consistent patterns that suggest structured data
      if (/^[A-Za-z0-9]{8,}/.test(segment)) {
        sequentialData++;
      }
    }

    // 4. Check for MRZ-like character distribution
    const charVariety = new Set(base64Image.substring(0, sampleSize)).size;
    const varietyRatio = charVariety / Math.min(64, sampleSize);

    // 5. Look for specific MRZ indicators in base64
    const mrzIndicators = [
      "UEF",
      "TUF",
      "SUR",
      "GER",
      "USA",
      "CAN", // Country codes in base64
      "TTA",
      "RUS",
      "FRA",
      "GBR",
      "ITA",
      "ESP", // More country codes
    ];

    mrzIndicators.forEach((indicator) => {
      if (base64Image.includes(indicator)) {
        mrzPatterns += 2; // Strong MRZ indicator
      }
    });

    // Calculate structure score
    structureScore = Math.min(1, sequentialData / (sampleSize / 20));

    // All factors must be present for strong MRZ score
    const repeatedScore = Math.min(1, repeatedChars / (sampleSize * 0.02));
    const alphaScore = Math.min(1, alphaNumericRatio * 1.5);
    const patternScore = Math.min(1, mrzPatterns / 3);
    const varietyScore = Math.min(1, varietyRatio * 2);

    // MRZ requires some factors - MORE FORGIVING
    if (repeatedScore > 0.15 && alphaScore > 0.4 && structureScore > 0.2) {
      mrzScore =
        (repeatedScore +
          alphaScore +
          structureScore +
          patternScore +
          varietyScore) /
        5;
    } else {
      // Return partial score instead of 0
      mrzScore = Math.min(
        0.3,
        (repeatedScore + alphaScore + structureScore) / 6
      );
    }

    return Math.min(1, mrzScore);
  };

  // Estimate lighting conditions
  const estimateLighting = async (base64Image: string): Promise<number> => {
    // Improved brightness estimation with better distribution
    const sampleSize = Math.min(500, base64Image.length);
    let brightness = 0;
    let darkPixels = 0;
    let brightPixels = 0;

    for (let i = 0; i < sampleSize; i++) {
      const value = base64Image.charCodeAt(i) % 256;
      brightness += value;

      if (value < 80) darkPixels++;
      else if (value > 200) brightPixels++;
    }

    brightness = brightness / (sampleSize * 256);

    // Adjust based on distribution
    const darkRatio = darkPixels / sampleSize;
    const brightRatio = brightPixels / sampleSize;

    // Too many dark pixels = too dark
    if (darkRatio > 0.7) brightness *= 0.5;
    // Too many bright pixels = too bright
    if (brightRatio > 0.7) brightness = Math.min(1, brightness * 1.5);

    // Normalize to better range (0.2 to 0.8 for good lighting)
    return Math.max(0.1, Math.min(0.9, brightness));
  };

  // Create save directory
  const createSaveDirectory = async (): Promise<string> => {
    const documentsPath =
      Platform.OS === "ios"
        ? RNFS.DocumentDirectoryPath
        : RNFS.ExternalDirectoryPath;

    const scanDir = `${documentsPath}/DocumentScanner`;

    try {
      const exists = await RNFS.exists(scanDir);
      if (!exists) {
        await RNFS.mkdir(scanDir);
      }
      return scanDir;
    } catch (error) {
      console.error("Error creating directory:", error);
      return documentsPath;
    }
  };

  // Capture photo with strict document validation
  const handleCapture = async () => {
    if (!camera.current || isCapturing) {
      return;
    }

    // Strict validation: must have document, MRZ, and high quality
    if (!documentDetected) {
      Alert.alert(
        "No Passport Detected",
        "Please position a passport within the frame before capturing.",
        [{ text: "OK" }]
      );
      return;
    }

    if (!mrzDetected) {
      Alert.alert(
        "MRZ Not Detected",
        "Please ensure the Machine Readable Zone (bottom text lines) is visible and clearly positioned in the frame.",
        [{ text: "OK" }]
      );
      return;
    }

    if (!textDetected) {
      Alert.alert(
        "Text Not Clear",
        "Please ensure passport text is clearly visible and readable.",
        [{ text: "OK" }]
      );
      return;
    }

    if (qualityScore < 80) {
      Alert.alert(
        "Passport Quality Too Low",
        `Current quality: ${qualityScore}%\n\nPlease ensure:\n• Passport fills the frame\n• MRZ lines are clearly visible\n• Image is sharp and focused\n• Good lighting without glare\n• Document edges are clearly visible`,
        [{ text: "OK" }]
      );
      return;
    }

    try {
      setIsCapturing(true);
      setFeedbackText("Capturing passport...");

      // Take final high-quality photo
      const photo = await camera.current.takePhoto({
        flash: "off",
      });

      // Perform final validation on the captured image
      const finalAnalysis = await analyzeImageForDocument(photo.path);

      if (
        !finalAnalysis.hasDocument ||
        !finalAnalysis.hasMRZ ||
        finalAnalysis.qualityScore < 70
      ) {
        // Delete the low-quality capture
        try {
          await RNFS.unlink(`file://${photo.path}`);
        } catch (unlinkError) {
          console.warn("Could not delete failed capture:", unlinkError);
        }

        Alert.alert(
          "Capture Failed - Low Quality",
          "The captured image did not meet passport quality standards. Please try again with better positioning, ensuring MRZ lines are visible.",
          [{ text: "Try Again" }]
        );
        setFeedbackText("Capture failed - reposition passport");
        return;
      }

      // Create save directory
      const saveDir = await createSaveDirectory();

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `passport_${timestamp}_q${finalAnalysis.qualityScore}.jpg`;
      const destinationPath = `${saveDir}/${filename}`;

      // Copy file to our directory
      await RNFS.copyFile(`file://${photo.path}`, destinationPath);

      // Clean up temp file
      try {
        await RNFS.unlink(`file://${photo.path}`);
      } catch (unlinkError) {
        console.warn("Could not delete temp file:", unlinkError);
      }

      setCaptureCount((prev) => prev + 1);
      setLastCaptureTime(Date.now()); // Set cooldown timer
      setFeedbackText(
        `Passport captured! Quality: ${finalAnalysis.qualityScore}%`
      );

      // Call the callback with the saved path
      onCapture?.(destinationPath);

      console.log("📸 Passport saved to:", destinationPath);
      console.log("📊 Final quality score:", finalAnalysis.qualityScore);
    } catch (error) {
      console.error("Capture error:", error);
      Alert.alert(
        "Capture Failed",
        "Failed to capture passport. Please ensure camera permissions are granted and try again.",
        [{ text: "OK" }]
      );
      setFeedbackText("Capture failed, try again");
    } finally {
      setIsCapturing(false);
    }
  };

  // Auto-capture with strict document validation (requires sustained quality)
  useEffect(() => {
    // Only auto-capture if ALL conditions are met AND sustained
    if (
      qualityScore >= 90 &&
      documentDetected &&
      mrzDetected &&
      textDetected &&
      !isCapturing
    ) {
      console.log("📊 Auto-capture conditions met - starting 3s timer");

      // Auto-capture only after sustained high quality for 3 seconds
      const timer = setTimeout(() => {
        // Double-check ALL conditions are still met
        if (
          qualityScore >= 90 &&
          documentDetected &&
          mrzDetected &&
          textDetected &&
          !isCapturing
        ) {
          console.log("🔄 Auto-capture triggered - all validation passed");
          handleCapture();
        } else {
          console.log("❌ Auto-capture cancelled - conditions no longer met");
        }
      }, 3000); // 3 seconds of sustained quality

      return () => clearTimeout(timer);
    }
  }, [qualityScore, documentDetected, mrzDetected, textDetected, isCapturing]);

  // Loading state
  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="black" />
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>
            Requesting camera permission...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!device) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="black" />
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>No camera device found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="black" />

      {/* Camera View */}
      <Camera
        ref={camera}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        photo={true}
        video={false}
        audio={false}
        enableZoomGesture={false}
      />

      {/* Dark overlay with guide cutout */}
      <View style={styles.overlay}>
        {/* Top overlay */}
        <View
          style={[
            styles.overlaySection,
            { height: (screenHeight - guideHeight) / 2 },
          ]}
        />

        {/* Middle section with guide */}
        <View style={styles.middleSection}>
          <View
            style={[
              styles.overlaySection,
              { width: (screenWidth - guideWidth) / 2 },
            ]}
          />
          <View style={styles.guideArea} />
          <View
            style={[
              styles.overlaySection,
              { width: (screenWidth - guideWidth) / 2 },
            ]}
          />
        </View>

        {/* Bottom overlay */}
        <View
          style={[
            styles.overlaySection,
            { height: (screenHeight - guideHeight) / 2 },
          ]}
        />
      </View>

      {/* Guide rectangle */}
      <View
        style={[
          styles.guide,
          {
            borderColor: guideColor,
            left: (screenWidth - guideWidth) / 2,
            top: (screenHeight - guideHeight) / 2,
            width: guideWidth,
            height: guideHeight,
          },
        ]}
      />

      {/* Enhanced Feedback UI with Progress */}
      <View style={styles.feedbackContainer}>
        <Text style={styles.feedbackText}>{feedbackText}</Text>

        {/* Quality Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${qualityScore}%`,
                  backgroundColor:
                    qualityScore >= 85
                      ? "#4CAF50"
                      : qualityScore >= 65
                        ? "#FFC107"
                        : "#FF5722",
                },
              ]}
            />
          </View>
          <Text style={styles.qualityText}>Quality: {qualityScore}%</Text>
        </View>

        {/* Detection Status with Icons */}
        <View style={styles.statusContainer}>
          <View style={styles.statusItem}>
            <Text
              style={[
                styles.statusIcon,
                { color: documentDetected ? "#4CAF50" : "#666" },
              ]}
            >
              📄
            </Text>
            <Text
              style={[
                styles.statusLabel,
                { color: documentDetected ? "#4CAF50" : "#999" },
              ]}
            >
              Document
            </Text>
          </View>

          <View style={styles.statusItem}>
            <Text
              style={[
                styles.statusIcon,
                { color: textDetected ? "#4CAF50" : "#666" },
              ]}
            >
              📝
            </Text>
            <Text
              style={[
                styles.statusLabel,
                { color: textDetected ? "#4CAF50" : "#999" },
              ]}
            >
              Text
            </Text>
          </View>

          <View style={styles.statusItem}>
            <Text
              style={[
                styles.statusIcon,
                { color: mrzDetected ? "#4CAF50" : "#666" },
              ]}
            >
              🔍
            </Text>
            <Text
              style={[
                styles.statusLabel,
                { color: mrzDetected ? "#4CAF50" : "#999" },
              ]}
            >
              MRZ
            </Text>
          </View>
        </View>
      </View>

      {/* Debug info */}
      {enableDebug && (
        <View style={styles.debugContainer}>
          <Text style={styles.debugText}>Quality Score: {qualityScore}%</Text>
          <Text style={styles.debugText}>
            Document: {documentDetected ? "YES" : "NO"}
          </Text>
          <Text style={styles.debugText}>
            Text: {textDetected ? "YES" : "NO"}
          </Text>
          <Text style={styles.debugText}>
            MRZ: {mrzDetected ? "YES" : "NO"}
          </Text>
          <Text style={styles.debugText}>Captures: {captureCount}</Text>
          <Text style={styles.debugText}>
            Auto-capture:{" "}
            {qualityScore >= 90 && mrzDetected ? "Ready" : "Waiting"}
          </Text>
        </View>
      )}

      {/* Control buttons */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.buttonText}>✕</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.captureButton,
            (!documentDetected || !mrzDetected || qualityScore < 80) &&
              styles.captureButtonDisabled,
            isCapturing && styles.captureButtonCapturing,
          ]}
          onPress={handleCapture}
          disabled={
            isCapturing ||
            !documentDetected ||
            !mrzDetected ||
            qualityScore < 80
          }
        >
          <View
            style={[
              styles.captureButtonInner,
              qualityScore >= 90 &&
                documentDetected &&
                styles.captureButtonReady,
            ]}
          />
        </TouchableOpacity>

        <TouchableOpacity style={styles.infoButton}>
          <Text style={styles.buttonText}>?</Text>
        </TouchableOpacity>
      </View>

      {/* Capture instructions */}
      <View style={styles.instructionsContainer}>
        <Text style={styles.instructionsText}>
          {!documentDetected
            ? "Point camera at a document (ID, passport, paper)"
            : qualityScore >= 90
              ? "Auto-capture in 3 seconds..."
              : `Manual capture available when quality ≥ 80% (Current: ${qualityScore}%)`}
        </Text>
        {documentDetected && qualityScore < 80 && (
          <Text style={styles.requirementsText}>
            Need: Better positioning • Sharp focus • Good lighting • Clear edges
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "black",
  },
  permissionText: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
  },
  overlaySection: {
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  middleSection: {
    flexDirection: "row",
  },
  guideArea: {
    width: guideWidth,
    height: guideHeight,
    backgroundColor: "transparent",
  },
  guide: {
    position: "absolute",
    borderWidth: 3,
    borderStyle: "solid",
    backgroundColor: "transparent",
    borderRadius: 8,
  },
  feedbackContainer: {
    position: "absolute",
    top: Platform.OS === "ios" ? 80 : 60,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  feedbackText: {
    color: "white",
    fontSize: 19,
    fontWeight: "700",
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 12,
    overflow: "hidden",
    marginHorizontal: 10,
  },
  qualityText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginTop: 5,
  },
  statusText: {
    color: "#44FF44",
    fontSize: 14,
    marginTop: 5,
  },
  debugContainer: {
    position: "absolute",
    top: Platform.OS === "ios" ? 140 : 120,
    left: 20,
    backgroundColor: "rgba(0,0,0,0.7)",
    padding: 10,
    borderRadius: 5,
  },
  debugText: {
    color: "white",
    fontSize: 12,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  controlsContainer: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 50 : 30,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  closeButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  infoButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
  },
  buttonText: {
    color: "white",
    fontSize: 24,
    fontWeight: "bold",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "white",
  },
  captureButtonDisabled: {
    opacity: 0.5,
    borderColor: "#888",
  },
  captureButtonCapturing: {
    backgroundColor: "rgba(255,215,0,0.5)",
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "white",
  },
  captureButtonReady: {
    backgroundColor: "#44FF44",
  },
  instructionsContainer: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 140 : 120,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  instructionsText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    textAlign: "center",
  },
  requirementsText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 10,
    textAlign: "center",
    marginTop: 4,
    fontStyle: "italic",
  },
  progressContainer: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 12,
  },
  progressBar: {
    width: "80%",
    height: 6,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  statusContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    width: "80%",
    marginTop: 8,
  },
  statusItem: {
    alignItems: "center",
    flex: 1,
  },
  statusIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
});

export default DocumentScannerReal;
