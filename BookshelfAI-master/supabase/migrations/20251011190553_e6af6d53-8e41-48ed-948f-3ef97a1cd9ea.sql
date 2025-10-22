-- Drop the existing incorrect guest upload policy
DROP POLICY IF EXISTS "Allow guest uploads" ON public.documents;

-- Create correct policy for guest uploads (allow anonymous users)
CREATE POLICY "Allow guest uploads" ON public.documents
FOR INSERT
TO anon
WITH CHECK (user_type = 'guest' AND uploaded_by IS NULL);

-- Also allow authenticated users to insert guest uploads if needed
CREATE POLICY "Allow authenticated guest uploads" ON public.documents
FOR INSERT
TO authenticated
WITH CHECK (user_type = 'guest' AND uploaded_by IS NULL);