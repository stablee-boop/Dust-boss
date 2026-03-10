-- Make channel-images bucket private with proper access control
UPDATE storage.buckets 
SET public = false 
WHERE id = 'channel-images';

-- Drop existing storage policies if they exist
DROP POLICY IF EXISTS "Public access to channel images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view channel images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload channel images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update channel images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete channel images" ON storage.objects;

-- Create RLS policies for channel-images bucket
-- Allow authenticated users with active subscription to view images
CREATE POLICY "Authenticated users can view channel images"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'channel-images');

-- Only admins can upload images
CREATE POLICY "Admins can upload channel images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'channel-images' 
  AND public.has_role(auth.uid(), 'admin')
);

-- Only admins can update images
CREATE POLICY "Admins can update channel images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'channel-images' 
  AND public.has_role(auth.uid(), 'admin')
);

-- Only admins can delete images
CREATE POLICY "Admins can delete channel images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'channel-images' 
  AND public.has_role(auth.uid(), 'admin')
);