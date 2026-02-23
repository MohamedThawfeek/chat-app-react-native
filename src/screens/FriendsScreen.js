import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    Platform,
    Image,
    SafeAreaView,
    StatusBar,
    ActivityIndicator
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { API_URL } from "../config/api";

const FriendsScreen = ({ navigation }) => {
    const { user } = useAuth();
    const { socket } = useSocket();
    const [search, setSearch] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [loadingIds, setLoadingIds] = useState({});
    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        fetchPendingRequests();
    }, []);

    const fetchPendingRequests = async () => {
        try {
            const response = await fetch(`${API_URL}/friends/pending`, {
                headers: { Authorization: `Bearer ${user?.token}` },
            });
            const data = await response.json();
            setPendingRequests(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Error fetching requests", error);
        }
    };

    const handleSearch = async (query) => {
        setSearch(query);
        if (!query.trim()) {
            setSearchResults([]);
            return;
        }
        setIsSearching(true);
        try {
            const response = await fetch(`${API_URL}/user?search=${query}`, {
                headers: { Authorization: `Bearer ${user?.token}` },
            });
            const data = await response.json();
            setSearchResults(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Search failed", error);
        } finally {
            setIsSearching(false);
        }
    };

    const sendRequest = async (receiverId) => {
        setLoadingIds((prev) => ({ ...prev, [receiverId]: true }));
        try {
            const response = await fetch(`${API_URL}/friends/request`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
                body: JSON.stringify({ receiverId }),
            });
            if (response.ok) {
                setLoadingIds((prev) => ({ ...prev, [receiverId]: "Sent ✓" }));
            } else {
                setLoadingIds((prev) => ({ ...prev, [receiverId]: false }));
            }
        } catch (error) {
            setLoadingIds((prev) => ({ ...prev, [receiverId]: false }));
        }
    };

    const respondToRequest = async (requestId, status) => {
        try {
            const response = await fetch(`${API_URL}/friends/respond`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user.token}`,
                },
                body: JSON.stringify({ requestId, status }),
            });
            const data = await response.json();
            if (response.ok) {
                fetchPendingRequests();
                if (status === "accepted" && data.chat) {
                    socket.emit("chat created", {
                        chat: data.chat,
                        targetUserId: data.friendRequest.sender._id,
                    });
                    navigation.navigate("Home");
                }
            }
        } catch (error) {
            console.error("Failed to respond to request", error);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <View className="flex-1 bg-gray-50">
                {/* Modern Header */}
                <View className="px-4 py-3 bg-white flex-row items-center border-b border-gray-100 shadow-sm z-10">
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        className="mr-3 p-2 -ml-2 rounded-full"
                    >
                        <Text className="text-3xl text-gray-800 leading-none pb-1">‹</Text>
                    </TouchableOpacity>
                    <Text className="text-xl font-extrabold text-gray-900 tracking-tight">
                        Friends & Requests
                    </Text>
                </View>

                {/* Main Content */}
                <FlatList
                    scrollEnabled={true}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 40 }}
                    data={[]} // Using ListHeaderComponent and ListFooterComponent for layout
                    keyExtractor={(item, index) => index.toString()}
                    renderItem={null}
                    ListHeaderComponent={() => (
                        <View className="px-4 pt-6">
                            {/* Search Section */}
                            <Text className="text-base font-bold text-gray-800 mb-3 tracking-snug ml-1">Find New People</Text>
                            <View className="bg-white px-4 py-1.5 rounded-full border border-gray-200 shadow-sm flex-row items-center mb-6">
                                <Text className="text-xl text-gray-400 mr-2">🔍</Text>
                                <TextInput
                                    placeholder="Search by name or email..."
                                    placeholderTextColor="#9CA3AF"
                                    value={search}
                                    onChangeText={handleSearch}
                                    className="flex-1 text-gray-800 text-base h-12"
                                    autoCapitalize="none"
                                />
                                {isSearching && <ActivityIndicator size="small" color="#10b981" />}
                            </View>

                            {/* Search Results */}
                            {searchResults.length > 0 && (
                                <View className="mb-8">
                                    <Text className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 ml-1">Search Results</Text>
                                    <View className="bg-white rounded-3xl p-2 shadow-sm border border-gray-100">
                                        {searchResults.map((item, index) => {
                                            const isSent = loadingIds[item._id] === "Sent ✓";
                                            const isLoading = loadingIds[item._id] === true;
                                            const isLast = index === searchResults.length - 1;

                                            return (
                                                <View key={item._id} className={`flex-row items-center justify-between p-3 ${!isLast ? "border-b border-gray-50" : ""}`}>
                                                    <View className="flex-row items-center flex-1">
                                                        <Image
                                                            source={{ uri: item.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg" }}
                                                            className="w-12 h-12 rounded-full bg-gray-200"
                                                        />
                                                        <Text className="font-bold text-gray-800 text-lg ml-3 flex-1" numberOfLines={1}>
                                                            {item.name}
                                                        </Text>
                                                    </View>

                                                    <TouchableOpacity
                                                        onPress={() => sendRequest(item._id)}
                                                        disabled={isSent || isLoading}
                                                        className={`px-5 py-2.5 rounded-full flex-row items-center justify-center min-w-[100px] ${isSent ? "bg-gray-100" : "bg-emerald-500 shadow-sm"
                                                            }`}
                                                    >
                                                        {isLoading ? (
                                                            <ActivityIndicator size="small" color="#fff" />
                                                        ) : (
                                                            <Text className={`font-bold ${isSent ? "text-emerald-600" : "text-white"}`}>
                                                                {isSent ? "Sent ✓" : "Add"}
                                                            </Text>
                                                        )}
                                                    </TouchableOpacity>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </View>
                            )}

                            {/* Pending Requests */}
                            <Text className="text-base font-bold text-gray-800 mb-3 tracking-snug ml-1 mt-2">
                                Friend Requests
                                {pendingRequests.length > 0 && <Text className="text-emerald-500"> ({pendingRequests.length})</Text>}
                            </Text>

                            {pendingRequests.length === 0 ? (
                                <View className="bg-white rounded-3xl p-8 items-center justify-center shadow-sm border border-gray-100 mt-2">
                                    <View className="w-16 h-16 bg-gray-50 rounded-full items-center justify-center mb-4">
                                        <Text className="text-2xl text-gray-400">👀</Text>
                                    </View>
                                    <Text className="text-gray-500 font-medium text-center">No pending requests</Text>
                                </View>
                            ) : (
                                <View className="bg-white rounded-3xl p-2 shadow-sm border border-gray-100">
                                    {pendingRequests.map((item, index) => {
                                        const isLast = index === pendingRequests.length - 1;
                                        return (
                                            <View key={item._id} className={`p-4 ${!isLast ? "border-b border-gray-50" : ""}`}>
                                                <View className="flex-row items-center mb-3">
                                                    <Image
                                                        source={{ uri: item.sender.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg" }}
                                                        className="w-12 h-12 rounded-full bg-gray-200"
                                                    />
                                                    <Text className="font-bold text-gray-800 text-lg ml-3 flex-1" numberOfLines={1}>
                                                        {item.sender.name}
                                                    </Text>
                                                </View>

                                                <View className="flex-row gap-3">
                                                    <TouchableOpacity
                                                        onPress={() => respondToRequest(item._id, "accepted")}
                                                        className="flex-1 bg-emerald-500 py-3 rounded-full shadow-sm items-center justify-center"
                                                    >
                                                        <Text className="text-white font-bold text-base">Accept</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => respondToRequest(item._id, "rejected")}
                                                        className="flex-1 bg-gray-100 py-3 rounded-full items-center justify-center"
                                                    >
                                                        <Text className="text-gray-700 font-bold text-base">Decline</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        );
                                    })}
                                </View>
                            )}
                        </View>
                    )}
                />
            </View>
        </SafeAreaView>
    );
};

export default FriendsScreen;
