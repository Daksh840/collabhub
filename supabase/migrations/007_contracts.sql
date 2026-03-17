-- 007_contracts.sql: Agreements and payment terms between brands and influencers

CREATE TYPE contract_status AS ENUM ('draft', 'sent', 'signed', 'active', 'completed', 'disputed');

CREATE TABLE IF NOT EXISTS public.contracts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE UNIQUE,
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES public.brand_profiles(id) ON DELETE CASCADE,
  influencer_id UUID NOT NULL REFERENCES public.influencer_profiles(id) ON DELETE CASCADE,
  
  -- Terms
  terms_text TEXT NOT NULL,
  agreed_rate DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'INR',
  
  -- Milestones & Checklists
  payment_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g., [{ milestone: 'Draft approved', amount: 50, status: 'pending' }]
  deliverables_checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  
  -- Lifecycle
  status contract_status DEFAULT 'draft',
  brand_signed_at TIMESTAMPTZ,
  influencer_signed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_agreed_rate CHECK (agreed_rate >= 0)
);

CREATE TRIGGER update_contracts_updated_at
BEFORE UPDATE ON public.contracts
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
