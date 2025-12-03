-- ==========================================
-- CHECK AND CREATE CONTACTS IN SUPABASE
-- Run this in your Supabase SQL Editor
-- ==========================================

-- STEP 1: Check if user_contacts table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'user_contacts'
);

-- STEP 2: Check current contacts (if table exists)
SELECT * FROM public.user_contacts ORDER BY last_interaction DESC;

-- STEP 3: Check your user ID
SELECT id, email FROM auth.users;

-- STEP 4: Check all profiles (to see who you can add as contacts)
SELECT id, username, display_name, email FROM public.profiles;

-- ==========================================
-- IF NO CONTACTS EXIST, CREATE THE TABLE (if needed)
-- ==========================================

CREATE TABLE IF NOT EXISTS public.user_contacts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL,
    contact_username TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    last_interaction TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),

    -- Ensure one row per user per contact
    UNIQUE(user_id, contact_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_contacts_user_id
    ON public.user_contacts(user_id);

CREATE INDEX IF NOT EXISTS idx_user_contacts_contact_id
    ON public.user_contacts(contact_id);

-- Enable RLS
ALTER TABLE public.user_contacts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own contacts"
    ON public.user_contacts
    FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own contacts"
    ON public.user_contacts
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own contacts"
    ON public.user_contacts
    FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own contacts"
    ON public.user_contacts
    FOR DELETE
    USING (auth.uid() = user_id);

-- Grant permissions
GRANT ALL ON public.user_contacts TO authenticated;

-- ==========================================
-- EXAMPLE: HOW TO ADD A CONTACT
-- ==========================================
-- Replace these values with your actual user IDs and usernames

/*
-- Add a contact for yourself:
INSERT INTO public.user_contacts (user_id, contact_id, contact_username, is_active)
VALUES (
    'YOUR_USER_ID_HERE',           -- Your user ID from auth.users
    'CONTACT_USER_ID_HERE',        -- The contact's user ID
    'ContactUsername',              -- The contact's username
    true
);

-- Example with actual IDs (replace with your real IDs):
-- INSERT INTO public.user_contacts (user_id, contact_id, contact_username, is_active)
-- VALUES (
--     '76dbf6aa-e3c8-488e-b87b-eddc582cf053',  -- Your ID
--     'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',  -- Friend's ID
--     'TesterForTesting',                       -- Friend's username
--     true
-- );
*/

-- ==========================================
-- CHECK MESSAGES TABLE (to see who you've messaged)
-- ==========================================
-- This can help identify who should be in your contacts

SELECT DISTINCT
    CASE
        WHEN sender_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053' THEN receiver_id
        ELSE sender_id
    END as contact_user_id,
    COUNT(*) as message_count
FROM public.messages
WHERE sender_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053'
   OR receiver_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053'
GROUP BY contact_user_id
ORDER BY message_count DESC;

-- ==========================================
-- AUTO-CREATE CONTACTS FROM EXISTING MESSAGES
-- ==========================================
-- This will automatically add anyone you've messaged as a contact

/*
INSERT INTO public.user_contacts (user_id, contact_id, contact_username, is_active, last_interaction)
SELECT DISTINCT
    '76dbf6aa-e3c8-488e-b87b-eddc582cf053' as user_id,  -- Replace with your user ID
    CASE
        WHEN sender_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053' THEN receiver_id
        ELSE sender_id
    END as contact_id,
    p.username as contact_username,
    true as is_active,
    MAX(m.created_at) as last_interaction
FROM public.messages m
JOIN public.profiles p ON p.id = CASE
    WHEN m.sender_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053' THEN m.receiver_id
    ELSE m.sender_id
END
WHERE m.sender_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053'
   OR m.receiver_id = '76dbf6aa-e3c8-488e-b87b-eddc582cf053'
GROUP BY contact_id, p.username
ON CONFLICT (user_id, contact_id) DO UPDATE
SET last_interaction = EXCLUDED.last_interaction;
*/
