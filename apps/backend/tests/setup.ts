/**
 * Jest setup — mock environment variables before any service imports.
 */
process.env.SUPABASE_URL = 'https://test.supabase.co';
process.env.SUPABASE_ANON_KEY = 'test-anon-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_fake';
process.env.OPENAI_API_KEY = 'sk-test-fake';
process.env.RESEND_API_KEY = 're_test_fake';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.PORT = '3001';
process.env.NODE_ENV = 'test';
