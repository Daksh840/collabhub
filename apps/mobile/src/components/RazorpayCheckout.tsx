import React, { useState } from 'react';
import { View, Button, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import RazorpayCheckout, { RazorpaySuccess, RazorpayError } from 'react-native-razorpay';
import { env } from '../config/env';

interface RazorpayCheckoutProps {
  amount: number;
  currency?: string;
  orderId: string;
  description: string;
  userName: string;
  userEmail: string;
  userContact: string;
  onSuccess: (data: RazorpaySuccess) => void;
  onFailure: (error: RazorpayError) => void;
}

export const CollabRazorpayCheckout: React.FC<RazorpayCheckoutProps> = ({
  amount, currency = 'INR', orderId, description, userName, userEmail, userContact, onSuccess, onFailure
}) => {
  const [loading, setLoading] = useState(false);

  const startCheckout = () => {
    setLoading(true);
    const options = {
      description,
      image: 'https://collabhub.in/logo.png',
      currency,
      key: env.RAZORPAY_KEY_ID, 
      amount: amount * 100, // Converts to minimal fractional unit automatically based on API standard (paise)
      name: 'CollabHub',
      order_id: orderId,
      prefill: {
        email: userEmail,
        contact: userContact,
        name: userName
      },
      theme: { color: '#534AB7' }
    };

    RazorpayCheckout.open(options).then((data) => {
      setLoading(false);
      onSuccess(data);
    }).catch((error: RazorpayError) => {
      setLoading(false);
      Alert.alert('Payment Failed', `Code: ${error.code} | Description: ${error.description}`);
      onFailure(error);
    });
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color="#534AB7" />
      ) : (
        <Button title="Pay Securely with Razorpay" onPress={startCheckout} color="#534AB7" />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden'
  }
});
