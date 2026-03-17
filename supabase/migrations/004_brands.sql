-- 004_brands.sql: Brand-specific profiles

CREATE TYPE brand_subscription_tier AS ENUM ('free', 'starter', 'growth', 'agency');

CREATE TABLE IF NOT EXISTS public.brand_profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  company_name TEXT NOT NULL,
  industry TEXT,
  website_url TEXT,
  logo_url TEXT,
  description TEXT,
  
  -- Subscription & Billing
  subscription_tier brand_subscription_tier DEFAULT 'free',
  subscription_status TEXT DEFAULT 'active',
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  
  -- Platform Metrics
  active_campaigns_count INTEGER DEFAULT 0,
  total_campaigns_launched INTEGER DEFAULT 0,
  total_spent DECIMAL(12,2) DEFAULT 0.00,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TRIGGER update_brand_profiles_updated_at
BEFORE UPDATE ON public.brand_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

