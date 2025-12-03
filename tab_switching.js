// COMPLETE TAB SWITCHING SYSTEM - FAST & SMOOTH

let currentActiveTab = 'all';
let isTabSwitching = false;

// =====================================================
// FORCE CLEAN SERVER AVATARS
// =====================================================

function forceCleanServerAvatars() {
    // DISABLED - This function was removing real profile pictures!
    // Server avatars now use background-image and should NEVER be cleaned
    
    return;
}

window.forceCleanServerAvatars = forceCleanServerAvatars;

// =====================================================
// CLEAN AVATARS BEFORE TAB SWITCH
// =====================================================

function cleanAvatarsBeforeTabSwitch() {
    
    
    // DO NOT clean server avatars - they use background-image and stay permanent!
    // forceCleanServerAvatars(); // REMOVED - was breaking PFPs
    
    // Avatar removed - no avatar needed
}

// =====================================================
// CLEAN EXIT FROM SERVER VIEW
// =====================================================

function cleanExitFromServerView() {
    
    
    window.currentServer = null;
    window.currentChannel = null;
    window.currentChannelId = null;
    window.activeChannelId = null;
    
    const serverInputContainer = document.getElementById('server-input-container');
    if (serverInputContainer) {
        serverInputContainer.style.display = 'none';
        serverInputContainer.remove();
    }
    
    if (window.channelRealtimeSubscription) {
        window.channelRealtimeSubscription.unsubscribe();
        window.channelRealtimeSubscription = null;
    }
    
    // DO NOT clean server avatars - they stay permanent!
    // forceCleanServerAvatars(); // REMOVED - was breaking PFPs
}

// =====================================================
// CHANNELS TAB
// =====================================================

async function switchToChannelsTab() {
    // Only block if we're already switching AND not already on channels tab
    if (isTabSwitching && currentActiveTab !== 'channels') {
        console.log('Already switching tabs, ignoring click');
        return;
    }

    isTabSwitching = true;
    currentActiveTab = 'channels';

    // CRITICAL: Save tab state to localStorage for persistence after refresh
    localStorage.setItem('activeTab', 'channels');

    cleanAvatarsBeforeTabSwitch();

    updateTabStyling('show-servers');

    // IMMEDIATELY load and show servers
    // First ensure server system is initialized if not already
    if (!window.serverSystemReady && typeof window.initializeServerSystem === 'function') {
        console.log('📱 Initializing server system on channels tab...');
        await window.initializeServerSystem();
    }

    // Now show the servers
    if (window.serverSystem && window.serverSystem.showServersList) {
        console.log('📱 Loading channels immediately on tab switch...');
        window.serverSystem.showServersList(true);
    } else if (window.showServersList) {
        window.showServersList(true);
    }

    // CRITICAL: Check if we're currently viewing a contact (based on URL state)
    const isViewingContact = window.currentViewState?.type === 'contact';

    // CRITICAL: Don't clear channel context if we're in a channel!
    // Don't clear contact context if we're viewing a contact!
    if (window.currentActiveContact && !isViewingContact) {
        window.currentActiveContact = null;
        window.currentContactId = null;
    }

    // CRITICAL: Clear any contacts from the list (but keep them if viewing a contact)
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        if (isViewingContact) {
            // Hide contact items visually but don't remove them (user is viewing a contact)
            contactsList.querySelectorAll('.conversation-item:not(.server-item)').forEach(item => {
                item.style.display = 'none';
            });
        } else {
            // Remove ALL contact items (user is not viewing a contact)
            contactsList.querySelectorAll('.conversation-item:not(.server-item)').forEach(item => {
                item.remove();
            });
        }
    }

    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        // Show input if we're in a channel OR loading a channel, hide if not
        if (window.currentChannelId || inputContainer.classList.contains('channel-active') || window._loadingChannel) {
            // In a channel OR loading a channel - SHOW the input
            inputContainer.style.cssText = 'display: block !important; visibility: visible !important; opacity: 1 !important;';
            inputContainer.classList.add('active');
            inputContainer.classList.add('channel-active');
        } else if (!isViewingContact) {
            // Not in channel or contact - hide it
            inputContainer.style.display = 'none';
            inputContainer.style.visibility = 'hidden';
        }
    }

    const serverInputContainer = document.getElementById('server-input-container');
    if (serverInputContainer) {
        serverInputContainer.style.display = 'none';
    }

    // CRITICAL FIX: Keep messages container and chat header visible if we're in a channel OR loading a channel OR viewing a contact
    if (window.currentChannelId || window._loadingChannel || isViewingContact) {
        const messagesContainer = document.getElementById('messages-container');
        if (messagesContainer) {
            messagesContainer.style.cssText = `display: flex !important; visibility: visible !important; opacity: 1 !important;`;
            messagesContainer.classList.add('active');
        }

        const chatHeader = document.getElementById('chat-header');
        if (chatHeader) {
            chatHeader.style.cssText = `display: flex !important; visibility: visible !important; opacity: 1 !important;`;
        }

        // Hide empty state when channel or contact is active
        const emptyState = document.getElementById('empty-chat-state');
        if (emptyState) {
            emptyState.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
        }
    }

    // Only clear contact selection if switching FROM a contact
    if (window.currentActiveContact) {
        const contactElement = document.querySelector(`.conversation-item[data-name="${window.currentActiveContact}"]`);
        if (contactElement) {
            contactElement.classList.remove('active');
            contactElement.style.background = '';
        }
    }

    // Make sure contacts list is visible
    if (contactsList) {
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';
    }

    hideAllEmptyStates();
    showBottomContactsBtn();

    // CRITICAL: Reset flag IMMEDIATELY so next click isn't blocked
    isTabSwitching = false;

    // CRITICAL: Only load servers if the list is empty or not already showing servers
    // This prevents the list from refreshing when clicking on a channel
    const hasServersAlreadyLoaded = contactsList &&
                                     contactsList.querySelectorAll('.server-item').length > 0;

    if (!hasServersAlreadyLoaded) {
        console.log('📋 Loading servers list (first time or after clearing)');
        // Load servers
        if (typeof window.showServersList === 'function') {
            window.showServersList();
        } else {
            showChannelsFallback();
        }

        // CRITICAL FIX: Restore server avatars after showing the list
        setTimeout(() => {
            restoreServerAvatarsAfterChannelSwitch();
        }, 100);
    } else {
        console.log('✅ Servers already loaded, skipping refresh to preserve hover states');
    }
}

// NEW FUNCTION: Restore avatars when switching to Channels tab
function restoreServerAvatarsAfterChannelSwitch() {
    if (!window.userServers) return;
    
    
    
    window.userServers.forEach(server => {
        const serverItem = document.querySelector(`[data-server-id="${server.id}"]`);
        if (!serverItem) return;

        const avatar = serverItem.querySelector('.server-avatar');
        if (!avatar) return;

        const hasRealIcon = server.icon_url &&
                           !server.icon_url.includes('placeholder') &&
                           !server.icon_url.includes('default');

        if (hasRealIcon) {
            // Force the avatar to show the profile picture
            avatar.style.backgroundImage = `url('${server.icon_url}')`;
            avatar.style.backgroundColor = 'transparent';
            avatar.style.backgroundSize = 'cover';
            avatar.style.backgroundPosition = 'center';
            avatar.textContent = '';
            avatar.innerHTML = '';

        }
    });
}

function showChannelsFallback() {
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) return;
    
    // Completely empty - no text, no buttons, nothing
    contactsList.innerHTML = ``;
}

// =====================================================
// ALL TAB - NO RELOAD, MIXED SERVERS & CONTACTS
// =====================================================

async function switchToAllTab() {
    console.log('🚀 Starting switchToAllTab at', new Date().toISOString());

    // CRITICAL: Prevent multiple simultaneous calls
    if (window._switchToAllTabRunning) {
        console.log('⚠️ switchToAllTab already running, skipping duplicate call');
        return;
    }
    window._switchToAllTabRunning = true;

    // Set state
    isTabSwitching = true;
    currentActiveTab = 'all';
    localStorage.setItem('activeTab', 'all');

    // Get contacts list element
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) {
        console.error('❌ No contacts list element found!');
        isTabSwitching = false;
        window._switchToAllTabRunning = false;
        return;
    }

    // CRITICAL: Ensure loading message stays visible
    const existingIndicator = contactsList.querySelector('#initial-loading-indicator');
    if (!existingIndicator) {
        console.log('📍 Adding loading indicator at', new Date().toISOString());
        contactsList.innerHTML = '<div id="initial-loading-indicator" style="display: flex; align-items: center; justify-content: center; padding: 40px 20px; color: rgba(255, 255, 255, 0.5); font-size: 14px;">Loading...</div>';
    } else {
        console.log('✅ Loading indicator already present at', new Date().toISOString());
    }

    // DEBUG: Check loading message every 100ms
    const loadingCheckInterval = setInterval(() => {
        const indicator = document.querySelector('#initial-loading-indicator');
        if (!indicator) {
            console.warn('⚠️ Loading indicator disappeared at', new Date().toISOString());
        }
    }, 100);

    // CRITICAL: Load servers AND contacts IN PARALLEL for faster page refresh
    console.log('📡 Loading servers and contacts simultaneously...');
    const parallelStartTime = Date.now();
    let serverStartTime = null;
    let contactsStartTime = null;
    let serverEndTime = null;
    let contactsEndTime = null;

    // Track load timings globally for verification
    window.lastLoadTimings = {};

    // Create promises for parallel loading
    const loadPromises = [];

    // Promise 1: Initialize and load servers
    let serversPromise = null;
    if (window.currentUser) {
        serverStartTime = Date.now();
        window.lastLoadTimings.serversStart = serverStartTime;
        console.log('📡 Starting server system load at:', new Date(serverStartTime).toISOString());

        // Create a promise that ensures servers are loaded
        serversPromise = (async () => {
            try {
                // Initialize if needed OR load servers
                if ((window.needsServerInit || !window.serverSystemReady) && typeof window.initializeServerSystem === 'function') {
                    console.log('🔧 Fully initializing server system...');
                    await window.initializeServerSystem();
                    window.needsServerInit = false;
                } else if (typeof window.loadUserServers === 'function') {
                    console.log('📡 Loading servers from database...');
                    await window.loadUserServers();
                }

                console.log('✅ Server system ready! Servers loaded:', window.userServers ? window.userServers.length : 0);
                serverEndTime = Date.now();
                window.lastLoadTimings.serversEnd = serverEndTime;
                console.log(`📊 Servers loaded in ${serverEndTime - serverStartTime}ms`);
                return window.userServers || [];
            } catch (err) {
                console.error('❌ Error with server system:', err);
                serverEndTime = Date.now();
                window.lastLoadTimings.serversEnd = serverEndTime;
                return [];
            }
        })();

        loadPromises.push(serversPromise);
    } else {
        console.log('⚠️ No currentUser for server loading');
    }

    // Promise 2: Load contacts if we have a user (prepare the promise early)
    let contactsPromise = null;
    let contactsData = null;
    if (window.currentUser && typeof window.supabase !== 'undefined') {
        contactsStartTime = Date.now();
        window.lastLoadTimings.contactsStart = contactsStartTime;
        console.log('📞 Starting contacts load at:', new Date(contactsStartTime).toISOString());

        // Show if truly parallel (should be within a few milliseconds)
        if (serverStartTime) {
            const timeDiff = Math.abs(contactsStartTime - serverStartTime);
            const isParallel = timeDiff < 50; // Within 50ms means parallel
            console.log(`⏱️ ${isParallel ? '✅ PARALLEL' : '❌ SEQUENTIAL'} - Time between starts: ${timeDiff}ms`);
        }
        // Load contacts from user_contacts table (the correct table)
        contactsPromise = supabase
            .from('user_contacts')
            .select('*')
            .eq('user_id', window.currentUser.id)
            .order('created_at', { ascending: false })
            .then(result => {
                contactsData = result;
                contactsEndTime = Date.now();
                window.lastLoadTimings.contactsEnd = contactsEndTime;
                console.log(`✅ Contacts loaded! Count: ${result.data ? result.data.length : 0}`);
                console.log(`📊 Contacts loaded in ${contactsEndTime - contactsStartTime}ms`);
                return result;
            })
            .catch(err => {
                console.error('❌ Error loading contacts:', err);
                contactsEndTime = Date.now();
                window.lastLoadTimings.contactsEnd = contactsEndTime;
                return { data: null, error: err };
            });
        loadPromises.push(contactsPromise);
    }

    // Wait for BOTH servers and contacts to load in parallel
    console.log('⏳ Waiting for both servers and contacts to load...');
    const loadResults = await Promise.all(loadPromises);
    const totalLoadTime = Date.now() - parallelStartTime;
    console.log(`✅ Both servers and contacts loaded successfully in ${totalLoadTime}ms!`);

    // Extract the results
    if (serversPromise) {
        const serverData = loadResults[loadPromises.indexOf(serversPromise)];
        console.log(`📊 Servers loaded: ${serverData ? serverData.length : 0}`);
    }
    if (contactsPromise && !contactsData) {
        contactsData = loadResults[loadPromises.indexOf(contactsPromise)];
        console.log(`📊 Contacts loaded: ${contactsData?.data ? contactsData.data.length : 0}`);
    }

    // Show timing summary
    console.log('⏱️ PARALLEL LOADING SUMMARY:');
    console.log(`   • Total time: ${totalLoadTime}ms`);
    console.log(`   • Started at same time: ${Math.abs((contactsStartTime || 0) - (serverStartTime || 0)) < 50 ? '✅ YES' : '❌ NO'}`);
    console.log(`   • Time saved by parallel loading: ~${totalLoadTime/2}ms (estimated)`);

    cleanAvatarsBeforeTabSwitch();
    updateTabStyling('show-both');

    // CRITICAL: Don't clear active contact/channel - preserve the current view!
    // User should be able to switch tabs without losing their active conversation

    const serverInputContainer = document.getElementById('server-input-container');
    if (serverInputContainer) {
        serverInputContainer.style.display = 'none';
    }

    // CRITICAL: Keep input visible if we're in a channel OR loading a channel
    const inputContainer = document.getElementById('input-container');
    if (inputContainer && (window.currentChannelId || window._loadingChannel)) {
        // Ensure input stays visible when in All tab and in a channel OR loading a channel
        inputContainer.style.cssText = `display: block !important; visibility: visible !important; opacity: 1 !important;`;
        inputContainer.classList.add('active');
        inputContainer.classList.add('channel-active');
    }

    // CRITICAL FIX: Keep messages container and chat header visible if we're in a channel OR loading a channel
    if (window.currentChannelId || window._loadingChannel) {
        const messagesContainer = document.getElementById('messages-container');
        if (messagesContainer) {
            messagesContainer.style.cssText = `display: flex !important; visibility: visible !important; opacity: 1 !important;`;
            messagesContainer.classList.add('active');
        }

        const chatHeader = document.getElementById('chat-header');
        if (chatHeader) {
            chatHeader.style.cssText = `display: flex !important; visibility: visible !important; opacity: 1 !important;`;
        }

        // Hide empty state when channel is active
        const emptyState = document.getElementById('empty-chat-state');
        if (emptyState) {
            emptyState.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
        }
    }

    hideAllEmptyStates();
    showBottomContactsBtn();

    // Fetch last messages for all servers
    const currentUserId = window.currentUser?.id;
    let lastMessagesByServer = {};

    if (currentUserId && window.userServers && window.userServers.length > 0) {
        try {
            const serverIds = window.userServers.map(s => s.id);
            const { data: channels } = await supabase
                .from('server_channels')
                .select('*')
                .in('server_id', serverIds);
            if (channels && channels.length > 0) {
                const channelIds = channels.map(c => c.id);

                const { data: messages } = await supabase
                    .from('channel_messages')
                    .select('*, is_system_message, system_message_type')
                    .in('channel_id', channelIds)
                    .order('created_at', { ascending: false });

                // Fetch sender profiles for messages
                if (messages && messages.length > 0) {
                    const senderIds = [...new Set(messages.map(m => m.sender_id))];
                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('id, username, profile_picture')
                        .in('id', senderIds);

                    if (profiles) {
                        messages.forEach(msg => {
                            msg.profiles = profiles.find(p => p.id === msg.sender_id);
                        });
                    }
                }

                if (messages) {
                    const messagesByChannel = {};
                    messages.forEach(msg => {
                        if (!messagesByChannel[msg.channel_id]) {
                            messagesByChannel[msg.channel_id] = msg;
                        }
                    });

                    channels.forEach(channel => {
                        const msg = messagesByChannel[channel.id];
                        if (msg) {
                            if (!lastMessagesByServer[channel.server_id] ||
                                new Date(msg.created_at) > new Date(lastMessagesByServer[channel.server_id].created_at)) {
                                lastMessagesByServer[channel.server_id] = msg;
                            }
                        }
                    });
                }
            }
        } catch (error) {

        }
    }
    
    // ALWAYS load fresh - don't check for existing content
    // This ensures "Loading..." stays visible until everything is ready
    const hasContactsLoaded = false;

    if (false) {  // Disable this path - always use the loading path
        
        
        // Show all existing contacts
        existingContacts.forEach(contact => {
            contact.style.display = 'flex';
        });

        // FIXED: Mix servers and contacts together (no separator)
        const allItems = [];
        
        // Get servers
        if (typeof window.userServers !== 'undefined' && window.userServers.length > 0) {
            window.userServers.forEach(server => {
                allItems.push({
                    type: 'server',
                    data: server,
                    timestamp: server.created_at || new Date(0)
                });
            });
        }

        // Get contacts
        existingContacts.forEach(contact => {
            const timestamp = contact.dataset.lastMessageTime || new Date(0);
            allItems.push({
                type: 'contact',
                element: contact,
                timestamp: timestamp
            });
        });

        // Sort by timestamp (newest first)
        allItems.sort((a, b) => {
            const timeA = new Date(a.timestamp).getTime();
            const timeB = new Date(b.timestamp).getTime();
            return timeB - timeA;
        });

        // Build all content in a fragment FIRST (keep loading visible)
        const fragment = document.createDocumentFragment();

        allItems.forEach(item => {
            if (item.type === 'server') {
                // Create server item
                const serverItem = document.createElement('div');
                serverItem.className = 'conversation-item server-item';
                serverItem.dataset.serverId = item.data.id;
                serverItem.dataset.isServer = 'true';
                serverItem.dataset.itemType = 'server';
                
                const serverColor = generateConsistentColor(item.data.id);
                
                let avatarHtml = '';
                const hasRealIcon = item.data.icon_url && 
                                    !item.data.icon_url.includes('placeholder') &&
                                    !item.data.icon_url.includes('default');

                if (hasRealIcon) {
                    avatarHtml = `
                        <div class="user-avatar server-avatar" style="
                            width: 48px !important;
                            height: 48px !important;
                            min-width: 48px !important;
                            min-height: 48px !important;
                            border-radius: 50%;
                            background-image: url('${item.data.icon_url}');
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
                        ">${item.data.name.substring(0, 2).toUpperCase()}</div>`;
                }

                // Build last message HTML
                const lastMsg = lastMessagesByServer[item.data.id];
                let lastMessageHTML = '';
                let timeText = '';

                if (lastMsg && lastMsg.content && lastMsg.content.trim() !== '') {
                    let msgContent = lastMsg.content || '';
                    if (msgContent.length > 30) {
                        msgContent = msgContent.substring(0, 30) + '...';
                    }

                    msgContent = msgContent

                    // Only show timestamp for NON-system messages (actual user messages)
                    if (!lastMsg.is_system_message) {
                        const msgDate = new Date(lastMsg.created_at);
                        const now = new Date();
                        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                        const yesterday = new Date(today);
                        yesterday.setDate(yesterday.getDate() - 1);
                        const msgDateOnly = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());

                        if (msgDateOnly.getTime() === today.getTime()) {
                            timeText = msgDate.toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                                hour12: true
                            });
                        } else if (msgDateOnly.getTime() === yesterday.getTime()) {
                            timeText = 'Yesterday';
                        } else {
                            timeText = msgDate.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric'
                            });
                        }
                    }

                    if (lastMsg.sender_id === currentUserId && !lastMsg.is_system_message) {
                        const checkmarkUrl = lastMsg.is_read === true
                            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

                        lastMessageHTML = `<span style="display: inline-block; position: relative; padding-right: 18px; width: 100%; color: #5dade2;">${msgContent}<img src="${checkmarkUrl}" style="width: 14px !important; height: 14px !important; position: absolute !important; right: 0 !important; top: 50% !important; transform: translateY(-50%) !important; filter: brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%) !important; display: inline-block !important; opacity: 1 !important; visibility: visible !important;" class="contact-checkmark" data-message-id="${lastMsg.id}" data-is-read="${lastMsg.is_read}"></span>`;
                    } else if (lastMsg.is_system_message) {
                        lastMessageHTML = `<span style="font-weight: 400; color: rgba(255, 255, 255, 0.4);">${msgContent}</span>`;
                    } else {
                        const username = lastMsg.profiles?.username || 'Unknown';
                        lastMessageHTML = `<span style="font-weight: 400; color: #5dade2;">${username}: ${msgContent}</span>`;
                    }
                } else {
                    // Show "No messages yet" for channels with no messages
                    lastMessageHTML = '<span style="font-weight: 400; color: #666;">No messages yet</span>';
                }

                // Check if server has description/bio to display as additional info
                const serverDescription = item.data.description || item.data.bio || '';
                const truncatedDescription = serverDescription ? serverDescription.substring(0, 50) + (serverDescription.length > 50 ? '...' : '') : '';

                // Create server name HTML with optional description
                const serverNameHTML = truncatedDescription
                    ? `<div style="display: flex; flex-direction: column;">
                        <div class="contact-name">${escapeHtml(item.data.name)}</div>
                        <div class="server-description" style="font-size: 11px; color: #6b7280; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${escapeHtml(truncatedDescription)}</div>
                      </div>`
                    : `<div class="contact-name">${escapeHtml(item.data.name)}</div>`;

                serverItem.innerHTML = `
                    ${avatarHtml}
                    <div class="contact-info" style="flex: 1; margin-left: 12px;">
                        <div class="contact-header" style="display: flex; justify-content: space-between; align-items: center;">
                            ${serverNameHTML}
                            <div class="contact-time">${timeText}</div>
                        </div>
                        <div class="contact-last-message" style="margin-top: 2px;" data-server-id="${item.data.id}">
                            ${lastMessageHTML}
                        </div>
                    </div>`;

                serverItem.onmouseover = function() {
                    if (!this.classList.contains('active')) {
                        this.style.background = 'rgba(255, 255, 255, 0.05)'; // Subtle white hover
                    }
                };
                serverItem.onmouseout = function() {
                    if (!this.classList.contains('active')) {
                        this.style.background = '';
                    }
                };

                serverItem.onclick = function() {
                    // Remove active from all items
                    document.querySelectorAll('.conversation-item').forEach(i => {
                        i.classList.remove('active');
                        i.style.background = '';
                    });
                    // Add active to this item
                    this.classList.add('active');
                    this.style.background = 'rgba(255, 255, 255, 0.08)'; // Subtle white indication

                    if (typeof window.openServer === 'function') {
                        window.openServer(item.data);
                    }
                };

                fragment.appendChild(serverItem);
            } else {
                // Append existing contact element
                fragment.appendChild(item.element);
            }
        });

        // ATOMIC SWAP: Clear loading and replace with all content at once
        contactsList.innerHTML = '';
        contactsList.appendChild(fragment);
    } else {
        // DON'T clear innerHTML here - keep "Loading..." visible until everything is ready
        console.log('🔄 Loading all data while keeping Loading... visible');

        // Load contacts and servers IN MEMORY first
        const allContactElements = [];
        const allServerElements = [];

        // Step 1: Use the contacts we ALREADY loaded in parallel
        if (contactsData) {
            try {
                console.log('📞 Processing pre-loaded contacts...');
                const { data: contacts, error } = contactsData;

                console.log(`✅ Found ${contacts ? contacts.length : 0} contacts in contacts table`);

                if (!error && contacts && contacts.length > 0) {
                    // Filter out inactive contacts
                    const activeContacts = contacts.filter(c => c.is_active !== false);

                    // Get contact usernames
                    const contactUsernames = activeContacts.map(c => c.contact_username).filter(Boolean);

                    // Load profiles for all contacts
                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('*')
                        .in('username', contactUsernames);

                    const profileMap = {};
                    if (profiles) {
                        profiles.forEach(profile => {
                            profileMap[profile.username] = profile;
                        });
                    }

                    // Step 2: Get ALL messages for ALL contacts in ONE query (much faster!)
                    console.log('📨 Loading last messages for all contacts...');
                    const { data: messages, error: msgError } = await supabase
                        .from('messages')
                        .select('*')
                        .or(`sender_id.eq.${window.currentUser.id},receiver_id.eq.${window.currentUser.id}`)
                        .order('created_at', { ascending: false });

                    console.log(`📊 Found ${messages ? messages.length : 0} total messages`);

                    // Group messages by contact username
                    const messagesByContact = {};
                    if (messages && messages.length > 0) {
                        messages.forEach(msg => {
                            let contactUsername = null;

                            if (msg.sender_id === window.currentUser.id) {
                                // We sent this message - receiver is the contact
                                contactUsername = msg.receiver_username;
                            } else {
                                // We received this message - sender is the contact
                                contactUsername = msg.sender_username;
                            }

                            // Only use the first (most recent) message for each contact
                            if (contactUsername && !messagesByContact[contactUsername]) {
                                messagesByContact[contactUsername] = msg;
                            }
                        });
                        console.log(`📊 Messages grouped for ${Object.keys(messagesByContact).length} contacts`);
                    }

                    console.log('🔨 Building contact elements in memory...');
                    // Step 3: Build all contact elements from user_contacts data
                    for (const contact of activeContacts) {
                        const username = contact.contact_username;
                        const profile = profileMap[username];
                        const lastMsg = messagesByContact[username] || null;

                        // Create contact element
                        const contactEl = document.createElement('div');
                        contactEl.className = 'conversation-item';
                        contactEl.dataset.name = username;

                        // Build avatar
                        let avatarHtml = '';
                        if (profile?.profile_picture) {
                            avatarHtml = `<div class="user-avatar" style="
                                width: 48px !important; height: 48px !important;
                                border-radius: 50% !important;
                                background-image: url('${profile.profile_picture}') !important;
                                background-size: cover !important;
                                background-position: center !important;
                                flex-shrink: 0 !important;">
                            </div>`;
                        } else {
                            const initial = username ? username[0].toUpperCase() : '';
                            avatarHtml = `<div class="user-avatar" style="
                                width: 48px !important; height: 48px !important;
                                border-radius: 50% !important;
                                background-color: #6B7280 !important;
                                color: white !important;
                                display: flex !important;
                                align-items: center !important;
                                justify-content: center !important;
                                font-weight: 600 !important;
                                font-size: 18px !important;
                                flex-shrink: 0 !important;">
                                ${initial}
                            </div>`;
                        }

                        // Build last message display
                        let lastMessageHTML = 'Click to start chatting';
                        let timeText = '';

                        if (lastMsg) {
                            let displayContent = lastMsg.content || '';
                            if (displayContent.length > 30) {
                                displayContent = displayContent.substring(0, 30) + '...';
                            }

                            // Format time
                            const msgDate = new Date(lastMsg.created_at);
                            const now = new Date();
                            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

                            if (msgDate.toDateString() === today.toDateString()) {
                                timeText = msgDate.toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true
                                });
                            } else {
                                timeText = msgDate.toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric'
                                });
                            }

                            lastMessageHTML = displayContent;
                            contactEl.dataset.lastMessageTime = lastMsg.created_at;
                        }

                        contactEl.innerHTML = avatarHtml + `
                            <div class="contact-info" style="flex: 1; margin-left: 12px;">
                                <div class="contact-header" style="display: flex; justify-content: space-between; align-items: center;">
                                    <div class="contact-name">${username}</div>
                                    <div class="contact-time">${timeText}</div>
                                </div>
                                <div class="contact-last-message" style="margin-top: 2px;">
                                    ${lastMessageHTML}
                                </div>
                            </div>
                        `;

                        contactEl.onclick = () => {
                            if (typeof window.selectContact === 'function') {
                                window.selectContact(username);
                            }
                        };

                        allContactElements.push(contactEl);
                    }
                    console.log(`✅ Built ${allContactElements.length} contact elements`);
                } else if (!error && (!contacts || contacts.length === 0)) {
                    // Step 2B: Try loading from messages table as fallback
                    console.log('🔄 No contacts in contacts table, checking messages table...');

                    const { data: messages } = await supabase
                        .from('messages')
                        .select('*')
                        .or(`sender_id.eq.${window.currentUser.id},receiver_id.eq.${window.currentUser.id}`)
                        .order('created_at', { ascending: false });

                    if (messages && messages.length > 0) {
                        // Get unique contact usernames from messages
                        const contactUsernames = new Set();
                        const messagesByContact = {};

                        messages.forEach(msg => {
                            const contactName = msg.sender_id === window.currentUser.id
                                ? msg.receiver_username
                                : msg.sender_username;

                            if (contactName && contactName !== window.currentUser.email?.split('@')[0]) {
                                contactUsernames.add(contactName);
                                if (!messagesByContact[contactName]) {
                                    messagesByContact[contactName] = msg;
                                }
                            }
                        });

                        console.log(`📨 Found ${contactUsernames.size} contacts from messages`);

                        // Build contact elements from messages
                        for (const contactName of contactUsernames) {
                            if (typeof createContactElementWithMessage === 'function') {
                                const lastMsg = messagesByContact[contactName] || null;
                                const contactEl = createContactElementWithMessage(contactName, lastMsg);
                                if (contactEl) {
                                    allContactElements.push(contactEl);
                                }
                            }
                        }

                        console.log(`✅ Built ${allContactElements.length} contact elements from messages`);
                    } else {
                        console.log('📭 No messages found either');
                    }
                }
            } catch (err) {
                console.error('Error loading contacts:', err);
            }
        }

        // Step 4: Build servers in memory
        console.log('🌐 Building server/channel elements in memory...');
        console.log('📊 Current window.userServers status:', {
            exists: typeof window.userServers !== 'undefined',
            count: window.userServers ? window.userServers.length : 0,
            servers: window.userServers ? window.userServers.map(s => s.name) : []
        });

        if (typeof window.userServers !== 'undefined' && window.userServers && window.userServers.length > 0) {
            console.log(`✅ Building ${window.userServers.length} server elements...`);
            window.userServers.forEach((server, index) => {
                console.log(`  📦 Building server ${index + 1}/${window.userServers.length}: ${server.name}`);
                const serverItem = document.createElement('div');
                serverItem.className = 'conversation-item server-item';
                serverItem.dataset.serverId = server.id;
                serverItem.dataset.isServer = 'true';
                serverItem.dataset.itemType = 'server';
                
                const serverColor = generateConsistentColor(server.id);
                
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

                // Build last message HTML
                const lastMsg = lastMessagesByServer[server.id];
                let lastMessageHTML = '';
                let timeText = '';

                if (lastMsg && lastMsg.content && lastMsg.content.trim() !== '') {
                    let msgContent = lastMsg.content || '';
                    if (msgContent.length > 30) {
                        msgContent = msgContent.substring(0, 30) + '...';
                    }

                    msgContent = msgContent

                    // Only show timestamp for NON-system messages (actual user messages)
                    if (!lastMsg.is_system_message) {
                        const msgDate = new Date(lastMsg.created_at);
                        const now = new Date();
                        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                        const yesterday = new Date(today);
                        yesterday.setDate(yesterday.getDate() - 1);
                        const msgDateOnly = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());

                        if (msgDateOnly.getTime() === today.getTime()) {
                            timeText = msgDate.toLocaleTimeString('en-US', {
                                hour: 'numeric',
                                minute: '2-digit',
                                hour12: true
                            });
                        } else if (msgDateOnly.getTime() === yesterday.getTime()) {
                            timeText = 'Yesterday';
                        } else {
                            timeText = msgDate.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric'
                            });
                        }
                    }

                    if (lastMsg.sender_id === currentUserId && !lastMsg.is_system_message) {
                        const checkmarkUrl = lastMsg.is_read === true
                            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

                        lastMessageHTML = `<span style="display: inline-block; position: relative; padding-right: 18px; width: 100%; color: #5dade2;">${msgContent}<img src="${checkmarkUrl}" style="width: 14px !important; height: 14px !important; position: absolute !important; right: 0 !important; top: 50% !important; transform: translateY(-50%) !important; filter: brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%) !important; display: inline-block !important; opacity: 1 !important; visibility: visible !important;" class="contact-checkmark" data-message-id="${lastMsg.id}" data-is-read="${lastMsg.is_read}"></span>`;
                    } else if (lastMsg.is_system_message) {
                        lastMessageHTML = `<span style="font-weight: 400; color: rgba(255, 255, 255, 0.4);">${msgContent}</span>`;
                    } else {
                        const username = lastMsg.profiles?.username || 'Unknown';
                        lastMessageHTML = `<span style="font-weight: 400; color: #5dade2;">${username}: ${msgContent}</span>`;
                    }
                } else {
                    // Show "No messages yet" for channels with no messages
                    lastMessageHTML = '<span style="font-weight: 400; color: #666;">No messages yet</span>';
                }

                // Check if server has description/bio to display as additional info
                const serverDescription = server.description || server.bio || '';
                const truncatedDescription = serverDescription ? serverDescription.substring(0, 50) + (serverDescription.length > 50 ? '...' : '') : '';

                // Create server name HTML with optional description
                const serverNameHTML = truncatedDescription
                    ? `<div style="display: flex; flex-direction: column;">
                        <div class="contact-name">${escapeHtml(server.name)}</div>
                        <div class="server-description" style="font-size: 11px; color: #6b7280; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${escapeHtml(truncatedDescription)}</div>
                      </div>`
                    : `<div class="contact-name">${escapeHtml(server.name)}</div>`;

                serverItem.innerHTML = `
                    ${avatarHtml}
                    <div class="contact-info" style="flex: 1; margin-left: 12px;">
                        <div class="contact-header" style="display: flex; justify-content: space-between; align-items: center;">
                            ${serverNameHTML}
                            <div class="contact-time">${timeText}</div>
                        </div>
                        <div class="contact-last-message" style="margin-top: 2px;" data-server-id="${server.id}">
                            ${lastMessageHTML}
                        </div>
                    </div>`;

                serverItem.onmouseover = function() {
                    if (!this.classList.contains('active')) {
                        this.style.background = 'rgba(255, 255, 255, 0.05)'; // Subtle white hover
                    }
                };
                serverItem.onmouseout = function() {
                    if (!this.classList.contains('active')) {
                        this.style.background = '';
                    }
                };

                serverItem.onclick = function() {
                    // Remove active from all items
                    document.querySelectorAll('.conversation-item').forEach(i => {
                        i.classList.remove('active');
                        i.style.background = '';
                    });
                    // Add active to this item
                    this.classList.add('active');
                    this.style.background = 'rgba(255, 255, 255, 0.08)'; // Subtle white indication

                    if (typeof window.openServer === 'function') {
                        window.openServer(server);
                    }
                };

                allServerElements.push(serverItem);
            });
            console.log(`✅ Successfully built ${allServerElements.length} server elements`);
        } else {
            console.log('⚠️ No servers found to build elements for');
        }

        // Mix contacts and servers together by timestamp
        const allItems = [];

        // Add servers
        allServerElements.forEach(serverEl => {
            allItems.push({
                type: 'server',
                element: serverEl,
                timestamp: new Date(0) // Servers get default timestamp
            });
        });

        // Add contacts
        allContactElements.forEach(contactEl => {
            const timestamp = contactEl.dataset.lastMessageTime || new Date(0);
            allItems.push({
                type: 'contact',
                element: contactEl,
                timestamp: timestamp
            });
        });

        // Sort by timestamp (newest first)
        allItems.sort((a, b) => {
            const timeA = new Date(a.timestamp).getTime();
            const timeB = new Date(b.timestamp).getTime();
            return timeB - timeA;
        });

        // Step 5: Build final mixed list in fragment
        console.log('🔀 Mixing contacts and servers by timestamp...');
        console.log(`📊 Final count: ${allContactElements.length} contacts + ${allServerElements.length} servers = ${allItems.length} total items`);

        const finalFragment = document.createDocumentFragment();

        // Check if we have any items to display
        console.log(`🔍 Check: allItems.length = ${allItems.length}, allContactElements = ${allContactElements.length}, allServerElements = ${allServerElements.length}`);

        if (allItems.length > 0) {
            // We have items - ALWAYS show them!
            console.log(`✅ Adding ${allItems.length} items to display`);
            allItems.forEach(item => {
                finalFragment.appendChild(item.element);
            });
        } else {
            // No items - only show empty state if we never showed "Loading..."
            const hadLoadingIndicator = document.querySelector('#initial-loading-indicator') !== null;

            if (!hadLoadingIndicator) {
                console.log('📭 No contacts or servers - showing empty state');
                const emptyMessage = document.createElement('div');
                emptyMessage.id = 'sidebar-empty-state';
                emptyMessage.className = 'sidebar-empty-state';
                emptyMessage.style.cssText = `
                    text-align: center;
                    padding: 40px 20px;
                    color: rgba(255, 255, 255, 0.5);
                    font-size: 14px;
                `;
                emptyMessage.innerHTML = `
                    <p style="margin-bottom: 20px;">No contacts or channels yet</p>
                    <p style="font-size: 12px;">Join a server or start a conversation to begin</p>
                `;
                finalFragment.appendChild(emptyMessage);
            } else {
                console.log('📭 No items after loading - leaving sidebar empty (items may still be loading)');
            }
        }

        // Step 6: ATOMIC SWAP - This is the ONLY time we clear innerHTML
        console.log('🎯 ATOMIC SWAP: Replacing Loading... with all content at', new Date().toISOString());
        console.log(`🎯 Swapping in: ${allContactElements.length} contacts and ${allServerElements.length} servers/channels`);

        // Stop checking for loading indicator
        clearInterval(loadingCheckInterval);

        // CRITICAL: Remove any existing empty state messages before swap
        const existingEmptyState = contactsList.querySelector('#sidebar-empty-state, .sidebar-empty-state');
        if (existingEmptyState) {
            console.log('🗑️ Removing existing empty state message');
            existingEmptyState.remove();
        }

        // Do the atomic swap
        contactsList.innerHTML = '';
        contactsList.appendChild(finalFragment);

        // Make visible
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';

        // FINAL CHECK: If we have contacts or channels, ensure empty state is gone
        if (allContactElements.length > 0 || allServerElements.length > 0) {
            console.log('✅ Items loaded - ensuring empty state is removed');
            const emptyStateCheck = contactsList.querySelector('#sidebar-empty-state, .sidebar-empty-state');
            if (emptyStateCheck) {
                emptyStateCheck.remove();
                console.log('🗑️ Removed lingering empty state');
            }
        } else {
            // NO CONTACTS OR SERVERS - Show the empty state message
            console.log('📭 No contacts or servers found - showing empty state message');
            const emptyStateIndicator = document.getElementById('empty-state-indicator');
            if (!emptyStateIndicator) {
                // Create it if it doesn't exist
                const emptyDiv = document.createElement('div');
                emptyDiv.id = 'empty-state-indicator';
                emptyDiv.style.cssText = 'display: flex; align-items: center; justify-content: center; padding: 40px 20px; color: rgba(255, 255, 255, 0.4); font-size: 15px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif; font-weight: 400; user-select: none; -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; cursor: default;';
                emptyDiv.textContent = 'Nothing to see here...';
                contactsList.appendChild(emptyDiv);
            } else {
                // Make sure it's visible
                emptyStateIndicator.style.display = 'flex';
                emptyStateIndicator.style.visibility = 'visible';
                emptyStateIndicator.style.opacity = '1';
                contactsList.appendChild(emptyStateIndicator);
            }
        }

        console.log(`✅ COMPLETE: Displayed ${allContactElements.length} contacts and ${allServerElements.length} servers at`, new Date().toISOString());
    }

    // CRITICAL: Reset flags
    isTabSwitching = false;
    window._switchToAllTabRunning = false;

    // Use the new unified badge refresh system
    if (currentUserId && window.ChannelNotificationSystem) {

        await window.ChannelNotificationSystem.refreshBadges();
    }
}

// =====================================================
// CONTACTS TAB - CONTACTS ONLY
// =====================================================

async function switchToContactsTab() {
    // Only block if we're already switching AND not already on contacts tab
    if (isTabSwitching && currentActiveTab !== 'contacts') {
        console.log('Already switching tabs, ignoring click');
        return;
    }

    isTabSwitching = true;
    currentActiveTab = 'contacts';

    // CRITICAL: Save tab state to localStorage for persistence after refresh
    localStorage.setItem('activeTab', 'contacts');

    console.log('🔄 Switching to Contacts tab');

    cleanAvatarsBeforeTabSwitch();

    updateTabStyling('show-friends');

    // ========================================
    // CRITICAL: ALWAYS FORCE CLOSE EVERYTHING
    // ========================================

    // AGGRESSIVELY remove ALL modal overlays and backdrops
    document.querySelectorAll('.quick-channel-info-backdrop, .quick-channel-info, .members-panel').forEach(el => {
        if (el && el.parentNode) {
            el.style.transition = 'none';
            el.style.display = 'none';
            el.style.visibility = 'hidden';
            el.style.opacity = '0';
            el.parentNode.removeChild(el);
        }
    });

    // Restore body scroll
    document.body.style.overflow = '';

    // Force reflow to ensure all elements are removed
    void document.body.offsetHeight;

    // Reset margin
    const chatContainer = document.querySelector('.chat-container');
    if (chatContainer) {
        chatContainer.style.marginRight = '0';
    }
    
    // Reset server/channel state IMMEDIATELY
    window.currentServer = null;
    window.currentChannel = null;
    window.currentChannelId = null;
    window.activeChannelId = null;
    
    
    // Unsubscribe from channel realtime
    if (window.channelRealtimeSubscription) {
        window.channelRealtimeSubscription.unsubscribe();
        window.channelRealtimeSubscription = null;
        
    }
    
    // FORCE HIDE MESSAGES CONTAINER (but keep DOM structure intact)
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        messagesContainer.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
        // DO NOT clear innerHTML - we need messages-area to exist for contacts!
        const messagesArea = document.getElementById('messages-area');
        if (messagesArea) {
            messagesArea.innerHTML = ''; // Clear messages but keep the element
        }
        messagesContainer.classList.remove('active');
    }
    
    // FORCE HIDE CHAT HEADER
    const chatHeader = document.getElementById('chat-header');
    if (chatHeader) {
        chatHeader.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
        chatHeader.classList.remove('server-header');
        chatHeader.classList.add('contact-header');
        
    }
    
    // FORCE HIDE INPUT CONTAINER
    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        inputContainer.style.cssText = 'display: none !important; visibility: hidden !important; opacity: 0 !important;';
        inputContainer.classList.remove('active');
        
    }
    
    // REMOVE SERVER INPUT CONTAINER
    const serverInputContainer = document.getElementById('server-input-container');
    if (serverInputContainer) {
        serverInputContainer.remove();
        
    }
    
    // FORCE SHOW EMPTY STATE
    const emptyState = document.getElementById('empty-chat-state');
    if (emptyState) {
        emptyState.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important;';
        
    }
    
    // Remove ALL server header icons
    document.querySelectorAll('.server-header-icon, .header-icon, .members-icon, .server-menu-icon').forEach(icon => {
        icon.remove();
    });

    // Clear ALL server item selections
    document.querySelectorAll('.server-item, [data-is-server="true"]').forEach(item => {
        item.classList.remove('active');
        item.style.background = '';
    });
    
    
    hideAllEmptyStates();
    showBottomContactsBtn();
    
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) return;
    
    // CRITICAL: REMOVE ALL SERVER ITEMS FROM SIDEBAR
    contactsList.querySelectorAll('.server-item, [data-is-server="true"], [data-item-type="server"]').forEach(item => {
        item.remove();
    });

    // Remove ONLY separator divs, NOT loading messages or contacts
    Array.from(contactsList.children).forEach(child => {
        // Only remove if it's specifically a separator div and NOT a loading message or contact
        if (child.tagName === 'DIV' &&
            !child.classList.contains('conversation-item') &&
            !child.textContent.includes('Loading') &&
            child.style.borderTop) {
            child.remove();
        }
    });

    // Check if we're in URL restoration mode
    const isRestoringFromURL = window._restoringFromURL === true;

    // Check if contacts are already loaded
    const existingContacts = contactsList.querySelectorAll('.conversation-item:not(.server-item)');
    const hasContactsLoaded = existingContacts.length > 0;

    if (hasContactsLoaded) {
        console.log('Contacts already loaded, showing them');
        // Show all contacts
        existingContacts.forEach(contact => {
            contact.style.display = 'flex';
        });
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';
        isTabSwitching = false;
    } else if (!isRestoringFromURL) {
        console.log('No contacts loaded and not restoring, loading from database');

        // CRITICAL: Always load contacts from database when tab is shown and no contacts exist
        if (typeof loadFriendsToSidebar === 'function') {
            console.log('Calling loadFriendsToSidebar');
            await loadFriendsToSidebar(); // WAIT for contacts to fully load
            // NOW contacts are loaded, make tabs clickable
            isTabSwitching = false;
        } else {
            console.error('loadFriendsToSidebar function not found!');
            isTabSwitching = false;
        }
    } else {
        console.log('URL restoration mode, waiting...');
        contactsList.style.display = 'block';
        isTabSwitching = false;
    }

// DO NOT clean server avatars - they stay permanent now!
    // Server PFPs use background-image and never need cleaning

    // CRITICAL: Restore active contact highlighting
    setTimeout(() => {
        if (window.currentActiveContact) {
            const activeContact = document.querySelector(`.conversation-item[data-name="${window.currentActiveContact}"]`);
            if (activeContact) {
                // Remove active from all items first
                document.querySelectorAll('.conversation-item').forEach(item => {
                    item.classList.remove('active');
                    item.style.background = '';
                });

                // Set active on current contact
                activeContact.classList.add('active');
                activeContact.style.background = 'rgba(255, 255, 255, 0.08)'; // Subtle white indication


            }
        }
    }, 200);
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================

function updateTabStyling(activeTabId) {
    document.querySelectorAll('.telegram-tab').forEach(tab => {
        tab.style.color = 'rgba(255, 255, 255, 0.6)';
        tab.style.borderBottom = '2px solid transparent';
        tab.classList.remove('active');
    });

    const activeTab = document.getElementById(activeTabId);
    if (activeTab) {
        activeTab.style.color = '#005fa8';
        activeTab.style.borderBottom = '2px solid #005fa8';
        activeTab.classList.add('active');
    }
}

function hideAllEmptyStates() {
    const emptyContactsState = document.getElementById('empty-contacts-state');
    const emptyServersState = document.getElementById('empty-servers-state');
    
    if (emptyContactsState) emptyContactsState.style.display = 'none';
    if (emptyServersState) emptyServersState.style.display = 'none';
}

function showBottomContactsBtn() {
    const bottomBtn = document.getElementById('bottom-contacts-btn');
    if (bottomBtn) bottomBtn.style.display = 'block';
}

function hideBottomContactsBtn() {
    const bottomBtn = document.getElementById('bottom-contacts-btn');
    if (bottomBtn) bottomBtn.style.display = 'none';
}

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

window.switchToChannelsTab = switchToChannelsTab;
window.switchToAllTab = switchToAllTab;
window.switchToContactsTab = switchToContactsTab;
window.cleanExitFromServerView = cleanExitFromServerView;

window.userServers = window.userServers || [];

function attachTabClickHandlers() {
    
    
    const channelsTab = document.getElementById('show-servers');
    const allTab = document.getElementById('show-both');
    const contactsTab = document.getElementById('show-friends');
    
    if (channelsTab) {
        channelsTab.onclick = null;
        channelsTab.addEventListener('click', function(e) {
            e.preventDefault();
            switchToChannelsTab();
        });
    }

    if (allTab) {
        allTab.onclick = null;
        allTab.addEventListener('click', function(e) {
            e.preventDefault();
            switchToAllTab();
        });
    }

    if (contactsTab) {
        contactsTab.onclick = null;
        contactsTab.addEventListener('click', function(e) {
            e.preventDefault();
            switchToContactsTab();
        });
    }
}

document.addEventListener('DOMContentLoaded', function() {
    attachTabClickHandlers();
    setTimeout(attachTabClickHandlers, 500);

    // REMOVED: All tab switching logic - app_initialization_system.js handles loading now
    console.log('📍 Tab handlers attached, app initialization will handle loading');
});

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    attachTabClickHandlers();
}

function generateConsistentColor(serverId) {
    // Generate a consistent color based on server ID
    const colors = [
        '#7289DA', // Discord blurple
        '#43B581', // Green
        '#FAA61A', // Orange
        '#F04747', // Red
        '#747F8D', // Gray
        '#9B84EE', // Purple
        '#58B9FF', // Blue
        '#FF73FA', // Pink
        '#FFC107', // Amber
        '#00BCD4'  // Cyan
    ];
    
    // Use server ID to consistently pick a color
    let hash = 0;
    for (let i = 0; i < serverId.length; i++) {
        hash = serverId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % colors.length;
    return colors[index];
}

