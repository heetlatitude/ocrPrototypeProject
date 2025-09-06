import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { FrameQuality } from "../types/declarations";
import { FEEDBACK_MESSAGES, COLORS, ANIMATION_DURATION } from "../constants";

interface FeedbackDisplayProps {
  quality: FrameQuality | null;
  isCapturing: boolean;
  countdown: number;
  style?: any;
}

export const FeedbackDisplay: React.FC<FeedbackDisplayProps> = ({
  quality,
  isCapturing,
  countdown,
  style,
}) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.FEEDBACK_FADE,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.FEEDBACK_FADE,
        useNativeDriver: true,
      }),
    ]).start();
  }, [quality, isCapturing, countdown, fadeAnim, slideAnim]);

  const getMessage = (): string => {
    if (isCapturing && countdown > 0) {
      return `Perfect! Auto-capture in ${countdown} seconds`;
    }

    if (isCapturing) {
      return FEEDBACK_MESSAGES.CAPTURING;
    }

    if (!quality) {
      return FEEDBACK_MESSAGES.PROCESSING;
    }

    if (!quality.documentDetected) {
      return FEEDBACK_MESSAGES.DOCUMENT_NOT_DETECTED;
    }

    if (!quality.mrzDetected) {
      return FEEDBACK_MESSAGES.MRZ_NOT_DETECTED;
    }

    if (!quality.textDetected) {
      return FEEDBACK_MESSAGES.TEXT_NOT_DETECTED;
    }

    if (quality.blur) {
      return FEEDBACK_MESSAGES.HOLD_STILL;
    }

    if (quality.glare) {
      return FEEDBACK_MESSAGES.AVOID_GLARE;
    }

    if (quality.alignment) {
      return FEEDBACK_MESSAGES.ALIGN_DOCUMENT;
    }

    if (quality.areaScope) {
      return FEEDBACK_MESSAGES.MOVE_CLOSER;
    }

    if (quality.qualityScore >= 80) {
      return FEEDBACK_MESSAGES.PERFECT;
    }

    return FEEDBACK_MESSAGES.IMPROVING;
  };

  const getMessageColor = (): string => {
    if (isCapturing) {
      return COLORS.GREEN;
    }

    if (!quality) {
      return COLORS.YELLOW;
    }

    if (
      !quality.documentDetected ||
      !quality.mrzDetected ||
      !quality.textDetected
    ) {
      return COLORS.RED;
    }

    if (
      quality.blur ||
      quality.glare ||
      quality.alignment ||
      quality.areaScope
    ) {
      return COLORS.YELLOW;
    }

    if (quality.qualityScore >= 80) {
      return COLORS.GREEN;
    }

    return COLORS.YELLOW;
  };

  const getIcon = (): string => {
    if (isCapturing) {
      return "📸";
    }

    if (!quality) {
      return "⏳";
    }

    if (!quality.documentDetected) {
      return "🔍";
    }

    if (!quality.mrzDetected || !quality.textDetected) {
      return "📄";
    }

    if (quality.blur) {
      return "📳";
    }

    if (quality.glare) {
      return "💡";
    }

    if (quality.alignment) {
      return "📐";
    }

    if (quality.areaScope) {
      return "🔍";
    }

    if (quality.qualityScore >= 80) {
      return "✅";
    }

    return "📈";
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
        style,
      ]}
    >
      <View
        style={[
          styles.messageContainer,
          {
            borderColor: getMessageColor(),
          },
        ]}
      >
        <Text style={styles.icon}>{getIcon()}</Text>
        <Text
          style={[
            styles.message,
            {
              color: getMessageColor(),
            },
          ]}
        >
          {getMessage()}
        </Text>
      </View>

      {countdown > 0 && (
        <View style={styles.countdownContainer}>
          <Text style={styles.countdownText}>{countdown}</Text>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingHorizontal: 20,
  },
  messageContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 2,
    maxWidth: "90%",
  },
  icon: {
    fontSize: 20,
    marginRight: 8,
  },
  message: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    flex: 1,
  },
  countdownContainer: {
    marginTop: 10,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.GREEN,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: COLORS.WHITE,
  },
  countdownText: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.WHITE,
  },
});

export default FeedbackDisplay;
