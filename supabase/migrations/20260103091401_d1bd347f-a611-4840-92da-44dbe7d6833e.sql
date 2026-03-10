-- Create storage bucket for channel images
INSERT INTO storage.buckets (id, name, public)
VALUES ('channel-images', 'channel-images', true);

-- Allow public read access to channel images
CREATE POLICY "Public can view channel images"
ON storage.objects FOR SELECT
USING (bucket_id = 'channel-images');

-- Allow authenticated users to upload channel images
CREATE POLICY "Authenticated users can upload channel images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'channel-images' AND auth.role() = 'authenticated');

-- Allow authenticated users to update their uploads
CREATE POLICY "Authenticated users can update channel images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'channel-images' AND auth.role() = 'authenticated');

-- Allow authenticated users to delete channel images
CREATE POLICY "Authenticated users can delete channel images"
ON storage.objects FOR DELETE
USING (bucket_id = 'channel-images' AND auth.role() = 'authenticated');