-- Fix storage RLS policies for guest uploads
-- Allow anonymous users to upload files to the documents bucket

-- First, check if policies exist and drop them
DROP POLICY IF EXISTS "Anyone can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can view documents" ON storage.objects;

-- Create comprehensive storage policies for the documents bucket
-- Allow anonymous (guest) users to upload
CREATE POLICY "Allow anonymous uploads to documents bucket"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (bucket_id = 'documents');

-- Allow authenticated users to upload
CREATE POLICY "Allow authenticated uploads to documents bucket"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

-- Allow everyone to view documents
CREATE POLICY "Allow public access to documents bucket"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'documents');

-- Allow users to delete their own uploads
CREATE POLICY "Allow users to delete their documents"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);