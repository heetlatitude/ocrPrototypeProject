import React from "react";
import { SafeAreaView, StatusBar, StyleSheet, Alert } from "react-native";
import DocumentScannerReal from "./src/screens/DocumentScannerReal";

function App(): React.JSX.Element {
  const handleCapture = (photoPath: string) => {
    console.log("📸 Document captured at:", photoPath);
    Alert.alert(
      "Document Captured Successfully!",
      `Image saved to:\n${photoPath}`,
      [
        { text: "OK" },
        {
          text: "View Location",
          onPress: () => console.log("Path:", photoPath),
        },
      ]
    );
  };

  const handleClose = () => {
    console.log("🚪 Scanner closed");
    Alert.alert("Scanner Closed", "Document scanner was closed");
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="black" />
      <DocumentScannerReal
        onCapture={handleCapture}
        onClose={handleClose}
        enableDebug={true}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
});

export default App;
