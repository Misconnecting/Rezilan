-- =====================================================
-- MIGRATION: Change Server and Channel IDs to 20-digit Numeric IDs
-- =====================================================
--
-- This migration updates servers and server_channels tables to use
-- custom 20-digit numeric IDs instead of UUIDs
--
-- IMPORTANT: Run this in your Supabase SQL Editor
--

-- =====================================================
-- PART 1: UPDATE SERVERS TABLE
-- =====================================================

-- Step 1: Change servers.id from UUID to TEXT
ALTER TABLE servers
ALTER COLUMN id TYPE TEXT;

-- Step 2: Change the default to NULL (we'll generate IDs in JavaScript)
ALTER TABLE servers
ALTER COLUMN id SET DEFAULT NULL;

-- Step 3: Create an index on the new TEXT id for performance
CREATE INDEX IF NOT EXISTS idx_servers_id ON servers(id);

-- =====================================================
-- PART 2: UPDATE SERVER_CHANNELS TABLE
-- =====================================================

-- Step 4: Change server_channels.id from UUID to TEXT
ALTER TABLE server_channels
ALTER COLUMN id TYPE TEXT;

-- Step 5: Change the default to NULL (we'll generate IDs in JavaScript)
ALTER TABLE server_channels
ALTER COLUMN id SET DEFAULT NULL;

-- Step 6: Update server_channels.server_id foreign key to accept TEXT
ALTER TABLE server_channels
ALTER COLUMN server_id TYPE TEXT;

-- Step 7: Create an index on the new TEXT id for performance
CREATE INDEX IF NOT EXISTS idx_server_channels_id ON server_channels(id);

-- =====================================================
-- PART 3: UPDATE RELATED TABLES
-- =====================================================

-- Step 8: Update server_members.server_id to accept TEXT
ALTER TABLE server_members
ALTER COLUMN server_id TYPE TEXT;

-- Step 9: Update channel_messages.channel_id to accept TEXT
ALTER TABLE channel_messages
ALTER COLUMN channel_id TYPE TEXT;

-- Step 10: Update any other tables that reference server or channel IDs
-- (Add more ALTER statements here if you have other tables)

-- =====================================================
-- DONE! New servers and channels will now have 20-digit numeric IDs
-- Format: timestamp (13 digits) + random (7 digits)
-- Server Example:  12345678901234567890 (exactly 20 digits)
-- Channel Example: 17330123456781234567 (exactly 20 digits)
-- URL Example: #/channel/12345678901234567890/17330123456781234567
-- =====================================================
