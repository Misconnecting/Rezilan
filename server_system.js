// =====================================================
// COMPLETE SERVER SYSTEM - FINAL FULL VERSION
// =====================================================

/**
 * Generate a 20-digit numeric ID for channels and servers
 * Format: timestamp (13 digits) + random (7 digits)
 * Like Discord/Telegram style
 */
function generateNumericId() {
    // Get current timestamp (13 digits)
    const timestamp = Date.now().toString();

    // Generate 7 random digits to make total 20 digits
    let randomPart = '';
    for (let i = 0; i < 7; i++) {
        randomPart += Math.floor(Math.random() * 10);
    }

    // Combine to get exactly 20 digits
    const id = timestamp + randomPart;

    console.log('Generated numeric ID:', id, '(length:', id.length, ')');
    return id;
}

// Alias for backward compatibility
function generateNumericChannelId() {
    return generateNumericId();
}

function generateNumericServerId() {
    return generateNumericId();
}

/**
 * Escape HTML to prevent XSS attacks
 */
function escapeHtmlServer(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Global variables for server system
let currentServer = null;
let currentChannel = null;
let serverRealtimeSubscription = null;
let channelRealtimeSubscription = null;
let userServers = [];
let serverMembers = new Map();

// Attach to window for global access
window.currentServer = currentServer;
window.currentChannel = currentChannel;
window.channelRealtimeSubscription = channelRealtimeSubscription;

// =====================================================
// INITIALIZATION
// =====================================================

async function initializeServerSystem() {
    console.log('🌐🔧 Initializing server system...');

    // Mark system as NOT ready during initialization
    window.serverSystemReady = false;

    // CRITICAL: Clear ALL caches on initialization to ensure fresh data from Supabase
    window.serverDataCache = null;
    console.log('🗑️ Cleared server data cache - will fetch fresh from Supabase');

    if (!window.currentUser) {
        console.log('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬ ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â³ User not authenticated, waiting...');
        setTimeout(initializeServerSystem, 50); // Much faster retry
        return;
    }
    
    await loadUserServers();

    // Don't show servers when called from switchToAllTab (parallel loading)
    // But DO setup the event listeners
    console.log('📱 Servers loaded successfully');

    setupServerEventListeners();

    // Setup GLOBAL sidebar updates for ALL channels
    setupGlobalChannelSidebarUpdates();

    // Load channel notification badges
    if (window.ChannelNotificationSystem) {
        setTimeout(() => {
            window.ChannelNotificationSystem.loadAllBadges();
        }, 1000);
    }

    // MARK SYSTEM AS READY - Channels can now be clicked!
    window.serverSystemReady = true;
    console.log('✅ Server system READY! Channels are now clickable.');

    console.log('Server system initialized');

    // Avatar removed - no avatar needed
}

// =====================================================
// AUTOSCROLL UTILITY - SCROLL TO BOTTOM
// =====================================================

function scrollChannelToBottom(smooth = false) {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) {
        console.log('❌ messages-area not found for autoscroll');
        return;
    }

    // SIMPLE DIRECT SCROLL - Same as contacts (WORKS!)
    if (smooth) {
        messagesArea.scrollTo({
            top: messagesArea.scrollHeight,
            behavior: 'smooth'
        });
    } else {
        messagesArea.scrollTop = messagesArea.scrollHeight;
    }
    console.log('📍 Channel scrolled to bottom:', messagesArea.scrollTop, 'of', messagesArea.scrollHeight);
}

window.scrollChannelToBottom = scrollChannelToBottom;

// =====================================================
// LOAD USER SERVERS
// =====================================================

async function loadUserServers() {
    if (!window.currentUser) {
        console.error('No authenticated user');
        return;
    }
    
    try {
const { data: memberships, error } = await supabase
    .from('server_members')
    .select(`
        server_id,
        role,
        joined_at,
        servers (
            id,
            name,
            description,
            owner_id,
            member_count,
            invite_code,
            icon_url,
            created_at
        )
    `)
    .eq('user_id', window.currentUser.id);
        
        if (error) throw error;
        
        window.userServers = memberships ? memberships.map(m => ({
            ...m.servers,
            userRole: m.role,
            joinedAt: m.joined_at
        })) : [];

        console.log('📋 Loaded servers:', window.userServers.length);
        // Debug: Log server names specifically
        console.log('🏷️ Server names:', window.userServers.map(s => ({ id: s.id, name: s.name })));
        subscribeToServerUpdates();
        
    } catch (error) {
        console.error('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬ ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¾ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ Error loading servers:', error);
        window.userServers = [];
    }
}

// =====================================================
// DISPLAY SERVERS LIST
// =====================================================
    
async function showServersList(skipLoadingIndicator = false) {
    console.log('🌯 Showing servers list - CHANNELS TAB ONLY...');
    console.log('🔍 Current userServers:', window.userServers);

    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) {
        console.error('❌ No contacts-list element found!');
        return;
    }

    // Make sure the list is visible
    contactsList.style.display = 'block';
    contactsList.style.visibility = 'visible';
    contactsList.style.opacity = '1';

    // Hide "Nothing to see here" and loading indicators immediately
    const emptyStateIndicator = document.getElementById('empty-state-indicator');
    const loadingIndicator = document.getElementById('initial-loading-indicator');
    if (emptyStateIndicator) {
        emptyStateIndicator.style.display = 'none';
    }
    if (loadingIndicator) {
        loadingIndicator.style.display = 'none';
    }

    const emptyContactsState = document.getElementById('empty-contacts-state');

    // Check if user has any servers FIRST
    if (!window.userServers || window.userServers.length === 0) {
        console.log('👤 User has 0 servers - need to load them first');
        // Try loading servers if they haven't been loaded
        if (!window.userServers) {
            await loadUserServers();
        }

        // Check again after loading
        if (!window.userServers || window.userServers.length === 0) {
            console.log('Still no servers after loading');
            // Only remove server items, preserve contacts
            contactsList.querySelectorAll('.server-item, [data-is-server="true"], [data-item-type="server"]').forEach(item => {
                item.remove();
            });

            // Keep the list visible but empty
            contactsList.style.display = 'block';
            if (emptyContactsState) {
                emptyContactsState.style.display = 'none';
            }
            return; // Exit early
        }
    }

    // User has servers - hide empty state and ensure list is visible
    if (emptyContactsState) emptyContactsState.style.display = 'none';

    // ENSURE contacts list is visible
    contactsList.style.display = 'block';
    contactsList.style.visibility = 'visible';
    contactsList.style.opacity = '1';
    console.log('✅ Making contacts list visible for servers');

    // FAST PATH: If creating a new channel, only add the new one without rebuilding everything
    if (skipLoadingIndicator) {
        console.log('⚡ Fast path: Only adding new channels without full rebuild');

        // Get existing server IDs
        const existingServerIds = new Set();
        contactsList.querySelectorAll('.server-item[data-server-id]').forEach(item => {
            existingServerIds.add(item.dataset.serverId);
        });

        // Find new servers
        const newServers = window.userServers.filter(server => !existingServerIds.has(server.id));

        if (newServers.length > 0) {
            console.log(`📦 Adding ${newServers.length} new channel(s) without touching existing ones`);

            // Build only the new servers (no fetching messages, no preloading images)
            newServers.forEach(server => {
                // Debug: Log server details
                console.log('🎯 Adding new server to sidebar:', {
                    id: server.id,
                    name: server.name,
                    description: server.description
                });
                const serverColor = generateConsistentColor(server.id);
                const serverItem = document.createElement('div');
                serverItem.className = 'conversation-item server-item';
                serverItem.dataset.serverId = server.id;
                serverItem.dataset.isServer = 'true';
                serverItem.dataset.itemType = 'server';

                let avatarHtml = '';
                const hasRealIcon = server.icon_url &&
                                    !server.icon_url.includes('placeholder') &&
                                    !server.icon_url.includes('default');

                if (hasRealIcon) {
                    avatarHtml = `
                        <div class="user-avatar server-avatar" style="
                            width: 48px !important;
                            height: 48px !important;
                            min-width: 48px !important;
                            min-height: 48px !important;
                            border-radius: 50%;
                            background-image: url('${server.icon_url}');
                            background-size: cover;
                            background-position: center;
                            background-color: transparent;
                            flex-shrink: 0;
                            cursor: pointer;
                        "></div>`;
                } else {
                    avatarHtml = `
                        <div class="user-avatar server-avatar" style="
                            width: 48px;
                            height: 48px;
                            border-radius: 50%;
                            background-color: ${serverColor};
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: white;
                            font-size: 18px;
                            font-weight: 600;
                            flex-shrink: 0;
                            cursor: pointer;
                        ">${server.name.substring(0, 2).toUpperCase()}</div>`;
                }

                serverItem.innerHTML = `
                    ${avatarHtml}
                    <div class="contact-info" style="flex: 1; margin-left: 12px; display: flex !important; flex-direction: column !important;">
                        <div class="contact-header" style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <div class="contact-name" style="font-weight: 400 !important; font-size: 14px !important; color: #ffffff !important; display: block !important; visibility: visible !important; opacity: 1 !important; line-height: 1.4 !important; margin-top: 2px !important;">${escapeHtml(server.name) || 'Unnamed Channel'}</div>
                            <div style="display: flex; flex-direction: column; align-items: flex-end; min-width: 50px;">
                                <div class="contact-time" style="font-size: 11px; color: #888; font-weight: 400; white-space: nowrap;"></div>
                            </div>
                        </div>
                        <div class="contact-last-message" style="font-size: 13px; color: #666; margin-top: 2px; padding-right: 20px;">
                            <span style="font-weight: 400;">Channel created</span>
                        </div>
                    </div>`;

                serverItem.onmouseover = function() {
                    if (!this.classList.contains('active')) {
                        this.style.background = 'rgba(79, 84, 92, 0.16)';
                    }
                };
                serverItem.onmouseout = function() {
                    if (!this.classList.contains('active')) {
                        this.style.background = '';
                    }
                };
                serverItem.onclick = () => {
                    if (!window.serverSystemReady) {
                        console.log('⏳ System initializing, please wait...');
                        return;
                    }
                    openServer(server);
                };

                // Add to top of list
                contactsList.insertBefore(serverItem, contactsList.firstChild);
            });
        }

        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';
        return; // Exit early - don't do full rebuild
    }

    // NORMAL PATH: Full rebuild with loading indicator and message fetching
    // FIXED: Only remove old server items, preserve contacts
    contactsList.querySelectorAll('.server-item, [data-is-server="true"], [data-item-type="server"]').forEach(item => {
        item.remove();
    });

    // Show loading indicator for initial load
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'channels-loading-indicator';
    loadingDiv.style.cssText = 'display: flex; align-items: flex-start; justify-content: center; padding-top: 20px; width: 100%;';
    loadingDiv.innerHTML = '<p style="color: #888; font-size: 14px; font-weight: 400; margin: 0; user-select: none; -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; pointer-events: none;">Loading channels...</p>';
    contactsList.insertBefore(loadingDiv, contactsList.firstChild);

    contactsList.style.display = 'block';
    contactsList.style.visibility = 'visible';
    contactsList.style.opacity = '1';

    // STEP 2: PRELOAD ALL SERVER IMAGES (just like contacts!)
    console.log('⏳ Preloading all server images...');
    const imagePreloadPromises = window.userServers
        .filter(server => server.icon_url &&
                         !server.icon_url.includes('placeholder') &&
                         !server.icon_url.includes('default'))
        .map(server => {
            return new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                    console.log('✅ Preloaded:', server.name);
                    resolve({ server, loaded: true });
                };
                img.onerror = () => {
                    console.log('❌ Failed to load:', server.name);
                    resolve({ server, loaded: false });
                };
                // No cache-busting - use browser cache
                img.src = server.icon_url;
            });
        });

    // Wait for ALL images to preload
    await Promise.all(imagePreloadPromises);
    console.log('✅ All server images preloaded!');

    // STEP 2.5: Fetch last messages for all servers
    const currentUserId = window.currentUser?.id;
    let lastMessagesByServer = {};

    console.log('🔍 Fetching last messages for servers...');
    console.log('   currentUserId:', currentUserId);
    console.log('   userServers count:', window.userServers.length);

    if (currentUserId) {
        try {
            // Get all channels for these servers
            const serverIds = window.userServers.map(s => s.id);
            console.log('   serverIds:', serverIds);

            const { data: channels, error: channelsError } = await supabase
                .from('server_channels')
                .select('id, server_id')
                .in('server_id', serverIds);

            console.log('   channels fetched:', channels?.length || 0);
            if (channelsError) console.error('   channels error:', channelsError);

            if (channels && channels.length > 0) {
                const channelIds = channels.map(c => c.id);
                console.log('   channelIds:', channelIds);

                // Get last message for each channel
                const { data: messages, error: messagesError } = await supabase
                    .from('channel_messages')
                    .select(`
                        id,
                        content,
                        sender_id,
                        channel_id,
                        created_at,
                        is_read,
                        is_system_message,
                        profiles:sender_id (username)
                    `)
                    .in('channel_id', channelIds)
                    .order('created_at', { ascending: false });

                console.log('   messages fetched:', messages?.length || 0);
                if (messagesError) console.error('   messages error:', messagesError);

                if (messages && messages.length > 0) {
                    // Group by channel and get the latest message for each
                    const messagesByChannel = {};
                    messages.forEach(msg => {
                        if (!messagesByChannel[msg.channel_id]) {
                            messagesByChannel[msg.channel_id] = msg;
                        }
                    });

                    console.log('   messagesByChannel:', Object.keys(messagesByChannel).length, 'channels have messages');

                    // Map to servers (use the latest message across all channels in the server)
                    channels.forEach(channel => {
                        const msg = messagesByChannel[channel.id];
                        if (msg) {
                            if (!lastMessagesByServer[channel.server_id] ||
                                new Date(msg.created_at) > new Date(lastMessagesByServer[channel.server_id].created_at)) {
                                lastMessagesByServer[channel.server_id] = msg;
                                console.log(`   ✅ Set last message for server ${channel.server_id}:`, msg.content.substring(0, 30));
                            }
                        }
                    });

                    console.log('   lastMessagesByServer:', Object.keys(lastMessagesByServer).length, 'servers have messages');
                } else {
                    console.log('   ⚠️ No messages found in any channel');
                }
            } else {
                console.log('   ⚠️ No channels found for servers');
            }
        } catch (error) {
            console.error('❌ Error loading last messages for servers:', error);
        }
    } else {
        console.error('❌ No currentUserId available');
    }

    // STEP 3: BUILD all server items (with images already cached!)
    const fragment = document.createDocumentFragment();

    for (const server of window.userServers) {
        const serverItem = document.createElement('div');
        serverItem.className = 'conversation-item server-item';
        serverItem.dataset.serverId = server.id;

        const serverColor = generateConsistentColor(server.id);

        // Build avatar HTML with GPU acceleration
        let avatarHtml = '';
        const hasRealIcon = server.icon_url &&
                            !server.icon_url.includes('placeholder') &&
                            !server.icon_url.includes('default');

        if (hasRealIcon) {
            // Has REAL icon - use background-image with NO cache-busting
            avatarHtml = `
                <div class="user-avatar server-avatar" style="
                    width: 48px !important;
                    height: 48px !important;
                    min-width: 48px !important;
                    min-height: 48px !important;
                    border-radius: 50%;
                    background-image: url('${server.icon_url}');
                    background-size: cover;
                    background-position: center;
                    background-color: transparent;
                    flex-shrink: 0;
                    cursor: pointer;
                    will-change: transform;
                    transform: translateZ(0);
                "></div>`;
        } else {
            // No real icon - show colored circle with initials
            avatarHtml = `
                <div class="user-avatar server-avatar" style="
                    width: 48px !important;
                    height: 48px !important;
                    min-width: 48px !important;
                    min-height: 48px !important;
                    border-radius: 50%;
                    background-color: ${serverColor};
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                    font-size: 18px;
                    flex-shrink: 0;
                    cursor: pointer;
                    will-change: transform;
                    transform: translateZ(0);
                ">${server.name.substring(0, 2).toUpperCase()}</div>`;
        }

        // Build last message HTML (like contacts)
        const lastMsg = lastMessagesByServer[server.id];
        let lastMessageHTML = '';
        let timeText = '';

        if (lastMsg && lastMsg.content && lastMsg.content.trim() !== '') {
            let msgContent = lastMsg.content || '';
            if (msgContent.length > 30) {
                msgContent = msgContent.substring(0, 30) + '...';
            }

            msgContent = msgContent
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');

            // Only show timestamp for NON-system messages (actual user messages)
            if (!lastMsg.is_system_message) {
                const msgDate = new Date(lastMsg.created_at);
                const now = new Date();
                const timeDiff = now - msgDate;
                const oneDayInMs = 24 * 60 * 60 * 1000;

                // Always show time for messages within the last 24 hours
                // This matches contact behavior and updateChannelLastMessageInSidebar
                if (timeDiff < oneDayInMs) {
                    timeText = msgDate.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    });
                } else {
                    // For older messages, check if it's yesterday
                    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                    const yesterday = new Date(today);
                    yesterday.setDate(yesterday.getDate() - 1);
                    const msgDateOnly = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());

                    if (msgDateOnly.getTime() === yesterday.getTime()) {
                        timeText = 'Yesterday';
                    } else {
                        timeText = msgDate.toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric'
                        });
                    }
                }
            }

            // Build checkmark HTML separately
            let checkmarkHTML = '';
            if (lastMsg.sender_id === currentUserId && !lastMsg.is_system_message) {
                const checkmarkUrl = lastMsg.is_read === true
                    ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                    : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

                checkmarkHTML = `<img src="${checkmarkUrl}" class="contact-checkmark" data-message-id="${lastMsg.id}" data-is-read="${lastMsg.is_read}">`;
                lastMessageHTML = `<span style="font-weight: 400; color: #5dade2;">${msgContent}</span>`;
            } else if (lastMsg.is_system_message) {
                // System message - show without checkmark, username, or timestamp
                lastMessageHTML = `<span style="font-weight: 400; color: rgba(255, 255, 255, 0.4);">${msgContent}</span>`;
            } else {
                // Message from another user - show username
                const username = lastMsg.profiles?.username || 'Unknown';
                lastMessageHTML = `<span style="font-weight: 400; color: #5dade2;">${username}: ${msgContent}</span>`;
            }
        } else {
            lastMessageHTML = '';
        }

        serverItem.innerHTML = `
            ${avatarHtml}
            <div class="contact-info" style="flex: 1; margin-left: 12px; display: flex !important; flex-direction: column !important;">
                <div class="contact-header" style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div class="contact-name" style="font-weight: 400 !important; font-size: 14px !important; color: #ffffff !important; display: block !important; visibility: visible !important; opacity: 1 !important; line-height: 1.4 !important; margin-top: 2px !important;">${escapeHtml(server.name) || 'Unnamed Channel'}</div>
                    <div style="display: flex; flex-direction: column; align-items: flex-end; min-width: 50px;">
                        <div class="contact-time" style="font-size: 11px; color: #888; font-weight: 400; white-space: nowrap;">${timeText}</div>
                        ${checkmarkHTML}
                    </div>
                </div>
                <div class="contact-last-message" style="font-size: 13px; color: #5dade2; margin-top: 2px; font-weight: 400; padding-right: 20px;" data-server-id="${server.id}">
                    ${lastMessageHTML}
                </div>
            </div>
        `;

        if (lastMsg) {
            serverItem.dataset.lastMessageTime = lastMsg.created_at;
        }

        serverItem.onmouseover = function() {
            if (!this.classList.contains('active')) {
                this.style.background = 'rgba(79, 84, 92, 0.16)';
            }
        };
        serverItem.onmouseout = function() {
            if (!this.classList.contains('active')) {
                this.style.background = '';
            }
        };
        serverItem.onclick = () => openServer(server);

        fragment.appendChild(serverItem);
    }

    // STEP 4: Remove loading indicator and add all servers
    // Remove the loading indicator
    const channelsLoadingIndicator = contactsList.querySelector('.channels-loading-indicator');
    if (channelsLoadingIndicator) {
        channelsLoadingIndicator.remove();
    }

    // Add all servers to the list
    contactsList.appendChild(fragment);

    // STEP 4.5: Check for unread messages and show grey notification badges
    if (currentUserId && window.ChannelNotificationSystem) {
        console.log('🔍 Checking for unread messages in servers...');

        // Use the new badge refresh system - much cleaner!
        console.log('🔄 Refreshing channel badges using new system...');
        await window.ChannelNotificationSystem.refreshBadges();
    }

    // STEP 5: Make servers list visible IMMEDIATELY
    contactsList.style.display = 'block';
    contactsList.style.visibility = 'visible';
    contactsList.style.opacity = '1';
    contactsList.style.transform = 'translateZ(0)';  // Force GPU
    console.log('✅ Servers list now visible with all images loaded!');
}

window.showServersList = showServersList;

// =====================================================
// OPEN SERVER
// =====================================================

async function openServer(server) {
    console.log('Opening server:', server.name);

    // Wait for system to be ready before opening
    if (!window.serverSystemReady) {
        console.log('⏳ System not ready, waiting...');
        // Wait a bit and try again
        setTimeout(() => openServer(server), 100);
        return;
    }

    // REMOVED: No more tab switching - we only have one unified view now
    // Keep activeTab as 'all' always
    localStorage.setItem('activeTab', 'all');

    // Clear notification badge for this server immediately
    if (typeof ChannelNotificationSystem !== 'undefined') {
        console.log('🔔 Clearing notification badge for server:', server.id);
        ChannelNotificationSystem.hideBadge(server.id);
    }

    const serverElement = document.querySelector(`[data-server-id="${server.id}"]`);
    if (serverElement) {
        serverElement.style.opacity = '0.6';
    }

    try {
        // Skip image preloading - load channel content immediately!
        
        // STEP 2: Load server data
        const cacheKey = `server_${server.id}`;
        let channels, members, profiles;
        
        // DISABLED CACHE - Always fetch fresh data from Supabase
        // This ensures we always have the latest channel and member data
        console.log('🔄 Fetching fresh data from Supabase (cache disabled)');
        
        // Load from database if not cached
        if (!channels) {
            console.log('🔍 Loading server data FAST with parallel queries:', server.id);

            // Run BOTH queries at the same time for SPEED!
            const [channelsResult, membersResult] = await Promise.all([
                supabase
                    .from('server_channels')
                    .select('*')
                    .eq('server_id', server.id)
                    .order('created_at', { ascending: true }),
                supabase
                    .from('server_members')
                    .select(`
                        *,
                        profiles (
                            id,
                            username,
                            profile_picture,
                            bio
                        )
                    `)
                    .eq('server_id', server.id)
            ]);

            const { data: channelsData, error: channelsError } = channelsResult;
            const { data: membersData, error: membersError } = membersResult;

            if (channelsError) {
                console.error('❌ Error loading channels:', channelsError);
                throw channelsError;
            }

            if (membersError) {
                console.error('❌ Error loading members:', membersError.message || membersError);
                console.error('Full error details:', JSON.stringify(membersError, null, 2));
            }

            channels = channelsData || [];
            members = membersData || [];
            profiles = members.map(m => m.profiles).filter(Boolean);

            console.log(`✅ Loaded ${channels.length} channels and ${members.length} members from Supabase for server: ${server.name}`);
        }
        
        // STEP 3: NOW apply UI changes (image is already loaded!)
        await applyServerData(server, channels, members, profiles);
        
    } catch (error) {
        console.error('Error opening server:', error);
    } finally {
        // Restore opacity immediately
        if (serverElement) {
            serverElement.style.opacity = '1';
        }
    }
}

async function applyServerData(server, channels, members, profiles) {
    console.log('✅ Applying server data for:', server.name, 'with', channels.length, 'channels');

    // Set flag to prevent URL restoration from interfering
    window._manuallyNavigating = true;

    // Set flag to prevent input from being hidden during channel loading
    if (channels && channels.length > 0) {
        window._loadingChannel = true;
    }

    // CRITICAL: FULLY CLEAR previous server state to prevent contamination
    console.log('🧹 CLEARING previous server state...');

    // Clear ALL global state variables
    currentServer = null;
    currentChannel = null;
    window.currentServer = null;
    window.currentChannel = null;
    window.currentChannelId = null;
    window.activeChannelId = null;
    window.currentActiveContact = null;
    window.currentContactId = null;
    window.selectedFriend = null;

    // Clear the messages area completely
    const messagesArea = document.getElementById('messages-area');
    if (messagesArea) {
        messagesArea.innerHTML = '';
        console.log('🧹 Cleared messages area');
    }

    // NOW set the new server
    currentServer = server;
    window.currentServer = server;
    console.log('✅ New server set:', server.name, 'ID:', server.id);

    // Hide notification badge for this server
    if (window.ChannelNotificationSystem && server) {
        console.log('🔕 Hiding notification badge for server:', server.id);
        window.ChannelNotificationSystem.hideBadge(server.id);
    }
    
    // Initialize state to "server opened, no channel yet"
    if (!window.currentViewState) {
        window.currentViewState = { type: null };
    }
    
    // Update sidebar highlighting - PRESERVE SERVER AVATARS!
    document.querySelectorAll('.conversation-item').forEach(item => {
        // Keep active state if this is the currently opened server/channel in the All tab
        const isCurrentServerItem = item.dataset.serverId === server.id &&
                                     item.classList.contains('active');

        if (!isCurrentServerItem) {
            item.classList.remove('active');
            item.style.background = '';
        }

        // CRITICAL FIX: Preserve server avatars with profile pictures
        const avatar = item.querySelector('.server-avatar');
        if (avatar) {
            const serverId = item.dataset.serverId;
            if (serverId && window.userServers) {
                const serverData = window.userServers.find(s => s.id === serverId);
                if (serverData && serverData.icon_url &&
                    !serverData.icon_url.includes('placeholder') &&
                    !serverData.icon_url.includes('default')) {
                    // Force the avatar to keep its profile picture
                    avatar.style.backgroundImage = `url('${serverData.icon_url}')`;
                    avatar.style.backgroundColor = 'transparent';
                    avatar.style.backgroundSize = 'cover';
                    avatar.style.backgroundPosition = 'center';
                    avatar.textContent = '';
                    avatar.innerHTML = '';
                }
            }
        }
    });
    
    // Mark the server item as active in ALL tabs (including All tab)
    const serverElements = document.querySelectorAll(`[data-server-id="${server.id}"]`);
    serverElements.forEach(el => {
        // PRESERVE THE CHANNEL NAME BEFORE ADDING ACTIVE CLASS
        const nameEl = el.querySelector('.contact-name');
        const currentName = nameEl ? nameEl.textContent : null;

        el.classList.add('active');
        el.style.background = '';
        el.style.opacity = '1';

        // RESTORE THE NAME IF IT GOT CLEARED
        if (nameEl && (!nameEl.textContent || nameEl.textContent.trim() === '')) {
            if (currentName) {
                nameEl.textContent = currentName;
            } else if (server.name) {
                nameEl.textContent = server.name;
            }
            // Ensure proper styling
            nameEl.style.cssText = "font-weight: 400 !important; font-size: 14px !important; color: #ffffff !important; display: block !important; visibility: visible !important; opacity: 1 !important; line-height: 1.4 !important; margin-top: 2px !important;";
        }
    });
    
    const emptyState = document.getElementById('empty-chat-state');
    if (emptyState) emptyState.style.display = 'none';
    
    const contactInput = document.getElementById('input-container');
    if (contactInput) {
        contactInput.classList.remove('active');
    }
    
    const messageInput = document.getElementById('message-input');
    if (messageInput) messageInput.onkeypress = null;
    
    // Update header - EXACTLY LIKE CONTACTS!
    const chatHeader = document.getElementById('chat-header');
    if (chatHeader) {
        chatHeader.style.display = 'flex';
        chatHeader.style.visibility = 'visible';
        chatHeader.style.opacity = '1';
        chatHeader.classList.remove('contact-header');
        chatHeader.classList.add('server-header');
        chatHeader.style.cursor = 'pointer';

        // Prevent text selection on header
        chatHeader.addEventListener('selectstart', function(e) {
            e.preventDefault();
            return false;
        });

        chatHeader.onclick = null;
        chatHeader.onclick = function(e) {
            // Prevent text selection
            e.preventDefault();
            if (e.target.closest('.header-icon') ||
                e.target.closest('.chat-header-actions') ||
                e.target.closest('.server-header-icon') ||
                e.target.closest('.menu-toggle') ||
                e.target.closest('#menu-toggle')) {
                return;
            }
            e.stopPropagation();

            // CRITICAL FIX: Use currentServer instead of closure variable
            if (typeof showQuickChannelInfo === 'function') {
                const serverToShow = window.currentServer || currentServer;
                console.log('🖱️ CHAT HEADER CLICKED!');
                console.log('🖱️ window.currentServer =', window.currentServer?.name);
                console.log('🖱️ currentServer =', currentServer?.name);
                console.log('🖱️ serverToShow =', serverToShow?.name);
                if (serverToShow) {
                    console.log('📋 Opening channel info for CURRENT server:', serverToShow.name);
                    showQuickChannelInfo(serverToShow);
                } else {
                    console.error('❌ No current server available');
                }
            }
        };
        
        const chatHeaderName = document.getElementById('chat-header-name');
        if (chatHeaderName) {
            chatHeaderName.textContent = server.name;
        }

        // Update chat header avatar for channel/server
        const chatHeaderAvatar = document.getElementById('chat-header-avatar');
        if (chatHeaderAvatar) {
            // Use the SAME color generation as sidebar for consistency
            const serverColor = generateConsistentColor(server.id);
            const serverInitials = server.name.substring(0, 2).toUpperCase();

            // Apply channel/server avatar style
            chatHeaderAvatar.innerHTML = '';
            chatHeaderAvatar.textContent = serverInitials;
            chatHeaderAvatar.style.cssText = `
                width: 40px !important;
                height: 40px !important;
                border-radius: 50% !important;
                background: ${serverColor} !important;
                color: white !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 600 !important;
                font-size: 16px !important;
                flex-shrink: 0 !important;
                cursor: pointer !important;
                margin-right: 12px !important;
            `;
            console.log('✅ Chat header avatar updated for server:', server.name, 'Color:', serverColor);
        }

        // CRITICAL: REMOVE pins and search buttons for channels (they should ONLY show for contacts)
        // But KEEP the .chat-actions container visible so server icons can be displayed!
        const pinsBtn = document.getElementById('pins-btn');
        const searchBtn = document.getElementById('search-btn');
        const chatActions = document.querySelector('.chat-actions');

        // NUCLEAR OPTION: REMOVE contact-specific icons entirely from DOM for channels
        if (pinsBtn) {
            pinsBtn.remove();
            console.log('🗑️ Removed pins button from channel header');
        }
        if (searchBtn) {
            searchBtn.remove();
            console.log('🗑️ Removed search button from channel header');
        }

        // CRITICAL: KEEP .chat-actions container VISIBLE for channels (so server icons can show)
        // Just reset its styles to ensure proper positioning
        if (chatActions) {
            chatActions.removeAttribute('style');
            void chatActions.offsetHeight; // Force reflow
            chatActions.style.cssText = 'display: flex !important; margin-left: auto !important; gap: 8px !important; align-items: center !important; flex-shrink: 0 !important;';
        }

        // Only remove the old IDs that might exist from previous versions
        ['search-icon', 'pin-icon'].forEach(id => {
            const element = document.getElementById(id);
            if (element) element.remove();
        });

        // Remove ONLY server-specific header icons (not the shared pins/search buttons)
        document.querySelectorAll('.server-header-icon, .members-icon, .server-menu-icon').forEach(el => {
            el.remove();
        });

        // DON'T clear the chat-header-actions container - it contains the pins and search buttons!
        // Just add the server-specific icons to it
        addServerHeaderIcons(server);
    }

    // If channel info panel is open, CLOSE it (don't update)
    console.log('🔍 CHECK: window.channelInfoOpen =', window.channelInfoOpen);
    console.log('🔍 CHECK: window.membersPanelOpen =', window.membersPanelOpen);
    console.log('🔍 CHECK: server.name =', server.name);
    if (window.channelInfoOpen) {
        console.log('❌ CLOSING channel info panel (switching servers)');
        const backdrop = document.querySelector('.quick-channel-info-backdrop');
        if (backdrop) {
            backdrop.remove();
        }
        window.channelInfoOpen = false;
        window.channelInfoServer = null;
    }
    if (window.membersPanelOpen) {
        console.log('❌ CLOSING members panel (switching servers)');
        const panel = document.querySelector('.members-panel');
        if (panel) {
            panel.remove();
        }
        const mainContent = document.querySelector('.main-content, .chat-container, #app');
        if (mainContent) {
            mainContent.style.marginRight = '0';
        }
        window.membersPanelOpen = false;
        window.membersPanelServer = null;
    }

    // Store preloaded members data
    if (members && profiles) {
        window.preloadedMembersData = {
            members: members,
            profiles: profiles,
            serverId: server.id
        };
    }
    
    // Open the first channel if available
    if (channels && channels.length > 0) {
        const firstChannel = channels[0];
        console.log('🔓 ========================================');
        console.log('🔓 Opening first channel:', firstChannel.name);
        console.log('🔓 First channel ID:', firstChannel.id);
        console.log('🔓 First channel server_id:', firstChannel.server_id);
        console.log('🔓 For server:', server.name, 'ID:', server.id);
        console.log('🔓 ========================================');

        // CRITICAL: Verify channel belongs to this server
        if (firstChannel.server_id !== server.id) {
            console.error('❌ CRITICAL: First channel does not belong to current server!');
            console.error('❌ Channel server_id:', firstChannel.server_id);
            console.error('❌ Server ID:', server.id);
            console.error('❌ Aborting to prevent data contamination!');
            return;
        }

        setTimeout(() => {
            if (typeof selectChannel === 'function') {
                console.log('✅ Calling selectChannel for first channel');
                selectChannel(firstChannel);
            } else if (typeof openChannel === 'function') {
                console.log('⚠️ selectChannel not found, using openChannel');
                openChannel(firstChannel, members, profiles);
            } else {
                console.error('❌ Neither selectChannel nor openChannel functions are available!');
            }

            // Clear navigation flag after channel selection completes
            setTimeout(() => {
                window._manuallyNavigating = false;
            }, 1000);
        }, 50);
    } else {
        console.log('⚠️ No channels found for this server');

        // Show empty state instead of clearing URL
        const messagesContainer = document.getElementById('messages-container');
        const messagesArea = document.getElementById('messages-area');
        const inputContainer = document.getElementById('input-container');

        if (messagesContainer) {
            messagesContainer.style.display = 'flex';
            messagesContainer.style.visibility = 'visible';
            messagesContainer.style.opacity = '1';
        }

        if (messagesArea) {
            messagesArea.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: #888; font-size: 15px; text-align: center; padding: 40px 20px;">
                    <div style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;">📭</div>
                    <div style="font-weight: 500; font-size: 16px; margin-bottom: 8px;">No channels yet</div>
                    <div style="font-size: 13px; color: #666;">Create a channel to get started!</div>
                </div>
            `;
            messagesArea.style.display = 'flex';
            messagesArea.style.visibility = 'visible';
            messagesArea.style.opacity = '1';
        }

        // Show input container but disable it
        if (inputContainer) {
            inputContainer.style.display = 'block';
            inputContainer.style.visibility = 'visible';
            inputContainer.style.opacity = '1';

            const input = document.getElementById('message-input');
            if (input) {
                input.disabled = true;
                input.placeholder = 'No channel selected';
            }
        }

        // Keep server info in chat header
        const chatHeader = document.getElementById('chat-header');
        if (chatHeader) {
            chatHeader.style.display = 'flex';
            chatHeader.style.visibility = 'visible';
            chatHeader.style.opacity = '1';
        }

        // Clear navigation and loading flags IMMEDIATELY
        window._manuallyNavigating = false;
        window._loadingChannel = false;
    }
}

async function showServerMembersPreloaded(server) {
    console.log('🚀 ========================================');
    console.log('🚀 OPENING MEMBERS PANEL FOR:', server.name, 'ID:', server.id);
    console.log('🚀 ========================================');

    // Set flag that members panel is open
    window.membersPanelOpen = true;
    window.membersPanelServer = server;
    console.log('✅ SET FLAG: window.membersPanelOpen = true');
    console.log('✅ SET SERVER: window.membersPanelServer =', server.name);

    const existingPanel = document.querySelector('.members-panel');
    const isUpdating = existingPanel !== null;

    if (isUpdating) {
        console.log('🔄 Panel exists, UPDATING content smoothly (Telegram style)...');
        // Add loading opacity to existing panel
        existingPanel.style.transition = 'opacity 0.15s ease';
        existingPanel.style.opacity = '0.6';
    } else {
        console.log('✨ Creating NEW panel...');
    }

// CRITICAL: ALWAYS fetch fresh server data to ensure we have the latest description and CA
const { data: freshServerData, error: serverError } = await supabase
    .from('servers')
    .select('*')
    .eq('id', server.id)
    .single();

if (!serverError && freshServerData) {
    // Update BOTH local server and currentServer if it matches
    server = {
        ...server,
        ...freshServerData
    };
    
    // CRITICAL: Also update currentServer if this is the current server
    if (currentServer && currentServer.id === server.id) {
        currentServer = {
            ...currentServer,
            ...freshServerData
        };
    }
    
    // Also update in userServers array
    if (window.userServers) {
        const serverIndex = window.userServers.findIndex(s => s.id === server.id);
        if (serverIndex !== -1) {
            window.userServers[serverIndex] = {
                ...window.userServers[serverIndex],
                ...freshServerData
            };
        }
    }
        
        // CRITICAL: Also update currentServer if this is the current server
        if (currentServer && currentServer.id === server.id) {
            currentServer = {
                ...currentServer,
                ...freshServerData
            };
        }
        
        console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ Loaded fresh server data:', server);
        console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â CA value:', server.ca);
    } else {
        console.error('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ Error fetching server data:', serverError);
    }
    
    let membersWithProfiles = [];
    
    if (window.preloadedMembersData && window.preloadedMembersData.serverId === server.id) {
        const { members, profiles } = window.preloadedMembersData;
        
        membersWithProfiles = members.map(member => {
            const profile = profiles?.find(p => p.id === member.user_id) || null;
            return {
                ...member,
                profiles: profile || { username: 'Unknown User', profile_picture: null, status: 'online' }
            };
        });
    } else {
        const { data: members } = await supabase
            .from('server_members')
            .select('*')
            .eq('server_id', server.id);
        
        if (members) {
            const userIds = members.map(m => m.user_id);
            const { data: profiles } = await supabase
                .from('profiles')
                .select('id, username, profile_picture, status')
                .in('id', userIds);
            
            membersWithProfiles = members.map(member => {
                const profile = profiles?.find(p => p.id === member.user_id) || null;
                return {
                    ...member,
                    profiles: profile || { username: 'Unknown User', profile_picture: null, status: 'online' }
                };
            });
        }
    }
    
    const mainContent = document.querySelector('.main-content, .chat-container, #app');
    if (mainContent && !isUpdating) {
        // Only adjust margin for NEW panels
        mainContent.style.transition = 'margin-right 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
        mainContent.style.marginRight = '320px';
    }

    let panel;
    if (isUpdating) {
        // Use existing panel
        panel = existingPanel;
    } else {
        // Create new panel
        panel = document.createElement('div');
        panel.className = 'members-panel';
        panel.style.cssText = `
            position: fixed;
            top: 0;
            right: 0;
            width: 320px;
            height: 100vh;
            background: #0a0a0a;
            border-left: 1px solid rgba(255, 255, 255, 0.1);
            z-index: 20000;
            display: flex;
            flex-direction: column;
            box-shadow: none;
            transform: translateX(0);
            transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        `;
    }

    console.log('🎨 [showServerMembersPreloaded] RENDERING BIO - server.description:', server.description);
    console.log('🎨 [showServerMembersPreloaded] RENDERING BIO - server.bio:', server.bio);
    console.log('🎨 [showServerMembersPreloaded] Full server object:', server);

    const serverColor = generateConsistentColor(server.id);
    const serverInitials = server.name.substring(0, 2).toUpperCase();
    const adminCount = membersWithProfiles.filter(m => m.role === 'owner' || m.role === 'admin').length;

    const serverAvatarHtml = server.icon_url
        ? `<div style="width: 64px; height: 64px; border-radius: 12px; background-image: url('${server.icon_url}'); background-size: cover; background-position: center; flex-shrink: 0;"></div>`
        : `<div style="width: 64px; height: 64px; border-radius: 12px; background: ${serverColor}; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 28px; flex-shrink: 0;">${serverInitials}</div>`;

    panel.innerHTML = `
        <div style="padding: 16px 20px; display: flex; align-items: center; justify-content: space-between;">
            <div style="color: #ffffff; font-size: 16px; font-weight: 600;">Channel Info</div>
            <div id="close-members-panel" style="color: rgba(255, 255, 255, 0.5); cursor: pointer; font-size: 24px; padding: 0; font-weight: 300; line-height: 1; transition: color 0.2s;" onmouseover="this.style.color='rgba(255, 255, 255, 0.9)'" onmouseout="this.style.color='rgba(255, 255, 255, 0.5)'">&times;</div>
        </div>
        
        <div style="padding: 16px 20px; display: flex; align-items: center; gap: 16px;">
            ${serverAvatarHtml}
            
            <div style="flex: 1; min-width: 0;">
                <div style="color: #ffffff; font-size: 18px; font-weight: 600; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${escapeHtml(server.name)}
                </div>
                <div style="color: rgba(255, 255, 255, 0.5); font-size: 13px;">
                    ${membersWithProfiles.length} ${membersWithProfiles.length === 1 ? 'member' : 'members'}
                </div>
            </div>
        </div>
        

<!-- REMOVED NOTIFICATIONS SECTION -->

        ${server.userRole === 'owner' || server.userRole === 'admin' ? `
        <div style="padding: 16px 20px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'" onclick="showChannelSettings(currentServer)">
            <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                </svg>
            </div>
            <div style="color: #ffffff; font-size: 15px;">Channel settings</div>
        </div>
        ` : ''}

<!-- REMOVED ADMINISTRATORS SECTION -->

<div id="members-section-toggle" style="padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'">
    <div style="display: flex; align-items: center; gap: 12px;">
        <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
        </div>
        <div style="color: #ffffff; font-size: 15px;">${membersWithProfiles.length} ${membersWithProfiles.length === 1 ? 'member' : 'members'}</div>
    </div>
    <div id="members-arrow" style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; transition: transform 0.3s;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6"></path>
        </svg>
    </div>
</div>

<div id="members-list-section" style="max-height: 0; overflow: hidden; transition: max-height 0.3s ease;">
    <div style="padding: 8px 12px;" id="members-list-container"></div>
</div>

        ${server.userRole !== 'owner' ? `
        <div style="padding: 16px 20px; display: flex; align-items: center; gap: 12px; cursor: pointer;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'" onclick="confirmLeaveServer(currentServer)">
            <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
            </div>
            <div style="color: #ef4444; font-size: 15px;">Leave channel</div>
        </div>
        ` : ''}
    `;

    // Only append to DOM if this is a NEW panel
    if (!isUpdating) {
        document.body.appendChild(panel);
    }

    // Smooth fade-in after content update (Telegram style)
    setTimeout(() => {
        if (isUpdating) {
            panel.style.opacity = '1';
            panel.style.transition = 'opacity 0.2s ease';
            console.log('✨ Content updated, faded back to full opacity');
        }
    }, 50);

    const membersToggle = document.getElementById('members-section-toggle');
    const membersList = document.getElementById('members-list-section');
    const membersArrow = document.getElementById('members-arrow');
    const membersContainer = document.getElementById('members-list-container');
    
    if (membersToggle && membersList && membersArrow) {
        membersToggle.onclick = function() {
            const isExpanded = membersList.style.maxHeight !== '0px' && membersList.style.maxHeight !== '';
            
            if (isExpanded) {
                membersList.style.maxHeight = '0px';
                membersArrow.style.transform = 'rotate(0deg)';
            } else {
                membersList.style.maxHeight = '400px';
                membersArrow.style.transform = 'rotate(180deg)';
            }
        };
    }
    
    const roleColors = { owner: 'rgba(255, 255, 255, 0.5)', admin: '#ef4444', moderator: '#3b82f6', member: '#8e9297' };
    
    membersWithProfiles.forEach(member => {
        const profile = member.profiles;
        const memberItem = document.createElement('div');
        memberItem.style.cssText = `
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 10px 12px;
            border-radius: 8px;
            margin-bottom: 2px;
            transition: all 0.2s;
            cursor: pointer;
        `;
        memberItem.onmouseover = function() { 
            this.style.background = 'rgba(255,255,255,0.05)'; 
        };
        memberItem.onmouseout = function() { 
            this.style.background = 'transparent'; 
        };
        
        const avatarHtml = profile?.profile_picture 
            ? `<div style="width: 40px; height: 40px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; flex-shrink: 0;"></div>`
            : `<div style="width: 40px; height: 40px; border-radius: 50%; background: #6B7280; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 15px; flex-shrink: 0;">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
        
        memberItem.innerHTML = `
            ${avatarHtml}
            <div style="flex: 1; min-width: 0;">
                <div style="color: #ffffff; font-weight: 500; font-size: 14px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${profile?.username || 'Unknown User'}</div>
                <div style="color: ${roleColors[member.role]}; font-size: 12px; text-transform: capitalize;">${member.role}</div>
            </div>
        `;
        
        membersContainer.appendChild(memberItem);
    });
    
document.getElementById('close-members-panel').onclick = async function() {
        console.log('❌ CLOSING members panel');

        // Clear flag that members panel is open
        window.membersPanelOpen = false;
        window.membersPanelServer = null;
        console.log('❌ CLEARED FLAG: window.membersPanelOpen = false');

        // Save closed state to Supabase
        await supabase
            .from('user_preferences')
            .upsert({
                user_id: window.currentUser.id,
                server_id: server.id,
                panel_open: false
            }, { onConflict: 'user_id,server_id' });

        panel.style.transform = 'translateX(320px)';
        if (mainContent) {
            mainContent.style.marginRight = '0';
        }
        setTimeout(() => panel.remove(), 400);
        const membersIcon = document.getElementById('members-icon');
        if (membersIcon) {
            const svg = membersIcon.querySelector('svg');
            if (svg) svg.setAttribute('stroke', 'rgba(158, 158, 158, 1)');
        }
    };
    
    // Save open state to Supabase
    await supabase
        .from('user_preferences')
        .upsert({
            user_id: window.currentUser.id,
            server_id: server.id,
            panel_open: true
        }, { onConflict: 'user_id,server_id' });
    
    setTimeout(() => {
        const membersIcon = document.getElementById('members-icon');
        if (membersIcon) {
            const svg = membersIcon.querySelector('svg');
            if (svg) svg.setAttribute('stroke', '#0096ff');
        }
    }, 50);
}

// =====================================================
// SERVER HEADER ICONS
// =====================================================

// =====================================================
// ADD SERVER HEADER ICONS
// =====================================================

function addServerHeaderIcons(server) {
    // CRITICAL: Only remove SERVER-SPECIFIC icons, NOT the shared pins/search buttons!
    document.querySelectorAll('.server-header-icon, .members-icon, .server-menu-icon').forEach(icon => {
        icon.remove();
    });

    // Use the EXISTING .chat-actions container (don't create a new one!)
    let headerActions = document.querySelector('.chat-actions');

    if (!headerActions) {
        console.error('❌ .chat-actions container not found! Cannot add server icons.');
        return;
    }

    // CRITICAL: DO NOT TOUCH THE CONTAINER STYLES!
    // The CSS and contact_selection_system.js handle positioning
    // We only add icons to the container, not modify its layout!

    const iconStyle = `width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s ease; background: transparent;`;

    let membersIconClicking = false;

    const membersIcon = document.createElement('div');
    membersIcon.className = 'header-icon server-header-icon members-icon';
    membersIcon.id = 'members-icon';
    membersIcon.style.cssText = iconStyle;
    membersIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(158, 158, 158, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line></svg>';
    membersIcon.title = 'Members';
    membersIcon.onclick = async () => {
        if (membersIconClicking) return;
        membersIconClicking = true;

        const panel = document.querySelector('.members-panel');
        const svg = membersIcon.querySelector('svg');

        if (panel) {
            panel.style.transform = 'translateX(320px)';
            const mainContent = document.querySelector('.main-content, .chat-container, #app');
            if (mainContent) {
                mainContent.style.marginRight = '0';
            }
            setTimeout(() => {
                panel.remove();
                membersIconClicking = false;
            }, 400);
            if (svg) svg.setAttribute('stroke', 'rgba(158, 158, 158, 1)');
        } else {
            if (svg) svg.setAttribute('stroke', '#0096ff');
            await showServerMembers(server);
            setTimeout(() => {
                membersIconClicking = false;
            }, 500);
        }
    };
    membersIcon.onmouseover = function() {
        this.style.background = 'rgba(255, 255, 255, 0.1)';
    };
    membersIcon.onmouseout = function() {
        this.style.background = 'transparent';
    };

    const menuIcon = document.createElement('div');
    menuIcon.className = 'header-icon server-header-icon menu-icon';
    menuIcon.id = 'server-menu-icon';
    menuIcon.style.cssText = iconStyle;
    menuIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(158, 158, 158, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>';
    menuIcon.title = 'More';
    menuIcon.onclick = (e) => {
        showServerContextMenu(e, server);
    };
    menuIcon.onmouseover = function() {
        this.style.background = 'rgba(255, 255, 255, 0.1)';
        const svg = this.querySelector('svg');
        if (svg) svg.setAttribute('stroke', '#ffffff');
    };
    menuIcon.onmouseout = function() {
        this.style.background = 'transparent';
        const svg = this.querySelector('svg');
        if (svg) svg.setAttribute('stroke', 'rgba(158, 158, 158, 1)');
    };

    // Append server-specific icons (pins and search buttons will remain before these)
    headerActions.appendChild(membersIcon);
    headerActions.appendChild(menuIcon);

    console.log('✅ Server header icons added (keeping existing pins/search buttons)');
}

// =====================================================
// SHOW SERVER MEMBERS MODAL
// =====================================================

async function showServerMembers(server) {
    console.log('🚀 ========================================');
    console.log('🚀 OPENING MEMBERS PANEL (showServerMembers) FOR:', server.name, 'ID:', server.id);
    console.log('🚀 ========================================');

    // Set flag that members panel is open
    window.membersPanelOpen = true;
    window.membersPanelServer = server;
    console.log('✅ SET FLAG: window.membersPanelOpen = true');
    console.log('✅ SET SERVER: window.membersPanelServer =', server.name);

    const existingPanel = document.querySelector('.members-panel');
    const isUpdating = existingPanel !== null;

    if (isUpdating) {
        console.log('🔄 Panel exists, UPDATING content smoothly (Telegram style)...');
        // Add loading opacity to existing panel
        existingPanel.style.transition = 'opacity 0.15s ease';
        existingPanel.style.opacity = '0.6';
    } else {
        console.log('✨ Creating NEW panel...');
    }

    const { data: members, error } = await supabase
        .from('server_members')
        .select('*')
        .eq('server_id', server.id);
    
    if (error) {
        console.error('Error loading members:', error);
        showNotification('Failed to load members', 'error');
        return;
    }
    
    const userIds = members.map(m => m.user_id);
    const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, username, profile_picture, status')
        .in('id', userIds);
    
    if (profileError) {
        console.error('Error loading profiles:', profileError);
    }
    
    const membersWithProfiles = members.map(member => {
        const profile = profiles?.find(p => p.id === member.user_id) || null;
        return {
            ...member,
            profiles: profile || { username: 'Unknown User', profile_picture: null, status: 'online' }
        };
    });
    
    const mainContent = document.querySelector('.main-content, .chat-container, #app');
    if (mainContent && !isUpdating) {
        // Only adjust margin for NEW panels
        mainContent.style.transition = 'margin-right 0.4s cubic-bezier(0.4, 0, 0.2, 1)';
        mainContent.style.marginRight = '320px';
    }

    let panel;
    if (isUpdating) {
        // Use existing panel
        panel = existingPanel;
    } else {
        // Create new panel
        panel = document.createElement('div');
        panel.className = 'members-panel';
        panel.style.cssText = `
            position: fixed;
            top: 0;
            right: 0;
            width: 320px;
            height: 100vh;
            background: #0a0a0a;
            border-left: 1px solid rgba(255, 255, 255, 0.1);
            z-index: 20000;
            display: flex;
            flex-direction: column;
            box-shadow: none;
            transform: translateX(320px);
            transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        `;
    }

    console.log('🎨 [showServerMembers] RENDERING BIO - server.description:', server.description);
    console.log('🎨 [showServerMembers] RENDERING BIO - server.bio:', server.bio);
    console.log('🎨 [showServerMembers] Full server object:', server);

    const serverColor = generateConsistentColor(server.id);
    const serverInitials = server.name.substring(0, 2).toUpperCase();
    const adminCount = membersWithProfiles.filter(m => m.role === 'owner' || m.role === 'admin').length;
    
    const serverAvatarHtml = server.icon_url 
        ? `<div style="width: 64px; height: 64px; border-radius: 12px; background-image: url('${server.icon_url}'); background-size: cover; background-position: center; flex-shrink: 0;"></div>`
        : `<div style="width: 64px; height: 64px; border-radius: 12px; background: ${serverColor}; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 28px; flex-shrink: 0;">${serverInitials}</div>`;
    
    panel.innerHTML = `
        <div style="padding: 16px 20px; display: flex; align-items: center; justify-content: space-between;">
            <div style="color: #ffffff; font-size: 16px; font-weight: 600;">Channel Info</div>
            <div id="close-members-panel" style="color: rgba(255, 255, 255, 0.5); cursor: pointer; font-size: 24px; padding: 0; font-weight: 300; line-height: 1; transition: color 0.2s;" onmouseover="this.style.color='rgba(255, 255, 255, 0.9)'" onmouseout="this.style.color='rgba(255, 255, 255, 0.5)'">&times;</div>
        </div>
        
<div style="padding: 16px 20px; display: flex; align-items: center; gap: 16px;">
    ${serverAvatarHtml}
    
    <div style="flex: 1; min-width: 0;">
        <div style="color: #ffffff; font-size: 18px; font-weight: 600; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${escapeHtml(server.name)}
        </div>
        <div style="color: rgba(255, 255, 255, 0.5); font-size: 13px;">
    ${membersWithProfiles.length} ${membersWithProfiles.length === 1 ? 'member' : 'members'}
</div>
    </div>
</div>
        
<div style="padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
            <div style="display: flex; align-items: flex-start; gap: 12px;">
                <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="16" x2="12" y2="12"></line>
                        <line x1="12" y1="8" x2="12.01" y2="8"></line>
                    </svg>
                </div>
                <div style="flex: 1; min-width: 0;">
                    <div id="server-description-text" style="color: rgba(255, 255, 255, 0.6); font-size: 13px; line-height: 1.5; word-wrap: break-word; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; cursor: ${(server.description && server.description.length > 80) ? 'pointer' : 'default'}; margin-bottom: 4px; user-select: none; -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none;" onclick="if(this.style.webkitLineClamp === '2') { this.style.webkitLineClamp = 'unset'; this.style.display = 'block'; } else { this.style.webkitLineClamp = '2'; this.style.display = '-webkit-box'; }">
    ${server.description || 'No description'}
</div>
                    <div style="color: rgba(255, 255, 255, 0.3); font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 500;">Description</div>
                </div>
            </div>
        </div>
     
        
${server.ca && server.ca.length >= 40 ? `
<div style="padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
    <div style="display: flex; align-items: center; gap: 8px;">
        <div style="display: inline-flex; align-items: center; gap: 8px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 20px; padding: 6px 12px; max-width: 100%;">
            <span style="color: rgba(255, 255, 255, 0.7); font-size: 10px; font-family: 'Courier New', monospace; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${server.ca}">${server.ca}</span>
            <button onclick="event.stopPropagation(); copyCA('${server.ca}')" style="padding: 4px; background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.5); border: none; outline: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; flex-shrink: 0;" onmouseover="this.style.background='rgba(255, 255, 255, 0.1)'; this.style.color='rgba(255, 255, 255, 0.8)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.05)'; this.style.color='rgba(255, 255, 255, 0.5)'">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
            </button>
        </div>
    </div>
</div>
` : ''}

<!-- NOTIFICATIONS SECTION REMOVED -->

${server.userRole === 'owner' || server.userRole === 'admin' ? `
<div style="padding: 16px 20px; display: flex; align-items: center; gap: 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'" onclick="showChannelSettings(currentServer)">
    <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
            <circle cx="12" cy="12" r="3"></circle>
        </svg>
    </div>
    <div style="color: #ffffff; font-size: 15px;">Channel settings</div>
</div>
` : ''}

<!-- REMOVED ADMINISTRATORS SECTION -->

        <div id="members-section-toggle" style="padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'">
            <div style="display: flex; align-items: center; gap: 12px;">
                <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                </div>
                <div style="color: #ffffff; font-size: 15px;">${membersWithProfiles.length} ${membersWithProfiles.length === 1 ? 'member' : 'members'}</div>
            </div>
            <div id="members-arrow" style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; transition: transform 0.3s;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="m6 9 6 6 6-6"></path>
                </svg>
            </div>
        </div>

        <div id="members-list-section" style="max-height: 0; overflow: hidden; transition: max-height 0.3s ease;">
            <div style="padding: 8px 12px;" id="members-list-container"></div>
        </div>

        ${server.userRole !== 'owner' ? `
        <div style="padding: 16px 20px; display: flex; align-items: center; gap: 12px; cursor: pointer;" onmouseover="this.style.background='rgba(255,255,255,0.03)'" onmouseout="this.style.background='transparent'" onclick="confirmLeaveServer(currentServer)">
            <div style="width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
            </div>
            <div style="color: #ef4444; font-size: 15px;">Leave channel</div>
        </div>
        ` : ''}
    `;

    // Only append to DOM if this is a NEW panel
    if (!isUpdating) {
        document.body.appendChild(panel);
    }

    // Smooth fade-in after content update (Telegram style)
    setTimeout(() => {
        if (isUpdating) {
            panel.style.opacity = '1';
            panel.style.transition = 'opacity 0.2s ease';
            console.log('✨ Content updated, faded back to full opacity');
        }
    }, 50);

    const membersToggle = document.getElementById('members-section-toggle');
    const membersList = document.getElementById('members-list-section');
    const membersArrow = document.getElementById('members-arrow');
    const membersContainer = document.getElementById('members-list-container');
    
    if (membersToggle && membersList && membersArrow) {
        membersToggle.onclick = function() {
            const isExpanded = membersList.style.maxHeight !== '0px' && membersList.style.maxHeight !== '';
            
            if (isExpanded) {
                membersList.style.maxHeight = '0px';
                membersArrow.style.transform = 'rotate(0deg)';
            } else {
                membersList.style.maxHeight = '400px';
                membersArrow.style.transform = 'rotate(180deg)';
            }
        };
    }
    
    const roleColors = { owner: 'rgba(255, 255, 255, 0.5)', admin: '#ef4444', moderator: '#3b82f6', member: '#8e9297' };
    
    membersWithProfiles.forEach(member => {
        const profile = member.profiles;
        const memberItem = document.createElement('div');
        memberItem.style.cssText = `
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 10px 12px;
            border-radius: 8px;
            margin-bottom: 2px;
            transition: all 0.2s;
            cursor: pointer;
        `;
        memberItem.onmouseover = function() { 
            this.style.background = 'rgba(255,255,255,0.05)'; 
        };
        memberItem.onmouseout = function() { 
            this.style.background = 'transparent'; 
        };
        
        const avatarHtml = profile?.profile_picture 
            ? `<div style="width: 40px; height: 40px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; flex-shrink: 0;"></div>`
            : `<div style="width: 40px; height: 40px; border-radius: 50%; background: #6B7280; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 15px; flex-shrink: 0;">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
        
        memberItem.innerHTML = `
            ${avatarHtml}
            <div style="flex: 1; min-width: 0;">
                <div style="color: #ffffff; font-weight: 500; font-size: 14px; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${profile?.username || 'Unknown User'}</div>
                <div style="color: ${roleColors[member.role]}; font-size: 12px; text-transform: capitalize;">${member.role}</div>
            </div>
        `;
        
        membersContainer.appendChild(memberItem);
    });
    
document.getElementById('close-members-panel').onclick = function() {
        console.log('❌ CLOSING members panel (2nd handler)');

        // Clear flag that members panel is open
        window.membersPanelOpen = false;
        window.membersPanelServer = null;
        console.log('❌ CLEARED FLAG: window.membersPanelOpen = false');

        // Save closed state
        localStorage.setItem('channelInfoPanelOpen_' + server.id, 'false');

        panel.style.transform = 'translateX(320px)';
        if (mainContent) {
            mainContent.style.marginRight = '0';
        }
        setTimeout(() => panel.remove(), 400);
        const membersIcon = document.getElementById('members-icon');
        if (membersIcon) {
            const svg = membersIcon.querySelector('svg');
            if (svg) svg.setAttribute('stroke', 'rgba(158, 158, 158, 1)');
        }
    };
    
    // Save open state
    localStorage.setItem('channelInfoPanelOpen_' + server.id, 'true');
    
    requestAnimationFrame(() => {
        panel.style.transform = 'translateX(0)';
    });
    
setTimeout(() => {
    const membersIcon = document.getElementById('members-icon');
    if (membersIcon) {
        const svg = membersIcon.querySelector('svg');
        if (svg) svg.setAttribute('stroke', '#0096ff');
    }
 }, 50);
}

// =====================================================
// CHANNEL SETTINGS MODAL
// =====================================================

function showChannelSettings(server) {
    console.log('Opening channel settings:', server.name);
    
    if (server.userRole !== 'owner' && server.userRole !== 'admin') {
        showNotification('Only admins can access channel settings', 'error');
        return;
    }
    
document.querySelectorAll('.channel-settings-modal-overlay').forEach(el => el.remove());

const overlay = document.createElement('div');
overlay.className = 'channel-settings-modal-overlay';
overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 50000; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.3s ease;`;

const container = document.createElement('div');
container.style.cssText = `width: 520px; max-width: 95vw; height: 600px; max-height: 85vh; background: #0a0a0a; border-radius: 20px; animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; border: 1px solid rgba(255, 255, 255, 0.15); overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);`;

const serverColor = generateConsistentColor(server.id);

const serverAvatarDisplay = server.icon_url 
    ? `<img src="${server.icon_url}" style="width: 100%; height: 100%; border-radius: 12px; object-fit: cover;">`
    : `<svg width="28" height="28" viewBox="0 0 24 24" fill="white" style="opacity: 0.9;">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
        <circle cx="12" cy="13" r="4"></circle>
    </svg>`;

container.innerHTML = `
    <div style="padding: 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
        <h2 style="color: white; font-size: 18px; font-weight: 600; margin: 0;">Edit channel</h2>
    </div>
    
    <div id="settings-main-content" style="padding: 20px 24px; overflow-y: auto; flex: 1;">
        <!-- Channel Avatar and Name -->
        <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 18px;">
            <input type="file" id="channel-icon-upload" accept="image/*" style="display: none;" onchange="handleChannelIconUpload(event, '${server.id}')">
            <div onclick="document.getElementById('channel-icon-upload').click()" style="width: 64px; height: 64px; border-radius: 12px; background: ${serverColor}; display: flex; align-items: center; justify-content: center; position: relative; cursor: pointer; flex-shrink: 0; transition: opacity 0.2s;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">
                ${serverAvatarDisplay}
                <div style="position: absolute; bottom: -4px; right: -4px; width: 24px; height: 24px; background: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #0a0a0a;">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                        <circle cx="12" cy="13" r="4"></circle>
                    </svg>
                </div>
            </div>
            <div style="flex: 1;">
                <label style="color: rgba(255, 255, 255, 0.6); font-size: 11px; display: block; margin-bottom: 6px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">Channel name</label>
                <input type="text" id="edit-channel-name" value="${escapeHtml(server.name)}" minlength="2" maxlength="75" oninput="checkForChanges()" placeholder="Enter channel name" style="width: 100%; padding: 10px 12px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: white; font-size: 14px; outline: none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
            </div>
        </div>
        
        <div style="margin-bottom: 16px;">
            <label style="color: rgba(255, 255, 255, 0.6); font-size: 11px; display: block; margin-bottom: 6px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">Description</label>
            <textarea id="edit-channel-desc" placeholder="Add a description (optional)" maxlength="150" oninput="checkForChanges()" style="width: 100%; padding: 10px 12px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: white; font-size: 14px; height: 70px; resize: none; outline: none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">${escapeHtml(server.description || '')}</textarea>
        </div>
        
        <div style="margin-bottom: 18px;">
            <label style="color: rgba(255, 255, 255, 0.6); font-size: 11px; display: block; margin-bottom: 6px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px;">Contract Address (CA) - 40-50 characters</label>
            <input type="text" id="edit-channel-ca" placeholder="Enter contract address (40-50 characters)" minlength="40" maxlength="50" value="${escapeHtml(server.ca || '')}" oninput="checkForChanges()" style="width: 100%; padding: 10px 12px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; color: white; font-size: 14px; outline: none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
        </div>
        
        <!-- Invite Code -->
        <div style="padding: 14px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; margin-bottom: 14px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                <div style="flex: 1;">
                    <div style="color: rgba(255, 255, 255, 0.5); font-size: 10px; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600;">Invite Code</div>
                    <div style="color: white; font-size: 16px; font-weight: 700; letter-spacing: 2.5px; font-family: 'Courier New', monospace;">${server.invite_code}</div>
                </div>
                <button onclick="event.stopPropagation(); copyInviteCodeDirectly('${server.invite_code}', this)" style="padding: 9px; background: rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.7); border: none; outline: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'; this.style.color='white'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'; this.style.color='rgba(255, 255, 255, 0.7)'">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                </button>
            </div>
        </div>
        
        <!-- Members -->
        <div style="padding: 14px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; margin-bottom: 10px; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='#0a0a0a'" onclick="if(!window.membersModalOpening){window.membersModalOpening=true; showChannelMembersInSettings(currentServer).finally(()=>setTimeout(()=>window.membersModalOpening=false,300))}">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(148, 163, 184, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                    <span style="color: white; font-size: 14px; font-weight: 500;">Members</span>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="color: rgba(255, 255, 255, 0.5); font-size: 13px;" id="members-count-display">1</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(148, 163, 184, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </div>
            </div>
        </div>
            
            <!-- Removed users -->
            <div style="padding: 14px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; margin-bottom: 18px; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.background='rgba(255,255,255,0.05)'" onmouseout="this.style.background='#0a0a0a'" onclick="if(!window.removedModalOpening){window.removedModalOpening=true; showRemovedUsersInline(currentServer).finally(()=>setTimeout(()=>window.removedModalOpening=false,300))}">
                <div style="display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(148, 163, 184, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="15" y1="9" x2="9" y2="15"></line>
                            <line x1="9" y1="9" x2="15" y2="15"></line>
                        </svg>
                        <span style="color: white; font-size: 14px; font-weight: 500;">Removed users</span>
                    </div>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(148, 163, 184, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </div>
            </div>
            
            <!-- Delete Channel Button -->
            <button onclick="showDeleteChannelInSettings(currentServer)" style="width: 100%; padding: 12px; background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 10px; cursor: pointer; font-size: 14px; font-weight: 600; transition: all 0.2s; display: flex; align-items: center; justify-content: center; gap: 8px;" onmouseover="this.style.background='rgba(239, 68, 68, 0.15)'; this.style.borderColor='rgba(239, 68, 68, 0.4)'" onmouseout="this.style.background='rgba(239, 68, 68, 0.1)'; this.style.borderColor='rgba(239, 68, 68, 0.3)'">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"></path>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                </svg>
                Delete channel
            </button>
        </div>
        
        <div id="settings-members-view" style="display: none; flex-direction: column; flex: 1; overflow: hidden;">
            <!-- Members view will be inserted here -->
        </div>
        
        <!-- Footer Buttons -->
        <div id="settings-footer" style="padding: 18px 24px; border-top: 1px solid rgba(255, 255, 255, 0.08); display: flex; gap: 10px; justify-content: space-between; align-items: center; background: #0a0a0a;">
            <div id="save-changes-notice" style="display: none; color: #ef4444; font-size: 13px; font-weight: 600;">
                Unsaved changes
            </div>
            <div style="display: flex; gap: 10px; margin-left: auto;">
                <button onclick="this.closest('.channel-settings-modal-overlay').remove()" style="padding: 10px 20px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">Cancel</button>
                <button id="save-settings-btn" onclick="updateChannelSettings('${server.id}')" style="padding: 10px 20px; background: var(--primary); color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">Save</button>
            </div>
        </div>
    `;
    
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    // Store original values
    window.originalSettingsValues = {
        name: server.name,
        description: server.description || '',
        ca: server.ca || ''
    };
    
    // Load member count
    loadMemberCount(server.id);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) overlay.remove();
    };
}

function showDeleteChannelInSettings(server) {
    // Close settings modal if open
    document.querySelector('.channel-settings-modal-overlay')?.remove();
    
    // Create delete confirmation popup
    const overlay = document.createElement('div');
    overlay.className = 'delete-channel-popup-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5) !important;
        backdrop-filter: blur(0px) !important;
        z-index: 80000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s ease;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        width: 440px;
        max-width: 95vw;
        background: #0a0a0a;
        border-radius: 20px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        padding: 32px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        text-align: center;
    `;
    
    modal.innerHTML = `
        <div style="width: 80px; height: 80px; border-radius: 50%; background: rgba(239, 68, 68, 0.15); display: flex; align-items: center; justify-content: center; margin: 0 auto 24px;">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18"></path>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                <line x1="10" y1="11" x2="10" y2="17"></line>
                <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
        </div>
        
        <h3 style="color: white; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">Delete "${escapeHtml(server.name)}"?</h3>
        <p style="color: rgba(255, 255, 255, 0.7); font-size: 15px; line-height: 1.5; margin: 0 0 8px 0;">Are you sure you want to delete this channel?</p>
        <p style="color: #ef4444; font-size: 14px; font-weight: 600; margin: 0 0 32px 0;">This action cannot be undone!</p>
        
        <div style="display: flex; gap: 12px;">
            <button onclick="document.querySelector('.delete-channel-popup-overlay').remove()" style="flex: 1; padding: 12px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">
                Cancel
            </button>
            <button onclick="deleteServerFromPopup('${server.id}')" style="flex: 1; padding: 12px; background: #ef4444; color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 14px; font-weight: 600; transition: all 0.2s;" onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
                Delete
            </button>
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Click outside to close
    overlay.onclick = function(e) {
        if (e.target === overlay) {
            overlay.remove();
        }
    };
}

async function deleteServerFromPopup(serverId) {
    try {
        console.log('🗑️ Deleting server:', serverId);

        // CRITICAL: Check if we're currently viewing the server being deleted
        const isDeletingCurrentServer = window.currentServer && window.currentServer.id === serverId;

        // Delete from database FIRST
        const { error } = await supabase
            .from('servers')
            .delete()
            .eq('id', serverId);

        if (error) throw error;

        document.querySelector('.delete-channel-popup-overlay')?.remove();

        // If we were viewing the deleted server, clear the state
        if (isDeletingCurrentServer) {
            console.log('🧹 Clearing deleted server from current view');

            window.currentServer = null;
            window.currentChannel = null;

            // Unsubscribe from channel realtime
            if (window.channelRealtimeSubscription) {
                window.channelRealtimeSubscription.unsubscribe();
                window.channelRealtimeSubscription = null;
            }

            // Clear and hide the main chat UI - set to "no selection" state
            const messagesArea = document.getElementById('messages-area');
            if (messagesArea) {
                messagesArea.innerHTML = '';
            }

            const messagesContainer = document.getElementById('messages-container');
            if (messagesContainer) {
                messagesContainer.style.display = 'none';
            }

            const chatHeader = document.getElementById('chat-header');
            if (chatHeader) {
                chatHeader.style.display = 'none';
                chatHeader.classList.remove('server-header');
            }

            const inputContainer = document.getElementById('input-container');
            if (inputContainer) {
                inputContainer.style.display = 'none';
            }

            // Remove channel-specific UI
            document.querySelectorAll('.server-header-icon').forEach(el => el.remove());
            document.querySelectorAll('.channel-list-item').forEach(el => el.remove());
            document.querySelectorAll('.chat-header-actions').forEach(el => el.remove());
        }

        // Wait a moment for the DELETE to propagate through Supabase realtime
        await new Promise(resolve => setTimeout(resolve, 300));

        // Reload servers and refresh All tab
        // The realtime listener will also fire, but that's okay - it just reloads userServers
        await loadUserServers();

        // switchToAllTab will properly show contacts + remaining servers in sidebar
        if (typeof window.switchToAllTab === 'function') {
            await window.switchToAllTab();
        }

        console.log('✅ Channel deleted successfully');

    } catch (error) {
        console.error('Error deleting server:', error);
        showNotification('Failed to delete channel', 'error');
    }
}

function backToChannelSettings() {
    const mainContent = document.getElementById('settings-main-content');
    const membersView = document.getElementById('settings-members-view');
    const deleteView = document.getElementById('settings-delete-view');
    const footer = document.getElementById('settings-footer');
    
    // FIRST - Hide and clear delete view completely
    if (deleteView) {
        deleteView.style.display = 'none';
        deleteView.style.height = '0';
        deleteView.innerHTML = '';
    }
    
    // SECOND - Hide and clear members view
    if (membersView) {
        membersView.style.display = 'none';
        membersView.style.height = '0';
        membersView.innerHTML = '';
    }
    
    // THIRD - Show main content and footer
    if (mainContent) {
        mainContent.style.display = 'block';
        mainContent.scrollTop = 0;
    }
    if (footer) {
        footer.style.display = 'flex';
    }
}

async function deleteServerFromSettings(serverId) {
    try {
        const { error } = await supabase
            .from('servers')
            .delete()
            .eq('id', serverId);
        
        if (error) throw error;
        
        document.querySelector('.channel-settings-modal-overlay')?.remove();
        await loadUserServers();
        showServersList();
        window.forceResetServerState();
    } catch (error) {
        console.error('Error deleting server:', error);
        showNotification('Failed to delete channel', 'error');
    }
}

function checkForChanges() {
    const nameInput = document.getElementById('edit-channel-name');
    const descInput = document.getElementById('edit-channel-desc');
    const caInput = document.getElementById('edit-channel-ca');
    const notice = document.getElementById('save-changes-notice');
    const saveBtn = document.getElementById('save-settings-btn');
    
    if (!window.originalSettingsValues || !notice) return;
    
    const name = nameInput.value.trim();
    const ca = caInput ? caInput.value.trim() : '';
    
    // Check for validation errors
    let errorMessage = '';
    let hasError = false;
    
    if (name.length > 0 && name.length < 2) {
        errorMessage = 'Channel name must be at least 2 characters';
        hasError = true;
    } else if (name.length > 75) {
        errorMessage = 'Channel name must be at most 75 characters';
        hasError = true;
    } else if (ca.length > 0 && ca.length < 40) {
        errorMessage = 'CA must be at least 40 characters';
        hasError = true;
    } else if (ca.length > 50) {
        errorMessage = 'CA must be at most 50 characters';
        hasError = true;
    }
    
    // Check if there are changes
    const hasChanges = 
        nameInput.value !== window.originalSettingsValues.name ||
        descInput.value !== window.originalSettingsValues.description ||
        caInput.value !== window.originalSettingsValues.ca;
    
    // Update notice and button state
    if (hasError) {
        notice.style.display = 'block';
        notice.style.color = '#ef4444';
        notice.textContent = errorMessage;
        if (saveBtn) saveBtn.disabled = true;
    } else if (hasChanges) {
        notice.style.display = 'block';
        notice.style.color = '#ef4444';
        notice.textContent = 'Unsaved changes';
        if (saveBtn) saveBtn.disabled = false;
    } else {
        notice.style.display = 'none';
        if (saveBtn) saveBtn.disabled = false;
    }
}

window.showDeleteChannelInSettings = showDeleteChannelInSettings;
window.deleteServerFromSettings = deleteServerFromSettings;
window.backToChannelSettings = backToChannelSettings;

function checkForChanges() {
    const nameInput = document.getElementById('edit-channel-name');
    const descInput = document.getElementById('edit-channel-desc');
    const caInput = document.getElementById('edit-channel-ca');
    const notice = document.getElementById('save-changes-notice');
    
    if (!window.originalSettingsValues || !notice) return;
    
    const hasChanges = 
        nameInput.value !== window.originalSettingsValues.name ||
        descInput.value !== window.originalSettingsValues.description ||
        caInput.value !== window.originalSettingsValues.ca;
    
    notice.style.display = hasChanges ? 'block' : 'none';
}

async function showChannelMembersInSettings(server) {
    const mainContent = document.getElementById('settings-main-content');
    const membersView = document.getElementById('settings-members-view');
    const footer = document.getElementById('settings-footer');
    
    if (!mainContent || !membersView) return;
    
    // Hide main content and footer
    mainContent.style.display = 'none';
    if (footer) footer.style.display = 'none';
    membersView.style.display = 'flex';
    membersView.style.height = '100%';
    
    // Create members view
    membersView.innerHTML = `
        <div style="padding: 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; gap: 14px; flex-shrink: 0;">
            <div onclick="backToChannelSettings()" style="width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; color: rgba(255, 255, 255, 0.5); background: rgba(255, 255, 255, 0.05);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='rgba(255,255,255,0.05)'; this.style.color='rgba(255, 255, 255, 0.5)'">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
            </div>
            <div>
                <h2 style="color: white; font-size: 18px; font-weight: 600; margin: 0 0 4px 0;">Members</h2>
                <p style="color: rgba(255, 255, 255, 0.5); font-size: 13px; margin: 0;" id="inline-settings-members-count">Loading...</p>
            </div>
        </div>
        
        <div id="inline-settings-members-list" style="flex: 1; overflow-y: auto; padding: 20px 24px; min-height: 0;">
            <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                <div style="font-size: 14px;">Loading members...</div>
            </div>
        </div>
    `;
    
    // Load members
    try {
        const { data: members, error } = await supabase
            .from('server_members')
            .select('*, profiles:user_id (id, username, profile_picture)')
            .eq('server_id', server.id)
            .order('joined_at', { ascending: false });
        
        if (error) throw error;
        
        const countEl = document.getElementById('inline-settings-members-count');
        if (countEl) {
            countEl.textContent = `${members.length} ${members.length === 1 ? 'member' : 'members'}`;
        }
        
        const listEl = document.getElementById('inline-settings-members-list');
        if (!listEl) return;
        
        if (!members || members.length === 0) {
            listEl.innerHTML = '<div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;"><div style="font-size: 14px;">No members found</div></div>';
            return;
        }
        
        const roleColors = {
            owner: '#fbbf24',
            admin: '#ef4444',
            moderator: '#3b82f6',
            member: '#8e9297'
        };
        
        listEl.innerHTML = '';
        
        members.forEach(member => {
            const profile = member.profiles;
            const isOwner = server.userRole === 'owner';
            const canKick = isOwner && member.role !== 'owner' && member.user_id !== window.currentUser.id;
            const joinedDate = new Date(member.joined_at).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric', 
                year: 'numeric' 
            });
            const isCurrentUser = member.user_id === window.currentUser.id;
            
            const memberCard = document.createElement('div');
            memberCard.style.cssText = `
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 14px;
                background: rgba(255, 255, 255, 0.02);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 12px;
                margin-bottom: 10px;
                transition: all 0.2s ease;
            `;
            memberCard.onmouseover = function() {
                this.style.background = 'rgba(255, 255, 255, 0.05)';
                this.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                this.style.transform = 'translateY(-1px)';
            };
            memberCard.onmouseout = function() {
                this.style.background = 'rgba(255, 255, 255, 0.02)';
                this.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                this.style.transform = 'translateY(0)';
            };
            
            const avatar = profile?.profile_picture
                ? `<div style="width: 48px; height: 48px; min-width: 48px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; border: 2px solid rgba(255, 255, 255, 0.1);"></div>`
                : `<div style="width: 48px; height: 48px; min-width: 48px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 18px; border: 2px solid rgba(255, 255, 255, 0.1);">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
            
            memberCard.innerHTML = `
                ${avatar}
                <div style="flex: 1; min-width: 0;">
                    <div style="color: #ffffff; font-weight: 600; font-size: 15px; margin-bottom: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 8px;">
                        ${profile?.username || 'Unknown User'}
                        ${isCurrentUser ? '<span style="color: rgba(255, 255, 255, 0.4); font-size: 13px; font-weight: 400;">(You)</span>' : ''}
                    </div>
                </div>
                ${canKick ? `
                    <button onclick="event.stopPropagation(); kickMemberFromChannel('${member.user_id}', '${server.id}', '${profile?.username || 'this user}'}" style="padding: 8px 16px; background: rgba(239, 68, 68, 0.12); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; transition: all 0.2s; outline: none; white-space: nowrap;" onmouseover="this.style.background='rgba(239, 68, 68, 0.2)'; this.style.borderColor='rgba(239, 68, 68, 0.5)'; this.style.transform='scale(1.05)'" onmouseout="this.style.background='rgba(239, 68, 68, 0.12)'; this.style.borderColor='rgba(239, 68, 68, 0.3)'; this.style.transform='scale(1)'">
                        Kick
                    </button>
                ` : ''}
            `;
            
            listEl.appendChild(memberCard);
        });
        
    } catch (error) {
        console.error('Error loading members:', error);
        const listEl = document.getElementById('inline-settings-members-list');
        if (listEl) {
            listEl.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 40px 20px;"><div style="font-size: 14px; font-weight: 500;">Error loading members</div></div>';
        }
    }
}

function backToChannelSettings() {
    const mainContent = document.getElementById('settings-main-content');
    const membersView = document.getElementById('settings-members-view');
    const footer = document.getElementById('settings-footer');
    
    if (mainContent) mainContent.style.display = 'block';
    if (footer) footer.style.display = 'flex';
    if (membersView) membersView.style.display = 'none';
}

async function showRemovedUsersInline(server) {
    const mainContent = document.getElementById('settings-main-content');
    const membersView = document.getElementById('settings-members-view');
    const footer = document.getElementById('settings-footer');
    
    if (!mainContent || !membersView) {
        document.querySelectorAll('.removed-users-standalone-modal').forEach(el => el.remove());
        
        const overlay = document.createElement('div');
        overlay.className = 'removed-users-standalone-modal';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(0px);
            z-index: 70000;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: fadeIn 0.3s ease;
        `;
        
        const modal = document.createElement('div');
        modal.style.cssText = `
            width: 520px;
            max-width: 95vw;
            max-height: 70vh;
            background: #0a0a0a;
            border-radius: 20px;
            border: 1px solid rgba(255, 255, 255, 0.15);
            display: flex;
            flex-direction: column;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        `;
        
        modal.innerHTML = `
            <div style="padding: 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <h2 style="color: white; font-size: 18px; font-weight: 600; margin: 0 0 4px 0;">Removed Users</h2>
                    <p style="color: rgba(255, 255, 255, 0.5); font-size: 13px; margin: 0;" id="removed-users-modal-count">Loading...</p>
                </div>
                <div onclick="document.querySelector('.removed-users-standalone-modal').remove()" style="width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; color: rgba(255, 255, 255, 0.5); background: rgba(255, 255, 255, 0.05);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='rgba(255,255,255,0.05)'; this.style.color='rgba(255, 255, 255, 0.5)'">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </div>
            </div>
            
            <div id="removed-users-modal-list" style="flex: 1; overflow-y: auto; padding: 20px 24px;">
                <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                    <div style="font-size: 14px;">Loading removed users...</div>
                </div>
            </div>
        `;
        
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        
        overlay.onclick = function(e) {
            if (e.target === overlay) {
                overlay.remove();
            }
        };
        
        loadRemovedUsersData(server, 'removed-users-modal-list', 'removed-users-modal-count');
        return;
    }
    
    mainContent.style.display = 'none';
    if (footer) footer.style.display = 'none';
    membersView.style.display = 'flex';
    membersView.style.height = '100%';
    
    membersView.innerHTML = `
        <div style="padding: 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; gap: 14px; flex-shrink: 0;">
            <div onclick="backToChannelSettings()" style="width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; color: rgba(255, 255, 255, 0.5); background: rgba(255, 255, 255, 0.05);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='rgba(255,255,255,0.05)'; this.style.color='rgba(255, 255, 255, 0.5)'">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
            </div>
            <div>
                <h2 style="color: white; font-size: 18px; font-weight: 600; margin: 0 0 4px 0;">Removed Users</h2>
                <p style="color: rgba(255, 255, 255, 0.5); font-size: 13px; margin: 0;" id="inline-settings-removed-count">Loading...</p>
            </div>
        </div>
        
        <div id="inline-settings-removed-list" style="flex: 1; overflow-y: auto; padding: 20px 24px; min-height: 0;">
            <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                <div style="font-size: 14px;">Loading removed users...</div>
            </div>
        </div>
    `;
    
    loadRemovedUsersData(server, 'inline-settings-removed-list', 'inline-settings-removed-count');
}

async function loadRemovedUsersData(server, listElementId, countElementId) {
    try {
        const { data: removedUsers, error } = await supabase
            .from('removed_users')
            .select('*, profiles:user_id (id, username, profile_picture)')
            .eq('server_id', server.id)
            .order('removed_at', { ascending: false });
        
        if (error) throw error;
        
        const countEl = document.getElementById(countElementId);
        if (countEl) {
            countEl.textContent = `${removedUsers.length} ${removedUsers.length === 1 ? 'user' : 'users'}`;
        }
        
        const listEl = document.getElementById(listElementId);
        if (!listEl) return;
        
        if (!removedUsers || removedUsers.length === 0) {
            listEl.innerHTML = `
                <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                    <div style="font-size: 14px;">No removed users</div>
                </div>
            `;
            return;
        }
        
        listEl.innerHTML = '';
        
        removedUsers.forEach(removal => {
            const profile = removal.profiles;
            const removedDate = new Date(removal.removed_at).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric', 
                year: 'numeric' 
            });
            
            const username = profile?.username || 'Unknown User';
            const safeUsername = username.replace(/'/g, "\\'");
            
            const userCard = document.createElement('div');
            userCard.style.cssText = `
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 14px;
                background: rgba(255, 255, 255, 0.02);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 12px;
                margin-bottom: 10px;
                transition: all 0.2s ease;
            `;
            userCard.onmouseover = function() {
                this.style.background = 'rgba(255, 255, 255, 0.05)';
                this.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                this.style.transform = 'translateY(-1px)';
            };
            userCard.onmouseout = function() {
                this.style.background = 'rgba(255, 255, 255, 0.02)';
                this.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                this.style.transform = 'translateY(0)';
            };
            
            const avatar = profile?.profile_picture
                ? `<div style="width: 48px; height: 48px; min-width: 48px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; border: 2px solid rgba(239, 68, 68, 0.3);"></div>`
                : `<div style="width: 48px; height: 48px; min-width: 48px; border-radius: 50%; background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 18px; border: 2px solid rgba(239, 68, 68, 0.3);">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
            
userCard.innerHTML = `
    ${avatar}
    <div style="flex: 1; min-width: 0;">
        <div style="color: #ffffff; font-weight: 600; font-size: 15px; margin-bottom: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
            ${profile?.username || 'Unknown User'}
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <div style="display: inline-block; padding: 4px 10px; background: rgba(239, 68, 68, 0.15); color: #ef4444; font-size: 11px; font-weight: 600; text-transform: uppercase; border-radius: 6px; letter-spacing: 0.5px;">
                Removed
            </div>
            <div style="color: rgba(255, 255, 255, 0.4); font-size: 12px;">${removedDate}</div>
        </div>
    </div>
    <button onclick="event.stopPropagation(); unbanUserFromChannel('${removal.user_id}', '${server.id}', '${safeUsername}')" style="padding: 8px 16px; background: rgba(34, 197, 94, 0.12); color: #22c55e; border: 1px solid rgba(34, 197, 94, 0.3); border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; transition: all 0.2s; outline: none; white-space: nowrap;" onmouseover="this.style.background='rgba(34, 197, 94, 0.2)'; this.style.borderColor='rgba(34, 197, 94, 0.5)'; this.style.transform='scale(1.05)'" onmouseout="this.style.background='rgba(34, 197, 94, 0.12)'; this.style.borderColor='rgba(34, 197, 94, 0.3)'; this.style.transform='scale(1)'">
        Unban
    </button>
`;

listEl.appendChild(userCard);
        });
        
    } catch (error) {
        console.error('Error loading removed users:', error);
        const listEl = document.getElementById(listElementId);
        if (listEl) {
            listEl.innerHTML = `
                <div style="text-align: center; color: #ef4444; padding: 40px 20px;">
                    <div style="font-size: 14px; font-weight: 500;">Error loading removed users</div>
                </div>
            `;
        }
    }
}

async function unbanUserFromChannel(userId, serverId, username) {
    if (!confirm(`Are you sure you want to unban ${username}?`)) return;
    
    try {
        const { error } = await supabase
            .from('removed_users')
            .delete()
            .eq('server_id', serverId)
            .eq('user_id', userId);
        
        if (error) throw error;

        document.querySelector('.removed-users-standalone-modal')?.remove();
        await showRemovedUsersInline(currentServer);
        
    } catch (error) {
        console.error('Error unbanning user:', error);
        showNotification('Failed to unban user', 'error');
    }
}

function copyInviteCodeDirectly(code, button) {
    navigator.clipboard.writeText(code);
    
    const originalHTML = button.innerHTML;
    const originalBg = button.style.background;
    const originalColor = button.style.color;
    
    button.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    `;
    button.style.background = 'rgba(34, 197, 94, 0.15)';
    button.style.color = '#22c55e';
    button.style.outline = 'none';
    
    setTimeout(() => {
        button.innerHTML = originalHTML;
        button.style.background = originalBg;
        button.style.color = originalColor;
    }, 2000);
}

async function loadMemberCount(serverId) {
    try {
        const { data: members, error } = await supabase
            .from('server_members')
            .select('id')
            .eq('server_id', serverId);
        
        if (!error && members) {
            const countDisplay = document.getElementById('members-count-display');
            if (countDisplay) {
                countDisplay.textContent = members.length;
            }
        }
    } catch (error) {
        console.error('Error loading member count:', error);
    }
}

async function updateChannelSettings(serverId) {
    console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Âµ updateChannelSettings called with serverId:', serverId);
    
    const nameInput = document.getElementById('edit-channel-name');
    const descInput = document.getElementById('edit-channel-desc');
    const caInput = document.getElementById('edit-channel-ca');
    const saveBtn = document.getElementById('save-settings-btn');
    
    console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â Found elements:', {
        nameInput: !!nameInput,
        descInput: !!descInput,
        caInput: !!caInput,
        saveBtn: !!saveBtn
    });
    
    if (!nameInput || !descInput) {
        console.error('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ Required input elements not found!');
        showNotification('Error: Form elements not found', 'error');
        return;
    }
    
    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const ca = caInput ? caInput.value.trim() : '';
    
    console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â Saving settings:', { 
        serverId,
        name, 
        description, 
        ca,
        nameLength: name.length,
        descLength: description.length
    });
    
    // Validate CA if provided (allow empty or valid length)
    if (ca && ca.length > 0) {
        if (ca.length < 40 || ca.length > 50) {
            showNotification('CA must be between 40 and 50 characters', 'error');
            return;
        }
    }
    
    if (!name) {
        showNotification('Channel name is required', 'error');
        return;
    }
    
    if (name.length < 2) {
        showNotification('Channel name must be at least 2 characters', 'error');
        return;
    }

    if (name.length > 75) {
        showNotification('Channel name must be at most 75 characters', 'error');
        return;
    }
    
    // Disable button while saving
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
    }
    
    try {
        // Prepare update object - only include ca if it has a value
        const updateData = { 
            name: name,
            description: description || null
        };
        
        // Only add CA if it's not empty
        if (ca && ca.length >= 40 && ca.length <= 50) {
            updateData.ca = ca;
        } else if (!ca || ca.length === 0) {
            updateData.ca = null;
        }
        
        console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã¢â‚¬Å“ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¤ Sending update to database:', updateData);
        
        const { data, error } = await supabase
            .from('servers')
            .update(updateData)
            .eq('id', serverId)
            .select();
        
        if (error) {
            console.error('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ Supabase error:', error);
            throw error;
        }
        
        console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ Database response:', data);
        console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ Channel settings saved successfully!');
        // Close modal
        document.querySelector('.channel-settings-modal-overlay')?.remove();

        // CRITICAL: Fetch fresh server data from database FIRST
        const { data: freshServerData, error: fetchError } = await supabase
            .from('servers')
            .select('*')
            .eq('id', serverId)
            .single();

        if (!fetchError && freshServerData) {
// Update currentServer with ALL the new values including description
currentServer = {
    ...currentServer,
    name: name,
    description: description || null,
    ca: ca || null,
    ...freshServerData
};

// Also update preloadedMembersData if it exists
if (window.preloadedMembersData && window.preloadedMembersData.serverId === serverId) {
    // Force refresh of preloaded data
    window.preloadedMembersData = null;
}

console.log('ÃƒÆ’Ã‚Â¢Ãƒâ€¦Ã¢â‚¬Å“ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ currentServer updated with FULL DATA:', currentServer);
console.log('ÃƒÆ’Ã‚Â¢Ãƒâ€¦Ã¢â‚¬Å“ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ Description value now:', currentServer.description);
console.log('ÃƒÆ’Ã‚Â¢Ãƒâ€¦Ã¢â‚¬Å“ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ CA value now:', currentServer.ca);
        }

        // Update local data - this updates the sidebar list
        await loadUserServers();

        // Find and update the server in userServers array
        if (window.userServers) {
            const serverIndex = window.userServers.findIndex(s => s.id === serverId);
            if (serverIndex !== -1 && freshServerData) {
                window.userServers[serverIndex] = {
                    ...window.userServers[serverIndex],
                    ...freshServerData
                };
                console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ Updated userServers array with CA');
            }
        }
        
        // Update chat header name
        const chatHeaderName = document.getElementById('chat-header-name');
        if (chatHeaderName) {
            chatHeaderName.textContent = name;
        }
        
        // Avatar removed - no avatar needed

        // Update the server item in the sidebar WITHOUT switching views
        const serverItem = document.querySelector(`[data-server-id="${serverId}"]`);
        if (serverItem) {
            const serverNameEl = serverItem.querySelector('.contact-name');
            if (serverNameEl) {
                serverNameEl.textContent = name;
            }
        }

        // Update members panel if it's open - UPDATE IN PLACE
        const membersPanel = document.querySelector('.members-panel');
        if (membersPanel && currentServer && currentServer.id === serverId) {
            console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â°ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚ÂÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¾ Updating members panel in place...');
            
            // Update server name in the panel
            const nameDivs = membersPanel.querySelectorAll('div[style*="font-size: 18px"][style*="font-weight: 600"]');
            nameDivs.forEach(el => {
                const text = el.textContent.trim();
                if (!text.includes('subscriber') && text !== 'Channel Info' && text !== 'Members' && text !== 'Removed Users') {
                    el.textContent = name;
                }
            });
            
            // Update description text
            const descriptionText = membersPanel.querySelector('#server-description-text');
            if (descriptionText) {
                descriptionText.textContent = description || 'No description';
            }
            
            // Update CA pill or add/remove it
            const descriptionSection = Array.from(membersPanel.querySelectorAll('div[style*="padding: 16px 20px"]')).find(div => 
                div.querySelector('#server-description-text')
            );
            
            if (ca && ca.length >= 40) {
                // Check if CA pill already exists
                let caPill = Array.from(membersPanel.querySelectorAll('div')).find(div => 
                    div.querySelector('span[title]')?.getAttribute('title') === window.originalSettingsValues?.ca
                );
                
                if (caPill) {
                    // Update existing CA
                    const caSpan = caPill.querySelector('span[title]');
                    if (caSpan) {
                        caSpan.textContent = ca;
                        caSpan.setAttribute('title', ca);
                    }
                    const caButton = caPill.querySelector('button');
                    if (caButton) {
                        caButton.setAttribute('onclick', `event.stopPropagation(); copyCA('${ca}')`);
                    }
                } else if (descriptionSection) {
                    // Add new CA pill above description
                    const newCaSection = document.createElement('div');
                    newCaSection.style.cssText = 'padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);';
                    newCaSection.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <div style="display: inline-flex; align-items: center; gap: 8px; background: #0a0a0a; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 20px; padding: 6px 12px; max-width: 100%;">
                                <span style="color: rgba(255, 255, 255, 0.7); font-size: 10px; font-family: 'Courier New', monospace; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%;" title="${ca}">${ca}</span>
                                <button onclick="event.stopPropagation(); copyCA('${ca}')" style="padding: 4px; background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.5); border: none; outline: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; justify-content: center; flex-shrink: 0;" onmouseover="this.style.background='rgba(255, 255, 255, 0.1)'; this.style.color='rgba(255, 255, 255, 0.8)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.05)'; this.style.color='rgba(255, 255, 255, 0.5)'">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                    </svg>
                                </button>
                            </div>
                        </div>
                    `;
                    descriptionSection.parentNode.insertBefore(newCaSection, descriptionSection);
                }
            } else {
                // Remove CA pill if CA was deleted
                const existingCaPill = Array.from(membersPanel.querySelectorAll('div[style*="padding: 16px 20px"]')).find(div => {
                    const span = div.querySelector('span[title]');
                    return span && span.style.fontFamily && span.style.fontFamily.includes('Courier');
                });
                if (existingCaPill) {
                    existingCaPill.remove();
                }
            }
            
            console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ Members panel updated in place');
        }

        console.log('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ Update complete! New values - Name:', name, 'Description:', description, 'CA:', ca);
        
    } catch (error) {
        console.error('ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ Error updating channel:', error);
        showNotification('Failed to update channel: ' + error.message, 'error');
        
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save';
        }
    }
}

function showInviteLinkModal(server) {
    const overlay = document.createElement('div');
    overlay.className = 'invite-modal-overlay';
    overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 60000; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.3s ease;`;
    
    const container = document.createElement('div');
    container.style.cssText = `width: 440px; max-width: 95vw; background: #0a0a0a; border-radius: 16px; padding: 0; border: 1px solid rgba(255, 255, 255, 0.12); box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6); animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);`;
    
    container.innerHTML = `
        <div style="padding: 24px 24px 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;">
                <h2 style="color: white; font-size: 20px; font-weight: 600; margin: 0;">Invite Link</h2>
                <div onclick="document.querySelector('.invite-modal-overlay').remove()" style="width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; color: rgba(255, 255, 255, 0.5);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='rgba(255, 255, 255, 0.5)'">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </div>
            </div>
            <p style="color: rgba(255, 255, 255, 0.5); font-size: 14px; margin: 0; line-height: 1.5;">Share this code to invite others to your channel</p>
        </div>
        
        <div style="padding: 24px;">
            <div style="background: #1a1a1a; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 10px; padding: 16px; margin-bottom: 16px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                    <div style="flex: 1;">
                        <div style="color: rgba(255, 255, 255, 0.5); font-size: 12px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 500;">Invite Code</div>
                        <div style="color: white; font-size: 24px; font-weight: 700; letter-spacing: 3px; font-family: 'Courier New', monospace;">${server.invite_code}</div>
                    </div>
                    <button onclick="copyInviteCodeWithIcon(this, '${server.invite_code}')" style="padding: 12px; background: var(--primary); color: white; border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; min-width: 48px; height: 48px;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                    </button>
                </div>
            </div>
            
            <button onclick="document.querySelector('.invite-modal-overlay').remove()" style="width: 100%; padding: 12px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">Close</button>
        </div>
    `;
    
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) overlay.remove();
    };
}

function copyInviteCodeWithIcon(button, code) {
    navigator.clipboard.writeText(code);
    
    const originalHTML = button.innerHTML;
    button.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
    `;
    button.style.background = '#22c55e';

    setTimeout(() => {
        button.innerHTML = originalHTML;
        button.style.background = 'var(--primary)';
    }, 2000);
}

function copyInviteCode(code) {
    navigator.clipboard.writeText(code);
}

// =====================================================
// CHANNEL MEMBERS MODAL
// =====================================================

async function showChannelMembersModal(server) {
    const overlay = document.createElement('div');
    overlay.className = 'members-modal-overlay';
    overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 60000; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.3s ease;`;
    
    const container = document.createElement('div');
    container.style.cssText = `width: 540px; max-width: 95vw; background: #0a0a0a; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.12); max-height: 85vh; display: flex; flex-direction: column; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6); animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);`;
    
    container.innerHTML = `
        <div style="padding: 24px 24px 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <h2 style="color: white; font-size: 20px; font-weight: 600; margin: 0 0 4px 0;">Channel Members</h2>
                    <p style="color: rgba(255, 255, 255, 0.5); font-size: 13px; margin: 0;" id="members-subtitle">Loading...</p>
                </div>
                <div onclick="document.querySelector('.members-modal-overlay').remove()" style="width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; color: rgba(255, 255, 255, 0.5);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='rgba(255, 255, 255, 0.5)'">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </div>
            </div>
        </div>
        <div id="members-list-content" style="padding: 16px; overflow-y: auto; flex: 1;">
            <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(255, 255, 255, 0.05); display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                </div>
            </div>
        </div>
        <div style="padding: 16px 20px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: #0a0a0a;">
            <button onclick="document.querySelector('.members-modal-overlay').remove()" style="width: 100%; padding: 12px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">Close</button>
        </div>
    `;
    
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) overlay.remove();
    };
    
    // Load members
    try {
        const { data: members, error } = await supabase
            .from('server_members')
            .select('*, profiles:user_id (id, username, profile_picture, status)')
            .eq('server_id', server.id);
        
        if (error) throw error;
        
        const membersContent = document.getElementById('members-list-content');
        if (!membersContent) return;
        
        if (!members || members.length === 0) {
            membersContent.innerHTML = '<div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 20px;">No members found</div>';
            return;
        }
        
        const roleColors = { owner: 'rgba(255, 255, 255, 0.5)', admin: '#ef4444', moderator: '#3b82f6', member: '#8e9297' };
        
        membersContent.innerHTML = '';
        members.forEach(member => {
            const profile = member.profiles;
            const isOwner = server.userRole === 'owner';
            const canManage = isOwner && member.role !== 'owner';
            
            const memberItem = document.createElement('div');
            memberItem.style.cssText = `
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px;
                border-radius: 8px;
                margin-bottom: 8px;
                background: #1a1a1a;
                border: 1px solid rgba(255, 255, 255, 0.05);
            `;
            
            const avatarHtml = profile?.profile_picture 
                ? `<div style="width: 48px; height: 48px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; flex-shrink: 0;"></div>`
                : `<div style="width: 48px; height: 48px; border-radius: 50%; background: #6B7280; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 18px; flex-shrink: 0;">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
            
            memberItem.innerHTML = `
                ${avatarHtml}
                <div style="flex: 1; min-width: 0;">
                    <div style="color: #ffffff; font-weight: 500; font-size: 15px; margin-bottom: 4px;">${profile?.username || 'Unknown User'}</div>
                    <div style="color: ${roleColors[member.role]}; font-size: 13px; text-transform: capitalize;">${member.role}</div>
                </div>
                ${canManage ? `<button onclick="removeMemberFromChannel('${member.user_id}', '${server.id}')" style="padding: 8px 16px; background: #ef4444; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500;">Remove</button>` : ''}
            `;
            
            membersContent.appendChild(memberItem);
        });
        
    } catch (error) {
        console.error('Error loading members:', error);
        const membersContent = document.getElementById('members-list-content');
        if (membersContent) {
            membersContent.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 20px;">Error loading members</div>';
        }
    }
}

async function removeMemberFromChannel(userId, serverId) {
    if (!confirm('Are you sure you want to remove this member?')) return;
    
    try {
        // Add to removed users
        await supabase
            .from('removed_users')
            .insert({
                server_id: serverId,
                user_id: userId,
                removed_by: window.currentUser.id
            });
        
        // Remove from server members
        const { error } = await supabase
            .from('server_members')
            .delete()
            .eq('server_id', serverId)
            .eq('user_id', userId);
        
        if (error) throw error;

        // Reload the members modal
        document.querySelectorAll('div[style*="fixed"]').forEach(el => {
            if (el.textContent.includes('Channel Members')) el.remove();
        });
        
        await showChannelMembersModal(currentServer);
        
    } catch (error) {
        console.error('Error removing member:', error);
        showNotification('Failed to remove member', 'error');
    }
}

// =====================================================
// REMOVED USERS MODAL
// =====================================================

async function showRemovedUsersModal(server) {
    const overlay = document.createElement('div');
    overlay.className = 'removed-users-modal-overlay';
    overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 60000; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.3s ease;`;
    
    const container = document.createElement('div');
    container.style.cssText = `width: 540px; max-width: 95vw; background: #0a0a0a; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.12); max-height: 85vh; display: flex; flex-direction: column; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6); animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);`;
    
    container.innerHTML = `
        <div style="padding: 24px 24px 20px 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <h2 style="color: white; font-size: 20px; font-weight: 600; margin: 0 0 4px 0;">Removed Users</h2>
                    <p style="color: rgba(255, 255, 255, 0.5); font-size: 13px; margin: 0;" id="removed-subtitle">Loading...</p>
                </div>
                <div onclick="document.querySelector('.removed-users-modal-overlay').remove()" style="width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s; color: rgba(255, 255, 255, 0.5);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='rgba(255, 255, 255, 0.5)'">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </div>
            </div>
        </div>
        <div id="removed-users-content" style="padding: 16px; overflow-y: auto; flex: 1;">
            <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(239, 68, 68, 0.1); display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="15" y1="9" x2="9" y2="15"></line>
                        <line x1="9" y1="9" x2="15" y2="15"></line>
                    </svg>
                </div>
                Loading removed users...
            </div>
        </div>
        <div style="padding: 16px 20px; border-top: 1px solid rgba(255, 255, 255, 0.08); background: #0a0a0a;">
            <button onclick="document.querySelector('.removed-users-modal-overlay').remove()" style="width: 100%; padding: 12px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">Close</button>
        </div>
    `;
    
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) overlay.remove();
    };
    
    // Load removed users
    try {
        const { data: removedUsers, error } = await supabase
            .from('removed_users')
            .select('*, profiles:user_id (id, username, profile_picture)')
            .eq('server_id', server.id);
        
        if (error) throw error;
        
        const removedContent = document.getElementById('removed-users-content');
        if (!removedContent) return;
        
        if (!removedUsers || removedUsers.length === 0) {
            removedContent.innerHTML = '<div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 20px;">No removed users</div>';
            return;
        }
        
        const removedSubtitle = document.getElementById('removed-subtitle');
        if (removedSubtitle) {
            removedSubtitle.textContent = `${removedUsers.length} ${removedUsers.length === 1 ? 'user' : 'users'} banned`;
        }
        
        removedContent.innerHTML = '';
        removedUsers.forEach(removed => {
            const profile = removed.profiles;
            
            const userItem = document.createElement('div');
            userItem.style.cssText = `
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 14px;
                border-radius: 10px;
                margin-bottom: 8px;
                background: #141414;
                border: 1px solid rgba(239, 68, 68, 0.15);
                transition: all 0.2s;
            `;
            userItem.onmouseover = function() {
                this.style.background = '#1a1a1a';
                this.style.borderColor = 'rgba(239, 68, 68, 0.25)';
            };
            userItem.onmouseout = function() {
                this.style.background = '#141414';
                this.style.borderColor = 'rgba(239, 68, 68, 0.15)';
            };
            
            const avatarHtml = profile?.profile_picture 
                ? `<div style="width: 52px; height: 52px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; flex-shrink: 0; border: 2px solid rgba(239, 68, 68, 0.3); opacity: 0.6;"></div>`
                : `<div style="width: 52px; height: 52px; border-radius: 50%; background: #6B7280; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 20px; flex-shrink: 0; border: 2px solid rgba(239, 68, 68, 0.3); opacity: 0.6;">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
            
            const removedDate = new Date(removed.removed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            
            userItem.innerHTML = `
                ${avatarHtml}
                <div style="flex: 1; min-width: 0;">
                    <div style="color: rgba(255, 255, 255, 0.7); font-weight: 600; font-size: 15px; margin-bottom: 4px;">${profile?.username || 'Unknown User'}</div>
                    <div style="color: rgba(255, 255, 255, 0.4); font-size: 12px;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline; vertical-align: middle; margin-right: 4px;">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                        Banned on ${removedDate}
                    </div>
                </div>
                <button onclick="unbanUser('${removed.user_id}', '${server.id}')" style="padding: 8px 16px; background: rgba(34, 197, 94, 0.1); color: #22c55e; border: 1px solid rgba(34, 197, 94, 0.3); border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(34, 197, 94, 0.2)'; this.style.borderColor='rgba(34, 197, 94, 0.5)'" onmouseout="this.style.background='rgba(34, 197, 94, 0.1)'; this.style.borderColor='rgba(34, 197, 94, 0.3)'">Unban</button>
            `;
            
            removedContent.appendChild(userItem);
        });
        
    } catch (error) {
        console.error('Error loading removed users:', error);
        const removedContent = document.getElementById('removed-users-content');
        if (removedContent) {
            removedContent.innerHTML = '<div style="text-align: center; color: #ef4444; padding: 20px;">Error loading removed users</div>';
        }
    }
}

async function unbanUser(userId, serverId) {
    if (!confirm('Are you sure you want to unban this user?')) return;
    
    try {
        const { error } = await supabase
            .from('removed_users')
            .delete()
            .eq('server_id', serverId)
            .eq('user_id', userId);
        
        if (error) throw error;

        // Reload the removed users modal
        document.querySelectorAll('div[style*="fixed"]').forEach(el => {
            if (el.textContent.includes('Removed Users')) el.remove();
        });
        
        await showRemovedUsersModal(currentServer);
        
    } catch (error) {
        console.error('Error unbanning user:', error);
        showNotification('Failed to unban user', 'error');
    }
}

// =====================================================
// CHANNEL ICON UPLOAD
// =====================================================

async function handleChannelIconUpload(event, serverId) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showNotification('Please select an image file', 'error');
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        showNotification('Image must be less than 5MB', 'error');
        return;
    }
    
    // Show image cropper modal
    showImageCropperModal(file, serverId);
}

function showImageCropperModal(file, serverId) {
    const overlay = document.createElement('div');
    overlay.className = 'image-cropper-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5) !important;
        backdrop-filter: blur(0px) !important;
        z-index: 80000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s ease;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        width: 600px;
        max-width: 95vw;
        background: #0a0a0a;
        border-radius: 20px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        padding: 24px;
    `;
    
    modal.innerHTML = `
        <h2 style="color: white; font-size: 20px; font-weight: 600; margin: 0 0 20px 0;">Resize Channel Icon</h2>
        
<div style="width: 100%; height: 400px; background: #000; border-radius: 12px; position: relative; overflow: hidden; margin-bottom: 20px;" id="crop-container">
            <img id="crop-image-preview" style="max-width: 100%; max-height: 100%; object-fit: contain; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);">
            <div id="crop-box" style="position: absolute; border: 3px solid var(--primary); cursor: move; box-shadow: 0 0 0 9999px rgba(0,0,0,0.5); border-radius: 12px;">
                <div class="resize-handle" data-position="nw" style="position: absolute; top: -8px; left: -8px; width: 16px; height: 16px; background: var(--primary); border-radius: 50%; cursor: nw-resize; border: 2px solid #0a0a0a;"></div>
                <div class="resize-handle" data-position="ne" style="position: absolute; top: -8px; right: -8px; width: 16px; height: 16px; background: var(--primary); border-radius: 50%; cursor: ne-resize; border: 2px solid #0a0a0a;"></div>
                <div class="resize-handle" data-position="sw" style="position: absolute; bottom: -8px; left: -8px; width: 16px; height: 16px; background: var(--primary); border-radius: 50%; cursor: sw-resize; border: 2px solid #0a0a0a;"></div>
                <div class="resize-handle" data-position="se" style="position: absolute; bottom: -8px; right: -8px; width: 16px; height: 16px; background: var(--primary); border-radius: 50%; cursor: se-resize; border: 2px solid #0a0a0a;"></div>
            </div>
        </div>
        
        <div style="display: flex; gap: 12px;">
            <button onclick="document.querySelector('.image-cropper-overlay').remove()" style="flex: 1; padding: 12px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 15px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">
                Cancel
            </button>
            <button id="upload-cropped-image" style="flex: 1; padding: 12px; background: var(--primary); color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 15px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.opacity='0.9'" onmouseout="this.style.opacity='1'">
                Upload
            </button>
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Load image
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = document.getElementById('crop-image-preview');
        const cropBox = document.getElementById('crop-box');
        
        img.onload = function() {
            const containerWidth = img.parentElement.offsetWidth;
            const containerHeight = img.parentElement.offsetHeight;
            
            // Set initial crop box (centered square)
            const size = Math.min(containerWidth, containerHeight) * 0.6;
            cropBox.style.width = size + 'px';
            cropBox.style.height = size + 'px';
            cropBox.style.left = (containerWidth - size) / 2 + 'px';
            cropBox.style.top = (containerHeight - size) / 2 + 'px';
            
// Make crop box draggable and resizable
            let isDragging = false;
            let isResizing = false;
            let resizePosition = '';
            let startX, startY, startLeft, startTop, startWidth, startHeight;
            
            // Dragging
            cropBox.addEventListener('mousedown', function(e) {
                if (e.target === cropBox) {
                    isDragging = true;
                    startX = e.clientX;
                    startY = e.clientY;
                    startLeft = cropBox.offsetLeft;
                    startTop = cropBox.offsetTop;
                    e.preventDefault();
                }
            });
            
            // Resizing handles
            const resizeHandles = document.querySelectorAll('.resize-handle');
            resizeHandles.forEach(handle => {
                handle.addEventListener('mousedown', function(e) {
                    isResizing = true;
                    resizePosition = this.dataset.position;
                    startX = e.clientX;
                    startY = e.clientY;
                    startLeft = cropBox.offsetLeft;
                    startTop = cropBox.offsetTop;
                    startWidth = cropBox.offsetWidth;
                    startHeight = cropBox.offsetHeight;
                    e.preventDefault();
                    e.stopPropagation();
                });
            });
            
            document.addEventListener('mousemove', function(e) {
                if (isDragging) {
                    const dx = e.clientX - startX;
                    const dy = e.clientY - startY;
                    cropBox.style.left = Math.max(0, Math.min(containerWidth - cropBox.offsetWidth, startLeft + dx)) + 'px';
                    cropBox.style.top = Math.max(0, Math.min(containerHeight - cropBox.offsetHeight, startTop + dy)) + 'px';
                }
                
                if (isResizing) {
                    const dx = e.clientX - startX;
                    const dy = e.clientY - startY;
                    
                    let newWidth = startWidth;
                    let newHeight = startHeight;
                    let newLeft = startLeft;
                    let newTop = startTop;
                    
                    if (resizePosition.includes('e')) {
                        newWidth = Math.max(50, startWidth + dx);
                    }
                    if (resizePosition.includes('w')) {
                        newWidth = Math.max(50, startWidth - dx);
                        newLeft = startLeft + dx;
                    }
                    if (resizePosition.includes('s')) {
                        newHeight = Math.max(50, startHeight + dy);
                    }
                    if (resizePosition.includes('n')) {
                        newHeight = Math.max(50, startHeight - dy);
                        newTop = startTop + dy;
                    }
                    
                    // Keep it square
                    const size = Math.min(newWidth, newHeight);
                    
                    // Boundary checks
                    if (newLeft < 0) newLeft = 0;
                    if (newTop < 0) newTop = 0;
                    if (newLeft + size > containerWidth) {
                        newLeft = containerWidth - size;
                    }
                    if (newTop + size > containerHeight) {
                        newTop = containerHeight - size;
                    }
                    
                    cropBox.style.width = size + 'px';
                    cropBox.style.height = size + 'px';
                    cropBox.style.left = newLeft + 'px';
                    cropBox.style.top = newTop + 'px';
                }
            });
            
            document.addEventListener('mouseup', function() {
                isDragging = false;
                isResizing = false;
                resizePosition = '';
            });
        };
        
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    
// Upload button
    document.getElementById('upload-cropped-image').onclick = async function() {
        this.disabled = true;
        this.textContent = 'Uploading...';
        
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${serverId}-${Date.now()}.${fileExt}`;
            
            // Show upload progress
            const uploadBtn = this;
            
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from('server-icons')
                .upload(fileName, file, {
                    cacheControl: '3600',
                    upsert: false
                });
            
            if (uploadError) throw uploadError;
            
            const { data: urlData } = supabase.storage
                .from('server-icons')
                .getPublicUrl(fileName);
            
            const iconUrl = urlData.publicUrl;
            // NO cache-busting - use clean URL
            
            uploadBtn.textContent = 'Updating...';
            
            const { error: updateError } = await supabase
                .from('servers')
                .update({ icon_url: iconUrl })
                .eq('id', serverId);
            
            if (updateError) throw updateError;
            
            // Close modals
            document.querySelector('.image-cropper-overlay')?.remove();
            document.querySelector('.channel-settings-modal-overlay')?.remove();
            
            // Update EVERYWHERE
            await loadUserServers();
            
            if (currentServer && currentServer.id === serverId) {
                currentServer.icon_url = iconUrl;
            }
            
// Preload image to ensure it's cached
            const preloadImg = new Image();
            preloadImg.onload = function() {
                // Update in servers list (sidebar) with smooth transition
                const serverItem = document.querySelector(`[data-server-id="${serverId}"]`);
                if (serverItem) {
                    const avatar = serverItem.querySelector('.server-avatar');
                    if (avatar) {
                        const existingImg = avatar.querySelector('img');
                        if (existingImg) {
                            existingImg.style.opacity = '0';
                            setTimeout(() => {
                                // SECURITY FIX: Use DOM methods instead of innerHTML
                                avatar.textContent = '';
                                const img = document.createElement('img');
                                img.src = iconUrl; // Safe - browser validates URL
                                img.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover; pointer-events: none; opacity: 0; transition: opacity 0.3s ease; display: block;';
                                img.onerror = function() { this.style.display = 'none'; };
                                avatar.appendChild(img);
                                setTimeout(() => {
                                    const newImg = avatar.querySelector('img');
                                    if (newImg) newImg.style.opacity = '1';
                                }, 10);
                            }, 300);
                        } else {
                            // SECURITY FIX: Use DOM methods instead of innerHTML
                            avatar.textContent = '';
                            const img = document.createElement('img');
                            img.src = iconUrl; // Safe - browser validates URL
                            img.style.cssText = 'width: 100%; height: 100%; border-radius: 50%; object-fit: cover; pointer-events: none; opacity: 0; transition: opacity 0.3s ease; display: block;';
                            img.onerror = function() { this.style.display = 'none'; };
                            avatar.appendChild(img);
                            setTimeout(() => {
                                const newImg = avatar.querySelector('img');
                                if (newImg) newImg.style.opacity = '1';
                            }, 10);
                        }
                    }
                }
                
                // Header avatar updates removed - no longer needed
                
                // Update members panel if open
                const membersPanel = document.querySelector('.members-panel');
                if (membersPanel) {
                    const panelAvatar = membersPanel.querySelector('div[style*="width: 64px"]');
                    if (panelAvatar) {
                        panelAvatar.style.transition = 'opacity 0.3s ease';
                        panelAvatar.style.opacity = '0';
                        setTimeout(() => {
                            panelAvatar.style.backgroundImage = `url('${iconUrl}')`;
                            panelAvatar.style.backgroundSize = 'cover';
                            panelAvatar.style.backgroundPosition = 'center';
                            panelAvatar.innerHTML = '';
                            panelAvatar.style.opacity = '1';
                        }, 300);
                    }
                }
            };
            preloadImg.src = iconUrl;
            
            // Update members panel if open
            const membersPanel = document.querySelector('.members-panel');
            if (membersPanel) {
                const panelAvatar = membersPanel.querySelector('div[style*="width: 64px"]');
                if (panelAvatar) {
                    panelAvatar.style.backgroundImage = `url('${iconUrl}')`;
                    panelAvatar.style.backgroundSize = 'cover';
                    panelAvatar.style.backgroundPosition = 'center';
                    panelAvatar.innerHTML = '';
                }
            }
            
            // Force refresh servers list
            showServersList();

        } catch (error) {
            console.error('Error uploading icon:', error);
            showNotification('Failed to upload: ' + (error.message || 'Unknown error'), 'error');
            this.disabled = false;
            this.textContent = 'Upload';
        }
    };
}

// =====================================================
// SHOW SERVER SETTINGS (ALSO USES NEW UI)
// =====================================================

function showServerSettings(server) {
    console.log('Opening server settings:', server.name);
    
    if (server.userRole !== 'owner' && server.userRole !== 'admin') {
        showNotification('Only admins can access server settings', 'error');
        return;
    }
    
    // Just redirect to channel settings since they're the same now
    showChannelSettings(server);
}async function showChannelMembersInline(server) {
    // Close any existing modals
    document.querySelectorAll('.members-standalone-modal').forEach(el => el.remove());
    
    // Create standalone modal overlay - LIGHTER BACKGROUND
    const overlay = document.createElement('div');
    overlay.className = 'members-standalone-modal';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5) !important;
        backdrop-filter: blur(0px) !important;
        z-index: 70000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s ease;
    `;
    
    // Create modal container - ROUNDED SQUARE SHAPE WITH MINIMAL SHADOW
    const modal = document.createElement('div');
    modal.style.cssText = `
        width: 520px;
        max-width: 95vw;
        max-height: 70vh;
        background: #0a0a0a;
        border-radius: 20px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        display: flex;
        flex-direction: column;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    `;
    
    modal.innerHTML = `
        <div style="padding: 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: space-between;">
            <div>
                <h2 style="color: white; font-size: 20px; font-weight: 600; margin: 0 0 6px 0;">Members</h2>
                <p style="color: rgba(255, 255, 255, 0.5); font-size: 14px; margin: 0;" id="members-modal-count">Loading...</p>
            </div>
            <div onclick="document.querySelector('.members-standalone-modal').remove()" style="width: 36px; height: 36px; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s; color: rgba(255, 255, 255, 0.5); background: rgba(255, 255, 255, 0.05);" onmouseover="this.style.background='rgba(255,255,255,0.1)'; this.style.color='white'" onmouseout="this.style.background='rgba(255,255,255,0.05)'; this.style.color='rgba(255, 255, 255, 0.5)'">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </div>
        </div>
        
        <div id="members-modal-list" style="flex: 1; overflow-y: auto; padding: 20px 24px;">
            <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(255, 255, 255, 0.05); display: flex; align-items: center; justify-content: center; margin: 0 auto 12px;">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                </div>
                <div style="font-size: 14px;">Loading members...</div>
            </div>
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Click outside to close
    overlay.onclick = function(e) {
        if (e.target === overlay) {
            overlay.remove();
        }
    };
    
    // Load members data
    try {
        const { data: members, error } = await supabase
            .from('server_members')
            .select('*, profiles:user_id (id, username, profile_picture)')
            .eq('server_id', server.id)
            .order('joined_at', { ascending: false });
        
        if (error) throw error;
        
        const countEl = document.getElementById('members-modal-count');
        if (countEl) {
            countEl.textContent = `${members.length} ${members.length === 1 ? 'member' : 'members'}`;
        }
        
        const listEl = document.getElementById('members-modal-list');
        if (!listEl) return;
        
        if (!members || members.length === 0) {
            listEl.innerHTML = `
                <div style="text-align: center; color: rgba(255, 255, 255, 0.5); padding: 40px 20px;">
                    <div style="font-size: 14px;">No members found</div>
                </div>
            `;
            return;
        }
        
        const roleColors = {
            owner: '#fbbf24',
            admin: '#ef4444',
            moderator: '#3b82f6',
            member: '#8e9297'
        };
        
        listEl.innerHTML = '';
        
        members.forEach(member => {
            const profile = member.profiles;
            const isOwner = server.userRole === 'owner';
            const canKick = isOwner && member.role !== 'owner' && member.user_id !== window.currentUser.id;
            const joinedDate = new Date(member.joined_at).toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric', 
                year: 'numeric' 
            });
            const isCurrentUser = member.user_id === window.currentUser.id;
            
            const memberCard = document.createElement('div');
            memberCard.style.cssText = `
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 14px;
                background: rgba(255, 255, 255, 0.02);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 12px;
                margin-bottom: 10px;
                transition: all 0.2s ease;
            `;
            memberCard.onmouseover = function() {
                this.style.background = 'rgba(255, 255, 255, 0.05)';
                this.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                this.style.transform = 'translateY(-1px)';
            };
            memberCard.onmouseout = function() {
                this.style.background = 'rgba(255, 255, 255, 0.02)';
                this.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                this.style.transform = 'translateY(0)';
            };
            
            const avatar = profile?.profile_picture
                ? `<div style="width: 48px; height: 48px; min-width: 48px; border-radius: 50%; background-image: url('${profile.profile_picture}'); background-size: cover; background-position: center; border: 2px solid rgba(255, 255, 255, 0.1);"></div>`
                : `<div style="width: 48px; height: 48px; min-width: 48px; border-radius: 50%; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 18px; border: 2px solid rgba(255, 255, 255, 0.1);">${profile?.username?.[0]?.toUpperCase() || 'U'}</div>`;
            
            memberCard.innerHTML = `
                ${avatar}
                <div style="flex: 1; min-width: 0;">
                    <div style="color: #ffffff; font-weight: 600; font-size: 15px; margin-bottom: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 8px;">
                        ${profile?.username || 'Unknown User'}
                        ${isCurrentUser ? '<span style="color: rgba(255, 255, 255, 0.4); font-size: 13px; font-weight: 400;">(You)</span>' : ''}
                    </div>
                </div>
                ${canKick ? `
                    <button onclick="event.stopPropagation(); kickMemberFromChannel('${member.user_id}', '${server.id}', '${profile?.username || 'this user'}')" style="padding: 8px 16px; background: rgba(239, 68, 68, 0.12); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600; transition: all 0.2s; outline: none; white-space: nowrap;" onmouseover="this.style.background='rgba(239, 68, 68, 0.2)'; this.style.borderColor='rgba(239, 68, 68, 0.5)'; this.style.transform='scale(1.05)'" onmouseout="this.style.background='rgba(239, 68, 68, 0.12)'; this.style.borderColor='rgba(239, 68, 68, 0.3)'; this.style.transform='scale(1)'">
                        Kick
                    </button>
                ` : ''}
            `;
            
            listEl.appendChild(memberCard);
        });
        
    } catch (error) {
        console.error('Error loading members:', error);
        const listEl = document.getElementById('members-modal-list');
        if (listEl) {
            listEl.innerHTML = `
                <div style="text-align: center; color: #ef4444; padding: 40px 20px;">
                    <div style="font-size: 14px; font-weight: 500;">Error loading members</div>
                </div>
            `;
        }
    }
}

async function kickMemberFromChannel(userId, serverId, username) {
    if (!confirm(`Are you sure you want to kick ${username}?`)) return;
    
    try {
        await supabase
            .from('removed_users')
            .insert({
                server_id: serverId,
                user_id: userId,
                removed_by: window.currentUser.id
            });
        
        const { error } = await supabase
            .from('server_members')
            .delete()
            .eq('server_id', serverId)
            .eq('user_id', userId);
        
        if (error) throw error;

        document.querySelector('.members-standalone-modal')?.remove();
        await showChannelMembersInline(currentServer);
        
    } catch (error) {
        console.error('Error kicking member:', error);
        showNotification('Failed to kick member', 'error');
    }
}

async function updateServerSettings(serverId) {
    const nameInput = document.getElementById('edit-server-name');
    const descInput = document.getElementById('edit-server-desc');
    
    const name = nameInput?.value.trim();
    const description = descInput?.value.trim();
    
    if (!name) {
        showNotification('Server name is required', 'error');
        return;
    }
    
    try {
        const { error } = await supabase
            .from('servers')
            .update({ name, description })
            .eq('id', serverId);
        
        if (error) throw error;

        document.querySelector('.settings-modal-overlay').remove();
        
        await loadUserServers();
        if (currentServer && currentServer.id === serverId) {
            currentServer.name = name;
            currentServer.description = description;
            const chatHeaderName = document.getElementById('chat-header-name');
            if (chatHeaderName) {
                chatHeaderName.textContent = name;
            }
        }
    } catch (error) {
        console.error('Error updating server:', error);
        showNotification('Failed to update server', 'error');
    }
}

// =====================================================
// SHOW SERVER CONTEXT MENU
// =====================================================

function showServerContextMenu(event, server) {
    event.stopPropagation();
    
    document.querySelectorAll('.server-context-menu').forEach(el => el.remove());
    
    const menu = document.createElement('div');
    menu.className = 'server-context-menu';
    menu.style.cssText = `
        position: fixed;
        background: #0a0a0a;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 10px;
        padding: 6px;
        z-index: 60000;
        min-width: 200px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.6);
        animation: fadeIn 0.15s ease;
    `;
    
    const isOwnerOrAdmin = server.userRole === 'owner' || server.userRole === 'admin';
    
    const menuItems = [
        { icon: 'fa-search', label: 'Search', action: () => {
            if (!currentChannel) {
                showNotification('Please select a channel first', 'error');
                return;
            }
            if (window.showChannelSearchPanel && typeof window.showChannelSearchPanel === 'function') {
                window.showChannelSearchPanel();
            } else {
                showNotification('Search system not loaded yet', 'error');
            }
        }, show: true },
        { icon: 'fa-thumbtack', label: 'Pinned Messages', action: async () => {
            if (!currentChannel) {
                showNotification('Please select a channel first', 'error');
                return;
            }
            if (window.showChannelPinsPanel && typeof window.showChannelPinsPanel === 'function') {
                window.showChannelPinsPanel();
            } else {
                showNotification('Pins system not loaded yet', 'error');
            }
        }, show: true },
        { divider: true, show: true },
        { icon: 'fa-cog', label: 'Server Settings', action: () => showServerSettings(server), show: isOwnerOrAdmin },
        { divider: true, show: isOwnerOrAdmin },
        { icon: 'fa-link', label: 'Copy Invite Link', action: () => {
    navigator.clipboard.writeText(server.invite_code);
}, show: true },
        { icon: 'fa-sign-out-alt', label: 'Leave Server', action: () => confirmLeaveServer(server), show: server.userRole !== 'owner', color: '#ef4444' },
        { icon: 'fa-trash', label: 'Delete Server', action: () => confirmDeleteServer(server), show: server.userRole === 'owner', color: '#ef4444' }
    ];
    
    menuItems.forEach(item => {
        if (!item.show) return;
        
        if (item.divider) {
            const divider = document.createElement('div');
            divider.style.cssText = `height: 1px; background: rgba(255, 255, 255, 0.08); margin: 6px 8px;`;
            menu.appendChild(divider);
            return;
        }
        
        const menuItem = document.createElement('div');
        menuItem.style.cssText = `
            padding: 10px 12px;
            color: ${item.color || '#ffffff'};
            cursor: pointer;
            transition: all 0.15s ease;
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 14px;
            border-radius: 6px;
            font-weight: 400;
        `;
        menuItem.innerHTML = `<i class="fas ${item.icon}" style="width: 16px; font-size: 14px; opacity: 0.9;"></i><span>${item.label}</span>`;
        menuItem.onmouseover = function() { 
            this.style.background = 'rgba(255, 255, 255, 0.06)'; 
        };
        menuItem.onmouseout = function() { 
            this.style.background = 'transparent'; 
        };
        menuItem.onclick = () => {
            item.action();
            menu.remove();
        };
        menu.appendChild(menuItem);
    });
    
    const rect = event.currentTarget.getBoundingClientRect();
    menu.style.top = (rect.bottom + 8) + 'px';
    menu.style.right = (window.innerWidth - rect.right) + 'px';
    
    document.body.appendChild(menu);
    
    setTimeout(() => {
        document.addEventListener('click', function closeMenu() {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        });
    }, 100);
}

function showInviteLink(server) {
    showInviteLinkModal(server);
}

function confirmLeaveServer(server) {
    if (confirm(`Are you sure you want to leave ${server.name}?`)) {
        leaveServer(server.id);
    }
}

async function leaveServer(serverId) {
    try {
        const { error } = await supabase
            .from('server_members')
            .delete()
            .eq('server_id', serverId)
            .eq('user_id', window.currentUser.id);
        
        if (error) throw error;

        await loadUserServers();
        showServersList();
        window.forceResetServerState();
    } catch (error) {
        console.error('Error leaving server:', error);
        showNotification('Failed to leave server', 'error');
    }
}

function confirmDeleteServer(server) {
    // Remove any existing modals
    document.querySelectorAll('.delete-server-modal-overlay').forEach(el => el.remove());
    
    const overlay = document.createElement('div');
    overlay.className = 'delete-server-modal-overlay';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5) !important;
        backdrop-filter: blur(0px) !important;
        z-index: 70000;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s ease;
    `;
    
    const modal = document.createElement('div');
    modal.style.cssText = `
        width: 440px;
        max-width: 95vw;
        background: #0a0a0a;
        border-radius: 20px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        padding: 24px;
    `;
    
    modal.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <div style="width: 56px; height: 56px; border-radius: 50%; background: rgba(239, 68, 68, 0.15); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px;">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"></path>
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                    <line x1="10" y1="11" x2="10" y2="17"></line>
                    <line x1="14" y1="11" x2="14" y2="17"></line>
                </svg>
            </div>
            <h2 style="color: white; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">Delete Channel</h2>
            <p style="color: rgba(255, 255, 255, 0.7); font-size: 15px; line-height: 1.5; margin: 0 0 8px 0;">Are you sure you want to delete <strong style="color: white;">${escapeHtml(server.name)}</strong>?</p>
            <p style="color: rgba(239, 68, 68, 0.9); font-size: 14px; font-weight: 500; margin: 0;">This action cannot be undone!</p>
        </div>
        
        <div style="display: flex; gap: 12px; margin-top: 24px;">
            <button onclick="document.querySelector('.delete-server-modal-overlay').remove()" style="flex: 1; padding: 12px; background: rgba(255, 255, 255, 0.08); color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 15px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='rgba(255, 255, 255, 0.12)'" onmouseout="this.style.background='rgba(255, 255, 255, 0.08)'">
                Cancel
            </button>
            <button onclick="deleteServer('${server.id}'); document.querySelector('.delete-server-modal-overlay').remove();" style="flex: 1; padding: 12px; background: #ef4444; color: white; border: none; border-radius: 10px; cursor: pointer; font-size: 15px; font-weight: 500; transition: all 0.2s;" onmouseover="this.style.background='#dc2626'" onmouseout="this.style.background='#ef4444'">
                Delete
            </button>
        </div>
    `;
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) {
            overlay.remove();
        }
    };
}

async function deleteServer(serverId) {
    try {
        const { error } = await supabase
            .from('servers')
            .delete()
            .eq('id', serverId);

        if (error) throw error;

        // CRITICAL: Reload servers and refresh the unified All tab view
        await loadUserServers();

        // Use switchToAllTab to properly show contacts + remaining servers
        if (typeof window.switchToAllTab === 'function') {
            await window.switchToAllTab();
        } else {
            showServersList(); // Fallback
        }

        window.forceResetServerState();
    } catch (error) {
        console.error('Error deleting server:', error);
        showNotification('Failed to delete server', 'error');
    }
}

// =====================================================
// SELECT AND LOAD CHANNEL
// =====================================================

// =====================================================
// CLEANUP CONTACT VIEW - FOR SWITCHING TO CHANNEL
// =====================================================

function cleanupContactView() {
    console.log('🧹 Cleaning up contact view (switching to channel)...');
    
    // Clear contact state
    window.currentActiveContact = null;
    
    // Remove active highlighting from ALL contacts
    document.querySelectorAll('.conversation-item').forEach(item => {
        if (!item.classList.contains('server-item') && 
            !item.dataset.isServer && 
            !item.dataset.serverId) {
            item.classList.remove('active');
            item.style.background = '';
        }
    });
    
    console.log('✅ Contact view cleaned');
}

async function selectChannel(channel) {
    console.log('⚡ FAST CHANNEL SELECT:', channel.name, 'ID:', channel.id);

    // PERFORMANCE: Skip if already on this channel AND everything is properly displayed
    if (window.currentChannelId === channel.id) {
        // Double-check that the chatbox is actually visible and URL is set
        const messagesContainer = document.getElementById('messages-container');
        const inputContainer = document.getElementById('input-container');
        const hasProperURL = window.location.hash && window.location.hash.includes('/channel/');
        const isFullyDisplayed = messagesContainer &&
                                  messagesContainer.style.display !== 'none' &&
                                  inputContainer &&
                                  inputContainer.style.display !== 'none' &&
                                  hasProperURL;

        if (isFullyDisplayed) {
            console.log('⚠️ Already on this channel and fully displayed, skipping');
            return;
        } else {
            console.log('⚠️ Already on this channel but NOT fully displayed, re-initializing...');
            // Continue with full channel selection to ensure everything shows properly
        }
    }

    // PERFORMANCE: Batch all state updates
    const startTime = performance.now();

    // CRITICAL: Fast verification
    if (currentServer && channel.server_id && channel.server_id !== currentServer.id) {
        console.error('❌ Channel server mismatch!');
        return;
    }

    // PERFORMANCE: Set all flags at once
    window.channelLoading = true;
    window.channelReady = false;
    window._loadingChannel = true;

    // Ensure channel has server_id from currentServer
    if (!channel.server_id && currentServer) {
        console.log('⚠️ Channel missing server_id, adding from currentServer:', currentServer.id);
        channel.server_id = currentServer.id;
    }

    // CRITICAL: Clear previous channel completely
    console.log('🧹 Clearing previous channel state...');
    currentChannel = null;
    window.currentChannel = null;
    window.currentChannelId = null;
    window.activeChannelId = null;

    // NOW set the new channel
    currentChannel = channel;
    window.currentChannelId = channel.id;
    window.activeChannelId = channel.id;
    window.currentChannel = channel;

    console.log('✅ Channel selected with server_id:', channel.server_id);
    console.log('✅ Global currentChannelId set to:', window.currentChannelId);
    
    // Check current state and clean up if needed
    const currentState = window.currentViewState || { type: null };
    console.log("📊 Current state before channel selection:", currentState);
    
    if (currentState.type === "contact") {
        console.log("🧹 Coming FROM contact - cleaning up");
        cleanupContactView();
    }
    
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        messagesContainer.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important; flex-direction: column !important; flex: 1 !important;';
        messagesContainer.classList.add('active');
        console.log('✅ Messages container shown');
    } else {
        console.error('❌ Messages container not found!');
    }
    
    const chatHeader = document.getElementById('chat-header');
    if (chatHeader) {
        chatHeader.style.display = 'flex';
        chatHeader.style.visibility = 'visible';
        chatHeader.style.opacity = '1';
    }
    
    const chatHeaderName = document.getElementById('chat-header-name');
    if (chatHeaderName && currentServer) {
        chatHeaderName.textContent = currentServer.name;
    }

    // Update chat header avatar for current server
    const chatHeaderAvatar = document.getElementById('chat-header-avatar');
    if (chatHeaderAvatar && currentServer) {
        // Use the SAME color generation as sidebar for consistency
        const serverColor = generateConsistentColor(currentServer.id);
        const serverInitials = currentServer.name.substring(0, 2).toUpperCase();

        // Apply channel/server avatar style
        chatHeaderAvatar.innerHTML = '';
        chatHeaderAvatar.textContent = serverInitials;
        chatHeaderAvatar.style.cssText = `
            width: 40px !important;
            height: 40px !important;
            border-radius: 50% !important;
            background: ${serverColor} !important;
            color: white !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-weight: 600 !important;
            font-size: 16px !important;
            flex-shrink: 0 !important;
            cursor: pointer !important;
            margin-right: 12px !important;
        `;
        console.log('✅ Chat header avatar updated in selectChannel for server:', currentServer.name, 'Color:', serverColor);
    }

    // CRITICAL: Update chat header to remove contact header class and onclick
    if (chatHeader) {
        chatHeader.classList.remove('contact-header');
        chatHeader.classList.add('server-header');
        // The chatHeader.onclick is set in applyServerData, so we don't override it here
        console.log('✅ [selectChannel] Chat header class updated to server-header');
    }
    
// CRITICAL: Ensure messages-area exists and is visible FIRST
    let messagesArea = document.getElementById('messages-area');

    if (!messagesArea) {
        console.log('⚠️ messages-area not found, creating it...');
        // Create messages-area if it doesn't exist
        const messagesContainer = document.getElementById('messages-container');
        if (messagesContainer) {
            messagesArea = document.createElement('div');
            messagesArea.id = 'messages-area';
            messagesArea.className = 'messages-area';
            messagesContainer.appendChild(messagesArea);
            console.log('✅ Created messages-area');
        } else {
            console.error('❌ messages-container not found!');
        }
    }

    if (messagesArea) {
        // DON'T clear innerHTML here - let loadChannelMessages handle it
        // DON'T use cssText - it WIPES all other styles including scroll optimizations!
        // Just set the specific properties we need
        messagesArea.style.display = 'flex';
        messagesArea.style.flexDirection = 'column';
        messagesArea.style.flex = '1';
        messagesArea.style.overflowY = 'auto';
        messagesArea.style.padding = '12px';
        messagesArea.style.overflowAnchor = 'none'; // Prevent browser scroll anchoring
        messagesArea.style.visibility = 'visible'; // FIXED: Keep visible during load
        messagesArea.style.opacity = '1'; // FIXED: Keep visible during load

        // REMOVED: Don't reset scroll to top - let messages load naturally to bottom
        console.log('✅ messages-area styled and visible for loading');
    }

    // CRITICAL FIX: Show input container IMMEDIATELY (don't wait for messages)
    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        // Use display and opacity only, avoid visibility to preserve child elements
        inputContainer.style.cssText = `display: block !important; visibility: visible !important; opacity: 1 !important;`;
        inputContainer.classList.add('active');
        inputContainer.classList.add('channel-active'); // Add marker for channel state

        const input = document.getElementById('message-input');
        if (input) {
            // Enable input immediately (Telegram-style)
            input.disabled = false;
            input.placeholder = `Type a message`;
            setTimeout(() => input.focus(), 100);
        }

        // Ensure all child elements remain visible
        const attachBtn = document.getElementById('attach-file-btn');
        if (attachBtn) {
            attachBtn.style.display = '';
            attachBtn.style.visibility = 'visible';
            attachBtn.style.opacity = '1';
        }
    }

    const emptyState = document.getElementById('empty-chat-state');
    if (emptyState) emptyState.style.display = 'none';

    // Mark as ready IMMEDIATELY so messages can be sent
    window.channelLoading = false;
    window.channelReady = true;
    window._loadingChannel = false;
    console.log('✅ Channel marked as ready (Telegram-style)');

// Load messages progressively (doesn't block)
    loadChannelMessages(channel.id).then(async () => {
        console.log('✅ Channel messages loaded');

        // Flag already cleared in loadChannelMessages after scroll completes

        // Check if there are unread messages for this channel
        let hasUnreadMessages = false;
        try {
            const { count: unreadCount } = await supabase
                .from('channel_messages')
                .select('*', { count: 'exact', head: true })
                .eq('channel_id', channel.id)
                .neq('sender_id', window.currentUser?.id)
                .eq('is_read', false);

            hasUnreadMessages = unreadCount && unreadCount > 0;
            console.log(`📬 Channel has ${unreadCount || 0} unread messages`);
        } catch (error) {
            console.error('Error checking unread messages:', error);
        }

        // TELEGRAM-STYLE SCROLLING:
        // Scroll position will be restored AFTER messages are loaded
        // See loadChannelMessages() line ~4187 for actual restoration
        // This ensures messages exist before trying to scroll

        // AGGRESSIVE AUTO-SCROLL - Ensure we're at the latest message (both containers)
        const messagesContainer = document.getElementById('messages-container');
        const messagesArea = document.getElementById('messages-area');

        console.log('Auto-scrolling to latest message in channel');

        // Immediate scroll
        if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
        if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;

        // Scroll after 1 frame
        requestAnimationFrame(() => {
            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
        });

        // Scroll after 2 frames
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
            });
        });

        // Scroll after 50ms
        setTimeout(() => {
            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
        }, 50);

        // Final scroll after 100ms
        setTimeout(() => {
            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
            console.log('✅ Channel autoscroll to latest message complete');
        }, 100);

        // Reset scroll-to-bottom system for new channel
        if (typeof ScrollToBottomSystem !== 'undefined') {
            ScrollToBottomSystem.reset();
        }

        // REMOVED: messages-area visibility changes - now stays visible during load
        console.log('✅ Messages loaded and displayed!');

        // Ensure input container icons remain visible after messages load
        const attachBtn = document.getElementById('attach-file-btn');
        if (attachBtn) {
            attachBtn.style.display = '';
            attachBtn.style.visibility = 'visible';
            attachBtn.style.opacity = '1';
        }

        // BUGFIX: Hide badge IMMEDIATELY when channel opens
        if (currentServer && window.ChannelNotificationSystem) {
            console.log('🔔 [IMMEDIATE] Hiding badge for server:', currentServer.id);
            await window.ChannelNotificationSystem.hideBadge(currentServer.id);
        }

        // CRITICAL: Mark messages as read and WAIT for it to complete
        // This ensures the database is updated before any badge refresh
        if (typeof markChannelMessagesAsRead === 'function') {
            try {
                const markedCount = await markChannelMessagesAsRead(channel.id);
                console.log(`✅ Marked ${markedCount} messages as read in database`);
            } catch (error) {
                console.error('❌ Error marking messages as read:', error);
            }
        }
    });

    // UPDATE STATE - We are now in a channel
    window.currentViewState = {
        type: "channel",
        contactName: null,
        serverId: currentServer ? currentServer.id : null,
        channelId: channel.id
    };

    // BUGFIX: Set global currentChannelId for badge skip logic
    window.currentChannelId = channel.id;

    console.log("✅ Channel selected - state updated");
    console.log("📊 New state:", window.currentViewState);

    // UPDATE URL - Save channel in URL for page refresh persistence
    // Format: #/channel/12345678901234567890 (20-digit channel ID only)
    if (typeof window.updateNavigationURL === 'function') {
        window.updateNavigationURL('channel', {
            channelId: channel.id
        });
    }

    setupChannelRealtime(channel.id);

    // BUGFIX: Removed duplicate markChannelMessagesAsRead and hideBadge calls
    // These are now handled above without delay

    // If channel info panel is open, CLOSE it (don't update)
    console.log('🔍 [selectChannel] CHECK: window.channelInfoOpen =', window.channelInfoOpen);
    console.log('🔍 [selectChannel] CHECK: window.membersPanelOpen =', window.membersPanelOpen);
    console.log('🔍 [selectChannel] CHECK: currentServer =', currentServer?.name);
    if (window.channelInfoOpen) {
        console.log('❌ [selectChannel] CLOSING channel info panel (switching channels)');
        const backdrop = document.querySelector('.quick-channel-info-backdrop');
        if (backdrop) {
            backdrop.remove();
        }
        window.channelInfoOpen = false;
        window.channelInfoServer = null;
    }
    if (window.membersPanelOpen) {
        console.log('❌ [selectChannel] CLOSING members panel (switching channels)');
        const panel = document.querySelector('.members-panel');
        if (panel) {
            panel.remove();
        }
        const mainContent = document.querySelector('.main-content, .chat-container, #app');
        if (mainContent) {
            mainContent.style.marginRight = '0';
        }
        window.membersPanelOpen = false;
        window.membersPanelServer = null;
    }
}

// =====================================================
// LOAD CHANNEL MESSAGES
// =====================================================

async function loadChannelMessages(channelId) {
    try {
        console.log('📥 ========================================');
        console.log('📥 LOADING MESSAGES FOR CHANNEL:', channelId);
        console.log('📥 Current server:', currentServer?.name, 'ID:', currentServer?.id);
        console.log('📥 Current channel:', currentChannel?.name, 'ID:', currentChannel?.id);
        console.log('📥 ========================================');

        // CRITICAL: Verify we're loading messages for the current channel
        if (window.currentChannelId && channelId !== window.currentChannelId) {
            console.error('❌ CRITICAL: Trying to load messages for wrong channel!');
            console.error('❌ Requested channel ID:', channelId);
            console.error('❌ Current channel ID:', window.currentChannelId);
            console.error('❌ Aborting to prevent data contamination!');
            return;
        }

        const { data: messages, error } = await supabase
            .from('channel_messages')
            .select(`
                id,
                content,
                sender_id,
                channel_id,
                created_at,
                is_read,
                is_edited,
                is_system_message,
                system_message_type,
                attachments,
                profiles:sender_id (id, username, profile_picture)
            `)
            .eq('channel_id', channelId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('❌ Supabase error loading messages:', error);
            throw error;
        }

        console.log(`✅ Loaded ${messages?.length || 0} messages from Supabase for channel ${channelId}`);
        if (messages && messages.length > 0) {
            console.log('📨 First message:', messages[0].content);
            console.log('📨 Last message:', messages[messages.length - 1].content);
            console.log('📨 All messages belong to channel:', messages[0].channel_id);
        } else {
            console.log('📭 No messages found in Supabase for this channel');
        }

        const messagesArea = document.getElementById('messages-area');
        if (!messagesArea) {
            console.error('❌ messages-area element not found!');
            return;
        }

        console.log('✅ messages-area found, preparing to load messages...');

        window.isRestoringScrollPosition = true;
        console.log('🔒 Locked scroll saving - loading messages...');

        messagesArea.innerHTML = '';
        console.log('📍 Messages area cleared');

        if (messages && messages.length > 0) {
            console.log(`📨 Loading ${messages.length} messages with date separators and timestamps`);

            const emptyConversationState = document.getElementById('empty-conversation-state');
            if (emptyConversationState) {
                emptyConversationState.style.display = 'none';
            }

            const noMessagesPlaceholder = document.getElementById('no-messages-placeholder');
            if (noMessagesPlaceholder) {
                noMessagesPlaceholder.remove();
            }

            let lastDate = null;
            const batchSize = 100;
            let currentBatch = 0;

            function renderBatch() {
                const start = currentBatch * batchSize;
                const end = Math.min(start + batchSize, messages.length);

                for (let i = start; i < end; i++) {
                    try {
                        const msg = messages[i];
                        const messageDate = new Date(msg.created_at).toDateString();

                        if (lastDate !== messageDate) {
                            addChannelDateSeparator(new Date(msg.created_at));
                            lastDate = messageDate;
                        }

                        displayChannelMessage(msg);
                    } catch (msgError) {
                        console.error(`❌ Error rendering message ${i}:`, msgError);
                        console.error('❌ Message data:', messages[i]);
                    }
                }

                currentBatch++;

                if (end < messages.length) {
                    requestAnimationFrame(renderBatch);
                } else {
                    console.log('✅ All messages rendered');

                    // Recalculate message grouping after all messages are loaded
                    if (window.recalculateChannelMessageGrouping) {
                        window.recalculateChannelMessageGrouping();
                    }

                    // FIXED: Use proper scroll function with correct timing
                    const messagesArea = document.getElementById('messages-area');
                    if (messagesArea) {
                        // Ensure proper styles (already set in selectChannel, but double-check)
                        messagesArea.style.display = 'flex';
                        messagesArea.style.flexDirection = 'column';
                        messagesArea.style.flex = '1';
                        messagesArea.style.overflowY = 'auto';
                        messagesArea.style.padding = '12px';
                        messagesArea.style.overflowAnchor = 'none'; // Prevent scroll anchoring

                        // CRITICAL: Ensure messages are visible after loading
                        messagesArea.style.visibility = 'visible';
                        messagesArea.style.opacity = '1';

                        // AGGRESSIVE AUTOSCROLL - FORCE SCROLL TO BOTTOM (matching contact system)
                        const messagesContainer = document.getElementById('messages-container');
                        console.log('Auto-scrolling channel to bottom');

                        // Immediate scroll with extra padding
                        if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                        if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;

                        // Scroll after 1 frame
                        requestAnimationFrame(() => {
                            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
                        });

                        // Scroll after 2 frames
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                                if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
                            });
                        });

                        // Scroll after 50ms
                        setTimeout(() => {
                            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
                        }, 50);

                        // Final scroll after 100ms
                        setTimeout(() => {
                            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
                            console.log('✅ Channel autoscroll complete');
                            window.isRestoringScrollPosition = false;
                        }, 100);
                    }
                }
            }

            renderBatch();
        } else {
            console.log('📭 No messages in this channel, showing placeholder');

            const placeholder = document.createElement('div');
            placeholder.id = 'no-messages-placeholder';
            placeholder.style.cssText = `
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                height: 100%;
                color: #888;
                font-size: 15px;
                text-align: center;
                padding: 40px 20px;
            `;

            placeholder.innerHTML = `
                <div style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;">💬</div>
                <div style="font-weight: 500; font-size: 16px; margin-bottom: 8px;">No messages yet</div>
                <div style="font-size: 13px; color: #666;">Be the first to send a message in this channel!</div>
            `;

            messagesArea.appendChild(placeholder);
            messagesArea.style.display = 'flex';
            messagesArea.style.flexDirection = 'column';
            messagesArea.style.flex = '1';
            messagesArea.style.overflowY = 'auto';
            messagesArea.style.padding = '12px';
            messagesArea.style.overflowAnchor = 'none';

            // CRITICAL: Ensure placeholder is visible
            messagesArea.style.visibility = 'visible';
            messagesArea.style.opacity = '1';

            const emptyConversationState = document.getElementById('empty-conversation-state');
            if (emptyConversationState) {
                emptyConversationState.style.display = 'none';

                const emptyTitle = document.getElementById('empty-conversation-title');
                const emptySubtitle = emptyConversationState.querySelector('.empty-conversation-subtitle');

                if (emptyTitle) {
                    emptyTitle.textContent = '';
                }
                if (emptySubtitle) {
                    emptySubtitle.textContent = '';
                }
            }


            window.isRestoringScrollPosition = false;
        }

        // CRITICAL: Extra final autoscroll attempts after everything loads!
        setTimeout(() => {
            const area = document.getElementById('messages-area');
            if (area) {
                area.scrollTop = area.scrollHeight;
                console.log('📍 Channel loaded - final autoscroll 1');
            }
        }, 250);

        setTimeout(() => {
            const area = document.getElementById('messages-area');
            if (area) {
                area.scrollTop = area.scrollHeight;
                console.log('📍 Channel loaded - final autoscroll 2');
            }
        }, 400);

        setTimeout(() => {
            const area = document.getElementById('messages-area');
            if (area) {
                area.scrollTop = area.scrollHeight;
                console.log('📍 Channel loaded - final autoscroll 3 - ABSOLUTE FINAL');
            }
        }, 500);

    } catch (error) {
        console.error('❌ ERROR loading messages:', error);
        console.error('❌ Error details:', error.message);
        console.error('❌ Error stack:', error.stack);

        const messagesArea = document.getElementById('messages-area');
        if (messagesArea) {
            messagesArea.innerHTML = `
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: #888; font-size: 15px; text-align: center; padding: 40px 20px;">
                    <div style="font-size: 48px; margin-bottom: 16px; opacity: 0.5;">⚠️</div>
                    <div style="font-weight: 500; font-size: 16px; margin-bottom: 8px;">Error loading messages</div>
                    <div style="font-size: 13px; color: #666;">${error.message || 'Unknown error'}</div>
                </div>
            `;

            // CRITICAL: Ensure error message is visible
            messagesArea.style.visibility = 'visible';
            messagesArea.style.opacity = '1';
        }

        window.isRestoringScrollPosition = false;
    }
}

function addChannelDateSeparator(messageDate) {
    if (typeof window.addDateSeparator === 'function') {
        window.addDateSeparator(messageDate);
    } else {
        const messagesArea = document.getElementById('messages-area');
        if (!messagesArea) return;

        const separator = document.createElement('div');
        separator.className = 'date-separator';

        // Parse the UTC timestamp and convert to local date
        const msgDate = new Date(messageDate);

        // Get the local date components (this accounts for timezone automatically)
        const month = msgDate.toLocaleDateString('en-US', { month: 'long' });
        const day = msgDate.getDate(); // Use getDate() instead of toLocaleDateString for day

        const dateText = `${month} ${day}`;

        separator.innerHTML = `
            <div style="background: transparent; color: rgba(255, 255, 255, 0.5); padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: 500; border: 1px solid rgba(255, 255, 255, 0.3); display: inline-block;">${dateText}</div>
        `;
        separator.style.cssText = 'display: flex; align-items: center; justify-content: center; margin: 20px 0;';

        messagesArea.appendChild(separator);
    }
}

window.addChannelDateSeparator = addChannelDateSeparator;

// Message grouping is now handled by message_grouping_system.js

// =====================================================
// DISPLAY CHANNEL MESSAGE
// =====================================================

// Utility function to recalculate message grouping for channel messages
function recalculateChannelMessageGrouping() {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) return;

    const allMessages = messagesArea.querySelectorAll('.message');
    allMessages.forEach((message, index) => {
        // Remove existing grouping class
        message.classList.remove('grouped');

        // Skip first message - it can't be grouped
        if (index === 0) {
            ensureChannelMessageHeader(message);
            return;
        }

        const prevMessage = allMessages[index - 1];
        const currentSenderId = message.dataset.senderId;
        const prevSenderId = prevMessage.dataset.senderId;
        const currentTimestamp = new Date(message.dataset.createdAt);
        const prevTimestamp = new Date(prevMessage.dataset.createdAt);
        const timeDiffMinutes = (currentTimestamp - prevTimestamp) / (1000 * 60);

        // Check for date separator or system message between messages
        let hasSeparator = false;
        let element = message.previousElementSibling;
        while (element && element !== prevMessage) {
            if (element.classList.contains('date-separator') ||
                element.dataset.systemMessage === 'true') {
                hasSeparator = true;
                break;
            }
            element = element.previousElementSibling;
        }

        // Group if same sender, within 5 minutes, and no separator
        if (currentSenderId === prevSenderId && timeDiffMinutes <= 5 && !hasSeparator) {
            message.classList.add('grouped');
            // Grouped messages don't have avatar elements at all
        } else {
            ensureChannelMessageHeader(message);
            // Non-grouped messages already have their avatars set up
        }
    });
}

// Helper function to ensure non-grouped channel messages have headers
function ensureChannelMessageHeader(message) {
    const messageContent = message.querySelector('.message-content');
    if (!messageContent) return;

    // Check if header already exists
    const existingHeader = messageContent.querySelector('.message-header');
    if (existingHeader) return;

    // Get message data
    const username = message.dataset.username || 'Unknown';
    const timestamp = new Date(message.dataset.createdAt);
    const isSent = message.classList.contains('sent');

    const displayName = isSent ?
        (window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You') :
        username;

    const messageTime = timestamp.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });

    // Escape HTML
    const escapedName = displayName.replace(/[&<>"']/g, (m) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[m]);

    // Create and insert header
    const headerDiv = document.createElement('div');
    headerDiv.className = 'message-header';
    headerDiv.innerHTML = `
        <span class="message-username">${escapedName}</span>
        <span class="message-header-time">${messageTime}</span>
    `;

    // Insert header as first child of message content
    messageContent.insertBefore(headerDiv, messageContent.firstChild);
}

// Make it globally available
window.recalculateChannelMessageGrouping = recalculateChannelMessageGrouping;

function displayChannelMessage(message) {
    let messagesArea = document.getElementById('messages-area');

    if (!messagesArea) {
        messagesArea = document.querySelector('.messages-area');
        if (!messagesArea) {
            const messagesContainer = document.getElementById('messages-container');
            if (messagesContainer) {
                messagesArea = document.createElement('div');
                messagesArea.id = 'messages-area';
                messagesArea.className = 'messages-area';
                messagesArea.style.cssText = 'display: flex; flex-direction: column; flex: 1; overflow-y: auto; padding: 12px; overflow-anchor: none;';
                messagesContainer.appendChild(messagesArea);
            } else {
                return;
            }
        }
    }

    // CRITICAL: Prevent duplicate messages - check if already in DOM (EXACT SAME AS CONTACTS)
    if (message.id) {
        const existingMessage = document.querySelector(`[data-message-id="${message.id}"]`);
        if (existingMessage) {
            return;
        }
    }

    // Remove "No messages yet" placeholder when adding first message
    const noMessagesPlaceholder = document.getElementById('no-messages-placeholder');
    if (noMessagesPlaceholder) {
        noMessagesPlaceholder.remove();
        console.log('📤 Removed "No messages yet" placeholder - first message!');
    }

    // Hide empty state when displaying messages
    const emptyConversationState = document.getElementById('empty-conversation-state');
    if (emptyConversationState) {
        emptyConversationState.style.display = 'none';
    }
    const emptyChatState = document.getElementById('empty-chat-state');
    if (emptyChatState) {
        emptyChatState.style.display = 'none';
    }

    // Check if this is a system message
    if (message.is_system_message) {
        if (message.system_message_type === 'date_pill') {
            // SKIP OLD DATE PILLS - The automatic date separator system handles this
            console.log('Skipping old date_pill system message');
            return;
        } else if (message.system_message_type === 'channel_created') {
            const systemMsg = document.createElement('div');
            systemMsg.style.cssText = `display: flex; align-items: center; justify-content: center; margin: 20px 0;`;
            systemMsg.dataset.systemMessage = 'true'; // Mark as system message

            // SECURITY FIX: Use DOM methods instead of innerHTML to prevent XSS
            const span = document.createElement('span');
            span.style.cssText = 'background: transparent; color: rgba(255, 255, 255, 0.5); padding: 6px 14px; border-radius: 14px; font-size: 13px; font-weight: 500; border: 1px solid rgba(255, 255, 255, 0.3);';
            span.textContent = message.content; // Safe - uses textContent
            systemMsg.appendChild(span);

            messagesArea.appendChild(systemMsg);
            return;
        } else if (message.system_message_type === 'user_joined') {
            // Handle user join notifications (Telegram-style)
            const systemMsg = document.createElement('div');
            systemMsg.style.cssText = `text-align: center; margin: 12px 0 8px 0;`;
            systemMsg.dataset.systemMessage = 'true'; // Mark as system message
            systemMsg.dataset.createdAt = message.created_at || new Date().toISOString(); // Store timestamp for date separator logic

            // SECURITY FIX: Use DOM methods instead of innerHTML to prevent XSS
            const span = document.createElement('span');
            span.style.cssText = 'background: transparent; color: rgba(255, 255, 255, 0.5); padding: 4px 12px; border-radius: 12px; font-size: 11px; font-weight: 500; border: 1px solid rgba(255, 255, 255, 0.3); display: inline-block;';
            span.textContent = message.content; // Safe - uses textContent
            systemMsg.appendChild(span);

            messagesArea.appendChild(systemMsg);
            return;
        } else {
            // ANY other system message type - just return
            console.log('Unknown system message type:', message.system_message_type);
            return;
        }
    }

    // EXACT SAME LOGIC AS CONTACTS
    const isOwnMessage = message.sender_id === window.currentUser?.id;

    // CHECK IF WE NEED A DATE SEPARATOR (ONLY before YOUR messages)
    // ONLY add date separator before YOUR OWN messages
    if (isOwnMessage) {
        const lastElement = messagesArea.lastElementChild;

        if (lastElement && (lastElement.classList.contains('message') || lastElement.dataset.systemMessage)) {
            const lastDate = new Date(lastElement.dataset.createdAt).toDateString();
            const currentDate = new Date(message.created_at).toDateString();

            // Add date separator if dates are different
            if (lastDate !== currentDate) {
                addChannelDateSeparator(new Date(message.created_at));
            }
        } else if (!lastElement || (!lastElement.classList.contains('message') && !lastElement.dataset.systemMessage && !lastElement.classList.contains('date-separator'))) {
            // First message in chat OR after a non-message element - add date separator
            addChannelDateSeparator(new Date(message.created_at));
        }
    }
    const username = message.profiles?.username || 'Unknown User';
    const profilePic = message.profiles?.profile_picture;

    // ===== MESSAGE GROUPING LOGIC =====
    let shouldGroup = false;
    const currentSenderId = message.sender_id;
    const currentTimestamp = new Date(message.created_at || new Date().toISOString());

    // Find the last actual message (not date separator or system message)
    const allMessages = messagesArea.querySelectorAll('.message');
    let lastMessage = null;

    // Get the last message element
    if (allMessages.length > 0) {
        lastMessage = allMessages[allMessages.length - 1];
    }

    if (lastMessage) {
        const lastSenderId = lastMessage.dataset.senderId;
        const lastTimestamp = new Date(lastMessage.dataset.createdAt);
        const timeDiffMinutes = (currentTimestamp - lastTimestamp) / (1000 * 60);

        // Group if: same sender AND within 5 minutes
        shouldGroup = (lastSenderId === currentSenderId) && (timeDiffMinutes <= 5);

        // Don't group if there's a date separator or system message as the last element
        const lastElement = messagesArea.lastElementChild;
        if (lastElement && (lastElement.classList.contains('date-separator') ||
            lastElement.dataset.systemMessage === 'true')) {
            shouldGroup = false;
        }
    }

    const messageElement = document.createElement('div');
    messageElement.className = `message ${isOwnMessage ? 'sent' : 'received'}${shouldGroup ? ' grouped' : ''}`;
    messageElement.dataset.messageId = message.id;
    messageElement.dataset.username = username;
    messageElement.dataset.createdAt = message.created_at || new Date().toISOString();
    messageElement.dataset.senderId = currentSenderId;
    messageElement.style.position = 'relative';

    // Only include avatar HTML for non-grouped messages
    let messageHTML = shouldGroup ?
        '<div class="message-content">' :
        '<div class="message-avatar"></div><div class="message-content">';

    // Add header (username + timestamp) for non-grouped messages
    if (!shouldGroup) {
        const displayName = isOwnMessage ?
            (window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You') :
            username;

        const messageTime = currentTimestamp.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });

        // Escape HTML to prevent XSS
        const escapedName = displayName.replace(/[&<>"']/g, (m) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[m]);

        messageHTML += `<div class="message-header">
            <span class="message-username">${escapedName}</span>
            <span class="message-header-time">${messageTime}</span>
        </div>`;
    }

    if (message.is_edited) {
        messageHTML += '<div class="edited-label" style="font-size: 10px; color: #72767d; font-style: italic; margin-bottom: 2px;">(edited)</div>';
    }

    if (message.content) {
        // Process links (use same function as contacts if available)
        const processedText = window.processMessageLinks ? window.processMessageLinks(message.content) : message.content;

        // Add checkmark INLINE for own messages (same as contacts)
        if (isOwnMessage) {
            const singleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
            const doubleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
            const checkmarkUrl = message.is_read === true ? doubleCheckUrl : singleCheckUrl;

            messageHTML += `<div class="message-text" style="display: inline-flex !important; align-items: center !important; gap: 6px !important;">
                <span style="display: inline !important;">${processedText}</span>
                <img src="${checkmarkUrl}"
                     style="width: 16px !important; height: 16px !important; display: inline-block !important; margin-left: 4px !important; filter: brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%) !important; opacity: 1 !important; visibility: visible !important;"
                     class="checkmark-icon channel-checkmark-icon"
                     data-message-id="${message.id}"
                     data-is-read="${message.is_read === true ? 'true' : 'false'}" />
            </div>`;
        } else {
            messageHTML += `<div class="message-text">${processedText}</div>`;
        }
    }

    // ============ DISPLAY IMAGES FROM ATTACHMENTS ============
    if (message.attachments) {
        try {
            const imageUrls = typeof message.attachments === 'string'
                ? JSON.parse(message.attachments)
                : message.attachments;

            if (Array.isArray(imageUrls) && imageUrls.length > 0) {
                messageHTML += '<div class="message-images" style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">';

                for (const imageUrl of imageUrls) {
                    messageHTML += `<img src="${imageUrl}"
                        style="max-width: 300px; max-height: 300px; border-radius: 8px; cursor: pointer; object-fit: cover;"
                        onclick="window.open('${imageUrl}', '_blank')"
                        loading="lazy" />`;
                }

                messageHTML += '</div>';
            }
        } catch (error) {
            console.error('Error parsing attachments:', error);
        }
    }

    messageHTML += `</div>`;
    messageElement.innerHTML = messageHTML;

    // Add hover timestamp for ALL messages
    const msgDate = new Date(message.created_at);
    const hoverTimestamp = document.createElement('div');
    hoverTimestamp.style.cssText = `
        position: absolute; left: 45%; top: 50%; transform: translateY(-50%);
        font-size: 11px; color: #8b9398; opacity: 0; transition: opacity 0.2s ease;
        pointer-events: none; user-select: none; z-index: 10;
    `;
    hoverTimestamp.textContent = msgDate.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
    messageElement.appendChild(hoverTimestamp);

    // Add hover listeners for ALL messages
    messageElement.addEventListener('mouseenter', function() {
        hoverTimestamp.style.opacity = '1';
        this.style.background = 'rgba(255, 255, 255, 0.02)';
    });

    messageElement.addEventListener('mouseleave', function() {
        hoverTimestamp.style.opacity = '0';
        this.style.background = '';
    });

    // Setup avatar ONLY for non-grouped messages (grouped messages don't have avatar element)
    if (!shouldGroup) {
        const avatar = messageElement.querySelector('.message-avatar');
        if (avatar) {
            avatar.style.cssText = `
                width: 42px;
                height: 42px;
                border-radius: 50%;
                background-size: cover;
                background-position: center;
                background-repeat: no-repeat;
                flex-shrink: 0;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: 600;
                font-size: 16px;
                margin-top: 0px;
            `;

            if (isOwnMessage) {
                // For sent messages, use current user's profile picture
                if (window.userProfile && window.userProfile.profile_picture) {
                    avatar.style.backgroundImage = `url('${window.userProfile.profile_picture}')`;
                    avatar.style.color = 'transparent';
                    avatar.style.fontSize = '0';
                } else if (window.setAvatar && (window.userProfile?.name || window.currentUser?.email)) {
                    const username = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You';
                    window.setAvatar(avatar, username);
                } else {
                    // Fallback: show first letter
                    const username = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You';
                    avatar.textContent = username[0].toUpperCase();
                    avatar.style.background = '#0096FF'; // Blue for your messages
                    avatar.style.color = 'white';
                }

                // Add click handler to show own profile in VIEW MODE
                avatar.onclick = async function(e) {
                    e.stopPropagation();
                    e.preventDefault();

                    console.log('👤 OWN AVATAR CLICKED IN CHANNEL - calling showProfileModal(false) for VIEW MODE');

                    // Call the same function as "View Profile" button and contact avatars for 100% consistency
                    if (typeof window.showProfileModal === 'function') {
                        await window.showProfileModal(false); // false = VIEW MODE (read-only)
                    } else if (typeof window.showOwnProfileForEditing === 'function') {
                        await window.showOwnProfileForEditing(false);
                    } else {
                        console.error('❌ showProfileModal not found!');
                    }
                };
            } else {
                // For received messages, use sender's profile picture
                if (profilePic) {
                    avatar.style.backgroundImage = `url('${profilePic}')`;
                    avatar.style.color = 'transparent';
                    avatar.style.fontSize = '0';
                } else if (window.setAvatar) {
                    window.setAvatar(avatar, username);
                } else {
                    avatar.textContent = username[0].toUpperCase();
                    avatar.style.background = '#6B7280';
                    avatar.style.color = 'white';
                }

                // Add click handler to show sender's profile (read-only mode)
                avatar.onclick = async function(e) {
                    e.stopPropagation();
                    e.preventDefault();
                    console.log('👤 OTHER USER AVATAR CLICKED:', username, 'ID:', message.sender_id);

                    const userId = message.sender_id;

                    try {
                        // Try multiple methods to show profile
                        if (userId && typeof window.showUserProfile === 'function') {
                            console.log('✅ Method 1: window.showUserProfile');
                            await window.showUserProfile(userId);
                        } else if (userId && typeof showUserProfile === 'function') {
                            console.log('✅ Method 2: showUserProfile (global)');
                            await showUserProfile(userId);
                        } else if (typeof window.showContactProfile === 'function') {
                            console.log('✅ Method 3: window.showContactProfile');
                            await window.showContactProfile(username);
                        } else if (typeof showContactProfile === 'function') {
                            console.log('✅ Method 4: showContactProfile (global)');
                            await showContactProfile(username);
                        } else {
                            console.error('❌ No profile function found! Available:', Object.keys(window).filter(k => k.includes('profile')));
                        }
                    } catch (error) {
                        console.error('❌ Error opening profile:', error);
                    }
                };
            }
        }
    }

    // NOW append to DOM (after all setup is complete)
    messagesArea.appendChild(messageElement);

    // No need to force hide avatar again - it's already handled above

    // Notify scroll-to-bottom system of new message (for received messages only)
    if (!isOwnMessage && typeof ScrollToBottomSystem !== 'undefined') {
        ScrollToBottomSystem.onNewMessage();
    }

    // Auto-scroll to bottom when displaying a new message from current user
    // BUT ONLY if we're not restoring scroll position
    // Use SMOOTH scroll for own messages (like Telegram)
    if (isOwnMessage && !window.isRestoringScrollPosition) {
        // Instant scroll like contacts for better responsiveness
        const messagesArea = document.getElementById('messages-area');
        if (messagesArea) {
            requestAnimationFrame(() => {
                messagesArea.scrollTop = messagesArea.scrollHeight;
            });
        }

        // Initialize checkmark system for sent messages
        if (window.channelCheckmarkSystem && message.id && message.id !== 'unknown' && !message.id.toString().startsWith('temp_')) {
            // Update checkmark state
            window.channelCheckmarkSystem.updateState(message.id, message.is_read || false);

            // Start monitoring if not temp message
            if (!message.id.toString().startsWith('temp_')) {
                setTimeout(() => {
                    if (window.startChannelMessageMonitoring && window.currentChannelId) {
                        window.startChannelMessageMonitoring(message.id, window.currentChannelId);
                    }
                }, 500);
            }
        }
    }
}

// EXACT SAME AS CONTACTS: Sync checkmarks everywhere
function syncChannelCheckmarksEverywhere(messageId, isRead) {
    const singleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
    const doubleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
    const checkmarkUrl = isRead ? doubleCheckUrl : singleCheckUrl;

    // Update checkmarks in chat messages - BOTH selectors to catch all cases
    const chatCheckmarks1 = document.querySelectorAll(`[data-message-id="${messageId}"] .checkmark-icon`);
    const chatCheckmarks2 = document.querySelectorAll(`.checkmark-icon[data-message-id="${messageId}"]`);
    const chatCheckmarks3 = document.querySelectorAll(`[data-message-id="${messageId}"] .channel-checkmark-icon`);
    const chatCheckmarks4 = document.querySelectorAll(`.channel-checkmark-icon[data-message-id="${messageId}"]`);
    const allChatCheckmarks = new Set([...chatCheckmarks1, ...chatCheckmarks2, ...chatCheckmarks3, ...chatCheckmarks4]);

    allChatCheckmarks.forEach(checkmark => {
        checkmark.src = checkmarkUrl;
        checkmark.dataset.status = isRead ? 'read' : 'sent';
        checkmark.dataset.isRead = isRead ? 'true' : 'false';
        checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
        checkmark.style.opacity = '1';
        checkmark.style.visibility = 'visible';
        checkmark.style.setProperty('display', 'inline-block', 'important');
    });

    // Update checkmarks in sidebar (server items)
    const sidebarCheckmarks = document.querySelectorAll(`.contact-checkmark[data-message-id="${messageId}"]`);
    sidebarCheckmarks.forEach(checkmark => {
        checkmark.src = checkmarkUrl;
        checkmark.dataset.status = isRead ? 'read' : 'sent';
        checkmark.dataset.isRead = isRead ? 'true' : 'false';
        checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
    });
}

window.syncChannelCheckmarksEverywhere = syncChannelCheckmarksEverywhere;

// =====================================================
// UPDATE SIDEBAR LAST MESSAGE FOR CHANNEL
// =====================================================

function updateChannelLastMessage(channelId, serverId, messageContent, timestamp, isRead = false, isSentByMe = true) {
    console.log('📝 updateChannelLastMessage called with:');
    console.log('   channelId:', channelId);
    console.log('   serverId:', serverId);
    console.log('   messageContent:', messageContent);
    console.log('   timestamp:', timestamp);
    console.log('   isSentByMe:', isSentByMe);

    // Find ALL server items across ALL tabs (Channels tab, All tab, etc.)
    const serverItems = document.querySelectorAll(`[data-server-id="${serverId}"]`);

    if (!serverItems || serverItems.length === 0) {
        console.error('❌ Server item not found in sidebar for serverId:', serverId);
        console.log('   Available server items:');
        document.querySelectorAll('.server-item, [data-server-id]').forEach(item => {
            console.log('     -', item.dataset.serverId, item.className);
        });
        return;
    }

    console.log(`✅ Found ${serverItems.length} server item(s) to update across tabs`);

    // Update each instance of the server
    serverItems.forEach(serverItem => {
        // PRESERVE THE CHANNEL NAME - CRITICAL FIX
        const nameEl = serverItem.querySelector('.contact-name');
        if (nameEl) {
            // Check if name is missing or empty
            if (!nameEl.textContent || nameEl.textContent.trim() === '') {
                // Find the server data and restore the name
                const server = window.userServers?.find(s => s.id === serverId);
                if (server && server.name) {
                    console.log('🔧 Restoring channel name:', server.name);
                    nameEl.textContent = server.name;
                    // Ensure styling stays intact
                    nameEl.style.cssText = "font-weight: 400 !important; font-size: 14px !important; color: #ffffff !important; display: block !important; visibility: visible !important; opacity: 1 !important; line-height: 1.4 !important; margin-top: 2px !important;";
                }
            }
        }

        const lastMessageEl = serverItem.querySelector('.contact-last-message');
        const timeEl = serverItem.querySelector('.contact-time');

        if (!lastMessageEl || !timeEl) {
            console.log('⚠️ Skipping server item without last message or time element');
            return;
        }

        // Update time
        const msgDate = new Date(timestamp);
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const msgDateOnly = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());

        // ALWAYS show time, not date - matching contact behavior
        const timeText = msgDate.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        timeEl.textContent = timeText;

        // Update message content
        let msgContent = messageContent || '';
        if (msgContent.length > 30) {
            msgContent = msgContent.substring(0, 30) + '...';
        }

        msgContent = msgContent
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');

        // Update message text
        lastMessageEl.innerHTML = `<span style="font-weight: 400; color: #5dade2;">${msgContent}</span>`;

        // Add or update checkmark in the time container (below timestamp)
        const contactHeader = serverItem.querySelector('.contact-header');
        // Find the time container more reliably - use timeEl which is already declared above
        let timeContainer = null;
        if (timeEl) {
            timeContainer = timeEl.parentElement;
            // Check if it's actually in a flex column
            if (timeContainer && !timeContainer.style.flexDirection) {
                const existingWrapper = timeEl.closest('div[style*="flex-direction: column"]');
                if (existingWrapper && contactHeader.contains(existingWrapper)) {
                    timeContainer = existingWrapper;
                }
            }
        }

        console.log('🔍 Checkmark update for', serverItem.dataset.serverId, '- contactHeader:', !!contactHeader, 'timeEl:', !!timeEl, 'timeContainer:', !!timeContainer);

        // Only add checkmark if the message is sent by the current user
        if (isSentByMe && timeContainer) {
            const checkmarkUrl = isRead
                ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

            // Check if checkmark already exists in time container
            let existingCheckmark = timeContainer.querySelector('.contact-checkmark');

            if (existingCheckmark) {
                // Update existing checkmark without recreating
                console.log('✅ Updating existing checkmark');
                existingCheckmark.src = checkmarkUrl;
                existingCheckmark.dataset.isRead = isRead ? 'true' : 'false';
            } else {
                // Create new checkmark in the time container
                console.log('✨ Creating new checkmark');
                const checkmark = document.createElement('img');
                checkmark.src = checkmarkUrl;
                checkmark.className = 'contact-checkmark';
                checkmark.dataset.isRead = isRead ? 'true' : 'false';
                // CSS class handles all styling
                timeContainer.appendChild(checkmark);
                console.log('✅ Checkmark added to time container');
            }

            // Remove any old checkmarks from wrong locations
            const oldCheckmarks = serverItem.querySelectorAll('.contact-status-icon');
            oldCheckmarks.forEach(old => {
                if (old !== existingCheckmark && !timeContainer.contains(old)) {
                    old.remove();
                }
            });
        } else if (!isSentByMe && timeContainer) {
            // Remove checkmark if message is not from current user
            const existingCheckmark = timeContainer.querySelector('.contact-checkmark');
            if (existingCheckmark) {
                existingCheckmark.remove();
                console.log('❌ Removed checkmark - message not from current user');
            }
        } else if (!timeContainer) {
            console.warn('⚠️ Time container not found! Cannot add checkmark.');
        }

        // Update timestamp
        serverItem.dataset.lastMessageTime = timestamp;
    });

    console.log('✅ Sidebar last message updated across ALL tabs!');
}

window.updateChannelLastMessage = updateChannelLastMessage;

// =====================================================
// UPDATE SIDEBAR FOR ANY USER'S MESSAGE
// =====================================================

function updateChannelLastMessageInSidebar(serverId, messageData) {
    console.log('🔴 updateChannelLastMessageInSidebar called with:');
    console.log('   serverId:', serverId);
    console.log('   messageData:', messageData);
    console.log('   sender_id:', messageData.sender_id);
    console.log('   current user:', window.currentUser?.id);

    // Find ALL server items across ALL tabs (Channels tab, All tab, etc.)
    const serverItems = document.querySelectorAll(`[data-server-id="${serverId}"]`);

    if (!serverItems || serverItems.length === 0) {
        console.error('❌ Server item not found in sidebar for serverId:', serverId);
        return;
    }

    console.log(`✅ Found ${serverItems.length} server item(s) to update across tabs`);

    // Update each instance of the server
    serverItems.forEach(serverItem => {
        // PRESERVE THE CHANNEL NAME - CRITICAL FIX
        const nameEl = serverItem.querySelector('.contact-name');
        if (nameEl) {
            // Check if name is missing or empty
            if (!nameEl.textContent || nameEl.textContent.trim() === '') {
                // Find the server data and restore the name
                const server = window.userServers?.find(s => s.id === serverId);
                if (server && server.name) {
                    console.log('🔧 Restoring channel name:', server.name);
                    nameEl.textContent = server.name;
                    // Ensure styling stays intact
                    nameEl.style.cssText = "font-weight: 400 !important; font-size: 14px !important; color: #ffffff !important; display: block !important; visibility: visible !important; opacity: 1 !important; line-height: 1.4 !important; margin-top: 2px !important;";
                }
            }
        }

        const lastMessageEl = serverItem.querySelector('.contact-last-message');
        const timeEl = serverItem.querySelector('.contact-time');

        if (!lastMessageEl || !timeEl) {
            console.log('⚠️ Skipping server item without last message or time element');
            return;
        }

        // Update time - directly set textContent without recreating element
        const msgDate = new Date(messageData.created_at);
        const now = new Date();
        const timeDiff = now - msgDate;
        const oneDayInMs = 24 * 60 * 60 * 1000;

        let timeText = '';
        // Always show time for messages within the last 24 hours
        if (timeDiff < oneDayInMs) {
            timeText = msgDate.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        } else {
            // For older messages, check if it's yesterday
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const msgDateOnly = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());

            if (msgDateOnly.getTime() === yesterday.getTime()) {
                timeText = 'Yesterday';
            } else {
                timeText = msgDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                });
            }
        }

        // Just update the text content, don't recreate the element
        timeEl.textContent = timeText;

        // Prepare message content
        let msgContent = messageData.content || '';
        if (msgContent.length > 30) {
            msgContent = msgContent.substring(0, 30) + '...';
        }

        // Escape HTML entities properly
        const tempDiv = document.createElement('div');
        tempDiv.textContent = msgContent;
        msgContent = tempDiv.innerHTML;

        // Handle checkmark updates for user's own messages
        const currentUserId = window.currentUser?.id;
        const timeContainer = timeEl?.parentElement;

        if (messageData.sender_id === currentUserId && !messageData.is_system_message) {
            // YOUR message - update or create checkmark
            const checkmarkUrl = messageData.is_read
                ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

            if (timeContainer) {
                let existingCheckmark = timeContainer.querySelector('.contact-checkmark');

                if (existingCheckmark) {
                    // Just update the existing checkmark's properties
                    console.log('✅ Updating existing channel checkmark');
                    existingCheckmark.src = checkmarkUrl;
                    existingCheckmark.dataset.isRead = messageData.is_read;
                    existingCheckmark.dataset.messageId = messageData.id;
                } else {
                    // Create new checkmark element
                    console.log('✨ Creating new channel checkmark in sidebar');
                    const checkmark = document.createElement('img');
                    checkmark.src = checkmarkUrl;
                    checkmark.className = 'contact-checkmark';
                    checkmark.dataset.messageId = messageData.id;
                    checkmark.dataset.isRead = messageData.is_read;
                    timeContainer.appendChild(checkmark);
                }
            }

            // Update last message text only
            lastMessageEl.innerHTML = `<span style="font-weight: 400; color: #5dade2;">${msgContent}</span>`;

        } else {
            // Remove checkmark if it exists (message from someone else or system message)
            if (timeContainer) {
                const existingCheckmark = timeContainer.querySelector('.contact-checkmark');
                if (existingCheckmark) {
                    existingCheckmark.remove();
                }
            }

            if (messageData.is_system_message) {
                // System message
                lastMessageEl.innerHTML = `<span style="font-weight: 400; color: rgba(255, 255, 255, 0.4);">${msgContent}</span>`;
            } else {
                // Someone else's message - show with username
                const username = messageData.profiles?.username || 'Unknown';
                lastMessageEl.innerHTML = `<span style="font-weight: 400; color: #5dade2;">${username}: ${msgContent}</span>`;
            }
        }

        // Update timestamp data attribute
        serverItem.dataset.lastMessageTime = messageData.created_at;
    });

    console.log('✅ Sidebar last message updated across ALL tabs!');
}

window.updateChannelLastMessageInSidebar = updateChannelLastMessageInSidebar;

// =====================================================
// SEND CHANNEL MESSAGE
// =====================================================

// Remove this entire block - sendMessage already handles channels!

// =====================================================
// CREATE NEW CHANNEL
// =====================================================

function createChannel(serverId) {
    const name = prompt('Enter channel name (lowercase, no spaces):');
    if (!name) return;
    
    const channelName = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    
    if (channelName.length < 2) {
        alert('Channel name must be at least 2 characters long');
        return;
    }
    
    createChannelInServer(serverId, channelName);
}

async function createChannelInServer(serverId, channelName) {
    try {
        // FIXED: Use proper UUID instead of numeric ID
        const channelId = crypto.randomUUID();

        const { data, error } = await supabase
            .from('server_channels')
            .insert({
                id: channelId,
                server_id: serverId,
                name: channelName,
                created_by: window.currentUser.id
            })
            .select()
            .single();

        if (error) throw error;

        // DISCORD-STYLE: Just refresh the server data without switching channels
        if (currentServer && currentServer.id === serverId) {
            console.log('📝 Channel created, refreshing server data without switching channels');

            // Fetch fresh server data with new channel
            const { data: serverData, error: fetchError } = await supabase
                .from('servers')
                .select('*')
                .eq('id', serverId)
                .single();

            if (!fetchError && serverData) {
                // Fetch all channels for this server
                const { data: channels } = await supabase
                    .from('server_channels')
                    .select('*')
                    .eq('server_id', serverId)
                    .order('position', { ascending: true });

                // Update the server object with fresh data
                currentServer.channels = channels || [];

                // Refresh the unified All tab to show the new channel in sidebar
                if (typeof window.switchToAllTab === 'function') {
                    await window.switchToAllTab();
                }

                console.log('✅ Server data refreshed, new channel added to sidebar');
            }
        }

    } catch (error) {
        console.error('Error creating channel:', error);
        alert('Failed to create channel. Please try again.');
    }
}

window.createChannel = createChannel;

// =====================================================
// CREATE SERVER MODAL - USING IFRAME
// =====================================================

function showCreateServerModal() {
    console.log('Opening Create Server Modal');

    // Check if user is authenticated before showing modal
    if (!window.currentUser || !window.currentUser.id) {
        console.error('User not authenticated. Cannot open create channel modal.');
        alert('You must be logged in to create a channel. Please refresh the page and login.');
        return;
    }

    document.querySelectorAll('.makeserver-popup-overlay').forEach(el => el.remove());
    
    const overlay = document.createElement('div');
    overlay.className = 'makeserver-popup-overlay show';
    overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 50000; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.3s ease;`;

    const container = document.createElement('div');
    container.className = 'makeserver-popup-container';
    container.style.cssText = `width: 480px; max-width: 95vw; height: 480px; background: transparent; border: none; border-radius: 20px; overflow: hidden; animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); display: flex; align-items: center; justify-content: center;`;

    const iframe = document.createElement('iframe');
    iframe.src = 'CreateChannel.html';
    iframe.style.cssText = `width: 100%; height: 100%; border: none; background: transparent;`;
    
    container.appendChild(iframe);
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) overlay.remove();
    };
}

window.showCreateServerModal = showCreateServerModal;

// Close function for iframe to call
window.closeCreateChannelModal = function() {
    document.querySelector('.makeserver-popup-overlay')?.remove();
};

// =====================================================
// CREATE NEW SERVER
// =====================================================

async function createNewServer(name, description, ca) {
    try {
        // Check if currentUser exists before proceeding
        if (!window.currentUser || !window.currentUser.id) {
            console.error('User not authenticated. currentUser is null or missing id');
            alert('You must be logged in to create a channel. Please refresh the page and login.');
            document.querySelector('.makeserver-popup-overlay')?.remove();
            return;
        }

        // Debug: Log the channel name being created
        console.log('📝 Creating channel with name:', name);
        console.log('📝 Description:', description);
        console.log('📝 CA:', ca);

        const inviteCode = generateInviteCode();

        // FIXED: Use proper UUID instead of numeric ID
        const serverId = crypto.randomUUID();

        const { data: server, error: serverError } = await supabase
            .from('servers')
            .insert({
                id: serverId,
                name: name,
                description: description,
                ca: ca || null,
                owner_id: window.currentUser.id,
                invite_code: inviteCode,
                member_count: 1
            })
            .select()
            .single();

        if (serverError) throw serverError;

        const { error: memberError } = await supabase
            .from('server_members')
            .insert({
                server_id: server.id,
                user_id: window.currentUser.id,
                role: 'owner'
            });

        if (memberError) throw memberError;

        // FIXED: Use proper UUID instead of numeric ID
        const defaultChannelId = crypto.randomUUID();

        const { data: channelData, error: channelError } = await supabase
            .from('server_channels')
            .insert({
                id: defaultChannelId,
                server_id: server.id,
                name: 'general',
                created_by: window.currentUser.id,
                position: 0
            })
            .select()
            .single();

        if (channelError) throw channelError;

        // DON'T INSERT DATE PILL - It will be added automatically by the system

        // INSERT CHANNEL CREATED MESSAGE
        const { data: createdMsg, error: createdError } = await supabase
            .from('channel_messages')
            .insert({
                channel_id: channelData.id,
                sender_id: window.currentUser.id,
                content: 'Channel created',
                is_system_message: true,
                system_message_type: 'channel_created',
                created_at: new Date().toISOString() // Use client's local time converted to UTC
            })
            .select()
            .single();
            
        if (createdError) {
            console.error('Failed to insert created message:', createdError);
        }

        console.log('Channel created message inserted:', createdMsg);

        document.querySelector('.makeserver-popup-overlay')?.remove();

        // Load servers from database FIRST
        await loadUserServers();

        // FORCE REFRESH sidebar to show new channel
        // Call showServersList with skipLoadingIndicator=true since user just created the channel
        if (typeof window.showServersList === 'function') {
            window.showServersList(true);
        }

        // DO NOT auto-open the server - user should stay in current view
        // The new channel will just appear in the left sidebar
        
    } catch (error) {
        console.error('Error creating server:', error);
        alert('Failed to create channel: ' + error.message);
    }
}

window.createNewServer = createNewServer;

// =====================================================
// JOIN SERVER MODAL - USING IFRAME
// =====================================================

function showJoinServerModal() {
    console.log('Opening Join Server Modal');
    
    document.querySelectorAll('.joinserver-popup-overlay').forEach(el => el.remove());
    
    const overlay = document.createElement('div');
    overlay.className = 'joinserver-popup-overlay show';
    overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 50000; display: flex; align-items: center; justify-content: center; animation: fadeIn 0.3s ease;`;

    const container = document.createElement('div');
    container.className = 'joinserver-popup-container';
    container.style.cssText = `width: 440px; max-width: 95vw; height: 360px; background: transparent; border: none; border-radius: 20px; overflow: hidden; animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1); display: flex; align-items: center; justify-content: center;`;

    const iframe = document.createElement('iframe');
    iframe.src = 'JoinChannel.html';
    iframe.style.cssText = `width: 100%; height: 100%; border: none; background: transparent;`;
    
    container.appendChild(iframe);
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    
    overlay.onclick = function(e) {
        if (e.target === overlay) overlay.remove();
    };
}

window.showJoinServerModal = showJoinServerModal;

// Close function for iframe to call
window.closeJoinChannelModal = function() {
    document.querySelector('.joinserver-popup-overlay')?.remove();
};

// =====================================================
// JOIN SERVER
// =====================================================

async function joinServer(code) {
    try {
        const { data: server, error: serverError } = await supabase
            .from('servers')
            .select('*')
            .eq('invite_code', code)
            .single();

        if (serverError || !server) {
            throw new Error('Invalid invite code');
        }

        const { data: existingMember } = await supabase
            .from('server_members')
            .select('*')
            .eq('server_id', server.id)
            .eq('user_id', window.currentUser.id)
            .single();

        if (existingMember) {
            alert('You are already a member of this channel');
            document.querySelector('.joinserver-popup-overlay').remove();
            return;
        }

        const { error: joinError } = await supabase
            .from('server_members')
            .insert({
                server_id: server.id,
                user_id: window.currentUser.id,
                role: 'member'
            });

        if (joinError) throw joinError;

        await supabase
            .from('servers')
            .update({ member_count: (server.member_count || 0) + 1 })
            .eq('id', server.id);

        // Get user's profile to show username in join notification
        const { data: userProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', window.currentUser.id)
            .single();

        const username = userProfile?.username || window.currentUser.email?.split('@')[0] || 'Someone';

        // Get all channels in this server to add join notification
        const { data: channels } = await supabase
            .from('server_channels')
            .select('id')
            .eq('server_id', server.id);

        // Add join notification to all channels in the server
        if (channels && channels.length > 0) {
            const joinMessages = channels.map(channel => ({
                channel_id: channel.id,
                sender_id: window.currentUser.id,
                content: `${username} joined the group`,
                is_system_message: true,
                system_message_type: 'user_joined',
                is_read: false,
                created_at: new Date().toISOString() // Use client's local time converted to UTC
            }));

            await supabase
                .from('channel_messages')
                .insert(joinMessages);
        }

        document.querySelector('.joinserver-popup-overlay').remove();

        await loadUserServers();
        showServersList();

        openServer({
            ...server,
            userRole: 'member',
            member_count: (server.member_count || 0) + 1
        });

    } catch (error) {
        console.error('Error joining server:', error);
        alert(error.message || 'Failed to join channel');
    }
}

window.joinServer = joinServer;

// =====================================================
// MESSAGE LISTENER - HANDLE IFRAME MESSAGES
// =====================================================

window.addEventListener('message', async function(event) {
    if (event.data.type === 'createChannel') {
        const { name, description, ca } = event.data.data;
        await createNewServer(name, description, ca);
    }

    if (event.data.type === 'joinChannel') {
        const { code } = event.data.data;
        await joinServer(code);
    }

    // Handle close messages
    if (event.data.type === 'closeCreateChannel') {
        document.querySelector('.makeserver-popup-overlay')?.remove();
    }

    if (event.data.type === 'closeJoinChannel') {
        document.querySelector('.joinserver-popup-overlay')?.remove();
    }
});

// =====================================================
// REALTIME SUBSCRIPTIONS
// =====================================================

function setupChannelRealtime(channelId) {
    console.log('🔔 Setting up realtime for channel:', channelId);

    if (channelRealtimeSubscription) {
        console.log('🔕 Unsubscribing from previous channel');
        channelRealtimeSubscription.unsubscribe();
    }

    channelRealtimeSubscription = supabase
        .channel(`channel-${channelId}`)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'channel_messages',
            filter: `channel_id=eq.${channelId}`
        }, async (payload) => {
            console.log('📨 REALTIME MESSAGE RECEIVED!', payload);
            console.log('   Sender ID:', payload.new.sender_id);
            console.log('   Current User ID:', window.currentUser?.id);
            console.log('   Content:', payload.new.content);

            // CRITICAL: Skip own messages to prevent duplicates
            const currentUserId = window.currentUser?.id;
            if (payload.new.sender_id === currentUserId) {
                console.log('⏭️ Skipping own message in realtime (already displayed)');
                return;
            }

            console.log('✅ This is a message from another user - fetching full data...');

            const { data } = await supabase
                .from('channel_messages')
                .select(`*, profiles:sender_id (id, username, profile_picture)`)
                .eq('id', payload.new.id)
                .single();

            console.log('📦 Fetched message data:', data);

            if (data) {
                // Check if we need to add a date separator before this message (received from others)
                const messagesArea = document.getElementById('messages-area');
                if (messagesArea) {
                    const lastElement = messagesArea.lastElementChild;
                    // Check both regular messages and system messages for date
                    if (lastElement && (lastElement.classList.contains('message') || lastElement.dataset.systemMessage)) {
                        const lastDate = new Date(lastElement.dataset.createdAt).toDateString();
                        const currentDate = new Date(data.created_at).toDateString();

                        // Add date separator if date changed
                        if (lastDate !== currentDate) {
                            addChannelDateSeparator(new Date(data.created_at));
                        }
                    } else if (lastElement && lastElement.classList.contains('date-separator')) {
                        // If last element is a date separator, check if we need a new one
                        // by looking at the element before the separator
                        const elementBeforeSeparator = lastElement.previousElementSibling;
                        if (elementBeforeSeparator && (elementBeforeSeparator.classList.contains('message') || elementBeforeSeparator.dataset.systemMessage)) {
                            const lastDate = new Date(elementBeforeSeparator.dataset.createdAt).toDateString();
                            const currentDate = new Date(data.created_at).toDateString();

                            // Only add separator if dates are different
                            if (lastDate !== currentDate) {
                                addChannelDateSeparator(new Date(data.created_at));
                            }
                        }
                    }
                }

                console.log('🎨 Displaying message in UI...');
                displayChannelMessage(data);

                // Instant scroll to bottom like contacts for better responsiveness
                // Reuse messagesArea variable from above (line 5505)
                if (messagesArea) {
                    requestAnimationFrame(() => {
                        messagesArea.scrollTop = messagesArea.scrollHeight;
                    });
                }
                console.log('✅ Message displayed and scrolled!');

                // UPDATE SIDEBAR: Update last message for this channel/server
                if (data.channel_id) {
                    console.log('📝 Updating sidebar last message for all users...');

                    // Get the server_id for this channel from the database
                    const { data: channelInfo } = await supabase
                        .from('server_channels')
                        .select('server_id')
                        .eq('id', data.channel_id)
                        .single();

                    let serverId = channelInfo?.server_id;

                    // Fallback to currentServer if available
                    if (!serverId && window.currentServer) {
                        serverId = window.currentServer.id;
                    }

                    if (serverId) {
                        updateChannelLastMessageInSidebar(serverId, data);

                        // Check if user is NOT viewing this server - show grey notification badge
                        const isViewingThisServer = window.currentServer && window.currentServer.id === serverId;

                        if (!isViewingThisServer) {
                            console.log('🔔 User not viewing this server - showing grey notification badge');

                            // Show grey notification badge
                            if (window.ChannelNotificationSystem && typeof window.ChannelNotificationSystem.showBadge === 'function') {
                                await window.ChannelNotificationSystem.showBadge(serverId, 1);
                            }
                        } else {
                            console.log('✅ User is viewing this server - no notification needed');
                        }
                    } else {
                        console.warn('⚠️ Could not determine serverId for sidebar update');
                    }
                }
            } else {
                console.error('❌ Failed to fetch message data');
            }
        })
        .subscribe((status) => {
            console.log('🔔 Channel subscription status:', status);
            if (status === 'SUBSCRIBED') {
                console.log('✅ Successfully subscribed to channel realtime updates!');
            }
        });

    // Attach to window for global access
    window.channelRealtimeSubscription = channelRealtimeSubscription;
    console.log('✅ Realtime subscription set up for channel:', channelId);
}

function subscribeToServerUpdates() {
    if (!window.currentUser) return;

    if (serverRealtimeSubscription) {
        serverRealtimeSubscription.unsubscribe();
    }

    serverRealtimeSubscription = supabase
        .channel('server-updates')
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'server_members',
            filter: `user_id=eq.${window.currentUser.id}`
        }, () => {
            loadUserServers();
        })
        .subscribe();
}

// =====================================================
// GLOBAL SIDEBAR UPDATES FOR ALL CHANNELS
// =====================================================

let globalChannelMessagesSubscription = null;

async function setupGlobalChannelSidebarUpdates() {
    if (!window.currentUser) {
        console.log('⏳ User not authenticated, waiting...');
        setTimeout(setupGlobalChannelSidebarUpdates, 1000);
        return;
    }

    console.log('🌍 Setting up GLOBAL channel sidebar updates for all servers...');

    if (globalChannelMessagesSubscription) {
        console.log('🔕 Unsubscribing from previous global subscription');
        globalChannelMessagesSubscription.unsubscribe();
    }

    // Subscribe to ALL channel_messages (not filtered by channel)
    globalChannelMessagesSubscription = supabase
        .channel('global-channel-messages')
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'channel_messages'
        }, async (payload) => {
            console.log('🌍 GLOBAL: New channel message detected!', payload);

            const messageId = payload.new.id;
            const channelId = payload.new.channel_id;
            const senderId = payload.new.sender_id;

            console.log('   Message ID:', messageId);
            console.log('   Channel ID:', channelId);
            console.log('   Sender ID:', senderId);

            // Fetch full message data including sender profile
            const { data: messageData, error } = await supabase
                .from('channel_messages')
                .select(`
                    id,
                    content,
                    sender_id,
                    channel_id,
                    created_at,
                    is_read,
                    is_system_message,
                    system_message_type,
                    attachments,
                    profiles:sender_id (id, username, profile_picture)
                `)
                .eq('id', messageId)
                .single();

            if (error || !messageData) {
                console.error('❌ Failed to fetch message data:', error);
                return;
            }

            console.log('📦 Fetched full message data:', messageData);

            // Find which server this channel belongs to
            const { data: channelData, error: channelError } = await supabase
                .from('server_channels')
                .select('server_id')
                .eq('id', channelId)
                .single();

            if (channelError || !channelData) {
                console.error('❌ Failed to find server for channel:', channelError);
                return;
            }

            const serverId = channelData.server_id;
            console.log('🎯 Found server ID:', serverId);

            // Check if this user is a member of this server
            const isMember = window.userServers?.some(s => s.id === serverId);

            if (!isMember) {
                console.log('⏭️ User is not a member of this server, skipping sidebar update');
                return;
            }

            console.log('✅ User is a member, updating sidebar for server:', serverId);

            // Update sidebar for ALL users in this server
            updateChannelLastMessageInSidebar(serverId, messageData);

            // SHOW NOTIFICATION BADGE if not viewing this server
            if (window.ChannelNotificationSystem && senderId !== window.currentUser.id) {
                // Only show badge if message is from someone else
                const isViewingThisServer = window.currentServer && window.currentServer.id === serverId;

                if (!isViewingThisServer) {
                    console.log('🔔 Showing notification badge for server:', serverId);
                    window.ChannelNotificationSystem.showBadge(serverId, 1);
                }
            }
        })
        .subscribe((status) => {
            console.log('🌍 Global channel messages subscription status:', status);
            if (status === 'SUBSCRIBED') {
                console.log('✅ Successfully subscribed to ALL channel messages globally!');
            }
        });

    window.globalChannelMessagesSubscription = globalChannelMessagesSubscription;
}

window.setupGlobalChannelSidebarUpdates = setupGlobalChannelSidebarUpdates;

// =====================================================
// FORCE RESET SERVER STATE
// =====================================================

window.forceResetServerState = function() {
    console.log('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â°ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¾ FORCE RESETTING SERVER STATE - COMPLETE CLEANUP');
    
    window.currentServer = null;
    window.currentChannel = null;
    
    if (window.channelRealtimeSubscription) {
        window.channelRealtimeSubscription.unsubscribe();
        window.channelRealtimeSubscription = null;
    }
    
    const channelSearchPanel = document.getElementById('channel-search-panel');
    if (channelSearchPanel) {
        channelSearchPanel.classList.remove('show');
    }
    
    const channelPinsPanel = document.getElementById('channel-pins-panel');
    if (channelPinsPanel) {
        channelPinsPanel.classList.remove('show');
    }
    
    document.querySelectorAll('.server-header-icon').forEach(el => {
        el.remove();
    });
    
    let headerActions = document.querySelector('.chat-header-actions');
    if (headerActions) {
        headerActions.innerHTML = '';
        headerActions.remove();
        headerActions = null;
    }
    
    document.querySelectorAll('.header-icon').forEach(el => {
        el.remove();
    });
    
    const chatHeader = document.getElementById('chat-header');
    if (chatHeader) {
        chatHeader.classList.remove('server-header');
        chatHeader.classList.add('contact-header');
        
        // Header avatar removed - no longer manipulated
        
        const chatHeaderName = document.getElementById('chat-header-name');
        if (chatHeaderName) {
            chatHeaderName.removeAttribute('data-server-name');
            chatHeaderName.textContent = '';
        }
    }
    
    if (chatHeader) {
        const newHeaderActions = document.createElement('div');
        newHeaderActions.className = 'chat-header-actions';
        newHeaderActions.style.cssText = `display: flex; align-items: center; gap: 8px; margin-left: auto; flex-shrink: 0;`;
        
        const iconStyle = `width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s ease; background: transparent;`;
        
        const searchIcon = document.createElement('div');
        searchIcon.id = 'search-icon';
        searchIcon.className = 'header-icon';
        searchIcon.style.cssText = iconStyle;
        searchIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(158, 158, 158, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.35-4.35"></path></svg>';
        searchIcon.title = 'Search';
        searchIcon.onclick = () => showNotification('Search coming soon!', 'info');
        searchIcon.onmouseover = function() { 
            this.style.background = 'rgba(255, 255, 255, 0.1)';
            const svg = this.querySelector('svg');
            if (svg) svg.setAttribute('stroke', '#ffffff');
        };
        searchIcon.onmouseout = function() { 
            this.style.background = 'transparent';
            const svg = this.querySelector('svg');
            if (svg) svg.setAttribute('stroke', 'rgba(158, 158, 158, 1)');
        };
        
        const pinIcon = document.createElement('div');
        pinIcon.id = 'pin-icon';
        pinIcon.className = 'header-icon';
        pinIcon.style.cssText = iconStyle;
        pinIcon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(158, 158, 158, 1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"></line><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"></path></svg>';
        pinIcon.title = 'Pinned Messages';
        pinIcon.onclick = () => showNotification('Pinned messages coming soon!', 'info');
        pinIcon.onmouseover = function() { 
            this.style.background = 'rgba(255, 255, 255, 0.1)';
            const svg = this.querySelector('svg');
            if (svg) svg.setAttribute('stroke', '#ffffff');
        };
        pinIcon.onmouseout = function() { 
            this.style.background = 'transparent';
            const svg = this.querySelector('svg');
            if (svg) svg.setAttribute('stroke', 'rgba(158, 158, 158, 1)');
        };
        
        newHeaderActions.appendChild(searchIcon);
        newHeaderActions.appendChild(pinIcon);
        
        chatHeader.appendChild(newHeaderActions);
    }
    
    const messagesContainer = document.getElementById('messages-container');
    // FIXED: Only hide if we're truly NOT in any conversation mode (neither DM nor channel)
    if (messagesContainer && !window.currentActiveContact && !window.currentServer && !window.currentChannel) {
        messagesContainer.style.display = 'none';
        messagesContainer.innerHTML = '';
    }

    // FIXED: Only hide if we're truly NOT in any conversation mode (neither DM nor channel)
    if (chatHeader && !window.currentActiveContact && !window.currentServer && !window.currentChannel) {
        chatHeader.style.display = 'none';
    }

    const inputContainer = document.getElementById('input-container');
    // FIXED: Only hide if we're truly NOT in any conversation mode (neither DM nor channel) AND not loading a channel
    if (inputContainer && !window.currentActiveContact && !window.currentServer && !window.currentChannel && !window._loadingChannel) {
        // Only use display: none to hide, avoid visibility which affects child elements
        inputContainer.style.display = 'none';
        inputContainer.style.opacity = '0';
    }
    
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.onkeypress = function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (window.sendMessage && typeof window.sendMessage === 'function') {
                    window.sendMessage();
                }
            }
        };
    }
    
    setTimeout(() => {
        if (window.loadContactsFromSupabase && typeof window.loadContactsFromSupabase === 'function') {
            window.loadContactsFromSupabase();
        } else if (window.displayContacts && typeof window.displayContacts === 'function') {
            window.displayContacts();
        }
        
        // Avatar restoration removed - no longer needed
    }, 100);
    
    console.log('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦ Server state FULLY RESET - contacts fully functional');
};

// Server avatar restoration removed - no longer needed


// =====================================================
// UTILITY FUNCTIONS
// =====================================================

function generateInviteCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

function generateConsistentColor(serverId) {
    // REMOVED ALL CYAN COLORS - only warm, vibrant colors!
    const colors = [
        '#7289DA', // Discord blue
        '#43B581', // Green
        '#FAA61A', // Orange
        '#F04747', // Red
        '#9B84EE', // Purple
        '#FF73FA', // Pink
        '#FFC107', // Gold
        '#E91E63', // Deep pink
        '#9C27B0', // Deep purple
        '#FF5722'  // Deep orange
    ];

    let hash = 0;
    for (let i = 0; i < serverId.length; i++) {
        hash = serverId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
}

// All avatar functionality has been completely removed from the header

function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.toString().replace(/[&<>"']/g, m => map[m]);
}

function showNotification(message, type = 'info') {
    document.querySelectorAll('.server-notification').forEach(el => el.remove());
    
    const notification = document.createElement('div');
    notification.className = 'server-notification';
    notification.style.cssText = `position: fixed; top: 20px; right: 20px; padding: 16px 20px; background: ${type === 'success' ? '#22c55e' : type === 'error' ? '#ef4444' : 'var(--primary)'}; color: white; border-radius: 8px; font-size: 14px; font-weight: 500; z-index: 10001; animation: slideInRight 0.3s ease; box-shadow: 0 4px 12px rgba(0,0,0,0.2); max-width: 300px;`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

// =====================================================
// EVENT LISTENERS
// =====================================================

function setupServerEventListeners() {
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            document.querySelectorAll('.makeserver-popup-overlay, .joinserver-popup-overlay, .members-modal-overlay, .settings-modal-overlay, .channel-settings-modal-overlay').forEach(el => el.remove());
        }
    });
}

// =====================================================
// ANIMATIONS
// =====================================================

const animationStyles = document.createElement('style');
animationStyles.textContent = `
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    @keyframes slideUp {
        from { transform: translateY(20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }
    
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(animationStyles);

// Avatar CSS styles removed - no longer needed

// =====================================================
// INITIALIZE ON DOCUMENT READY
// =====================================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        console.log('🚀 DOM loaded - initializing server system...');
        initializeServerSystem();
    });
} else {
    console.log('🚀 DOM already loaded - initializing server system IMMEDIATELY...');
    initializeServerSystem(); // No delay!
}

// =====================================================
// EXPORT FOR EXTERNAL USE
// =====================================================

window.serverSystem = {
    init: initializeServerSystem,
    loadServers: loadUserServers,
    showServersList: showServersList,
    openServer: openServer,
    createChannel: createChannel,
    createServer: showCreateServerModal,
    joinServer: showJoinServerModal,
    resetState: window.forceResetServerState
};

function copyCA(ca) {
    navigator.clipboard.writeText(ca);
}

window.showChannelSettings = showChannelSettings;
window.updateChannelSettings = updateChannelSettings;
window.showInviteLinkModal = showInviteLinkModal;
window.copyInviteCode = copyInviteCode;
window.copyInviteCodeWithIcon = copyInviteCodeWithIcon;
window.copyInviteCodeDirectly = copyInviteCodeDirectly;
window.copyCA = copyCA;
window.showChannelMembersModal = showChannelMembersModal;
window.showChannelMembersInline = showChannelMembersInline;
window.showRemovedUsersInline = showRemovedUsersInline;
window.removeMemberFromChannel = removeMemberFromChannel;
window.kickMemberFromChannel = kickMemberFromChannel;
window.showRemovedUsersModal = showRemovedUsersModal;
window.unbanUser = unbanUser;
window.unbanUserFromChannel = unbanUserFromChannel;
window.handleChannelIconUpload = handleChannelIconUpload;
window.updateServerSettings = updateServerSettings;
window.showChannelMembersInSettings = showChannelMembersInSettings;
window.backToChannelSettings = backToChannelSettings;
window.checkForChanges = checkForChanges;

const originalOpenContact = window.openContact;
if (originalOpenContact) {
    window.openContact = function(...args) {
        if (window.currentServer || window.currentChannel) {
            console.log('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â°ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¾ Auto-resetting server state before opening contact');
            window.forceResetServerState();
        }
        return originalOpenContact.apply(this, args);
    };
}

const originalSelectFriend = window.selectFriend;
if (originalSelectFriend) {
    window.selectFriend = function(...args) {
        if (window.currentServer || window.currentChannel) {
            console.log('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â°ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¾ Auto-resetting server state before selecting friend');
            window.forceResetServerState();
        }
        return originalSelectFriend.apply(this, args);
    };
}

// =====================================================
// QUICK CHANNEL INFO - COMPLETE SCRIPT
// =====================================================

async function showQuickChannelInfo(server) {
    if (!server) return;

    console.log('🚀 ========================================');
    console.log('🚀 OPENING CHANNEL INFO FOR:', server.name, 'ID:', server.id);
    console.log('🚀 ========================================');

    // Set flag that channel info is open
    window.channelInfoOpen = true;
    window.channelInfoServer = server;
    console.log('✅ SET FLAG: window.channelInfoOpen = true');
    console.log('✅ SET SERVER: window.channelInfoServer =', server.name);

    // Check if panel already exists
    const existingBackdrop = document.querySelector('.quick-channel-info-backdrop');
    const existingModal = document.querySelector('.quick-channel-info');

    let backdrop, modal;

    if (existingBackdrop && existingModal) {
        console.log('🔄 Panel exists, UPDATING content smoothly...');
        backdrop = existingBackdrop;
        modal = existingModal;

        // Add fade-out transition
        modal.style.opacity = '0.5';
        modal.style.transition = 'opacity 0.15s ease';
    } else {
        console.log('✨ Creating NEW panel...');
        // Create backdrop
        backdrop = document.createElement('div');
        backdrop.className = 'quick-channel-info-backdrop';
        backdrop.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.5) !important; backdrop-filter: blur(0px) !important; z-index: 50000; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s ease;';

        // Create modal
        modal = document.createElement('div');
        modal.className = 'quick-channel-info';
        modal.style.cssText = 'position: relative; width: 380px; max-width: 90vw; background: #0a0a0a; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.1); overflow: hidden; transform: scale(0.9) translateY(-20px); opacity: 0; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);';
    }

    // CRITICAL: ALWAYS fetch fresh server data to ensure we have the latest description and CA
    console.log('🔍 BEFORE FETCH - server.description:', server.description);
    const { data: freshServerData, error: serverError } = await supabase
        .from('servers')
        .select('*')
        .eq('id', server.id)
        .single();

    if (!serverError && freshServerData) {
        console.log('📥 FRESH DATA from Supabase:', freshServerData);
        console.log('📥 freshServerData.description:', freshServerData.description);
        console.log('📥 freshServerData.bio:', freshServerData.bio);

        // Update server object with fresh data
        server = {
            ...server,
            ...freshServerData
        };
        console.log('✅ AFTER MERGE - server.description:', server.description);
        console.log('✅ AFTER MERGE - server.bio:', server.bio);
        console.log('✅ Full server object:', server);
    } else {
        console.error('❌ Error fetching server data:', serverError);
    }

    const serverColor = generateConsistentColor(server.id);
    const serverInitials = server.name.substring(0, 2).toUpperCase();
    
    let html = '';
    
    // Server info section - NO HEADER/TITLE
    html += '<div style="padding: 20px; display: flex; align-items: center; gap: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">';
    
    // Rectangular avatar
    if (server.icon_url) {
        html += '<div style="width: 64px; height: 64px; border-radius: 12px; background-image: url(\'' + server.icon_url + '\'); background-size: cover; background-position: center; flex-shrink: 0;"></div>';
    } else {
        html += '<div style="width: 64px; height: 64px; border-radius: 12px; background: ' + serverColor + '; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 28px; flex-shrink: 0;">' + serverInitials + '</div>';
    }
    
    html += '<div style="flex: 1; min-width: 0;">';
    html += '<div style="color: #ffffff; font-size: 18px; font-weight: 600; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">' + escapeHtml(server.name) + '</div>';
    html += '<div style="color: rgba(255, 255, 255, 0.5); font-size: 13px;" id="quick-member-count">' + (server.member_count || 0) + ' members</div>';
    html += '</div>';
    html += '</div>';

    // Description - ALWAYS SHOW (even if empty)
    console.log('🎨 RENDERING BIO - server.description:', server.description);
    console.log('🎨 RENDERING BIO - server.bio:', server.bio);
    const description = server.description || server.bio || 'No description';
    console.log('🎨 RENDERING BIO - final description value:', description);
    const isLong = description.length > 100;
    html += '<div style="padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">';
    html += '<div style="display: flex; align-items: flex-start; gap: 12px;">';
    html += '<div style="width: 20px; height: 20px; flex-shrink: 0; margin-top: 2px;">';
    html += '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2">';
    html += '<path d="M4 6h16M4 12h16M4 18h7"></path>';
    html += '</svg></div>';
    html += '<div style="flex: 1; min-width: 0;">';

    if (isLong && description !== 'No description') {
        html += '<div id="server-desc-wrapper" style="cursor: pointer;" onclick="toggleBioExpand()">';
        html += '<div id="server-desc-text" style="color: rgba(255, 255, 255, 0.6); font-size: 13px; line-height: 1.5; word-wrap: break-word; user-select: none; -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; transition: all 0.3s ease;">';
        html += escapeHtml(description);
        html += '</div>';
        html += '<span id="desc-dots" style="color: rgba(255, 255, 255, 0.4); user-select: none; -webkit-user-select: none;">...</span>';
        html += '</div>';
    } else {
        html += '<div style="color: rgba(255, 255, 255, 0.6); font-size: 13px; line-height: 1.5; word-wrap: break-word; user-select: none; -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none;">' + escapeHtml(description) + '</div>';
    }

    html += '<div style="color: rgba(255, 255, 255, 0.3); font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 500; margin-top: 4px; user-select: none; -webkit-user-select: none;">DESCRIPTION</div>';
    html += '</div></div></div>';
    
    // CA - NO TEXT SELECTION
    if (server.ca && server.ca.length >= 40) {
        html += '<div style="padding: 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">';
        html += '<div style="display: flex; align-items: center; justify-content: space-between;">';
        html += '<div style="flex: 1; overflow: hidden;">';
        html += '<div style="color: rgba(255, 255, 255, 0.4); font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600; margin-bottom: 8px; user-select: none; -webkit-user-select: none;">CA</div>';
        html += '<div style="color: #ffffff; font-size: 12px; font-weight: 600; letter-spacing: 1px; font-family: \'SF Mono\', \'Monaco\', \'Courier New\', monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; user-select: none; -webkit-user-select: none; -moz-user-select: none;">' + server.ca + '</div>';
        html += '</div>';
        html += '<button onclick="copyCA(\'' + server.ca + '\')" style="width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: transparent; border: none; color: rgba(255, 255, 255, 0.5); cursor: pointer; transition: all 0.2s; flex-shrink: 0; margin-left: 12px;" onmouseover="this.style.color=\'rgba(255, 255, 255, 0.8)\'" onmouseout="this.style.color=\'rgba(255, 255, 255, 0.5)\'">';
        html += '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">';
        html += '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>';
        html += '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>';
        html += '</svg></button></div></div>';
    }
    
    // Invite code - MEDIUM SIZE WITH DIFFERENT FONT
    html += '<div style="padding: 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);">';
    html += '<div style="display: flex; align-items: center; justify-content: space-between;">';
    html += '<div>';
    html += '<div style="color: rgba(255, 255, 255, 0.4); font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600; margin-bottom: 8px; user-select: none; -webkit-user-select: none;">INVITE CODE</div>';
    html += '<div style="color: #ffffff; font-size: 18px; font-weight: 600; letter-spacing: 2px; font-family: \'Inter\', \'Helvetica\', sans-serif; user-select: none; -webkit-user-select: none; -moz-user-select: none;">' + server.invite_code + '</div>';
    html += '</div>';
    html += '<button onclick="copyInviteCode(\'' + server.invite_code + '\')" style="width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; background: transparent; border: none; color: rgba(255, 255, 255, 0.5); cursor: pointer; transition: all 0.2s;" onmouseover="this.style.color=\'rgba(255, 255, 255, 0.8)\'" onmouseout="this.style.color=\'rgba(255, 255, 255, 0.5)\'">';
    html += '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">';
    html += '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>';
    html += '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>';
    html += '</svg></button></div></div>';
    
    // Members row
    html += '<div id="members-row" style="padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; cursor: pointer; transition: background 0.2s;" onmouseover="this.style.background=\'rgba(255,255,255,0.03)\'" onmouseout="this.style.background=\'transparent\'">';
    html += '<div style="display: flex; align-items: center; gap: 12px;">';
    html += '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2">';
    html += '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle>';
    html += '</svg>';
    html += '<div style="color: #ffffff; font-size: 15px;">Members</div>';
    html += '</div>';
    html += '<div style="display: flex; align-items: center; gap: 8px;">';
    html += '<span style="color: rgba(255, 255, 255, 0.5); font-size: 13px;" id="members-count-inline">' + (server.member_count || 0) + '</span>';
    html += '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(148, 163, 184, 1)" stroke-width="2">';
    html += '<polyline points="9 18 15 12 9 6"></polyline>';
    html += '</svg></div></div>';
    
    // Settings if admin
    if (server.userRole === 'owner' || server.userRole === 'admin') {
        html += '<div style="padding: 16px 20px; display: flex; align-items: center; gap: 12px; border-top: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer; transition: background 0.2s;" onmouseover="this.style.background=\'rgba(255,255,255,0.03)\'" onmouseout="this.style.background=\'transparent\'" onclick="closeAndShowSettings()">';
        html += '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.5)" stroke-width="2">';
        html += '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>';
        html += '<circle cx="12" cy="12" r="3"></circle>';
        html += '</svg>';
        html += '<div style="color: #ffffff; font-size: 15px;">Channel settings</div>';
        html += '</div>';
    }
    
    // Members panel container
    html += '<div id="members-panel-container" style="display: none; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: #0a0a0a; z-index: 100; border-radius: 12px; overflow: hidden;"></div>';
    
    // Check if we're updating existing panel or creating new
    const isUpdating = existingBackdrop && existingModal;

    modal.innerHTML = html;

    if (!isUpdating) {
        // New panel - append to DOM
        backdrop.appendChild(modal);
        document.body.appendChild(backdrop);
    }

    // Smooth fade-in after content update
    setTimeout(() => {
        if (isUpdating) {
            // Fade back in after content update
            modal.style.opacity = '1';
            modal.style.transition = 'opacity 0.2s ease';
            console.log('✅ Content updated and faded in');
        }
    }, 50);
    
    // Add click handler for members row
    const membersRow = modal.querySelector('#members-row');
    if (membersRow) {
        membersRow.onclick = function() {
            showMembersInPanel(server, modal);
        };
    }
    
    // Animate in (only for NEW panels, not updates)
    if (!isUpdating) {
        requestAnimationFrame(function() {
            backdrop.style.opacity = '1';
            requestAnimationFrame(function() {
                modal.style.opacity = '1';
                modal.style.transform = 'scale(1) translateY(0)';
            });
        });
    }
    
    // Click backdrop to close
    backdrop.onclick = function(e) {
        if (e.target === backdrop) {
            closeQuickInfo();
        }
    };
    
    // Load member count
    loadQuickMemberCount(server.id);
}

// Toggle bio expansion
function toggleBioExpand() {
    const descText = document.getElementById('server-desc-text');
    const dots = document.getElementById('desc-dots');
    
    if (descText) {
        const isExpanded = descText.style.webkitLineClamp === 'unset';
        
        if (isExpanded) {
            descText.style.webkitLineClamp = '2';
            descText.style.display = '-webkit-box';
            if (dots) dots.style.display = 'inline';
        } else {
            descText.style.webkitLineClamp = 'unset';
            descText.style.display = 'block';
            if (dots) dots.style.display = 'none';
        }
    }
}

// Show members panel WITH working back arrow
async function showMembersInPanel(server, modal) {
    const container = modal.querySelector('#members-panel-container');
    if (!container) return;
    
    let html = '';
    
    // Header WITH back arrow
    html += '<div style="padding: 16px 20px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; gap: 12px;">';
    html += '<div id="back-to-info" style="width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; border-radius: 8px; transition: background 0.2s;" onmouseover="this.style.background=\'rgba(255,255,255,0.1)\'" onmouseout="this.style.background=\'transparent\'">';
    html += '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.7)" stroke-width="2">';
    html += '<polyline points="15 18 9 12 15 6"></polyline>';
    html += '</svg>';
    html += '</div>';
    html += '<div style="flex: 1; color: #ffffff; font-size: 16px; font-weight: 600;">Members</div>';
    html += '</div>';
    
    html += '<div id="members-list-quick" style="padding: 16px; overflow-y: auto; height: calc(100% - 60px);">';
    html += '<div style="color: rgba(255, 255, 255, 0.5); text-align: center; padding: 20px;">Loading members...</div>';
    html += '</div>';
    
    container.innerHTML = html;
    
    // Show the members panel with slide animation
    container.style.display = 'block';
    container.style.transform = 'translateX(100%)';
    requestAnimationFrame(function() {
        container.style.transition = 'transform 0.3s ease';
        container.style.transform = 'translateX(0)';
    });
    
    // Add click handler for back arrow PROPERLY
    setTimeout(function() {
        const backBtn = document.getElementById('back-to-info');
        if (backBtn) {
            backBtn.onclick = function() {
                const panel = document.getElementById('members-panel-container');
                if (panel) {
                    panel.style.transform = 'translateX(100%)';
                    setTimeout(function() {
                        panel.style.display = 'none';
                        panel.style.transform = 'translateX(0)';
                    }, 300);
                }
            };
        }
    }, 100);
    
    // Load members
    try {
        const { data: members } = await supabase
            .from('server_members')
            .select('*, profiles(*)')
            .eq('server_id', server.id)
            .order('role', { ascending: false });
        
        const listEl = document.getElementById('members-list-quick');
        if (listEl && members) {
            let html = '';
            
            members.forEach(member => {
                const profile = member.profiles;
                if (!profile) return;
                
                const isOwner = member.role === 'owner';
                const userColor = generateConsistentColor(profile.id);
                const isCurrentUser = profile.id === window.currentUser?.id;
                
                html += '<div onclick="showUserProfile(\'' + profile.id + '\')" style="display: flex; align-items: center; gap: 12px; padding: 10px 8px; border-radius: 8px; transition: background 0.2s; cursor: pointer;" onmouseover="this.style.background=\'rgba(255,255,255,0.03)\'" onmouseout="this.style.background=\'transparent\'">';
                
                if (profile.profile_picture) {
                    html += '<div style="width: 40px; height: 40px; border-radius: 50%; background-image: url(\'' + profile.profile_picture + '\'); background-size: cover; background-position: center; flex-shrink: 0; will-change: transform; transform: translateZ(0);"></div>';
                } else {
                    html += '<div style="width: 40px; height: 40px; border-radius: 50%; background: ' + userColor + '; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; font-size: 16px; flex-shrink: 0;">';
                    html += (profile.username || 'U').charAt(0).toUpperCase();
                    html += '</div>';
                }
                
                html += '<div style="flex: 1; min-width: 0;">';
                html += '<div style="display: flex; align-items: center; gap: 8px;">';
                html += '<span style="color: white; font-size: 14px; font-weight: 500;">' + escapeHtml(profile.username || 'Unknown') + '</span>';
                
                // Owner badge - ONLY THE WORD, NO BOX
                if (isOwner) {
                    html += '<span style="color: rgba(255, 255, 255, 0.6); font-size: 11px; font-weight: 600;">OWNER</span>';
                }
                
                html += '</div>';
                html += '</div></div>';
            });
            
            listEl.innerHTML = html;
        }
    } catch (error) {
        console.error('Error loading members:', error);
    }
}

// Hide members panel
function hideMembersPanel() {
    const container = document.getElementById('members-panel-container');
    if (container) {
        container.style.transform = 'translateX(100%)';
        setTimeout(function() {
            container.style.display = 'none';
            container.style.transform = 'translateX(0)';
        }, 300);
    }
}

// Close quick info
function closeQuickInfo() {
    console.log('❌ CLOSING channel info panel');
    const backdrop = document.querySelector('.quick-channel-info-backdrop');
    const modal = document.querySelector('.quick-channel-info');
    if (modal) {
        modal.style.opacity = '0';
        modal.style.transform = 'scale(0.9) translateY(-20px)';
    }
    if (backdrop) {
        backdrop.style.opacity = '0';
        setTimeout(function() {
            backdrop.remove();
        }, 300);
    }

    // Clear flag that channel info is open
    window.channelInfoOpen = false;
    window.channelInfoServer = null;
    console.log('❌ CLEARED FLAG: window.channelInfoOpen = false');
}

// Show user profile when clicked
function showUserProfile(userId) {
    // Close the quick info modal first
    closeQuickInfo();
    
    // Then show the user profile using your existing function
    setTimeout(function() {
        if (typeof window.showOtherUserProfile === 'function') {
            window.showOtherUserProfile(userId);
        } else if (typeof showContactProfile === 'function') {
            showContactProfile(userId);
        } else {
            console.log('No profile function available for user:', userId);
        }
    }, 300);
}

// Load member count
async function loadQuickMemberCount(serverId) {
    try {
        const { data: members } = await supabase
            .from('server_members')
            .select('id')
            .eq('server_id', serverId);
        
        if (members) {
            const count = members.length || 0;
            const countEl = document.getElementById('quick-member-count');
            const inlineEl = document.getElementById('members-count-inline');
            if (countEl) {
                countEl.textContent = count + ' ' + (count === 1 ? 'member' : 'members');
            }
            if (inlineEl) {
                inlineEl.textContent = count.toString();
            }
        }
    } catch (error) {
        console.error('Error loading member count:', error);
    }
}

// Close and show settings helper
function closeAndShowSettings() {
    closeQuickInfo();
    setTimeout(function() {
        if (currentServer && typeof showChannelSettings === 'function') {
            showChannelSettings(currentServer);
        }
    }, 300);
}

// Export all functions
window.showQuickChannelInfo = showQuickChannelInfo;
window.toggleBioExpand = toggleBioExpand;
window.showMembersInPanel = showMembersInPanel;
window.hideMembersPanel = hideMembersPanel;
window.closeQuickInfo = closeQuickInfo;
window.showUserProfile = showUserProfile;
window.closeAndShowSettings = closeAndShowSettings;
window.loadQuickMemberCount = loadQuickMemberCount;
window.displayChannelMessage = displayChannelMessage;
window.selectChannel = selectChannel;
window.loadChannelMessages = loadChannelMessages;

async function loadQuickMemberCount(serverId) {
    try {
        const { data: members, error } = await supabase
            .from('server_members')
            .select('id')
            .eq('server_id', serverId);
        
        if (!error && members) {
            const countEl = document.getElementById('quick-member-count');
            if (countEl) {
                countEl.textContent = `${members.length} ${members.length === 1 ? 'member' : 'members'}`;
            }
        }
    } catch (error) {
        console.error('Error loading member count:', error);
    }
}

// Export the function
window.showQuickChannelInfo = showQuickChannelInfo;

document.addEventListener('DOMContentLoaded', function() {
    console.log('🎮 Message input handlers delegated to event_handlers_setup.js');
    // REMOVED: Duplicate handlers - event_handlers_setup.js already handles this properly
    // This was causing sendMessage() to be called multiple times
});

console.log('ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬ ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¦ SERVER SYSTEM FULLY LOADED - COMPLETE WITH ALL FEATURES!');