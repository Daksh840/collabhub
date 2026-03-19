import { View, Text, StyleSheet, FlatList, KeyboardAvoidingView, Platform, TextInput, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../../src/config/supabase';
import { useAuthStore } from '../../../src/stores/authStore';

export default function ChatScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const { session } = useAuthStore();
  const userId = session?.user?.id;
  const router = useRouter();
  
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [otherPartyName, setOtherPartyName] = useState('Chat');
  const [conversationMeta, setConversationMeta] = useState<any>(null);
  const flatListRef = useRef<FlatList>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!conversationId || !userId) return;

    // 1. Fetch conversation metadata (other party name, campaign info)
    fetchConversationMeta();

    // 2. Fetch initial message history
    fetchMessages();

    // 3. Setup Realtime Subscriptions
    const messageChannel = supabase
      .channel(`chat_${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          setMessages((prev) => [payload.new as any, ...prev]);
        }
      )
      .subscribe();

    // 4. Typing indicator channel (Supabase Broadcast)
    const typingChannel = supabase
      .channel(`typing_${conversationId}`)
      .on('broadcast', { event: 'typing' }, (payload) => {
        if (payload.payload?.userId !== userId) {
          setIsTyping(true);
          // Auto-hide after 3 seconds
          setTimeout(() => setIsTyping(false), 3000);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(messageChannel);
      supabase.removeChannel(typingChannel);
    };
  }, [conversationId, userId]);

  const fetchConversationMeta = async () => {
    try {
      const { data } = await supabase
        .from('conversation_participants')
        .select('user_id, profiles:user_id(first_name, avatar_url)')
        .eq('conversation_id', conversationId)
        .neq('user_id', userId);

      if (data && data.length > 0) {
        const other = data[0] as any;
        setOtherPartyName(other.profiles?.first_name || 'Chat');
      }

      const { data: convData } = await supabase
        .from('conversations')
        .select('*, campaigns(title)')
        .eq('id', conversationId)
        .single();
      
      if (convData) setConversationMeta(convData);
    } catch (err) {
      console.error('Error fetching conversation meta:', err);
    }
  };

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      setMessages(data || []);
      
      // Mark conversation as read
      await supabase
        .from('conversation_participants')
        .update({ unread_count: 0, last_read_at: new Date().toISOString() })
        .eq('conversation_id', conversationId)
        .eq('user_id', userId);

    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const broadcastTyping = useCallback(() => {
    supabase.channel(`typing_${conversationId}`).send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId },
    });
  }, [conversationId, userId]);

  const handleTextChange = (text: string) => {
    setInputText(text);
    // Debounced typing broadcast
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(broadcastTyping, 300);
  };

  const sendMessage = async () => {
    if (!inputText.trim() || !userId) return;

    const content = inputText.trim();
    setInputText(''); // optimistic clear

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: userId,
          content,
          message_type: 'text'
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error sending message:', error);
      setInputText(content); // revert
    }
  };

  const pickAttachment = async () => {
    // In a real implementation this would use expo-image-picker or expo-document-picker
    // then upload via the backend POST /api/v1/messages/attachments
    // and insert a message with fileUrl + type IMAGE/FILE
    console.log('Attachment picker not yet wired to expo-image-picker');
  };

  const renderMessage = ({ item }: { item: any }) => {
    const isMe = item.sender_id === userId;
    const isSystem = item.message_type === 'system';

    if (isSystem) {
      return (
        <View style={styles.systemMessage}>
          <Text style={styles.systemText}>{item.content}</Text>
        </View>
      );
    }

    return (
      <View style={[styles.messageBubble, isMe ? styles.messageMe : styles.messageThem]}>
        {item.file_url && (
          <Image source={{ uri: item.file_url }} style={styles.attachmentImage} resizeMode="cover" />
        )}
        <Text style={[styles.messageText, isMe ? styles.textMe : styles.textThem]}>
          {item.content}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.timeText, isMe ? styles.timeMe : styles.timeThem]}>
            {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          {isMe && (
            <Ionicons 
              name={item.read_at ? 'checkmark-done' : 'checkmark'} 
              size={14} 
              color={item.read_at ? '#00b894' : 'rgba(255,255,255,0.5)'} 
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen options={{ 
        title: otherPartyName,
        headerRight: () => (
          <View style={styles.headerRight}>
            <View style={styles.onlineIndicator} />
          </View>
        ),
      }} />

      {/* Contract Actions Bar */}
      {conversationMeta && (
        <View style={styles.contractBar}>
          <Text style={styles.contractBarText}>
            📋 {conversationMeta.campaigns?.title || 'Campaign'}
          </Text>
          <TouchableOpacity 
            style={styles.contractBarButton}
            onPress={() => router.push(`/contract/${conversationMeta.application_id}` as any)}
          >
            <Text style={styles.contractBarButtonText}>View Contract</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6C5CE7" />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          inverted
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Typing indicator */}
      {isTyping && (
        <View style={styles.typingContainer}>
          <Text style={styles.typingText}>{otherPartyName} is typing...</Text>
        </View>
      )}

      {/* Input bar with attachment */}
      <View style={styles.inputContainer}>
        <TouchableOpacity style={styles.attachButton} onPress={pickAttachment}>
          <Ionicons name="attach" size={24} color="#6C5CE7" />
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={handleTextChange}
          placeholder="Type a message..."
          multiline
        />
        <TouchableOpacity 
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]} 
          onPress={sendMessage}
          disabled={!inputText.trim()}
        >
          <Ionicons name="send" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  onlineIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00b894',
  },
  contractBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F0EDFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0DBFF',
  },
  contractBarText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  contractBarButton: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  contractBarButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  systemMessage: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 8,
  },
  systemText: {
    fontSize: 13,
    color: '#888',
    fontStyle: 'italic',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  messageMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#6C5CE7',
    borderBottomRightRadius: 4,
  },
  messageThem: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#eee',
  },
  attachmentImage: {
    width: 200,
    height: 150,
    borderRadius: 8,
    marginBottom: 6,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  textMe: {
    color: '#fff',
  },
  textThem: {
    color: '#333',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
  },
  timeMe: {
    color: 'rgba(255,255,255,0.7)',
  },
  timeThem: {
    color: '#999',
  },
  typingContainer: {
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  typingText: {
    fontSize: 13,
    color: '#888',
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'flex-end',
  },
  attachButton: {
    padding: 8,
    marginRight: 4,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: '#f9f9f9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
    marginRight: 8,
  },
  sendButton: {
    backgroundColor: '#6C5CE7',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
});
