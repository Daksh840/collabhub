-- 011_notifications.sql: In-app notification history

CREATE TYPE notification_type AS ENUM (
  'system_alert', 'application_received', 'application_status_changed',
  'contract_sent', 'contract_signed', 'payment_held', 'payment_released',
  'new_message', 'new_review', 'campaign_invited'
  -- App handles extension of this enum over time for the 40+ types
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}'::jsonb, -- Deep link info, related entity IDs, etc.
  
  is_read BOOLEAN DEFAULT FALSE,
  action_url TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ -- Allow users to clear notifications
);

-- Basic table for tracking registered devices if needed directly in DB
CREATE TABLE IF NOT EXISTS public.user_push_tokens (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL, -- 'ios', 'android', 'web'
  
  last_used_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT uq_user_token UNIQUE (user_id, token)
);
