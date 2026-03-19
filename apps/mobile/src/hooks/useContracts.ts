import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

export interface ContractDetails {
  id: string;
  campaign_id: string;
  influencer_id: string;
  application_id: string;
  status: 'draft' | 'sent' | 'negotiating' | 'active' | 'completed' | 'disputed';
  contract_number: string;
  terms: {
    deliverables: string[];
    agreed_rate: number;
    dos_and_donts?: string;
    campaign_dates: { start: string; end: string };
  };
  brand_signature_date?: string;
  influencer_signature_date?: string;
  campaigns?: { title: string; brand_id: string };
  influencer_profiles?: { first_name: string; last_name: string; avatar_url: string };
}

export function useContract(contractId: string) {
  return useQuery({
    queryKey: ['contract', contractId],
    queryFn: async () => {
      const { data } = await api.get(`/contracts/${contractId}`);
      return data.data as ContractDetails;
    },
    enabled: !!contractId,
  });
}

export function useSignContract() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (contractId: string) => {
      const { data } = await api.post(`/contracts/${contractId}/sign`);
      return data.data;
    },
    onSuccess: (_, contractId) => {
      queryClient.invalidateQueries({ queryKey: ['contract', contractId] });
    },
  });
}
