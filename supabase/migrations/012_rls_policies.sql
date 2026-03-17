-- 012_rls_policies.sql: Row Level Security covering the core tables

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 1. Profiles
-- Anyone can view profiles (public data), users can update their own
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Influencer / Brand Profiles (Publicly readable, updated by owners)
CREATE POLICY "Public influencer profiles are viewable" ON public.influencer_profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own influencer profile" ON public.influencer_profiles FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Public brand profiles are viewable" ON public.brand_profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own brand profile" ON public.brand_profiles FOR UPDATE USING (auth.uid() = user_id);

-- 2. Campaigns
-- Influencers can read active campaigns
CREATE POLICY "Anyone can view non-draft campaigns" ON public.campaigns FOR SELECT USING (status != 'draft');
-- Brands can manage their own campaigns fully
CREATE POLICY "Brands can manage own campaigns" ON public.campaigns 
  USING (brand_id IN (SELECT id FROM public.brand_profiles WHERE user_id = auth.uid()));

-- 3. Applications
-- Brands can see apps for their campaigns, influencers can see their own apps
CREATE POLICY "Brands view apps for their campaigns" ON public.applications FOR SELECT 
  USING (brand_id IN (SELECT id FROM public.brand_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Influencers manage own apps" ON public.applications 
  USING (influencer_id IN (SELECT id FROM public.influencer_profiles WHERE user_id = auth.uid()));

-- 4. Contracts and Payments (Visible ONLY to involved brand and influencer)
CREATE POLICY "Involved parties can view contracts" ON public.contracts FOR SELECT
  USING (
    brand_id IN (SELECT id FROM public.brand_profiles WHERE user_id = auth.uid()) OR 
    influencer_id IN (SELECT id FROM public.influencer_profiles WHERE user_id = auth.uid())
  );
  
CREATE POLICY "Involved parties can view payments" ON public.payments FOR SELECT
  USING (
    brand_id IN (SELECT id FROM public.brand_profiles WHERE user_id = auth.uid()) OR 
    influencer_id IN (SELECT id FROM public.influencer_profiles WHERE user_id = auth.uid())
  );

-- 5. Messaging
-- Users can only read conversations they are participants in
CREATE POLICY "Participants view conversations" ON public.conversations FOR SELECT
  USING (id IN (SELECT conversation_id FROM public.conversation_participants WHERE user_id = auth.uid()));
  
CREATE POLICY "Participants view messages" ON public.messages FOR SELECT
  USING (conversation_id IN (SELECT conversation_id FROM public.conversation_participants WHERE user_id = auth.uid()));
  
CREATE POLICY "Participants send messages" ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid() AND 
    conversation_id IN (SELECT conversation_id FROM public.conversation_participants WHERE user_id = auth.uid())
  );

-- 6. Notifications
-- Only the recipient can view/delete their notifications
CREATE POLICY "Users access own notifications" ON public.notifications
  USING (user_id = auth.uid());

-- 7. Reviews
-- Reviews are only visible after contract completion
CREATE POLICY "Reviews viewable after completion" ON public.reviews FOR SELECT
  USING (contract_id IN (SELECT id FROM public.contracts WHERE status = 'completed'));

CREATE POLICY "Brands and Influencers can insert their own reviews" ON public.reviews FOR INSERT
  WITH CHECK (reviewer_id = auth.uid());
