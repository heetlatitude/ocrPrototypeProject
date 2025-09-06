import { Platform } from "react-native";

// Type definitions for OpenCV Mat
interface Mat {
  rows: number;
  cols: number;
  type: number;
  put(data: number[] | Uint8Array): void;
  get(): number[] | Uint8Array;
  release(): void;
}

// OpenCV constants
const CV_8UC1 = 0;
const CV_8UC3 = 16;

/**
 * Converts NV21 camera frame to OpenCV Mat for Android
 * NV21 is the default format for Android camera frames
 */
export function NV21ToMat(frame: any): Mat | null {
  if (Platform.OS === "android" && frame) {
    try {
      const { width, height, data } = frame; // NV21 byte array

      // Create Mat with height + height/2 for Y + UV planes
      const mat = {
        rows: height + Math.floor(height / 2),
        cols: width,
        type: CV_8UC1,
        put: (inputData: number[] | Uint8Array) => {
          // Store the data internally
          (mat as any)._data = inputData;
        },
        get: () => {
          return (mat as any)._data || new Uint8Array(0);
        },
        release: () => {
          delete (mat as any)._data;
        },
      } as Mat;

      mat.put(data);
      return mat;
    } catch (error) {
      console.error("Error converting NV21 to Mat:", error);
      return null;
    }
  }
  return null;
}

/**
 * Converts YUV420 camera frame to OpenCV Mat for iOS
 * YUV420 is the default format for iOS camera frames
 */
export function YUV420ToMat(frame: any): Mat | null {
  if (Platform.OS === "ios" && frame) {
    try {
      const { width, height, data } = frame;

      const mat = {
        rows: height,
        cols: width,
        type: CV_8UC3,
        put: (inputData: number[] | Uint8Array) => {
          (mat as any)._data = inputData;
        },
        get: () => {
          return (mat as any)._data || new Uint8Array(0);
        },
        release: () => {
          delete (mat as any)._data;
        },
      } as Mat;

      mat.put(data);
      return mat;
    } catch (error) {
      console.error("Error converting YUV420 to Mat:", error);
      return null;
    }
  }
  return null;
}

/**
 * Platform-agnostic frame converter
 */
export function frameToMat(frame: any): Mat | null {
  if (Platform.OS === "android") {
    return NV21ToMat(frame);
  } else if (Platform.OS === "ios") {
    return YUV420ToMat(frame);
  }
  return null;
}

/**
 * Mock Mat for testing without OpenCV
 */
export function createMockMat(width: number, height: number): Mat {
  return {
    rows: height,
    cols: width,
    type: CV_8UC3,
    put: (data: number[] | Uint8Array) => {
      // Mock implementation
    },
    get: () => {
      return new Uint8Array(width * height * 3);
    },
    release: () => {
      // Mock implementation
    },
  };
}
