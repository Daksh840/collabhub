-- 016_chat_storage.sql: Create storage bucket for chat attachments

-- 1. Create the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat_attachments', 'chat_attachments', true) -- Using public for easier access within the app, though we can restrict upload
ON CONFLICT (id) DO NOTHING;

-- 2. Setup RLS for the storage.objects table for this bucket
-- Note: Supabase storage RLS is applied to the `storage.objects` table.

-- Policy: Allow authenticated users to insert (upload) files to chat_attachments
CREATE POLICY "Authenticated users can upload chat attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'chat_attachments'
);

-- Policy: Allow users to view chat attachments.
-- Since it's public, anyone with the URL can view it, but we can restrict list/select.
CREATE POLICY "Anyone can view chat attachments"
ON storage.objects FOR SELECT
TO public
USING (
  bucket_id = 'chat_attachments'
);

-- Policy: Allow users to delete their own attachments
CREATE POLICY "Users can delete their own chat attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'chat_attachments' AND auth.uid() = owner
);
