-- =====================================================
-- DELETE DUPLICATE CHANNELS/SERVERS
-- =====================================================
-- This will clean up any duplicate servers you created

-- First, let's see what servers exist
SELECT id, name, owner_id, created_at
FROM servers
ORDER BY created_at DESC;

-- To delete all servers and start fresh, uncomment and run this:
-- DELETE FROM messages;
-- DELETE FROM channels;
-- DELETE FROM server_members;
-- DELETE FROM servers;

-- OR to delete only the most recent duplicates (keeps the oldest one):
-- This keeps your first server and deletes any duplicates
/*
DELETE FROM server_members
WHERE server_id IN (
    SELECT id FROM servers
    WHERE created_at > (SELECT MIN(created_at) FROM servers)
);

DELETE FROM messages
WHERE channel_id IN (
    SELECT id FROM channels
    WHERE server_id IN (
        SELECT id FROM servers
        WHERE created_at > (SELECT MIN(created_at) FROM servers)
    )
);

DELETE FROM channels
WHERE server_id IN (
    SELECT id FROM servers
    WHERE created_at > (SELECT MIN(created_at) FROM servers)
);

DELETE FROM servers
WHERE created_at > (SELECT MIN(created_at) FROM servers);
*/
