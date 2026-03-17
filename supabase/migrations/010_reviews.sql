-- 010_reviews.sql: Post-campaign feedback

CREATE TYPE review_role AS ENUM ('brand_reviews_influencer', 'influencer_reviews_brand');

CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  role review_role NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_public BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  
  -- A user can only review another user once per contract
  CONSTRAINT uq_review_contract UNIQUE (contract_id, reviewer_id, reviewee_id),
  -- Reviewer cannot be reviewee
  CONSTRAINT chk_reviewer_not_reviewee CHECK (reviewer_id != reviewee_id)
);

-- Trigger to recalculate influencer ratings
CREATE OR REPLACE FUNCTION trigger_update_rating()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.role = 'brand_reviews_influencer' THEN
      PERFORM public.update_influencer_rating(NEW.reviewee_id);
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_review_insert
AFTER INSERT OR UPDATE ON public.reviews
FOR EACH ROW
EXECUTE FUNCTION trigger_update_rating();
