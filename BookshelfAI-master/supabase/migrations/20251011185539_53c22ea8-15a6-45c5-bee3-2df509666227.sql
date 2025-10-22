-- Add verified and user_type fields to documents table
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS user_type text DEFAULT 'registered' CHECK (user_type IN ('guest', 'registered', 'admin'));

-- Update existing admin uploads to be verified
UPDATE public.documents 
SET verified = true, user_type = 'admin'
WHERE is_admin_upload = true;

-- Allow guest uploads (make uploaded_by nullable for guests)
ALTER TABLE public.documents 
ALTER COLUMN uploaded_by DROP NOT NULL;

-- Add RLS policy for guest uploads
CREATE POLICY "Allow guest uploads" 
ON public.documents 
FOR INSERT 
WITH CHECK (user_type = 'guest' AND uploaded_by IS NULL);