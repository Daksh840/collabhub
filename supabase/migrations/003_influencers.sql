-- 003_influencers.sql: Influencer-specific profiles

CREATE TABLE IF NOT EXISTS public.influencer_profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  bio TEXT,
  niche TEXT[],
  
  -- Social Metrics
  instagram_handle TEXT,
  instagram_followers INTEGER DEFAULT 0,
  instagram_engagement_rate NUMERIC(5,2) DEFAULT 0.00,
  tiktok_handle TEXT,
  tiktok_followers INTEGER DEFAULT 0,
  tiktok_engagement_rate NUMERIC(5,2) DEFAULT 0.00,
  youtube_handle TEXT,
  youtube_subscribers INTEGER DEFAULT 0,
  
  -- Demographics
  audience_age_range JSONB DEFAULT '{}'::jsonb,
  audience_gender_split JSONB DEFAULT '{}'::jsonb,
  audience_top_countries JSONB DEFAULT '{}'::jsonb,
  
  -- Professional Info
  content_types TEXT[],
  languages TEXT[],
  price_per_post DECIMAL(10,2),
  price_per_reel DECIMAL(10,2),
  price_per_story DECIMAL(10,2),
  
  -- Platform Metrics
  total_campaigns_completed INTEGER DEFAULT 0,
  total_earnings DECIMAL(12,2) DEFAULT 0.00,
  rating NUMERIC(3,2) DEFAULT 0.00,
  rating_count INTEGER DEFAULT 0,
  
  -- Assets & AI
  portfolio_urls JSONB DEFAULT '[]'::jsonb,
  ai_embedding vector(1536), -- Needs pgvector extension, matches OpenAI ada-002 dimensions
  
  -- Upgrades
  is_pro BOOLEAN DEFAULT FALSE,
  pro_expires_at TIMESTAMPTZ,
  media_kit_url TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TRIGGER update_influencer_profiles_updated_at
BEFORE UPDATE ON public.influencer_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

