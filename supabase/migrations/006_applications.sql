-- 006_applications.sql: Influencer applications to campaigns

CREATE TYPE application_status AS ENUM ('pending', 'shortlisted', 'accepted', 'rejected', 'withdrawn', 'completed');

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  influencer_id UUID NOT NULL REFERENCES public.influencer_profiles(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brand_profiles(id) ON DELETE CASCADE,
  
  status application_status DEFAULT 'pending',
  
  -- Pitch details
  pitch_message TEXT NOT NULL,
  proposed_rate DECIMAL(10,2) NOT NULL,
  proposed_deliverables JSONB DEFAULT '[]'::jsonb,
  
  -- AI Matching
  ai_match_score NUMERIC(3,2) CHECK (ai_match_score >= 0.00 AND ai_match_score <= 1.00),
  ai_match_breakdown JSONB DEFAULT '{}'::jsonb,
  
  -- Internal tracking
  brand_notes TEXT,
  influencer_notes TEXT,
  
  -- Timestamps for lifecycle
  accepted_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  
  -- Constraint: An influencer can only apply once to a specific campaign
  CONSTRAINT uq_campaign_influencer UNIQUE (campaign_id, influencer_id)
);

CREATE TRIGGER update_applications_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Trigger to safely increment applications count on campaign
CREATE OR REPLACE FUNCTION increment_campaign_applications()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.campaigns 
    SET applications_count = applications_count + 1 
    WHERE id = NEW.campaign_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.campaigns 
    SET applications_count = applications_count - 1 
    WHERE id = OLD.campaign_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_application_count_change
AFTER INSERT OR DELETE ON public.applications
FOR EACH ROW
EXECUTE FUNCTION increment_campaign_applications();
