import { Platform } from "react-native";

// In React Native logic, we point to the precise localhost IP from emulator.
// React Native Fetch / Socket from Android Emulator often uses 10.0.2.2 instead of localhost
// iOS Simulator uses localhost

const BASE_URL = Platform.OS === "android" ? "https://chat-app-backend-q3yz.onrender.com" : "https://chat-app-backend-q3yz.onrender.com";

export const API_URL = `${BASE_URL}/api`;
export const SOCKET_URL = BASE_URL;
