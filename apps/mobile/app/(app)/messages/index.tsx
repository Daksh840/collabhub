import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { supabase } from '../../../src/config/supabase';
import { useAuthStore } from '../../../src/stores/authStore';

export default function MessagesInboxScreen() {
  const router = useRouter();
  const { session } = useAuthStore();
  const userId = session?.user?.id;
  
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) fetchConversations();
  }, [userId]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('conversation_participants')
        .select(`
          conversation_id,
          unread_count,
          conversations (
            id, title, last_message_at, application_id,
            campaigns ( title )
          )
        `)
        .eq('user_id', userId)
        .order('last_message_at', { foreignTable: 'conversations', ascending: false });

      if (error) throw error;

      // Flatten the data
      const mapped = (data || []).map((p: any) => ({
        ...p.conversations,
        unreadCount: p.unread_count,
      }));
      setConversations(mapped);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderConversation = ({ item }: { item: any }) => {
    const campaignTitle = item.campaigns?.title || item.title || 'Conversation';

    return (
      <TouchableOpacity 
        style={styles.conversationItem}
        onPress={() => router.push(`/messages/${item.id}` as any)}
      >
        <View style={styles.avatarPlaceholder}>
          <Text style={styles.avatarText}>{campaignTitle.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.conversationDetails}>
          <View style={styles.row}>
            <Text style={styles.campaignTitle} numberOfLines={1}>{campaignTitle}</Text>
            {item.last_message_at && (
              <Text style={styles.timeText}>
                {new Date(item.last_message_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </Text>
            )}
          </View>
          <View style={styles.row}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              Tap to view conversation
            </Text>
            {item.unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Messages' }} />
      
      {loading ? (
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No messages yet</Text>
          <Text style={styles.emptySubtext}>Conversations will appear here when an application is accepted</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversation}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    color: '#888',
    fontSize: 16,
  },
  listContainer: {
    paddingVertical: 8,
  },
  conversationItem: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#6C5CE7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  conversationDetails: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  campaignTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  timeText: {
    fontSize: 12,
    color: '#999',
    marginLeft: 8,
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  badge: {
    backgroundColor: '#E74C3C',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#eee',
    marginLeft: 82,
  },
  emptyText: {
    color: '#888',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#aaa',
    fontSize: 14,
    textAlign: 'center',
  },
});
