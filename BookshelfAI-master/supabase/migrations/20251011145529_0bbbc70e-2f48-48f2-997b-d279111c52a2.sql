-- Create a policy to allow everyone to view all documents (public library)
CREATE POLICY "Public library - anyone can view all documents"
ON public.documents
FOR SELECT
TO public
USING (true);