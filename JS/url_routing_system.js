// ==========================================
// URL ROUTING SYSTEM - NAVIGATION PERSISTENCE
// ==========================================
//
// This system manages URL-based routing so that:
// 1. When you navigate to a contact or channel, the URL updates
// 2. When you refresh the page, it restores your exact location
// 3. Like Discord, the URL shows where you are (e.g., /dm/username or /channel/serverId/channelId)

/**
 * Generate a shorter channel ID for URL display
 * @param {string} fullChannelId - The full channel ID
 * @returns {string} - A 22-digit numeric ID
 */
function generateShortChannelId(fullChannelId) {
    if (!fullChannelId) return '';

    // CRITICAL: Must be DETERMINISTIC - same UUID always produces same short ID
    // Create multiple hash values from different parts of the UUID for better distribution
    let hash1 = 0;
    let hash2 = 0;

    for (let i = 0; i < fullChannelId.length; i++) {
        const char = fullChannelId.charCodeAt(i);
        hash1 = ((hash1 << 5) - hash1) + char;
        hash1 = hash1 & hash1; // Convert to 32bit integer

        // Second hash with different seed
        hash2 = ((hash2 << 7) - hash2) + char * 31;
        hash2 = hash2 & hash2;
    }

    // Convert to positive numbers
    const positiveHash1 = Math.abs(hash1);
    const positiveHash2 = Math.abs(hash2);

    // Combine both hashes to create a 22-digit number (deterministic!)
    const combined = String(positiveHash1).padStart(11, '0') + String(positiveHash2).padStart(11, '0');

    // Ensure it's exactly 22 digits
    const shortId = combined.substring(0, 22);

    // Store mapping for reverse lookup
    if (!window.channelIdMap) {
        window.channelIdMap = new Map();
    }
    window.channelIdMap.set(shortId, fullChannelId);
    window.channelIdMap.set(fullChannelId, shortId);

    return shortId;
}

/**
 * Update the browser URL to reflect current navigation state
 * @param {string} type - 'contact' or 'channel'
 * @param {object} params - { contactName } or { serverId, channelId }
 */
function updateNavigationURL(type, params) {
    try {
        // Check if we're running on file:// protocol
        if (window.location.protocol === 'file:') {
            console.log('📍 Running on file:// protocol, using hash-based routing instead');
            updateHashURL(type, params);
            return;
        }

        let newPath = '';

        if (type === 'contact') {
            // Format: /dm/username (clean and readable)
            const contactName = encodeURIComponent(params.contactName || '');
            if (contactName) {
                newPath = `/dm/${contactName}`;
            }
        } else if (type === 'channel') {
            // Format: /channel/shortId (22-digit numeric ID)
            const fullChannelId = params.channelId || '';
            if (fullChannelId) {
                const shortId = generateShortChannelId(fullChannelId);
                newPath = `/channel/${shortId}`;
            }
        }

        if (newPath) {
            // Use pushState to update URL without reloading page
            window.history.pushState({ type, ...params }, '', newPath);
            console.log('📍 URL updated:', newPath);
        }
    } catch (error) {
        console.log('Error updating URL, falling back to hash routing:', error);
        updateHashURL(type, params);
    }
}

/**
 * Update URL using hash-based routing (works with file:// protocol)
 * @param {string} type - 'contact' or 'channel'
 * @param {object} params - { contactName } or { serverId, channelId }
 */
function updateHashURL(type, params) {
    try {
        let newHash = '';

        if (type === 'contact') {
            const contactName = encodeURIComponent(params.contactName || '');
            if (contactName) {
                newHash = `#/dm/${contactName}`;
            }
        } else if (type === 'channel') {
            // Format: #/channel/shortId (22-digit numeric ID)
            const fullChannelId = params.channelId || '';
            if (fullChannelId) {
                const shortId = generateShortChannelId(fullChannelId);
                newHash = `#/channel/${shortId}`;
            }
        }

        if (newHash) {
            // Set flag to prevent hashchange event from triggering restoration
            window._updatingHash = true;

            // Store in hash and session storage for persistence
            window.location.hash = newHash;
            sessionStorage.setItem('lastRoute', JSON.stringify({ type, ...params }));
            console.log('📍 Hash URL updated:', newHash);

            // Clear flag after a longer delay to ensure hashchange doesn't interfere
            setTimeout(() => {
                window._updatingHash = false;
                console.log('📍 Hash update flag cleared');
            }, 1000); // Increased from 100ms to 1000ms
        }
    } catch (error) {
        console.log('Error updating hash URL:', error);
        window._updatingHash = false;
    }
}

/**
 * Restore navigation state from URL on page load
 * This is called when the page loads/refreshes
 */
async function restoreNavigationFromURL() {
    try {
        // Try hash-based routing first (for file:// protocol)
        if (window.location.hash) {
            console.log('🔄 Restoring navigation from hash:', window.location.hash);
            return await restoreFromHash();
        }

        // Try session storage as fallback
        const lastRoute = sessionStorage.getItem('lastRoute');
        if (lastRoute) {
            console.log('🔄 Restoring navigation from session storage');
            const route = JSON.parse(lastRoute);
            return await restoreFromRouteData(route);
        }

        // Try path-based routing (for http/https)
        const path = window.location.pathname;
        console.log('🔄 Restoring navigation from URL:', path);

        // Parse the URL path
        const parts = path.split('/').filter(p => p);

        if (parts.length === 0) {
            // No path, stay on default view
            console.log('📍 No navigation state in URL, using default');
            return false;
        }

        if (parts[0] === 'dm' && parts[1]) {
            // Contact/DM route: /dm/username
            const contactName = decodeURIComponent(parts[1]);
            return await restoreContact(contactName);
        } else if (parts[0] === 'channel' && parts[1]) {
            // Channel route: /channel/shortId (22-digit numeric ID)
            const shortId = decodeURIComponent(parts[1]);

            // Get full channel ID from map or use as-is if not found
            const fullChannelId = window.channelIdMap?.get(shortId) || shortId;
            return await restoreChannel(fullChannelId);
        }

        return false;
    } catch (error) {
        console.log('Error restoring navigation from URL:', error);
        return false;
    }
}

/**
 * Restore from hash-based URL
 */
async function restoreFromHash() {
    const hash = window.location.hash.substring(1); // Remove #
    const parts = hash.split('/').filter(p => p);

    if (parts.length === 0) return false;

    if (parts[0] === 'dm' && parts[1]) {
        const contactName = decodeURIComponent(parts[1]);
        return await restoreContact(contactName);
    } else if (parts[0] === 'channel' && parts[1]) {
        // Channel route: #/channel/shortId (22-digit numeric ID)
        const shortId = decodeURIComponent(parts[1]);

        // Get full channel ID from map or use as-is if not found
        const fullChannelId = window.channelIdMap?.get(shortId) || shortId;
        return await restoreChannel(fullChannelId);
    }

    return false;
}

/**
 * Restore from route data object
 */
async function restoreFromRouteData(route) {
    if (route.type === 'contact' && route.contactName) {
        return await restoreContact(route.contactName);
    } else if (route.type === 'channel' && route.channelId) {
        return await restoreChannel(route.channelId);
    }
    return false;
}

/**
 * Restore a contact by username
 */
async function restoreContact(contactName) {
    console.log('📍 Restoring DM with contact:', contactName);

    // Check if we're already viewing this contact
    const currentState = window.currentViewState || { type: null };
    if (currentState.type === 'contact' && currentState.contactName === contactName) {
        console.log('✅ Already viewing this contact, skipping restoration');
        return true;
    }

    // Set flag to prevent duplicate contact loading
    window._restoringFromURL = true;

    // OPTIMIZED: Only wait if contact system isn't ready yet (usually it already is!)
    if (!window.currentUser || !window.supabase || typeof window.selectContact !== 'function') {
        console.log('⏳ Contact system not ready yet, waiting...');
        await waitForContactSystem();
    } else {
        console.log('✅ Contact system already ready, skipping wait!');
    }

    // REMOVED: No more tab switching - we only have one unified view now
    // Keep activeTab as 'all' always
    localStorage.setItem('activeTab', 'all');

    // Check if contacts are already loaded (NOT just loading message)
    const contactsList = document.getElementById('contacts-list');
    const hasActualContacts = contactsList && contactsList.querySelectorAll('.conversation-item').length > 0;
    const hasLoadingMessage = contactsList && contactsList.innerHTML.includes('Loading contacts');
    const contactsAlreadyLoaded = hasActualContacts && !hasLoadingMessage;

    if (!contactsAlreadyLoaded) {
        // Contacts not loaded yet, load them now
        console.log('📥 Contacts not loaded, loading from database...');
        // Use loadFriendsToSidebar which includes fallback to messages table
        if (typeof window.loadFriendsToSidebar === 'function') {
            await window.loadFriendsToSidebar();
            // Minimal wait for contacts to render - optimized for speed
            await new Promise(resolve => requestAnimationFrame(resolve));
        } else if (typeof loadFriendsToSidebar === 'function') {
            await loadFriendsToSidebar();
            await new Promise(resolve => requestAnimationFrame(resolve));
        }
    } else {
        console.log('✅ Contacts already loaded, skipping database load');
    }

    // Check if contact exists in the sidebar
    let contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);

    if (!contactElement) {
        console.log('⚠️ Contact not found in sidebar, trying to create it...');

        // Get contact profile from database
        try {
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('username', contactName)
                .single();

            if (profile) {
                // Force create the contact in sidebar
                if (typeof window.forceCreateContactNow === 'function') {
                    await window.forceCreateContactNow(contactName, profile.id, profile.profile_picture);
                    // Minimal wait for DOM update - optimized for speed
                    await new Promise(resolve => requestAnimationFrame(resolve));
                    // Try to find it again
                    contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
                }
            } else {
                console.log('❌ Contact profile not found in database');
                return false;
            }
        } catch (error) {
            console.log('Error loading contact profile:', error);
            return false;
        }
    }

    if (!contactElement) {
        console.log('❌ Could not create or find contact element');
        return false;
    }

    console.log('✅ Contact element found, selecting...');

    // Select the contact by name
    if (typeof window.selectContact === 'function') {
        window.selectContact(contactName);

        // Clear the restoration flag after a delay
        setTimeout(() => {
            window._restoringFromURL = false;
        }, 1000);

        return true;
    }

    // Clear flag if we failed
    window._restoringFromURL = false;
    return false;
}

/**
 * Build channel ID mapping for all user's servers
 * This allows converting between short IDs (for URL) and full UUIDs (for database)
 */
async function buildChannelIdMap() {
    if (!window.userServers || window.userServers.length === 0) {
        console.log('⚠️ No servers loaded yet, cannot build channel map');
        return;
    }

    console.log('🗺️ Building channel ID map for', window.userServers.length, 'servers');

    try {
        // Get all channels for all user's servers
        const serverIds = window.userServers.map(s => s.id);
        const { data: channels } = await supabase
            .from('server_channels')
            .select('id, server_id, name')
            .in('server_id', serverIds);

        if (channels && channels.length > 0) {
            console.log('📊 Found', channels.length, 'channels to map');

            // Build bidirectional mapping
            channels.forEach(channel => {
                const shortId = generateShortChannelId(channel.id);
                // The generateShortChannelId already adds to map, but let's ensure it's there
            });

            console.log('✅ Channel ID map built with', window.channelIdMap?.size || 0, 'mappings');
        }
    } catch (error) {
        console.error('❌ Error building channel ID map:', error);
    }
}

/**
 * Restore a channel by channel ID (can be short ID or full UUID)
 */
async function restoreChannel(channelId) {
    console.log('📍 Restoring channel:', channelId);

    // REMOVED: No more tab switching - we only have one unified view now
    // Keep activeTab as 'all' always
    localStorage.setItem('activeTab', 'all');

    // OPTIMIZED: Only wait if servers aren't loaded yet (usually they already are!)
    if (!window.userServers || window.userServers.length === 0) {
        console.log('⏳ Servers not loaded yet, waiting...');
        await waitForServerSystem();
    } else {
        console.log('✅ Servers already loaded, skipping wait!');
    }

    // Build channel ID map if not already built
    if (!window.channelIdMap || window.channelIdMap.size === 0) {
        await buildChannelIdMap();
    }

    // Convert short ID to full UUID if needed
    const fullChannelId = window.channelIdMap?.get(channelId) || channelId;
    console.log('🔄 Using channel ID:', fullChannelId);

    // First, look up the channel in the database to find its server
    try {
        const { data: channel, error } = await supabase
            .from('server_channels')
            .select('id, server_id, name')
            .eq('id', fullChannelId)
            .single();

        if (error || !channel) {
            console.log('❌ Channel not found:', fullChannelId);
            return false;
        }

        console.log('✅ Found channel:', channel.name, 'in server:', channel.server_id);

        // Find the server from user's servers
        if (window.userServers) {
            const server = window.userServers.find(s => s.id === channel.server_id);
            if (server && typeof window.openServer === 'function') {
                // Open the server first
                await window.openServer(server);

                // Minimal wait for DOM update - optimized for instant restoration
                await new Promise(resolve => requestAnimationFrame(resolve));

                // Then open the specific channel
                if (typeof window.openChannel === 'function') {
                    await window.openChannel(channelId, server.id);
                    return true;
                }
            }
        }
    } catch (error) {
        console.log('Error restoring channel:', error);
    }

    return false;
}

/**
 * Wait for contact system to be initialized
 */
async function waitForContactSystem() {
    const maxWait = 10000; // 10 seconds max
    const startTime = Date.now();

    while (Date.now() - startTime < maxWait) {
        if (window.currentUser &&
            window.supabase &&
            typeof window.selectContact === 'function' &&
            typeof window.loadContactsFromSupabase === 'function') {
            console.log('✅ Contact system ready');
            return true;
        }
        // Ultra-fast polling for instant response (10x faster than before)
        await new Promise(resolve => setTimeout(resolve, 10));
    }

    console.log('⚠️ Contact system wait timeout');
    return false;
}

/**
 * Wait for server system to be initialized
 */
async function waitForServerSystem() {
    const maxWait = 10000; // 10 seconds max
    const startTime = Date.now();

    while (Date.now() - startTime < maxWait) {
        if (window.currentUser &&
            window.supabase &&
            window.userServers &&
            typeof window.openServer === 'function' &&
            typeof window.openChannel === 'function') {
            console.log('✅ Server system ready');
            return true;
        }
        // Ultra-fast polling for instant response (10x faster than before)
        await new Promise(resolve => setTimeout(resolve, 10));
    }

    console.log('⚠️ Server system wait timeout');
    return false;
}

/**
 * Clear navigation URL (go back to root)
 */
function clearNavigationURL() {
    try {
        window.history.pushState({}, '', '/');
        console.log('📍 URL cleared');
    } catch (error) {
        console.log('Error clearing URL:', error);
    }
}

/**
 * Handle browser back/forward buttons and hash changes
 */
function setupPopStateHandler() {
    window.addEventListener('popstate', async (event) => {
        console.log('🔙 Browser back/forward button pressed');

        // CRITICAL: Don't restore if we're already viewing the EXACT SAME thing
        const currentState = window.currentViewState || { type: null };
        const currentHash = window.location.hash;

        // Extract the actual ID from the hash for precise comparison
        let newChannelShortId = null;
        let newContactName = null;

        const channelMatch = currentHash.match(/#\/channel\/(\d+)/);
        if (channelMatch) {
            newChannelShortId = channelMatch[1];
        }

        const contactMatch = currentHash.match(/#\/dm\/([^\/]+)/);
        if (contactMatch) {
            newContactName = decodeURIComponent(contactMatch[1]);
        }

        // Check if we're already viewing this EXACT channel (not just any channel!)
        if (currentState.type === 'channel' && currentState.channelId && newChannelShortId) {
            const currentShortId = window.channelIdMap?.get(currentState.channelId) || currentState.channelId;
            if (currentShortId === newChannelShortId) {
                console.log('📍 Already viewing this EXACT channel, skipping restore');
                return;
            }
        }

        // Check if we're already viewing this EXACT contact (not just any contact!)
        if (currentState.type === 'contact' && currentState.contactName && newContactName) {
            if (currentState.contactName === newContactName) {
                console.log('📍 Already viewing this EXACT contact, skipping restore');
                return;
            }
        }

        // Only restore if we're actually navigating to something different
        const restored = await restoreNavigationFromURL();

        if (!restored) {
            // Only show empty state if we're NOT already viewing something
            if (currentState.type === null || currentState.type === undefined) {
                console.log('📍 No valid route and not viewing anything, showing empty state');
                if (typeof window.showEmptyChatState === 'function') {
                    window.showEmptyChatState();
                }
            } else {
                console.log('📍 Already viewing', currentState.type, '- not showing empty state');
            }
        }
    });

    // Handle hash changes (for file:// protocol)
    window.addEventListener('hashchange', async (event) => {
        console.log('🔄 Hash changed:', window.location.hash);

        // CRITICAL: Skip if we're currently selecting a contact
        if (window._updatingHash) {
            console.log('📍 Skipping hashchange - updating hash flag set');
            return;
        }

        if (window._navigatingToContact) {
            console.log('📍 Skipping hashchange - navigating to contact flag set');
            return;
        }

        if (window._currentlySelectingContact) {
            console.log('📍 Skipping hashchange - currently selecting contact:', window._currentlySelectingContact);
            return;
        }

        // CRITICAL: Skip if user is manually navigating to prevent teleportation
        if (window._manuallyNavigating) {
            console.log('📍 Skipping hashchange - user is manually navigating, preventing teleportation');
            return;
        }

        // CRITICAL: Don't refresh if already viewing the EXACT SAME content
        const currentState = window.currentViewState || { type: null };
        const newHash = window.location.hash;

        // Extract the actual ID from the new hash for precise comparison
        let newChannelShortId = null;
        let newContactName = null;

        const channelMatch = newHash.match(/#\/channel\/(\d+)/);
        if (channelMatch) {
            newChannelShortId = channelMatch[1];
        }

        const contactMatch = newHash.match(/#\/dm\/([^\/]+)/);
        if (contactMatch) {
            newContactName = decodeURIComponent(contactMatch[1]);
        }

        // Check if we're already viewing this EXACT channel (not just any channel!)
        if (currentState.type === 'channel' && currentState.channelId && newChannelShortId) {
            // Get the short ID of the currently viewed channel
            const currentShortId = window.channelIdMap?.get(currentState.channelId) || currentState.channelId;
            if (currentShortId === newChannelShortId) {
                console.log('📍 Already viewing this EXACT channel, skipping hashchange refresh');
                return;
            }
        }

        // Check if we're already viewing this EXACT contact (not just any contact!)
        if (currentState.type === 'contact' && currentState.contactName && newContactName) {
            if (currentState.contactName === newContactName) {
                console.log('📍 Already viewing this EXACT contact, skipping hashchange refresh');
                return;
            }
        }

        // Check if we just navigated to this same hash from a contact click
        const currentHash = window.location.hash;
        const previousHash = window._lastHash || '';

        // If hash is the same as before, skip restoration (prevents double-click)
        if (currentHash === previousHash) {
            console.log('📍 Same hash as before, skipping restoration');
            return;
        }

        window._lastHash = currentHash;

        const restored = await restoreNavigationFromURL();

        if (!restored) {
            // Check if we're currently viewing a contact or channel
            const currentState = window.currentViewState || { type: null };

            // Only show empty state if we're NOT already viewing something
            if (currentState.type === null || currentState.type === undefined) {
                console.log('📍 No valid route and not viewing anything, showing empty state');
                if (typeof window.showEmptyChatState === 'function') {
                    window.showEmptyChatState();
                }
            } else {
                console.log('📍 Already viewing', currentState.type, '- not showing empty state');
            }
        }
    });
}

// Expose functions to window
window.updateNavigationURL = updateNavigationURL;
window.restoreNavigationFromURL = restoreNavigationFromURL;
window.clearNavigationURL = clearNavigationURL;

// Setup popstate handler when script loads
setupPopStateHandler();

console.log('✅ URL Routing System initialized');
