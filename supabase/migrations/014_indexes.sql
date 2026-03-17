-- 014_indexes.sql: Performance tuning for querying large tables

-- Foreign Key Indexes (crucial for join performance and cascading deletes)
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_influencers_user_id ON public.influencer_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_brands_user_id ON public.brand_profiles(user_id);

CREATE INDEX IF NOT EXISTS idx_campaigns_brand_id ON public.campaigns(brand_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON public.campaigns(status);

CREATE INDEX IF NOT EXISTS idx_apps_campaign_id ON public.applications(campaign_id);
CREATE INDEX IF NOT EXISTS idx_apps_influencer_id ON public.applications(influencer_id);
CREATE INDEX IF NOT EXISTS idx_apps_brand_id ON public.applications(brand_id);
CREATE INDEX IF NOT EXISTS idx_apps_status ON public.applications(status);

CREATE INDEX IF NOT EXISTS idx_contracts_app_id ON public.contracts(application_id);
CREATE INDEX IF NOT EXISTS idx_contracts_brand_id ON public.contracts(brand_id);
CREATE INDEX IF NOT EXISTS idx_contracts_influencer_id ON public.contracts(influencer_id);

CREATE INDEX IF NOT EXISTS idx_payments_contract_id ON public.payments(contract_id);
CREATE INDEX IF NOT EXISTS idx_payments_brand_id ON public.payments(brand_id);
CREATE INDEX IF NOT EXISTS idx_payments_influencer_id ON public.payments(influencer_id);

CREATE INDEX IF NOT EXISTS idx_conv_app_id ON public.conversations(application_id);
CREATE INDEX IF NOT EXISTS idx_parts_conv_id ON public.conversation_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_parts_user_id ON public.conversation_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_conv_id ON public.messages(conversation_id);

CREATE INDEX IF NOT EXISTS idx_reviews_contract_id ON public.reviews(contract_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON public.reviews(reviewer_id);

CREATE INDEX IF NOT EXISTS idx_notifs_user_id ON public.notifications(user_id);

-- Full Text Search Indexes
-- Campaigns (using the generated tsvector column)
CREATE INDEX IF NOT EXISTS idx_campaigns_fts ON public.campaigns USING GIN(fts);

-- AI Vector Index
-- using hnsw (Hierarchical Navigable Small World) for fast approximate nearest neighbor search
-- Note: Requires pgvector >= 0.5.0
CREATE INDEX IF NOT EXISTS idx_influencers_embedding ON public.influencer_profiles USING hnsw (ai_embedding vector_cosine_ops);

-- Timestamp ordering indexes
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON public.campaigns(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifs_created_at ON public.notifications(created_at DESC);
