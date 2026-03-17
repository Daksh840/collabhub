-- 015_seed.sql: Comprehensive Seed Data

-- 1. Storage Buckets
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('avatars', 'avatars', true),
  ('portfolios', 'portfolios', true),
  ('content-submissions', 'content-submissions', false),
  ('contracts', 'contracts', false)
  ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Avatar images are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Anyone can upload an avatar." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars');

-- 2. Mock Users (Auth & Profiles)
DO $$
DECLARE
  b1 UUID := '10000000-0000-4000-a000-000000000001';
  b2 UUID := '10000000-0000-4000-a000-000000000002';
  b3 UUID := '10000000-0000-4000-a000-000000000003';
  
  -- We'll declare an array of influencer UUIDs for easier loop insertion if we wanted, 
  -- but we'll manually specify 15 to ensure varied data.
  i1 UUID := '20000000-0000-4000-b000-000000000001';
  i2 UUID := '20000000-0000-4000-b000-000000000002';
  i3 UUID := '20000000-0000-4000-b000-000000000003';
  i4 UUID := '20000000-0000-4000-b000-000000000004';
  i5 UUID := '20000000-0000-4000-b000-000000000005';
  i6 UUID := '20000000-0000-4000-b000-000000000006';
  i7 UUID := '20000000-0000-4000-b000-000000000007';
  i8 UUID := '20000000-0000-4000-b000-000000000008';
  i9 UUID := '20000000-0000-4000-b000-000000000009';
  i10 UUID := '20000000-0000-4000-b000-000000000010';
  i11 UUID := '20000000-0000-4000-b000-000000000011';
  i12 UUID := '20000000-0000-4000-b000-000000000012';
  i13 UUID := '20000000-0000-4000-b000-000000000013';
  i14 UUID := '20000000-0000-4000-b000-000000000014';
  i15 UUID := '20000000-0000-4000-b000-000000000015';

  c1 UUID := '30000000-0000-4000-c000-000000000001';
  c2 UUID := '30000000-0000-4000-c000-000000000002';
  c3 UUID := '30000000-0000-4000-c000-000000000003';
  c4 UUID := '30000000-0000-4000-c000-000000000004';
  c5 UUID := '30000000-0000-4000-c000-000000000005';

  app1 UUID := '40000000-0000-4000-d000-000000000001';
  con1 UUID := '50000000-0000-4000-e000-000000000001';
  conv1 UUID := '60000000-0000-4000-f000-000000000001';

  bp1 UUID; bp2 UUID; bp3 UUID;
  ip1 UUID;
BEGIN
  
  -- Insert Auth Users
  INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
  VALUES 
    (b1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'brand1@example.com', 'hashed_pw', NOW(), '{"provider":"email"}', '{"role":"brand", "full_name":"Nike"}', NOW(), NOW(), '','','',''),
    (b2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'brand2@example.com', 'hashed_pw', NOW(), '{"provider":"email"}', '{"role":"brand", "full_name":"TechStars"}', NOW(), NOW(), '','','',''),
    (b3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'brand3@example.com', 'hashed_pw', NOW(), '{"provider":"email"}', '{"role":"brand", "full_name":"FreshEats"}', NOW(), NOW(), '','','',''),
    
    (i1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf1@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Alex (Fitness)"}', NOW(), NOW(), '','','',''),
    (i2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf2@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Sam (Tech)"}', NOW(), NOW(), '','','',''),
    (i3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf3@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Jordan (Food)"}', NOW(), NOW(), '','','',''),
    (i4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf4@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Casey (Travel)"}', NOW(), NOW(), '','','',''),
    (i5, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf5@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Morgan (Beauty)"}', NOW(), NOW(), '','','',''),
    (i6, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf6@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Riley (Gaming)"}', NOW(), NOW(), '','','',''),
    (i7, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf7@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Taylor (Fashion)"}', NOW(), NOW(), '','','',''),
    (i8, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf8@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Jamie (Finance)"}', NOW(), NOW(), '','','',''),
    (i9, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf9@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Avery (Pets)"}', NOW(), NOW(), '','','',''),
    (i10, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf10@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Quinn (Home)"}', NOW(), NOW(), '','','',''),
    (i11, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf11@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Peyton (Music)"}', NOW(), NOW(), '','','',''),
    (i12, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf12@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Skyler (Art)"}', NOW(), NOW(), '','','',''),
    (i13, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf13@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Dakota (Comedy)"}', NOW(), NOW(), '','','',''),
    (i14, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf14@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Reese (Vlog)"}', NOW(), NOW(), '','','',''),
    (i15, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'inf15@example.com', 'pw', NOW(), '{}', '{"role":"influencer", "full_name":"Blake (Business)"}', NOW(), NOW(), '','','','')
  ON CONFLICT (id) DO NOTHING;

  -- Brands
  INSERT INTO public.brand_profiles (user_id, company_name, industry)
  VALUES 
    (b1, 'Nike', 'Sports Apparel'),
    (b2, 'TechStars', 'Consumer Electronics'),
    (b3, 'FreshEats', 'Food Delivery')
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Influencers (15)
  INSERT INTO public.influencer_profiles (user_id, bio, niche, instagram_handle, instagram_followers, tiktok_handle, tiktok_followers, youtube_handle, youtube_subscribers)
  VALUES 
    (i1, 'Fitness and lifestyle enthusiast', '{"Fitness", "Lifestyle"}', 'alex_fits', 150000, 'alexfits_tk', 500000, NULL, 0),
    (i2, 'Tech reviews and unboxings', '{"Technology", "Gadgets"}', 'sam_tech', 85000, 'samtech_unbox', 1200000, 'sam_tube', 250000),
    (i3, 'Foodie exploring the world', '{"Food", "Travel"}', 'jordan_eats', 45000, NULL, 0, NULL, 0),
    (i4, 'Travel solo', '{"Travel"}', 'casey_go', 300000, 'casey_travel', 800000, 'casey_vlogs', 120000),
    (i5, 'Makeup tutorials', '{"Beauty"}', 'morgan_mua', 500000, 'morgan_glam', 2000000, 'morgan_beauty', 900000),
    (i6, 'Gaming streamer', '{"Gaming"}', 'riley_games', 20000, 'riley_ttv', 60000, 'riley_plays', 1500000),
    (i7, 'Fashion lookbooks', '{"Fashion"}', 'taylor_style', 120000, 'taylor_ootd', 300000, NULL, 0),
    (i8, 'Crypto & Finance', '{"Finance", "Crypto"}', NULL, 0, 'jamie_invests', 450000, 'jamie_crypto', 300000),
    (i9, 'Dog training tips', '{"Pets"}', 'avery_dogs', 75000, 'avery_pups', 150000, NULL, 0),
    (i10, 'Home decor DIY', '{"Home", "DIY"}', 'quinn_decor', 250000, 'quinn_diy', 900000, 'quinn_home', 400000),
    (i11, 'Indie music producer', '{"Music"}', 'peyton_beats', 40000, 'peyton_music', 80000, 'peyton_sounds', 100000),
    (i12, 'Digital artist', '{"Art", "Design"}', 'skyler_draws', 350000, 'skyler_art', 1100000, NULL, 0),
    (i13, 'Standup clips', '{"Comedy"}', 'dakota_laughs', 90000, 'dakota_comedy', 2500000, 'dakota_jokes', 600000),
    (i14, 'Daily life vlogger', '{"Vlog", "Lifestyle"}', 'reese_life', 60000, NULL, 0, 'reese_vlogs', 80000),
    (i15, 'Startup advice', '{"Business", "Entrepreneurship"}', 'blake_biz', 110000, 'blake_startups', 500000, 'blake_founder', 200000)
  ON CONFLICT (user_id) DO NOTHING;
  
  -- Campaigns (5)
  SELECT id INTO bp1 FROM public.brand_profiles WHERE user_id = b1;
  SELECT id INTO bp2 FROM public.brand_profiles WHERE user_id = b2;
  SELECT id INTO bp3 FROM public.brand_profiles WHERE user_id = b3;

  INSERT INTO public.campaigns (
    id, brand_id, title, description, platform, content_type, budget_min, budget_max, 
    start_date, end_date, application_deadline, status, deliverables
  )
  VALUES 
    (c1, bp1, 'Summer Running Gear Launch', 'Looking for fitness creators.', 'instagram', 'reel', 500.00, 1500.00, CURRENT_DATE, CURRENT_DATE + 30, CURRENT_DATE + 5, 'active', '[{"type": "reel", "count": 1}]'::jsonb),
    (c2, bp2, 'Noise Cancelling Earbuds Review', 'Tech reviewers wanted.', 'youtube', 'video', 1000.00, 3000.00, CURRENT_DATE, CURRENT_DATE + 45, CURRENT_DATE + 10, 'active', '[{"type": "video", "count": 1}]'::jsonb),
    (c3, bp3, 'Healthy Meal Prep Delivery', 'Foodies to try our 5-day meal plan.', 'tiktok', 'video', 300.00, 800.00, CURRENT_DATE, CURRENT_DATE + 20, CURRENT_DATE + 7, 'active', '[{"type": "tiktok", "count": 2}]'::jsonb),
    (c4, bp1, 'Urban Streetwear Campaign', 'Macro influencers for global streetwear push.', 'both', 'mixed', 5000.00, 15000.00, CURRENT_DATE + 5, CURRENT_DATE + 60, CURRENT_DATE + 15, 'draft', '[{"type": "post", "count": 2}, {"type": "tiktok", "count": 1}]'::jsonb),
    (c5, bp2, 'Gaming Setup Makeover', 'Gamers with cool setups to feature our lighting.', 'youtube', 'video', 2000.00, 5000.00, CURRENT_DATE, CURRENT_DATE + 40, CURRENT_DATE + 10, 'active', '[{"type": "video", "count": 1}]'::jsonb)
  ON CONFLICT (id) DO NOTHING;

  -- Application
  SELECT id INTO ip1 FROM public.influencer_profiles WHERE user_id = i1;

  INSERT INTO public.applications (id, campaign_id, influencer_id, brand_id, status, pitch_message, proposed_rate, ai_match_score)
  VALUES (app1, c1, ip1, bp1, 'accepted', 'I love running and can make a great reel!', 1000.00, 0.95)
  ON CONFLICT (id) DO NOTHING;

  -- Contract
  INSERT INTO public.contracts (id, application_id, campaign_id, brand_id, influencer_id, terms_text, agreed_rate, status)
  VALUES (con1, app1, c1, bp1, ip1, 'Standard brand terms. Deliver 1 reel by end of month.', 1000.00, 'active')
  ON CONFLICT (id) DO NOTHING;

  -- Payment
  INSERT INTO public.payments (contract_id, brand_id, influencer_id, type, amount, status)
  VALUES (con1, bp1, ip1, 'escrow_hold', 1000.00, 'held');

  -- Conversations & Messages
  INSERT INTO public.conversations (id, application_id, campaign_id, title)
  VALUES (conv1, app1, c1, 'Nike Summer Running')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.conversation_participants (conversation_id, user_id)
  VALUES (conv1, b1), (conv1, i1)
  ON CONFLICT DO NOTHING;

  INSERT INTO public.messages (conversation_id, sender_id, content)
  VALUES 
    (conv1, i1, 'Hey Nike team! Thanks for accepting my application.'),
    (conv1, b1, 'Hi Alex! We are excited to work with you. Have you checked the campaign brief?'),
    (conv1, i1, 'Yes, the brief looks great. Ill start filming this weekend.');

END $$;
