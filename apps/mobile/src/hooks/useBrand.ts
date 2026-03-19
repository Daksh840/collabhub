import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export const BrandKeys = {
  profile: ['brand', 'profile'],
  dashboard: ['brand', 'dashboard'],
};

export function useBrandProfile() {
  return useQuery({
    queryKey: BrandKeys.profile,
    queryFn: async () => {
      const { data } = await api.get('/brand/profile');
      return data.data;
    },
  });
}

export function useBrandDashboard() {
  return useQuery({
    queryKey: BrandKeys.dashboard,
    queryFn: async () => {
      const { data } = await api.get('/brand/dashboard');
      return data.data;
    },
  });
}

export function useUpdateBrandProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (updates: any) => {
      const { data } = await api.put('/brand/profile', updates);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BrandKeys.profile });
    },
  });
}
