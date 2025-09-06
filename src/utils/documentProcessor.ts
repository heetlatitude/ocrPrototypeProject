import {
  FrameQuality,
  DocumentBounds,
  Rect,
  Point,
  MRZData,
  TextBlock,
  DocumentAnalysis,
} from "../types/declarations";
import { OPENCV_CONSTANTS, MRZ_CONSTANTS } from "../constants";

/**
 * Simulates OpenCV-like document processing using JavaScript algorithms
 */
export class DocumentProcessor {
  /**
   * Process a frame for document detection and quality assessment
   */
  static processFrame(
    imageData: string, // base64 image data
    width: number,
    height: number,
    config: any
  ): Promise<FrameQuality> {
    return new Promise((resolve) => {
      // Simulate processing delay
      setTimeout(() => {
        const result = this.analyzeFrame(imageData, width, height, config);
        resolve(result);
      }, 50);
    });
  }

  /**
   * Analyze frame for document features
   */
  private static analyzeFrame(
    imageData: string,
    width: number,
    height: number,
    config: any
  ): FrameQuality {
    // Convert base64 to analyze image content
    const analysis = this.analyzeImageContent(imageData);

    // Detect document boundary
    const bounds = this.detectDocumentBounds(width, height, analysis);
    const documentDetected = bounds !== null;

    // Calculate metrics
    const blurScore = this.calculateBlurScore(analysis);
    const glarePercentage = this.calculateGlarePercentage(analysis);
    const alignmentAngle = this.calculateAlignment(bounds);
    const coveragePercentage = this.calculateCoverage(bounds, width, height);

    // Text and MRZ detection
    const textBlocks = this.detectTextBlocks(analysis, bounds);
    const mrzData = this.detectMRZ(analysis, bounds);

    // Quality checks
    const blur = blurScore < config.blurThreshold;
    const glare = glarePercentage > config.glareThreshold;
    const alignment = Math.abs(alignmentAngle) > config.alignmentThreshold;
    const areaScope = coveragePercentage < config.areaThreshold;
    const textDetected = textBlocks.length > 0;
    const mrzDetected = mrzData !== null && mrzData.isValid;

    // Calculate overall quality score
    const qualityScore = this.calculateQualityScore({
      blur: !blur,
      glare: !glare,
      alignment: !alignment,
      areaScope: !areaScope,
      textDetected,
      mrzDetected,
      documentDetected,
    });

    return {
      blur,
      glare,
      alignment,
      areaScope,
      textDetected,
      mrzDetected,
      blurScore,
      glarePercentage,
      alignmentAngle,
      coveragePercentage,
      documentDetected,
      qualityScore,
      bounds: bounds || undefined,
      mrzBounds: mrzData?.bounds,
      textBlocks: textBlocks.map((t) => t.bounds),
    };
  }

  /**
   * Analyze image content for features
   */
  private static analyzeImageContent(imageData: string): any {
    if (!imageData || imageData.length < 1000) {
      return {
        hasEdges: false,
        hasText: false,
        brightness: 0.5,
        contrast: 0.3,
        hasHorizontalLines: false,
        rectangularShape: false,
      };
    }

    // Analyze base64 content for patterns
    const base64Content = imageData.replace(/^data:image\/[a-z]+;base64,/, "");
    const analysis = {
      hasEdges: this.hasEdgePatterns(base64Content),
      hasText: this.hasTextPatterns(base64Content),
      brightness: this.estimateBrightness(base64Content),
      contrast: this.estimateContrast(base64Content),
      hasHorizontalLines: this.hasHorizontalLinePatterns(base64Content),
      rectangularShape: this.hasRectangularShape(base64Content),
    };

    return analysis;
  }

  /**
   * Detect document boundaries
   */
  private static detectDocumentBounds(
    width: number,
    height: number,
    analysis: any
  ): DocumentBounds | null {
    if (!analysis.hasEdges || !analysis.rectangularShape) {
      return null;
    }

    // Calculate document bounds based on passport aspect ratio
    const aspectRatio = 1.42;
    const tolerance = OPENCV_CONSTANTS.ASPECT_RATIO_TOLERANCE;

    const guideWidth = width * 0.8;
    const guideHeight = guideWidth / aspectRatio;

    const centerX = width / 2;
    const centerY = height / 2;

    const left = centerX - guideWidth / 2;
    const top = centerY - guideHeight / 2;
    const right = centerX + guideWidth / 2;
    const bottom = centerY + guideHeight / 2;

    // Check if detected shape matches passport dimensions
    const detectedAspectRatio = guideWidth / guideHeight;
    if (Math.abs(detectedAspectRatio - aspectRatio) / aspectRatio > tolerance) {
      return null;
    }

    return {
      topLeft: { x: left, y: top },
      topRight: { x: right, y: top },
      bottomLeft: { x: left, y: bottom },
      bottomRight: { x: right, y: bottom },
    };
  }

  /**
   * Detect text blocks in the image
   */
  private static detectTextBlocks(
    analysis: any,
    bounds: DocumentBounds | null
  ): TextBlock[] {
    if (!analysis.hasText || !bounds) {
      return [];
    }

    // Simulate text block detection
    const textBlocks: TextBlock[] = [];

    if (analysis.hasText) {
      const docWidth = bounds.topRight.x - bounds.topLeft.x;
      const docHeight = bounds.bottomLeft.y - bounds.topLeft.y;

      // Add simulated text blocks
      textBlocks.push({
        text: "PASSPORT",
        bounds: {
          x: bounds.topLeft.x + docWidth * 0.1,
          y: bounds.topLeft.y + docHeight * 0.1,
          width: docWidth * 0.3,
          height: docHeight * 0.1,
        },
        confidence: 0.85,
      });

      textBlocks.push({
        text: "DOCUMENT_TEXT",
        bounds: {
          x: bounds.topLeft.x + docWidth * 0.1,
          y: bounds.topLeft.y + docHeight * 0.3,
          width: docWidth * 0.8,
          height: docHeight * 0.4,
        },
        confidence: 0.75,
      });
    }

    return textBlocks;
  }

  /**
   * Detect MRZ (Machine Readable Zone) in the image
   */
  private static detectMRZ(
    analysis: any,
    bounds: DocumentBounds | null
  ): MRZData | null {
    if (!bounds || !analysis.hasHorizontalLines) {
      return null;
    }

    const docWidth = bounds.topRight.x - bounds.topLeft.x;
    const docHeight = bounds.bottomLeft.y - bounds.topLeft.y;

    // MRZ is located at the bottom of the passport
    const mrzHeight = docHeight * MRZ_CONSTANTS.MRZ_HEIGHT_PERCENTAGE;
    const mrzWidth = docWidth * MRZ_CONSTANTS.MRZ_WIDTH_PERCENTAGE;
    const mrzX = bounds.topLeft.x + (docWidth - mrzWidth) / 2;
    const mrzY =
      bounds.bottomLeft.y -
      mrzHeight -
      docHeight * MRZ_CONSTANTS.MRZ_BOTTOM_OFFSET;

    // Simulate MRZ detection based on horizontal line patterns
    const hasMRZPattern = analysis.hasHorizontalLines && analysis.hasText;

    if (!hasMRZPattern) {
      return null;
    }

    // Simulate MRZ data
    const line1 = "P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<";
    const line2 = "L898902C36UTO7408122F1204159ZE184226B<<<<<10";

    const isValidMRZ = this.validateMRZ(line1, line2);

    return {
      line1,
      line2,
      confidence: 0.9,
      bounds: {
        x: mrzX,
        y: mrzY,
        width: mrzWidth,
        height: mrzHeight,
      },
      isValid: isValidMRZ,
    };
  }

  /**
   * Validate MRZ format
   */
  private static validateMRZ(line1: string, line2: string): boolean {
    if (
      line1.length !== MRZ_CONSTANTS.MRZ_LINE_LENGTH ||
      line2.length !== MRZ_CONSTANTS.MRZ_LINE_LENGTH
    ) {
      return false;
    }

    const validChars = MRZ_CONSTANTS.MRZ_VALID_CHARS;
    const isValidLine = (line: string) => {
      return line.split("").every((char) => validChars.includes(char));
    };

    return isValidLine(line1) && isValidLine(line2);
  }

  /**
   * Calculate blur score using Laplacian variance simulation
   */
  private static calculateBlurScore(analysis: any): number {
    // Higher values indicate sharper images
    return analysis.hasEdges
      ? Math.random() * 50 + 100 // Sharp: 100-150
      : Math.random() * 80 + 20; // Blurry: 20-100
  }

  /**
   * Calculate glare percentage
   */
  private static calculateGlarePercentage(analysis: any): number {
    // Higher brightness indicates more glare
    return analysis.brightness > 0.8
      ? Math.random() * 30 + 20 // High glare: 20-50%
      : Math.random() * 15; // Low glare: 0-15%
  }

  /**
   * Calculate document alignment angle
   */
  private static calculateAlignment(bounds: DocumentBounds | null): number {
    if (!bounds) return 45; // No document detected = high angle

    // Calculate angle from horizontal
    const dx = bounds.topRight.x - bounds.topLeft.x;
    const dy = bounds.topRight.y - bounds.topLeft.y;
    return Math.atan2(dy, dx) * (180 / Math.PI);
  }

  /**
   * Calculate coverage percentage
   */
  private static calculateCoverage(
    bounds: DocumentBounds | null,
    width: number,
    height: number
  ): number {
    if (!bounds) return 0;

    const docWidth = bounds.topRight.x - bounds.topLeft.x;
    const docHeight = bounds.bottomLeft.y - bounds.topLeft.y;
    const docArea = docWidth * docHeight;

    const guideWidth = width * 0.8;
    const guideHeight = guideWidth / 1.42;
    const guideArea = guideWidth * guideHeight;

    return (docArea / guideArea) * 100;
  }

  /**
   * Calculate overall quality score
   */
  private static calculateQualityScore(metrics: {
    blur: boolean;
    glare: boolean;
    alignment: boolean;
    areaScope: boolean;
    textDetected: boolean;
    mrzDetected: boolean;
    documentDetected: boolean;
  }): number {
    const weights = {
      documentDetected: 0.25,
      mrzDetected: 0.25,
      textDetected: 0.15,
      blur: 0.15,
      glare: 0.1,
      alignment: 0.05,
      areaScope: 0.05,
    };

    let score = 0;
    Object.entries(weights).forEach(([key, weight]) => {
      if (metrics[key as keyof typeof metrics]) {
        score += weight;
      }
    });

    return Math.round(score * 100);
  }

  // Helper methods for image analysis simulation
  private static hasEdgePatterns(base64: string): boolean {
    // Look for patterns that suggest edges/boundaries
    const patterns = ["ff", "00", "aa", "55"];
    return patterns.some((pattern) => base64.includes(pattern));
  }

  private static hasTextPatterns(base64: string): boolean {
    // Look for patterns that suggest text
    const textPatterns = ["789", "abc", "def", "012"];
    return textPatterns.some((pattern) =>
      base64.toLowerCase().includes(pattern)
    );
  }

  private static hasHorizontalLinePatterns(base64: string): boolean {
    // Look for repeating patterns that suggest horizontal lines (MRZ)
    const linePatterns = ["111", "222", "333", "aaa", "bbb"];
    return linePatterns.some((pattern) =>
      base64.toLowerCase().includes(pattern)
    );
  }

  private static hasRectangularShape(base64: string): boolean {
    // Look for patterns that suggest rectangular shapes
    const shapePatterns = ["ffff", "0000", "aaaa"];
    return shapePatterns.some((pattern) =>
      base64.toLowerCase().includes(pattern)
    );
  }

  private static estimateBrightness(base64: string): number {
    // Estimate brightness based on character frequency
    const brightChars = base64.match(/[f-z]/gi)?.length || 0;
    return Math.min((brightChars / base64.length) * 2, 1);
  }

  private static estimateContrast(base64: string): number {
    // Estimate contrast based on character variety
    const uniqueChars = new Set(base64.toLowerCase()).size;
    return Math.min(uniqueChars / 16, 1);
  }
}
