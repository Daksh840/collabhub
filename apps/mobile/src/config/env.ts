import * as Updates from 'expo-updates';

export const getEnvironment = () => {
  if (Updates.channel === 'production') return 'production';
  if (Updates.channel === 'preview') return 'preview';
  return 'development'; // Expo Go or local dev build
};

const ENV = {
  development: {
    API_URL: 'http://10.0.2.2:3001/api/v1', // Local backend over Android Simulator
    API_BASE_URL: 'http://10.0.2.2:3001',
    RAZORPAY_KEY_ID: 'rzp_test_xxxxxx',
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_ANON_KEY: 'test-anon-key',
  },
  preview: {
    API_URL: 'https://api.collabhub.in/api/v1', // Can be staged
    API_BASE_URL: 'https://api.collabhub.in',
    RAZORPAY_KEY_ID: 'rzp_test_xxxxxx',
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_ANON_KEY: 'test-anon-key',
  },
  production: {
    API_URL: 'https://api.collabhub.in/api/v1',
    API_BASE_URL: 'https://api.collabhub.in',
    RAZORPAY_KEY_ID: 'rzp_live_xxxxxx', // Need real one!
    SUPABASE_URL: 'https://real.supabase.co',
    SUPABASE_ANON_KEY: 'real-anon-key',
  }
};

const currentEnv = getEnvironment();
export const env = ENV[currentEnv];
