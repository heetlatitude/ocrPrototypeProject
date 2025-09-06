import { Platform } from "react-native";
import { VisionCameraFrame, OpenCVFrame, Mat } from "../types/declarations";
import { OPENCV_CONSTANTS } from "../constants";

/**
 * Frame Converter Utility
 * Handles conversion between VisionCamera frames and OpenCV Mat objects
 * Supports Android NV21 format and iOS YUV420 format
 */

export class FrameConverter {
  /**
   * Convert VisionCamera frame to OpenCV Mat
   * @param frame VisionCamera frame object
   * @returns Promise<Mat | null>
   */
  static async frameToMat(frame: VisionCameraFrame): Promise<Mat | null> {
    try {
      if (Platform.OS === "android") {
        return await this.convertNV21ToMat(frame);
      } else {
        return await this.convertYUV420ToMat(frame);
      }
    } catch (error) {
      console.error("[FrameConverter] Error converting frame to Mat:", error);
      return null;
    }
  }

  /**
   * Convert Android NV21 format to OpenCV Mat
   * NV21 format: Y plane followed by interleaved V and U values
   */
  private static async convertNV21ToMat(
    frame: VisionCameraFrame
  ): Promise<Mat | null> {
    try {
      const { width, height } = frame;

      // Extract Y, U, V planes from NV21 data
      const ySize = width * height;
      const uvSize = Math.floor(ySize * OPENCV_CONSTANTS.NV21_UV_SIZE_FACTOR);

      // Get raw frame data
      const frameData = this.getFrameData(frame);
      if (!frameData) {
        console.warn("[FrameConverter] Failed to extract frame data");
        return null;
      }

      // Extract Y plane (grayscale)
      const yPlane = frameData.slice(0, ySize);

      // For document scanning, we primarily work with grayscale
      // Convert Y plane to OpenCV Mat
      const mat = this.createMatFromGrayscale(yPlane, width, height);

      console.log(
        `[FrameConverter] Converted NV21 frame ${width}x${height} to Mat`
      );
      return mat;
    } catch (error) {
      console.error("[FrameConverter] Error converting NV21 to Mat:", error);
      return null;
    }
  }

  /**
   * Convert iOS YUV420 format to OpenCV Mat
   */
  private static async convertYUV420ToMat(
    frame: VisionCameraFrame
  ): Promise<Mat | null> {
    try {
      const { width, height } = frame;

      // Extract frame data
      const frameData = this.getFrameData(frame);
      if (!frameData) {
        console.warn("[FrameConverter] Failed to extract frame data");
        return null;
      }

      // For iOS, extract Y plane for grayscale processing
      const ySize = width * height;
      const yPlane = frameData.slice(0, ySize);

      const mat = this.createMatFromGrayscale(yPlane, width, height);

      console.log(
        `[FrameConverter] Converted YUV420 frame ${width}x${height} to Mat`
      );
      return mat;
    } catch (error) {
      console.error("[FrameConverter] Error converting YUV420 to Mat:", error);
      return null;
    }
  }

  /**
   * Extract raw data from VisionCamera frame
   */
  private static getFrameData(frame: VisionCameraFrame): Uint8Array | null {
    try {
      // This is a placeholder - actual implementation depends on react-native-vision-camera API
      // In real implementation, you would access frame.planarImage or similar

      if (frame.planarImage && frame.planarImage.planes) {
        // Extract Y plane data
        const yPlane = frame.planarImage.planes[0];
        if (yPlane && yPlane.buffer) {
          return new Uint8Array(yPlane.buffer);
        }
      }

      // Fallback: generate mock data for development
      if (__DEV__) {
        console.warn("[FrameConverter] Using mock frame data for development");
        return this.generateMockFrameData(frame.width, frame.height);
      }

      return null;
    } catch (error) {
      console.error("[FrameConverter] Error extracting frame data:", error);
      return null;
    }
  }

  /**
   * Create OpenCV Mat from grayscale data
   */
  private static createMatFromGrayscale(
    data: Uint8Array,
    width: number,
    height: number
  ): Mat {
    // This is a placeholder implementation
    // In real implementation, you would use react-native-fast-opencv to create Mat

    const mat: Mat = {
      width,
      height,
      type: 0, // CV_8UC1 for grayscale
      channels: 1,
    };

    return mat;
  }

  /**
   * Generate mock frame data for development and testing
   */
  private static generateMockFrameData(
    width: number,
    height: number
  ): Uint8Array {
    const size = width * height;
    const data = new Uint8Array(size);

    // Generate a simple gradient pattern for testing
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = y * width + x;
        // Create a simple pattern with some noise
        data[index] = Math.floor(
          128 + 64 * Math.sin(x / 50) * Math.cos(y / 50) + Math.random() * 20
        );
      }
    }

    return data;
  }

  /**
   * Convert OpenCV Mat back to displayable format (for debugging)
   */
  static matToImageData(mat: Mat): any | null {
    try {
      // Placeholder implementation
      // In real implementation, you would extract data from OpenCV Mat
      const { width, height } = mat;

      // Create a simple data structure representing image data
      const imageData = {
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4),
      };

      // Fill with gray for placeholder
      for (let i = 0; i < imageData.data.length; i += 4) {
        const gray = 128;
        imageData.data[i] = gray; // R
        imageData.data[i + 1] = gray; // G
        imageData.data[i + 2] = gray; // B
        imageData.data[i + 3] = 255; // A
      }

      return imageData;
    } catch (error) {
      console.error(
        "[FrameConverter] Error converting Mat to ImageData:",
        error
      );
      return null;
    }
  }

  /**
   * Release OpenCV Mat to free memory
   */
  static releaseMat(mat: Mat): void {
    try {
      // In real implementation, call OpenCV.release(mat)
      console.log("[FrameConverter] Released Mat memory");
    } catch (error) {
      console.error("[FrameConverter] Error releasing Mat:", error);
    }
  }

  /**
   * Get frame processing info for debugging
   */
  static getFrameInfo(frame: VisionCameraFrame): string {
    return `Frame: ${frame.width}x${frame.height}, Orientation: ${frame.orientation}, BytesPerRow: ${frame.bytesPerRow}`;
  }
}
