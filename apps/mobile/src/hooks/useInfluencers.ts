import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const InfluencerKeys = {
  discover: (filters: any) => ['influencers', 'discover', filters],
  detail: (id: string) => ['influencers', 'detail', id],
};

export function useDiscoverInfluencers(filters: any = {}) {
  return useQuery({
    queryKey: InfluencerKeys.discover(filters),
    queryFn: async () => {
      const { data } = await api.get('/influencers', { params: filters });
      return data; // { success, data, meta }
    },
  });
}

export function useInfluencerDetail(id: string) {
  return useQuery({
    queryKey: InfluencerKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get(`/influencers/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useInviteInfluencer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ influencerId, campaignId, message }: { influencerId: string; campaignId: string; message?: string }) => {
      const { data } = await api.post(`/influencers/${influencerId}/invite`, { campaignId, message });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['influencers'] });
    },
  });
}

export function useApplicationAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ applicationId, action }: { applicationId: string; action: 'shortlist' | 'accept' | 'reject' }) => {
      const { data } = await api.put(`/applications/${applicationId}/${action}`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
  });
}
