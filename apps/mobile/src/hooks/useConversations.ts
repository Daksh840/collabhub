import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Conversation, Message } from '@collab-hub/shared-types';

export const useConversations = () => {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async () => {
      const { data } = await api.get('/messages/conversations');
      return data.data as Conversation[];
    },
  });
};

export const useMessages = (conversationId: string) => {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: async () => {
      const { data } = await api.get(`/messages/conversations/${conversationId}/messages`);
      return data.data as Message[];
    },
    enabled: !!conversationId,
  });
};

export const useSendMessage = (conversationId: string) => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ content, type = 'text', fileUrl }: { content: string, type?: string, fileUrl?: string }) => {
      const { data } = await api.post(`/messages/conversations/${conversationId}/messages`, {
        content,
        type,
        fileUrl,
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
};
