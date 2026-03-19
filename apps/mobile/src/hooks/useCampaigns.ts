import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const CampaignKeys = {
  list: (filters: any) => ['campaigns', 'list', filters],
  detail: (id: string) => ['campaigns', 'detail', id],
  saved: (page: number) => ['campaigns', 'saved', page],
};

export function useCampaigns(filters: any = {}) {
  return useQuery({
    queryKey: CampaignKeys.list(filters),
    queryFn: async () => {
      const { data } = await api.get('/campaigns', { params: filters });
      return data; // { success, data, meta }
    },
  });
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: CampaignKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get(`/campaigns/${id}`);
      return data.data;
    },
  });
}

export function useSavedCampaigns(page: number = 1) {
  return useQuery({
    queryKey: CampaignKeys.saved(page),
    queryFn: async () => {
      const { data } = await api.get('/campaigns/saved', { params: { page, limit: 20 } });
      return data; // { success, data, meta }
    },
  });
}

export function useToggleSaveCampaign() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, isSaved }: { id: string, isSaved: boolean }) => {
      if (isSaved) {
        await api.delete(`/campaigns/${id}/save`);
      } else {
        await api.post(`/campaigns/${id}/save`);
      }
      return !isSaved;
    },
    onSuccess: (_, variables) => {
      // Invalidate both lists and detail to reflect saved status
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function useCreateCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (campaignData: any) => {
      const { data } = await api.post('/campaigns', campaignData);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function useUpdateCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { data } = await api.put(`/campaigns/${id}`, updates);
      return data.data;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: CampaignKeys.detail(id) });
    },
  });
}

export function useDeleteCampaign() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/campaigns/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });
}

export function useUpdateCampaignStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data } = await api.put(`/campaigns/${id}/status`, { status });
      return data.data;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: CampaignKeys.detail(id) });
    },
  });
}

export function useCampaignApplications(campaignId: string, filters: any = {}) {
  return useQuery({
    queryKey: ['campaigns', campaignId, 'applications', filters],
    queryFn: async () => {
      const { data } = await api.get(`/campaigns/${campaignId}/applications`, { params: filters });
      return data;
    },
    enabled: !!campaignId,
  });
}

export function useGenerateCampaignBrief() {
  return useMutation({
    mutationFn: async (campaignData: any) => {
      const { data } = await api.post('/ai/campaign-brief', campaignData);
      return data.data;
    },
  });
}
