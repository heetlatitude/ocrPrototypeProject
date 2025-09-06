import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated, Dimensions } from "react-native";
import {
  GUIDE_ASPECT_RATIO,
  GUIDE_WIDTH_PERCENTAGE,
  COLORS,
  ANIMATION_DURATION,
} from "../constants";

interface GuideOverlayProps {
  color: "red" | "yellow" | "green";
  pulse?: boolean;
  visible?: boolean;
  style?: any;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

export const GuideOverlay: React.FC<GuideOverlayProps> = ({
  color = "red",
  pulse = false,
  visible = true,
  style,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  // Calculate guide dimensions
  const guideWidth = screenWidth * GUIDE_WIDTH_PERCENTAGE;
  const guideHeight = guideWidth / GUIDE_ASPECT_RATIO;

  useEffect(() => {
    opacityAnim.setValue(visible ? 1 : 0);
  }, [visible, opacityAnim]);

  useEffect(() => {
    if (pulse) {
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: ANIMATION_DURATION.GUIDE_PULSE / 2,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: ANIMATION_DURATION.GUIDE_PULSE / 2,
            useNativeDriver: true,
          }),
        ])
      );
      pulseAnimation.start();

      return () => pulseAnimation.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [pulse, pulseAnim]);

  const getColorValue = () => {
    switch (color) {
      case "red":
        return COLORS.GUIDE_ERROR;
      case "yellow":
        return COLORS.GUIDE_WARNING;
      case "green":
        return COLORS.GUIDE_GOOD;
      default:
        return COLORS.GUIDE_ERROR;
    }
  };

  const cornerLength = 40;
  const cornerThickness = 4;
  const borderColor = getColorValue();

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: opacityAnim,
          transform: [{ scale: pulseAnim }],
        },
        style,
      ]}
      pointerEvents="none"
    >
      {/* Overlay background */}
      <View style={styles.overlay}>
        {/* Top overlay */}
        <View
          style={[
            styles.overlaySection,
            {
              height: (screenHeight - guideHeight) / 2,
            },
          ]}
        />

        {/* Middle section with guide cutout */}
        <View style={styles.middleSection}>
          <View
            style={[
              styles.overlaySection,
              {
                width: (screenWidth - guideWidth) / 2,
              },
            ]}
          />

          {/* Guide area (transparent) */}
          <View
            style={{
              width: guideWidth,
              height: guideHeight,
            }}
          />

          <View
            style={[
              styles.overlaySection,
              {
                width: (screenWidth - guideWidth) / 2,
              },
            ]}
          />
        </View>

        {/* Bottom overlay */}
        <View
          style={[
            styles.overlaySection,
            {
              height: (screenHeight - guideHeight) / 2,
            },
          ]}
        />
      </View>

      {/* Guide corners */}
      <View
        style={[
          styles.guideFrame,
          {
            width: guideWidth,
            height: guideHeight,
            left: (screenWidth - guideWidth) / 2,
            top: (screenHeight - guideHeight) / 2,
          },
        ]}
      >
        {/* Top-left corner */}
        <View style={[styles.corner, styles.topLeft]}>
          <View
            style={[
              styles.cornerLine,
              styles.horizontalLine,
              {
                backgroundColor: borderColor,
                width: cornerLength,
                height: cornerThickness,
              },
            ]}
          />
          <View
            style={[
              styles.cornerLine,
              styles.verticalLine,
              {
                backgroundColor: borderColor,
                width: cornerThickness,
                height: cornerLength,
              },
            ]}
          />
        </View>

        {/* Top-right corner */}
        <View style={[styles.corner, styles.topRight]}>
          <View
            style={[
              styles.cornerLine,
              styles.horizontalLine,
              {
                backgroundColor: borderColor,
                width: cornerLength,
                height: cornerThickness,
              },
            ]}
          />
          <View
            style={[
              styles.cornerLine,
              styles.verticalLine,
              {
                backgroundColor: borderColor,
                width: cornerThickness,
                height: cornerLength,
                right: 0,
              },
            ]}
          />
        </View>

        {/* Bottom-left corner */}
        <View style={[styles.corner, styles.bottomLeft]}>
          <View
            style={[
              styles.cornerLine,
              styles.horizontalLine,
              {
                backgroundColor: borderColor,
                width: cornerLength,
                height: cornerThickness,
                bottom: 0,
              },
            ]}
          />
          <View
            style={[
              styles.cornerLine,
              styles.verticalLine,
              {
                backgroundColor: borderColor,
                width: cornerThickness,
                height: cornerLength,
                bottom: 0,
              },
            ]}
          />
        </View>

        {/* Bottom-right corner */}
        <View style={[styles.corner, styles.bottomRight]}>
          <View
            style={[
              styles.cornerLine,
              styles.horizontalLine,
              {
                backgroundColor: borderColor,
                width: cornerLength,
                height: cornerThickness,
                bottom: 0,
                right: 0,
              },
            ]}
          />
          <View
            style={[
              styles.cornerLine,
              styles.verticalLine,
              {
                backgroundColor: borderColor,
                width: cornerThickness,
                height: cornerLength,
                bottom: 0,
                right: 0,
              },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    flex: 1,
    backgroundColor: COLORS.OVERLAY,
  },
  overlaySection: {
    backgroundColor: COLORS.OVERLAY,
  },
  middleSection: {
    flexDirection: "row",
  },
  guideFrame: {
    position: "absolute",
  },
  corner: {
    position: "absolute",
    width: 40,
    height: 40,
  },
  topLeft: {
    top: -2,
    left: -2,
  },
  topRight: {
    top: -2,
    right: -2,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
  },
  cornerLine: {
    position: "absolute",
  },
  horizontalLine: {
    top: 0,
    left: 0,
  },
  verticalLine: {
    top: 0,
    left: 0,
  },
});

export default GuideOverlay;
