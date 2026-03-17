-- 013_functions.sql: Custom PostgreSQL functions for app logic and search

-- 1. AI matching score (Cosine Similarity)
-- Returns 1.0 for completely similar, 0.0 for orthogonal
CREATE OR REPLACE FUNCTION get_influencer_match_score(inf_id UUID, camp_id UUID)
RETURNS FLOAT AS $$
DECLARE
  inf_embedding vector(1536);
  camp_embedding vector(1536);
  score FLOAT;
BEGIN
  SELECT ai_embedding INTO inf_embedding FROM public.influencer_profiles WHERE id = inf_id;
  SELECT ai_embedding INTO camp_embedding FROM public.campaigns WHERE id = camp_id;
  
  IF inf_embedding IS NULL OR camp_embedding IS NULL THEN
    RETURN 0.0;
  END IF;

  -- Pgvector cosine distance operator is <=>. We invert it for a similarity score.
  -- Sim = 1 - (A <=> B)
  score := 1 - (inf_embedding <=> camp_embedding);
  
  -- Clamp between 0 and 1
  IF score < 0 THEN score := 0; END IF;
  
  RETURN score;
END;
$$ LANGUAGE plpgsql STABLE;

-- 2. Full Text Search for Influencers
CREATE OR REPLACE FUNCTION search_influencers(search_query TEXT, filters JSONB DEFAULT '{}'::jsonb)
RETURNS SETOF public.influencer_profiles AS $$
BEGIN
  RETURN QUERY
  SELECT i.*
  FROM public.influencer_profiles i
  JOIN public.profiles p ON i.user_id = p.id
  WHERE 
    -- FTS match across handles and bio (Requires precomputed vector if large, doing inline for MVP)
    (
      search_query = '' OR
      to_tsvector('english', COALESCE(i.bio, '') || ' ' || COALESCE(i.instagram_handle, '') || ' ' || COALESCE(i.tiktok_handle, '') || ' ' || COALESCE(p.full_name, '')) 
      @@ to_tsquery('english', search_query || ':*')
    )
    -- JSONB filters (Example usage)
    AND (
      NOT filters ? 'min_followers' OR 
      i.instagram_followers >= (filters->>'min_followers')::INTEGER OR
      i.tiktok_followers >= (filters->>'min_followers')::INTEGER
    )
    AND (
      NOT filters ? 'niche' OR 
      i.niche && ARRAY(SELECT jsonb_array_elements_text(filters->'niche'))
    );
END;
$$ LANGUAGE plpgsql STABLE;

-- 3. Get or Create Conversation thread for an application
CREATE OR REPLACE FUNCTION get_conversation_or_create(app_id UUID)
RETURNS UUID AS $$
DECLARE
  conv_id UUID;
  app_record RECORD;
BEGIN
  -- Check if exists
  SELECT id INTO conv_id FROM public.conversations WHERE application_id = app_id;
  
  IF conv_id IS NULL THEN
    -- Get application details
    SELECT * INTO app_record FROM public.applications WHERE id = app_id;
    
    -- Create conversation
    INSERT INTO public.conversations (application_id, campaign_id)
    VALUES (app_id, app_record.campaign_id)
    RETURNING id INTO conv_id;
    
    -- Add participants
    INSERT INTO public.conversation_participants (conversation_id, user_id)
    VALUES 
      (conv_id, (SELECT user_id FROM public.brand_profiles WHERE id = app_record.brand_id)),
      (conv_id, (SELECT user_id FROM public.influencer_profiles WHERE id = app_record.influencer_id));
      
  END IF;
  
  RETURN conv_id;
END;
$$ LANGUAGE plpgsql;

-- 4. Recalculate Influencer Rating
CREATE OR REPLACE FUNCTION update_influencer_rating(target_user_id UUID)
RETURNS VOID AS $$
DECLARE
  avg_rating NUMERIC(3,2);
  count_rating INTEGER;
  target_influencer_id UUID;
BEGIN
  SELECT id INTO target_influencer_id FROM public.influencer_profiles WHERE user_id = target_user_id;

  IF target_influencer_id IS NOT NULL THEN
    SELECT COALESCE(AVG(rating), 0), COUNT(rating)
    INTO avg_rating, count_rating
    FROM public.reviews
    WHERE reviewee_id = target_user_id AND role = 'brand_reviews_influencer';

    UPDATE public.influencer_profiles 
    SET rating = avg_rating, rating_count = count_rating
    WHERE id = target_influencer_id;
  END IF;
END;
$$ LANGUAGE plpgsql;
