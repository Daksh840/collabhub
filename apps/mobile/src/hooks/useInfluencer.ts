import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const InfluencerKeys = {
  profile: ['influencer', 'profile'],
  dashboard: ['influencer', 'dashboard'],
  savedCampaigns: ['influencer', 'savedCampaigns'],
};

export function useInfluencerProfile() {
  return useQuery({
    queryKey: InfluencerKeys.profile,
    queryFn: async () => {
      const { data } = await api.get('/influencer/profile');
      return data.data;
    },
  });
}

export function useInfluencerDashboard() {
  return useQuery({
    queryKey: InfluencerKeys.dashboard,
    queryFn: async () => {
      const { data } = await api.get('/influencer/dashboard');
      return data.data; // { stats, applications, recommendedCampaigns }
    },
  });
}

export function useUpdateInfluencerProfile() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (updates: any) => {
      const { data } = await api.put('/influencer/profile', updates);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: InfluencerKeys.profile });
    },
  });
}

export function useGenerateMediaKit() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/ai/generate-media-kit');
      return data.data; // { url: string }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: InfluencerKeys.profile });
    },
  });
}
