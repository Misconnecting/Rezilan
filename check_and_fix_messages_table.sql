-- =====================================================
-- CHECK AND FIX MESSAGES TABLE SCHEMA
-- =====================================================

-- Step 1: See what columns currently exist in messages table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'messages'
ORDER BY ordinal_position;

-- Step 2: Add channel_id column if it doesn't exist
-- Run this to add the missing column:

ALTER TABLE messages
ADD COLUMN IF NOT EXISTS channel_id UUID REFERENCES channels(id) ON DELETE CASCADE;

-- Step 3: Create an index for faster queries
CREATE INDEX IF NOT EXISTS idx_messages_channel_id ON messages(channel_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);

-- Step 4: Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'messages'
ORDER BY ordinal_position;
