-- Create the new admin user for IIIT Hyderabad
-- Note: This creates the user account with email admin@iiit.ac.in and password admin123

-- First, let's ensure we can insert into auth.users (this will be done via Supabase Auth API)
-- We'll create a function to safely set up the admin user

-- For now, we'll just prepare the role assignment
-- The admin user will be created when they first sign up through the UI

-- However, we can pre-insert a profile and role for the expected admin user ID
-- This is a workaround since we can't directly insert into auth.users via SQL

-- Instead, let's create a function that will be triggered when the admin signs up
CREATE OR REPLACE FUNCTION public.setup_iiit_admin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_user_id uuid;
BEGIN
  -- Find the user with admin@iiit.ac.in email
  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = 'admin@iiit.ac.in'
  LIMIT 1;
  
  -- If user exists, ensure they have admin role
  IF admin_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_user_id, 'admin'::app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END;
$$;

-- Update the handle_new_user function to check for IIIT admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create profile
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Check if this is the IIIT admin
  IF NEW.email = 'admin@iiit.ac.in' THEN
    -- Assign admin role for IIIT admin
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin');
  ELSE
    -- Assign student role by default for others
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'student');
  END IF;
  
  RETURN NEW;
END;
$$;