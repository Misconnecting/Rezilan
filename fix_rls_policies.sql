-- =====================================================
-- FIX RLS POLICIES FOR CHANNELS TABLE
-- =====================================================
-- Run this in your Supabase SQL Editor

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view channels in their servers" ON channels;
DROP POLICY IF EXISTS "Server owners can create channels" ON channels;
DROP POLICY IF EXISTS "Server owners and admins can update channels" ON channels;
DROP POLICY IF EXISTS "Server owners can delete channels" ON channels;

-- Enable RLS on channels table
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;

-- Allow users to view channels in servers they are members of
CREATE POLICY "Users can view channels in their servers"
ON channels FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM server_members
    WHERE server_members.server_id = channels.server_id
    AND server_members.user_id = auth.uid()
  )
);

-- Allow server owners to create channels
CREATE POLICY "Server owners can create channels"
ON channels FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM server_members
    WHERE server_members.server_id = channels.server_id
    AND server_members.user_id = auth.uid()
    AND server_members.role = 'owner'
  )
);

-- Allow server owners and admins to update channels
CREATE POLICY "Server owners and admins can update channels"
ON channels FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM server_members
    WHERE server_members.server_id = channels.server_id
    AND server_members.user_id = auth.uid()
    AND server_members.role IN ('owner', 'admin')
  )
);

-- Allow server owners to delete channels
CREATE POLICY "Server owners can delete channels"
ON channels FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM server_members
    WHERE server_members.server_id = channels.server_id
    AND server_members.user_id = auth.uid()
    AND server_members.role = 'owner'
  )
);

-- =====================================================
-- VERIFY POLICIES
-- =====================================================
-- Run this to check if policies were created successfully
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'channels';
