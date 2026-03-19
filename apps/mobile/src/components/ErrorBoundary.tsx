/**
 * ErrorBoundary — catches unhandled JS errors, reports to Sentry, shows fallback UI.
 * Wrap every screen or screen group to prevent full-app crashes.
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Sentry import — will be a no-op if not installed yet
let Sentry: any;
try { Sentry = require('@sentry/react-native'); } catch {}

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (Sentry?.captureException) {
      Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } });
    }
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <View style={styles.iconCircle}>
            <Ionicons name="warning" size={40} color="#e17055" />
          </View>
          <Text style={styles.title}>
            {this.props.fallbackTitle || 'Something went wrong'}
          </Text>
          <Text style={styles.message}>
            We've been notified and are looking into it. Please try again.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={this.handleRetry}>
            <Ionicons name="refresh" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#0f0a1e',
    justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: 'rgba(225,112,85,0.15)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 22, fontWeight: '800', color: '#fff',
    textAlign: 'center', marginBottom: 12,
  },
  message: {
    fontSize: 15, color: '#8b8b9e', textAlign: 'center',
    lineHeight: 22, marginBottom: 28,
  },
  retryBtn: {
    flexDirection: 'row', backgroundColor: '#6C5CE7',
    paddingVertical: 14, paddingHorizontal: 28,
    borderRadius: 14, alignItems: 'center',
  },
  retryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
