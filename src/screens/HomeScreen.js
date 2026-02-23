import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    Image,
    ScrollView,
    ActivityIndicator,
    StatusBar,
    RefreshControl
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "../config/api";

const HomeScreen = ({ navigation }) => {
    const { user, setUser } = useAuth();
    const { socket } = useSocket();
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchChats = useCallback(async () => {
        try {
            const response = await fetch(`${API_URL}/chat`, {
                headers: { Authorization: `Bearer ${user?.token}` },
            });

            if (response.status === 401) {
                logoutHandler();
                return;
            }

            const data = await response.json();
            setChats(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Error fetching chats", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user?.token]);

    useEffect(() => {
        fetchChats();
    }, [fetchChats]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchChats();
    }, [fetchChats]);

    useEffect(() => {
        if (!socket) return;

        const handleNewChat = (newChat) => {
            setChats((prev) => {
                const exists = prev.find((c) => c._id === newChat._id);
                if (!exists) {
                    return [newChat, ...prev];
                }
                return prev;
            });
        };

        const handleMessageReceived = (newMessage) => {
            setChats((prev) => {
                const chatIndex = prev.findIndex(c => c._id === newMessage.chat._id);
                if (chatIndex !== -1) {
                    const updatedChats = [...prev];
                    updatedChats[chatIndex] = { ...updatedChats[chatIndex], latestMessage: newMessage };
                    // Move to top
                    const [chat] = updatedChats.splice(chatIndex, 1);
                    updatedChats.unshift(chat);
                    return updatedChats;
                }
                return prev;
            });
        };

        socket.on("new chat created", handleNewChat);
        socket.on("message recieved", handleMessageReceived);

        return () => {
            socket.off("new chat created", handleNewChat);
            socket.off("message recieved", handleMessageReceived);
        };
    }, [socket]);

    const logoutHandler = async () => {
        await AsyncStorage.removeItem("userInfo");
        setUser(null);
        navigation.replace("Login");
    };

    const getOtherUser = (chat) => {
        if (chat.isGroupChat) return null;
        return chat.users.find((u) => u._id !== user?._id);
    };

    const getChatName = (chat) => {
        if (chat.isGroupChat) return chat.chatName;
        const otherUser = getOtherUser(chat);
        return otherUser ? otherUser.name : "Unknown User";
    };

    const getChatAvatar = (chat) => {
        const otherUser = getOtherUser(chat);
        return otherUser?.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";
    };

    const formatTimestamp = (dateString) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (!user) return null;

    return (
        <View className="flex-1 bg-gray-50">
            <StatusBar barStyle="light-content" backgroundColor="#10b981" />

            {/* Premium Header Container */}
            <View className="bg-emerald-500 pt-16 pb-6 px-6 rounded-b-[40px] shadow-sm z-10" style={{ elevation: 5 }}>
                <View className="flex-row justify-between items-center">
                    <View className="flex-row items-center space-x-4 gap-2">
                        <View className="p-0.5 bg-white rounded-full shadow-sm">
                            <Image
                                source={{ uri: user?.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg" }}
                                className="w-12 h-12 rounded-full border border-gray-100"
                            />
                        </View>
                        <View>
                            <Text className="text-emerald-100 font-medium text-sm">Welcome</Text>
                            <Text className="font-extrabold text-2xl text-white tracking-tight">
                                {user?.name?.split(' ')[0]}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row items-center gap-3">
                        <TouchableOpacity
                            onPress={() => navigation.navigate("Friends")}
                            className="bg-emerald-600/50 p-3 rounded-full"
                        >
                            <Text className="text-lg leading-none">👥</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={logoutHandler}
                            className="bg-emerald-600/50 p-3 rounded-full"
                        >
                            <Text className="text-lg leading-none">🚪</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Search Bar Placeholder */}
                {/* <View className="mt-6 bg-white/20 rounded-2xl flex-row items-center px-4 py-3">
                    <Text className="text-white/70 text-lg mr-2">🔍</Text>
                    <Text className="text-white/70 font-medium">Search conversations...</Text>
                </View> */}
            </View>

            {/* Main Content */}
            <View className="flex-1 px-4 pt-4">
                <Text className="font-bold text-gray-800 text-xl mb-4 ml-2 tracking-tight">Recent Chats</Text>

                {loading && !refreshing ? (
                    <View className="flex-1 justify-center items-center">
                        <ActivityIndicator size="large" color="#10b981" />
                    </View>
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 40 }}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#10b981"]} />
                        }
                    >
                        {chats.length === 0 ? (
                            <View className="items-center justify-center mt-20 px-8">
                                <View className="w-24 h-24 bg-emerald-100 rounded-full items-center justify-center mb-6">
                                    <Text className="text-4xl text-emerald-500">👋</Text>
                                </View>
                                <Text className="text-xl font-bold text-gray-800 mb-2 text-center">No messages yet</Text>
                                <Text className="text-gray-500 text-center leading-5">
                                    Tap the friends icon at the top to find people and start chatting!
                                </Text>
                            </View>
                        ) : (
                            chats.map((chat) => (
                                <TouchableOpacity
                                    key={chat._id}
                                    activeOpacity={0.7}
                                    className="bg-white rounded-3xl p-4 mb-3 flex-row items-center shadow-sm border border-gray-100"
                                    style={{ elevation: 1 }}
                                    onPress={() => navigation.navigate("Chat", { chat })}
                                >
                                    <Image
                                        source={{ uri: getChatAvatar(chat) }}
                                        className="w-14 h-14 rounded-full bg-gray-200"
                                    />

                                    <View className="flex-1 ml-4 justify-center">
                                        <View className="flex-row justify-between items-center mb-1">
                                            <Text className="font-bold text-gray-900 text-lg" numberOfLines={1}>
                                                {getChatName(chat)}
                                            </Text>
                                            <Text className="text-xs text-gray-400 font-medium">
                                                {formatTimestamp(chat.latestMessage?.createdAt)}
                                            </Text>
                                        </View>

                                        <View className="flex-row justify-between items-center">
                                            <Text
                                                className={`text-sm flex-1 mr-4 ${!chat.latestMessage ? 'italic text-emerald-500 font-medium' : 'text-gray-500'}`}
                                                numberOfLines={1}
                                            >
                                                {chat.latestMessage ? chat.latestMessage.content : "Tap to start chatting"}
                                            </Text>

                                            {/* Example Unread Badge (Stylistic only for now) */}
                                            {!chat.latestMessage && (
                                                <View className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />
                                            )}
                                        </View>
                                    </View>
                                </TouchableOpacity>
                            ))
                        )}
                    </ScrollView>
                )}
            </View>
        </View>
    );
};

export default HomeScreen;
