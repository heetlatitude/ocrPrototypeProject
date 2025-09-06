# Document Scanner App - React Native

A professional document scanner app built with React Native, VisionCamera, and OpenCV for real-time document detection and quality assessment.

## Features

- Live camera preview with document detection overlay
- Real-time quality assessment (blur, glare, alignment, coverage)
- Auto-capture when quality thresholds are met
- Manual capture option
- Visual feedback with animated guide rectangle
- Debug mode with detailed metrics
- Mock processing for development/testing

## Tech Stack

- React Native 0.75.3
- TypeScript
- VisionCamera 4.7.2
- OpenCV (react-native-fast-opencv)
- Reanimated 3.10.1
- React Hooks

## Quick Start

```bash
npm install
npm run android  # or npm run ios
```

## Main Components

- **DocumentScannerAdvanced**: Main scanner screen
- **useDocumentScanner**: Core scanning logic hook
- **FrameProcessor**: OpenCV processing pipeline
- **FrameConverter**: Platform-specific frame conversion

The app features intelligent auto-capture using a rolling window of frame quality assessments, providing a smooth user experience for document scanning.
