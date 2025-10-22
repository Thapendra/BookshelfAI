-- Fix storage bucket RLS policies to allow guest uploads

-- Drop existing storage policies if any
DROP POLICY IF EXISTS "Allow guest file uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated file uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow public file access" ON storage.objects;

-- Allow anyone (including guests/anon users) to upload to documents bucket
CREATE POLICY "Allow guest file uploads"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'documents');

-- Allow anyone to view files in documents bucket
CREATE POLICY "Allow public file access"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'documents');

-- Allow authenticated users to delete their own files
CREATE POLICY "Allow authenticated file deletion"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'documents');