import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { FrameQuality } from "../types/declarations";
import { DEBUG_LABELS, COLORS } from "../constants";

interface DebugOverlayProps {
  quality: FrameQuality | null;
  frameRate: number;
  consecutiveGoodCount: number;
  rollingWindowStats: {
    goodFrames: number;
    totalFrames: number;
    passPercentage: number;
    averageQuality: number;
  };
  isProcessing: boolean;
  visible?: boolean;
  style?: any;
}

export const DebugOverlay: React.FC<DebugOverlayProps> = ({
  quality,
  frameRate,
  consecutiveGoodCount,
  rollingWindowStats,
  isProcessing,
  visible = true,
  style,
}) => {
  if (!visible) {
    return null;
  }

  const formatValue = (value: number, decimals: number = 1): string => {
    return value.toFixed(decimals);
  };

  const getStatusColor = (isGood: boolean): string => {
    return isGood ? COLORS.GREEN : COLORS.RED;
  };

  const getBooleanDisplay = (value: boolean): string => {
    return value ? "✅" : "❌";
  };

  return (
    <View style={[styles.container, style]} pointerEvents="none">
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Frame Processing Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Frame Processing</Text>

          <View style={styles.row}>
            <Text style={styles.label}>{DEBUG_LABELS.FRAME_RATE}:</Text>
            <Text
              style={[
                styles.value,
                { color: frameRate > 2 ? COLORS.GREEN : COLORS.YELLOW },
              ]}
            >
              {frameRate} fps
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Processing:</Text>
            <Text
              style={[
                styles.value,
                { color: isProcessing ? COLORS.YELLOW : COLORS.GREEN },
              ]}
            >
              {isProcessing ? "Active" : "Idle"}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>{DEBUG_LABELS.ROLLING_WINDOW}:</Text>
            <Text style={styles.value}>{consecutiveGoodCount} consecutive</Text>
          </View>
        </View>

        {/* Quality Metrics */}
        {quality && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quality Metrics</Text>

            <View style={styles.row}>
              <Text style={styles.label}>{DEBUG_LABELS.QUALITY_SCORE}:</Text>
              <Text
                style={[
                  styles.value,
                  {
                    color:
                      quality.qualityScore >= 80
                        ? COLORS.GREEN
                        : quality.qualityScore >= 60
                          ? COLORS.YELLOW
                          : COLORS.RED,
                  },
                ]}
              >
                {quality.qualityScore}%
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>
                {DEBUG_LABELS.BOUNDARY_DETECTED}:
              </Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(quality.documentDetected) },
                ]}
              >
                {getBooleanDisplay(quality.documentDetected)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>{DEBUG_LABELS.TEXT_DETECTED}:</Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(quality.textDetected) },
                ]}
              >
                {getBooleanDisplay(quality.textDetected)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>{DEBUG_LABELS.MRZ_DETECTED}:</Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(quality.mrzDetected) },
                ]}
              >
                {getBooleanDisplay(quality.mrzDetected)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>{DEBUG_LABELS.BLUR_SCORE}:</Text>
              <Text
                style={[styles.value, { color: getStatusColor(!quality.blur) }]}
              >
                {formatValue(quality.blurScore)}
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>{DEBUG_LABELS.GLARE_PERCENTAGE}:</Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(!quality.glare) },
                ]}
              >
                {formatValue(quality.glarePercentage)}%
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>{DEBUG_LABELS.ALIGNMENT_ANGLE}:</Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(!quality.alignment) },
                ]}
              >
                {formatValue(quality.alignmentAngle)}°
              </Text>
            </View>

            <View style={styles.row}>
              <Text style={styles.label}>
                {DEBUG_LABELS.COVERAGE_PERCENTAGE}:
              </Text>
              <Text
                style={[
                  styles.value,
                  { color: getStatusColor(!quality.areaScope) },
                ]}
              >
                {formatValue(quality.coveragePercentage)}%
              </Text>
            </View>
          </View>
        )}

        {/* Rolling Window Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rolling Window</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Good Frames:</Text>
            <Text style={styles.value}>
              {rollingWindowStats.goodFrames}/{rollingWindowStats.totalFrames}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Pass Rate:</Text>
            <Text
              style={[
                styles.value,
                {
                  color:
                    rollingWindowStats.passPercentage >= 80
                      ? COLORS.GREEN
                      : rollingWindowStats.passPercentage >= 60
                        ? COLORS.YELLOW
                        : COLORS.RED,
                },
              ]}
            >
              {formatValue(rollingWindowStats.passPercentage)}%
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Avg Quality:</Text>
            <Text style={styles.value}>
              {formatValue(rollingWindowStats.averageQuality)}%
            </Text>
          </View>
        </View>

        {/* Detection Areas */}
        {quality?.bounds && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Detection Areas</Text>

            <View style={styles.row}>
              <Text style={styles.label}>Document Bounds:</Text>
              <Text style={styles.smallValue}>
                {formatValue(quality.bounds.topLeft.x, 0)},
                {formatValue(quality.bounds.topLeft.y, 0)} -{" "}
                {formatValue(quality.bounds.bottomRight.x, 0)},
                {formatValue(quality.bounds.bottomRight.y, 0)}
              </Text>
            </View>

            {quality.mrzBounds && (
              <View style={styles.row}>
                <Text style={styles.label}>MRZ Bounds:</Text>
                <Text style={styles.smallValue}>
                  {formatValue(quality.mrzBounds.x, 0)},
                  {formatValue(quality.mrzBounds.y, 0)} -{" "}
                  {formatValue(quality.mrzBounds.width, 0)}x
                  {formatValue(quality.mrzBounds.height, 0)}
                </Text>
              </View>
            )}

            {quality.textBlocks && quality.textBlocks.length > 0 && (
              <View style={styles.row}>
                <Text style={styles.label}>Text Blocks:</Text>
                <Text style={styles.smallValue}>
                  {quality.textBlocks.length} detected
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 10,
    right: 10,
    maxHeight: "80%",
    backgroundColor: COLORS.DEBUG_BACKGROUND,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 12,
  },
  section: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: COLORS.WHITE,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 3,
  },
  label: {
    fontSize: 12,
    color: COLORS.TEXT_SECONDARY,
    flex: 1,
  },
  value: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.WHITE,
    textAlign: "right",
    minWidth: 60,
  },
  smallValue: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.WHITE,
    textAlign: "right",
    flex: 1,
    marginLeft: 8,
  },
});

export default DebugOverlay;
