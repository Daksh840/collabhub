-- 008_payments.sql: Tracking exact fund movements via Stripe

CREATE TYPE payment_type AS ENUM ('escrow_hold', 'platform_fee', 'influencer_payout', 'refund');
CREATE TYPE payment_status AS ENUM ('pending', 'held', 'released', 'failed', 'refunded');

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL, -- Keeping record even if contract is wiped
  brand_id UUID REFERENCES public.brand_profiles(id) ON DELETE SET NULL,
  influencer_id UUID REFERENCES public.influencer_profiles(id) ON DELETE SET NULL,
  
  type payment_type NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD', -- Assuming USD internally for Stripe processing usually, but could be INR
  
  -- Stripe specific tracking
  stripe_payment_intent_id TEXT,
  stripe_transfer_id TEXT,
  
  status payment_status DEFAULT 'pending',
  
  held_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  
  CONSTRAINT chk_payment_amount CHECK (amount >= 0)
);

CREATE TRIGGER update_payments_updated_at
BEFORE UPDATE ON public.payments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
