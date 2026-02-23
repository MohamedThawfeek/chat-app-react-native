import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../config/api";

const LoginScreen = ({ navigation }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { setUser } = useAuth();

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert("Hold up", "Please fill out all fields.");
            return;
        }
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            });
            const data = await response.json();

            if (response.ok) {
                await AsyncStorage.setItem("userInfo", JSON.stringify(data));
                setUser(data);
                navigation.replace("Home");
            } else {
                Alert.alert("Error", data.message || "Failed to login");
            }
        } catch (error) {
            Alert.alert("Server Error", "Could not connect to the backend.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1 bg-emerald-50"
        >
            <View className="flex-1 justify-center px-6">
                <View className="items-center mb-12">
                    <View className="w-20 h-20 bg-emerald-500 rounded-3xl justify-center items-center shadow-lg mb-6">
                        <Text className="text-white text-4xl mt-1">✨</Text>
                    </View>
                    <Text className="text-4xl font-extrabold text-gray-900 tracking-tight">
                        Welcome Back
                    </Text>
                    <Text className="text-gray-500 text-base mt-2">
                        Sign in to continue your conversations
                    </Text>
                </View>

                <View className="space-y-4">
                    <View>
                        <Text className="text-sm font-semibold text-gray-700 mb-1.5 ml-1">Email Address</Text>
                        <TextInput
                            placeholder="you@example.com"
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                            placeholderTextColor="#9CA3AF"
                            className="bg-white border border-gray-100 rounded-2xl px-5 py-4 text-gray-800 shadow-sm text-base"
                        />
                    </View>

                    <View className="mt-4">
                        <Text className="text-sm font-semibold text-gray-700 mb-1.5 ml-1">Password</Text>
                        <TextInput
                            placeholder="••••••••"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            placeholderTextColor="#9CA3AF"
                            className="bg-white border border-gray-100 rounded-2xl px-5 py-4 text-gray-800 shadow-sm text-base"
                        />
                    </View>

                    <TouchableOpacity className="mt-2 items-end pr-1">
                        <Text className="text-emerald-600 font-semibold text-sm">Forgot Password?</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={handleLogin}
                        disabled={loading}
                        className={`mt-6 rounded-2xl py-4 flex flex-row justify-center items-center shadow-md ${loading ? "bg-emerald-400" : "bg-emerald-500 active:bg-emerald-600"
                            }`}
                        style={{ elevation: 3 }}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" className="mr-2" />
                        ) : null}
                        <Text className="text-white font-bold text-lg tracking-wide">
                            {loading ? "Signing in..." : "Sign In"}
                        </Text>
                    </TouchableOpacity>

                    <View className="flex-row justify-center mt-8 space-x-1 items-center">
                        <Text className="text-gray-500 text-base">New here?</Text>
                        <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
                            <Text className="text-emerald-600 font-bold text-base ml-1">Create an account</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </KeyboardAvoidingView>
    );
};

export default LoginScreen;
