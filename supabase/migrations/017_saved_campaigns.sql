-- 016_saved_campaigns.sql: Influencer bookmarks for campaigns

CREATE TABLE IF NOT EXISTS public.saved_campaigns (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  influencer_id UUID NOT NULL REFERENCES public.influencer_profiles(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent duplicate saves
  CONSTRAINT uq_saved_campaign UNIQUE (influencer_id, campaign_id)
);

-- Index for quick lookups
CREATE INDEX idx_saved_campaigns_influencer ON public.saved_campaigns(influencer_id);
CREATE INDEX idx_saved_campaigns_campaign ON public.saved_campaigns(campaign_id);
