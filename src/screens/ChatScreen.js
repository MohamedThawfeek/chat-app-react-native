import React, { useEffect, useState, useRef } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Image,
    SafeAreaView,
    StatusBar
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { API_URL } from "../config/api";

const ChatScreen = ({ route, navigation }) => {
    const { chat } = route.params;
    const { user } = useAuth();
    const { socket, socketConnected } = useSocket();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const flatListRef = useRef(null);

    const otherUser = chat.isGroupChat ? null : chat.users.find((u) => u._id !== user?._id);
    const chatName = chat.isGroupChat ? chat.chatName : (otherUser ? otherUser.name : "User");
    const chatAvatar = otherUser?.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg";

    useEffect(() => {
        fetchMessages();
        if (socketConnected) {
            socket.emit("join chat", chat._id);
        }
    }, [chat]);

    useEffect(() => {
        if (!socket) return;

        const handleMessageReceived = (newMessageRecieved) => {
            if (chat._id === newMessageRecieved.chat._id) {
                setMessages((prev) => [newMessageRecieved, ...prev]);
            }
        };

        socket.on("message recieved", handleMessageReceived);
        socket.on("typing", () => setIsTyping(true));
        socket.on("stop typing", () => setIsTyping(false));

        return () => {
            socket.off("message recieved", handleMessageReceived);
            socket.off("typing");
            socket.off("stop typing");
        };
    }, [socket, chat]);

    const fetchMessages = async () => {
        try {
            const response = await fetch(`${API_URL}/chat/message/${chat._id}`, {
                headers: { Authorization: `Bearer ${user?.token}` },
            });
            const data = await response.json();
            // Reverse array since FlatList uses inverted=true to start at bottom
            setMessages(data.reverse());
        } catch (error) {
            console.error("Error fetching messages", error);
        }
    };

    const sendMessage = async () => {
        if (!newMessage.trim()) return;
        const messageContent = newMessage;
        setNewMessage(""); // Optimistic clear

        socket.emit("stop typing", chat._id);

        try {
            const response = await fetch(`${API_URL}/chat/message`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${user?.token}`,
                },
                body: JSON.stringify({ chatId: chat._id, content: messageContent }),
            });
            const data = await response.json();

            socket.emit("new message", data);
            setMessages((prev) => [data, ...prev]);
        } catch (error) {
            console.error("Failed to send message", error);
        }
    };

    const typingHandler = (text) => {
        setNewMessage(text);
        if (!socketConnected) return;
        socket.emit("typing", chat._id);
        let lastTypingTime = new Date().getTime();
        setTimeout(() => {
            const timeNow = new Date().getTime();
            const timeDiff = timeNow - lastTypingTime;
            if (timeDiff >= 3000 && isTyping) {
                socket.emit("stop typing", chat._id);
            }
        }, 3000);
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                className="flex-1 bg-gray-50"
            >
                {/* Modern Header */}
                <View className="px-4 py-3 bg-white flex-row items-center justify-between border-b border-gray-100 shadow-sm z-10">
                    <View className="flex-row items-center pt-8">
                        <TouchableOpacity
                            onPress={() => navigation.goBack()}
                            className="mr-3 p-2 -ml-2 rounded-full"
                        >
                            <Text className="text-3xl text-gray-800 leading-none pb-1">‹</Text>
                        </TouchableOpacity>

                        <Image
                            source={{ uri: chatAvatar }}
                            className="w-10 h-10 rounded-full bg-gray-200"
                        />

                        <View className="ml-3">
                            <Text className="text-lg font-bold text-gray-900 tracking-tight">
                                {chatName}
                            </Text>
                            {/* Simulate online status (Static for now in UI) */}
                            {!chat.isGroupChat && (
                                <Text className="text-xs text-emerald-500 font-medium tracking-wide">
                                    Online
                                </Text>
                            )}
                        </View>
                    </View>

                    <TouchableOpacity className="p-2 pt-8">
                        <Text className="text-xl">⋮</Text>
                    </TouchableOpacity>
                </View>

                {/* Messages List */}
                <FlatList
                    ref={flatListRef}
                    inverted
                    data={messages}
                    keyExtractor={(item) => item._id}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12 }}
                    renderItem={({ item, index }) => {
                        const isSender = item.sender._id === user._id;
                        return (
                            <View
                                className={`flex-row my-1 ${isSender ? "justify-end" : "justify-start"}`}
                            >
                                {!isSender && (
                                    <Image
                                        source={{ uri: item.sender.avatar || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg" }}
                                        className="w-8 h-8 rounded-full mr-2 self-end mb-1"
                                    />
                                )}
                                <View
                                    className={`max-w-[75%] px-4 py-3 shadow-sm ${isSender
                                        ? "bg-emerald-500 rounded-2xl rounded-br-sm"
                                        : "bg-white rounded-2xl rounded-bl-sm border border-gray-100"
                                        }`}
                                >
                                    <Text className={`text-[16px] leading-6 ${isSender ? "text-white" : "text-gray-800"}`}>
                                        {item.content}
                                    </Text>
                                    <View className="flex-row justify-end mt-1 items-center">
                                        <Text className={`text-[10px] uppercase font-bold tracking-wider ${isSender ? "text-emerald-100" : "text-gray-400"}`}>
                                            {new Date(item.createdAt).toLocaleTimeString([], {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        );
                    }}
                    ListHeaderComponent={() => (
                        isTyping ? (
                            <View className="flex-row items-center py-2 justify-start mt-2">
                                <Image
                                    source={{ uri: chatAvatar }}
                                    className="w-8 h-8 rounded-full mr-2 self-end mb-1"
                                />
                                <View className="bg-white px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm border border-gray-100">
                                    <View className="flex-row space-x-1 items-center justify-center p-1">
                                        <View className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                                        <View className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                                        <View className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                                    </View>
                                </View>
                            </View>
                        ) : null
                    )}
                />

                {/* Sleek Input Field */}
                <View className="bg-white border-t border-gray-100 px-4 py-3 pb-8 flex-row items-center">
                    {/* <TouchableOpacity className="p-3 mr-1 bg-gray-50 rounded-full">
                        <Text className="text-xl leading-none">📎</Text>
                    </TouchableOpacity> */}

                    <View className="flex-1 bg-gray-50 rounded-3xl border border-gray-200 flex-row items-end px-4 py-1.5 mr-2">
                        <TextInput
                            value={newMessage}
                            onChangeText={typingHandler}
                            placeholder="Message..."
                            placeholderTextColor="#9CA3AF"
                            className="flex-1 text-gray-800 text-base max-h-32 mb-1"
                            multiline
                        />
                    </View>

                    <TouchableOpacity
                        onPress={sendMessage}
                        disabled={!newMessage.trim()}
                        className={`rounded-full h-12 w-12 flex items-center justify-center shadow-sm ${newMessage.trim() ? "bg-emerald-500" : "bg-emerald-200"
                            }`}
                        style={{ elevation: 2 }}
                    >
                        <Text className="text-white font-bold text-lg mb-0.5">↑</Text>
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

export default ChatScreen;
