import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const AppKeys = {
  list: (filters: any) => ['applications', 'list', filters],
  detail: (id: string) => ['applications', 'detail', id],
};

export function useApplications(filters: any = {}) {
  return useQuery({
    queryKey: AppKeys.list(filters),
    queryFn: async () => {
      const { data } = await api.get('/applications', { params: filters });
      return data; // { success, data, meta }
    },
  });
}

export function useApplication(id: string) {
  return useQuery({
    queryKey: AppKeys.detail(id),
    queryFn: async () => {
      const { data } = await api.get(`/applications/${id}`);
      return data.data; 
    },
  });
}

export function useApplyToCampaign() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (payload: { campaignId: string; pitchMessage: string; proposedRate: number; proposedDeliverables?: any[] }) => {
      const { data } = await api.post('/applications', payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] }); // Updates app count
    },
  });
}

export function useWithdrawApplication() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.put(`/applications/${id}/withdraw`);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
  });
}
