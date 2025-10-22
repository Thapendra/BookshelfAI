-- Add college and subject columns to documents table
ALTER TABLE public.documents 
ADD COLUMN college TEXT,
ADD COLUMN subject TEXT;

-- Add indexes for better search performance
CREATE INDEX idx_documents_college ON public.documents(college);
CREATE INDEX idx_documents_subject ON public.documents(subject);
CREATE INDEX idx_documents_title ON public.documents(title);