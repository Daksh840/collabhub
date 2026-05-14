import { useEffect, useState } from 'react';
import { View, ScrollView, Text, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useContract, useSignContract } from '../../src/hooks/useContracts';
import { useAuthStore } from '../../src/stores/authStore';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Download, CheckCircle, Clock } from 'lucide-react-native';

export default function ContractDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, role } = useAuthStore();
  
  const { data: contract, isLoading } = useContract(id);
  const signMutation = useSignContract();

  const [downloading, setDownloading] = useState(false);

  if (isLoading || !contract) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  const isBrand = role === 'brand';
  const hasBrandSigned = !!contract.brand_signature_date;
  const hasInfluencerSigned = !!contract.influencer_signature_date;

  const handleSign = () => {
    Alert.alert(
      'Sign Contract',
      'By signing this, you agree to the deliverables, timeline, and terms specified. This represents a binding digital agreement.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'I Agree & Sign', 
          onPress: () => {
            signMutation.mutate(contract.id, {
              onSuccess: () => Alert.alert('Success', 'Contract signed successfully!'),
              onError: (err: any) => Alert.alert('Error', err.response?.data?.error || 'Failed to sign')
            });
          }
        }
      ]
    );
  };

  const downloadPDF = async () => {
    try {
      setDownloading(true);
      const uri = `${process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1'}/contracts/${contract.id}/pdf`;
      const fileUri = `${(FileSystem as any).documentDirectory || ''}contract-${contract.contract_number}.pdf`;
      
      const { uri: localUri } = await FileSystem.downloadAsync(uri, fileUri, {
        headers: { Authorization: `Bearer ${useAuthStore.getState().session?.access_token || ''}` }
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(localUri);
      } else {
        Alert.alert('Downloaded', `File saved to ${localUri}`);
      }
    } catch (e) {
      Alert.alert('Error', 'Could not download the PDF');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
      <StatusBar style="dark" />
      
      <View className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
        <View className="flex-row justify-between items-start mb-4">
          <View>
            <Text className="text-sm text-gray-500 mb-1">Agreement No.</Text>
            <Text className="font-bold text-lg text-gray-900">{contract.contract_number}</Text>
          </View>
          <View className={`px-3 py-1 rounded-full ${contract.status === 'active' ? 'bg-green-100' : 'bg-yellow-100'}`}>
            <Text className={`text-xs font-semibold ${contract.status === 'active' ? 'text-green-700' : 'text-yellow-700'}`}>
              {contract.status.toUpperCase()}
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          onPress={downloadPDF}
          disabled={downloading}
          className="flex-row items-center justify-center p-3 border border-indigo-200 bg-indigo-50 rounded-xl"
        >
          {downloading ? <ActivityIndicator size="small" color="#6C5CE7" /> : <Download size={20} color="#6C5CE7" />}
          <Text className="ml-2 font-semibold text-indigo-700">Download Formal PDF</Text>
        </TouchableOpacity>
      </View>

      <View className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
        <Text className="font-bold text-lg text-gray-900 mb-4">Terms & Compensation</Text>
        <View className="flex-row justify-between border-b border-gray-100 pb-3 mb-3">
          <Text className="text-gray-500 font-medium">Escrow Rate</Text>
          <Text className="font-bold text-gray-900">₹{contract.terms.agreed_rate}</Text>
        </View>
        <View className="flex-row justify-between border-b border-gray-100 pb-3 mb-3">
          <Text className="text-gray-500 font-medium">Start Date</Text>
          <Text className="font-medium text-gray-900">{new Date(contract.terms.campaign_dates.start).toLocaleDateString()}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-gray-500 font-medium">Delivery Deadline</Text>
          <Text className="font-medium text-red-600">{new Date(contract.terms.campaign_dates.end).toLocaleDateString()}</Text>
        </View>
      </View>

      <View className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6">
        <Text className="font-bold text-lg text-gray-900 mb-4">Deliverables Tracker</Text>
        {contract.terms.deliverables.map((d, i) => (
          <View key={i} className="flex-row items-center mb-3">
            <View className="w-5 h-5 rounded-md border border-gray-300 mr-3 bg-gray-50" />
            <Text className="text-gray-700 flex-1">{d}</Text>
          </View>
        ))}
        {contract.terms.dos_and_donts && (
          <View className="mt-4 p-3 bg-red-50 rounded-lg border border-red-100">
             <Text className="text-xs font-bold text-red-800 mb-1">DO'S & DONT'S</Text>
             <Text className="text-sm text-red-700">{contract.terms.dos_and_donts}</Text>
          </View>
        )}
      </View>

      <View className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
        <Text className="font-bold text-lg text-gray-900 mb-4">Signatures</Text>
        
        {/* Brand */}
        <View className="mb-4">
          <Text className="text-sm text-gray-500 mb-1">Brand Representative</Text>
          {hasBrandSigned ? (
             <View className="flex-row items-center">
               <CheckCircle size={18} color="#00b894" />
               <Text className="ml-2 font-medium text-gray-900 tracking-wider">SIGNED</Text>
               <Text className="ml-2 text-xs text-gray-500">{new Date(contract.brand_signature_date!).toLocaleDateString()}</Text>
             </View>
          ) : (
             <View className="flex-row items-center">
               <Clock size={18} color="#fdcb6e" />
               <Text className="ml-2 text-gray-500 italic">Pending Signature</Text>
             </View>
          )}
        </View>

        {/* Influencer */}
        <View className="mb-6">
          <Text className="text-sm text-gray-500 mb-1">Creator</Text>
          {hasInfluencerSigned ? (
             <View className="flex-row items-center">
               <CheckCircle size={18} color="#00b894" />
               <Text className="ml-2 font-medium text-gray-900 tracking-wider">SIGNED</Text>
               <Text className="ml-2 text-xs text-gray-500">{new Date(contract.influencer_signature_date!).toLocaleDateString()}</Text>
             </View>
          ) : (
             <View className="flex-row items-center">
               <Clock size={18} color="#fdcb6e" />
               <Text className="ml-2 text-gray-500 italic">Pending Signature</Text>
             </View>
          )}
        </View>

        {/* Action Button */}
        {((isBrand && !hasBrandSigned) || (!isBrand && !hasInfluencerSigned)) && (
          <TouchableOpacity 
            onPress={handleSign}
            disabled={signMutation.isPending}
            className="w-full bg-indigo-600 rounded-xl py-4 items-center"
          >
            {signMutation.isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-base">Accept & Sign Digitally</Text>
            )}
          </TouchableOpacity>
        )}
        
        {contract.status === 'active' && (
           <View className="mt-2 p-3 bg-green-50 rounded-xl border border-green-200">
              <Text className="text-green-800 text-center font-mediumtext-sm">
                 Funds are securely held in Stripe Escrow.
              </Text>
           </View>
        )}
      </View>
    </ScrollView>
  );
}
