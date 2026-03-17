-- 005_campaigns.sql: Campaigns and their lifecycle

CREATE TYPE platform_type AS ENUM ('instagram', 'tiktok', 'both', 'youtube');
CREATE TYPE content_type AS ENUM ('post', 'reel', 'story', 'video', 'ugc', 'mixed');
CREATE TYPE influencer_size AS ENUM ('nano', 'micro', 'mid', 'macro');
CREATE TYPE campaign_status AS ENUM ('draft', 'active', 'in_progress', 'completed', 'cancelled', 'paused');

CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  brand_id UUID NOT NULL REFERENCES public.brand_profiles(id) ON DELETE CASCADE,
  
  -- Core Details
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  goals TEXT,
  requirements TEXT,
  
  -- Target Niche & Platform
  niche_targets TEXT[],
  platform platform_type NOT NULL,
  content_type content_type NOT NULL,
  
  -- Budget
  budget_min DECIMAL(10,2) NOT NULL,
  budget_max DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'INR',
  
  -- Influencer Guidelines
  influencer_count_needed INTEGER DEFAULT 1,
  influencer_size influencer_size,
  target_countries TEXT[],
  target_age_range JSONB DEFAULT '{}'::jsonb,
  
  -- Lifecycle & Dates
  status campaign_status DEFAULT 'draft',
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  application_deadline DATE NOT NULL,
  
  -- Deliverables & Content
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  dos_and_donts TEXT,
  sample_content_url TEXT,
  is_paid_partnership_required BOOLEAN DEFAULT TRUE,
  
  -- Analytics & Helpers
  applications_count INTEGER DEFAULT 0,
  ai_brief_summary TEXT, -- Optional AI-generated summary of the campaign for quick UI display/search
  ai_embedding vector(1536), -- Vector for matching influencers against this campaign
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  
  -- Constraints
  CONSTRAINT chk_budget_range CHECK (budget_max >= budget_min),
  CONSTRAINT chk_dates CHECK (end_date >= start_date)
);

CREATE TRIGGER update_campaigns_updated_at
BEFORE UPDATE ON public.campaigns
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Add a text search vector for campaigns
ALTER TABLE public.campaigns ADD COLUMN fts tsvector GENERATED ALWAYS AS (
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(description, '')), 'B')
) STORED;
