export interface Mat {
  width: number;
  height: number;
  type: number;
  channels: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ContourPoint {
  x: number;
  y: number;
}

export interface DocumentBounds {
  topLeft: Point;
  topRight: Point;
  bottomLeft: Point;
  bottomRight: Point;
}

export interface FrameQuality {
  blur: boolean;
  glare: boolean;
  alignment: boolean;
  areaScope: boolean;
  textDetected: boolean;
  mrzDetected: boolean;
  blurScore: number;
  glarePercentage: number;
  alignmentAngle: number;
  coveragePercentage: number;
  documentDetected: boolean;
  qualityScore: number;
  bounds?: DocumentBounds;
  mrzBounds?: Rect;
  textBlocks?: Rect[];
}

export interface ProcessingConfig {
  frameProcessingFPS: number;
  blurThreshold: number;
  glareThreshold: number;
  alignmentThreshold: number;
  areaThreshold: number;
  rollingWindowSize: number;
  consecutiveGoodFrames: number;
  qualityPassPercentage: number;
  useMockProcessing: boolean;
  debugMode: boolean;
}

export interface CaptureState {
  isCapturing: boolean;
  countdown: number;
  lastCapturedPhoto?: string;
  autoCapture: boolean;
  manualCapture: boolean;
}

export interface GuideState {
  color: 'red' | 'yellow' | 'green';
  pulse: boolean;
  visible: boolean;
}

export interface MRZData {
  line1: string;
  line2: string;
  confidence: number;
  bounds: Rect;
  isValid: boolean;
}

export interface TextBlock {
  text: string;
  bounds: Rect;
  confidence: number;
}

export interface DocumentAnalysis {
  documentType: 'passport' | 'id' | 'unknown';
  confidence: number;
  hasValidMRZ: boolean;
  textBlocks: TextBlock[];
  mrz?: MRZData;
}

export interface OpenCVFrame {
  width: number;
  height: number;
  data: Uint8Array;
  format: 'nv21' | 'yuv420' | 'rgba';
}

// Vision Camera Frame type
export interface VisionCameraFrame {
  width: number;
  height: number;
  bytesPerRow: number;
  planarImage: any;
  orientation: 'portrait' | 'landscape-left' | 'landscape-right' | 'portrait-upside-down';
}

declare module 'react-native-fast-opencv' {
  export class OpenCV {
    static matFromArray(rows: number, cols: number, type: number, data: number[]): Mat;
    static matFromImageData(imageData: ImageData): Mat;
    static findContours(mat: Mat, mode: number, method: number): ContourPoint[][];
    static approxPolyDP(contour: ContourPoint[], epsilon: number, closed: boolean): ContourPoint[];
    static contourArea(contour: ContourPoint[]): number;
    static boundingRect(contour: ContourPoint[]): Rect;
    static Laplacian(src: Mat, dst: Mat, ddepth: number, ksize?: number, scale?: number, delta?: number): void;
    static mean(mat: Mat): number[];
    static countNonZero(mat: Mat): number;
    static threshold(src: Mat, dst: Mat, thresh: number, maxval: number, type: number): number;
    static cvtColor(src: Mat, dst: Mat, code: number): void;
    static resize(src: Mat, dst: Mat, size: Size): void;
    static minAreaRect(points: ContourPoint[]): Point[];
    static release(mat: Mat): void;
    
    // Constants
    static readonly RETR_EXTERNAL: number;
    static readonly CHAIN_APPROX_SIMPLE: number;
    static readonly CV_8U: number;
    static readonly CV_32F: number;
    static readonly COLOR_BGR2GRAY: number;
    static readonly COLOR_RGB2GRAY: number;
    static readonly THRESH_BINARY: number;
  }

  export function initOpenCV(): Promise<boolean>;
}