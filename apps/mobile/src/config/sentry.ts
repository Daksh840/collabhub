import * as Sentry from '@sentry/react-native';

export const initSentry = () => {
  if (!process.env.EXPO_PUBLIC_SENTRY_DSN) return;
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 1.0,
    _experiments: {
      profilesSampleRate: 1.0,
    },
  });
};
