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
    ScrollView
} from "react-native";
import { useAuth } from "../context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../config/api";

const SignupScreen = ({ navigation }) => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const { setUser } = useAuth();

    const handleSignup = async () => {
        if (!name || !email || !password) {
            Alert.alert("Hold up", "Please fill out all fields.");
            return;
        }
        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password }),
            });
            const data = await response.json();

            if (response.ok) {
                await AsyncStorage.setItem("userInfo", JSON.stringify(data));
                setUser(data);
                navigation.replace("Home");
            } else {
                Alert.alert("Error", data.message || "Failed to sign up");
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
            <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">
                <View className="px-6 py-10">
                    <View className="items-center mb-10">
                        <View className="w-16 h-16 bg-white rounded-2xl justify-center items-center shadow-sm mb-5">
                            <Text className="text-3xl mt-1">👋</Text>
                        </View>
                        <Text className="text-3xl font-extrabold text-gray-900 tracking-tight text-center">
                            Create Account
                        </Text>
                        <Text className="text-gray-500 text-base mt-2 text-center px-4">
                            Join us and start connecting with your friends today.
                        </Text>
                    </View>

                    <View className="space-y-4">
                        <View>
                            <Text className="text-sm font-semibold text-gray-700 mb-1.5 ml-1">Full Name</Text>
                            <TextInput
                                placeholder="John Doe"
                                value={name}
                                onChangeText={setName}
                                autoCapitalize="words"
                                placeholderTextColor="#9CA3AF"
                                className="bg-white border border-gray-100 rounded-2xl px-5 py-4 text-gray-800 shadow-sm text-base"
                            />
                        </View>

                        <View className="mt-4">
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

                        <TouchableOpacity
                            onPress={handleSignup}
                            disabled={loading}
                            className={`mt-8 rounded-2xl py-4 flex flex-row justify-center items-center shadow-md ${loading ? "bg-emerald-400" : "bg-emerald-500 active:bg-emerald-600"
                                }`}
                            style={{ elevation: 3 }}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" className="mr-2" />
                            ) : null}
                            <Text className="text-white font-bold text-lg tracking-wide">
                                {loading ? "Creating account..." : "Sign Up"}
                            </Text>
                        </TouchableOpacity>

                        <View className="flex-row justify-center mt-8 space-x-1 items-center">
                            <Text className="text-gray-500 text-base">Already have an account?</Text>
                            <TouchableOpacity onPress={() => navigation.navigate("Login")}>
                                <Text className="text-emerald-600 font-bold text-base ml-1">Log in</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

export default SignupScreen;
