// ==========================================
// APP INITIALIZATION SYSTEM - COMPLETE FIXED VERSION
// ==========================================

// Clear cache on startup
function clearCache() {
    console.log('Clearing cache for GitHub avatars');

    const keys = Object.keys(localStorage);
    keys.forEach(key => {
        try {
            const data = localStorage.getItem(key);
            if (data && data.includes('github') && data.includes('avatar')) {
                console.log('Removing cached GitHub avatar:', key);
                localStorage.removeItem(key);
            }
        } catch (e) {
            // Ignore parse errors
        }
    });
}

// Run immediately
clearCache();

// Check if DOM is already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}

// ==========================================
// PRELOAD PROFILE PICTURES
// ==========================================
async function preloadProfilePictures() {
    if (!currentUser) return;

    try {
        console.log('Preloading profile pictures');
        const { data: contacts } = await supabase
            .from('user_contacts')
            .select('contact_username')
            .eq('user_id', currentUser.id);

        if (contacts && contacts.length > 0) {
            const usernames = contacts.map(c => c.contact_username).filter(Boolean);

            const { data: profiles } = await supabase
                .from('profiles')
                .select('username, profile_picture')
                .in('username', usernames);

            if (profiles) {
                if (!window.profilePictureCache) {
                    window.profilePictureCache = new Map();
                }

                const preloadPromises = profiles.map(profile => {
                    if (profile.profile_picture) {

                        window.profilePictureCache.set(profile.username, profile.profile_picture);

                        return new Promise((resolve) => {
                            const img = new Image();
                            img.onload = () => resolve();
                            img.onerror = () => resolve();
                            img.src = profile.profile_picture;
                        });
                    }
                    return Promise.resolve();
                });

                await Promise.all(preloadPromises);
                console.log('Profile pictures preloaded:', profiles.length);
            }
        }
    } catch (error) {
        console.log('Error preloading profile pictures:', error);
    }
}

// ==========================================
// PRELOAD CLOSED DMs
// ==========================================
async function preloadClosedDMs() {
    if (!currentUser) return;

    try {
        console.log('Preloading closed DMs');
        const { data: inactiveContacts } = await supabase
            .from('user_contacts')
            .select('contact_username, friend_status')
            .eq('user_id', currentUser.id)
            .eq('is_active', false);

        const closedDMs = [];

        if (inactiveContacts) {
            inactiveContacts.forEach(contact => {
                if (contact.friend_status !== 'unfriended') {
                    closedDMs.push(contact.contact_username);
                }
            });
        }

        const localClosedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
        localClosedDMs.forEach(dm => {
            if (!closedDMs.includes(dm)) {
                closedDMs.push(dm);
            }
        });

        localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
        window.closedDMsList = new Set(closedDMs);
        console.log('Closed DMs loaded:', closedDMs.length);

    } catch (error) {
        console.log('Error loading closed DMs:', error);
        window.closedDMsList = new Set();
    }
}

// ==========================================
// ENSURE CURRENT USER PROFILE IS CACHED
// ==========================================
async function ensureCurrentUserProfileCached() {
    if (!currentUser || !window.userProfile) return;

    const variations = [
        window.userProfile.name,
        currentUser.email,
        currentUser.email.split('@')[0],
        'veiyontop@gmail'
    ];

    if (!window.userProfiles) window.userProfiles = {};

    variations.forEach(name => {
        if (name) {
            window.userProfiles[name] = {
                name: window.userProfile.name,
                profilePicture: window.userProfile.profilePicture
            };
        }
    });

    window.currentUserRealProfile = {
        name: window.userProfile.name,
        profilePicture: window.userProfile.profilePicture
    };

    console.log('Current user profile cached with variations');
}

// ==========================================
// REAL-TIME CONTACT LISTENER
// ==========================================
function setupRealtimeContactListener() {
    console.log('Setting up realtime contact listener');
    const channel = supabase.channel('contact-updates')
        .on('broadcast', { event: 'contact-selected' }, (payload) => {
            console.log('Contact selection broadcast received:', payload);

            const data = payload.payload;
            if (data.userId === currentUser.id && data.action === 'open-chat') {
                forceCreateContactNow(data.contactName, data.contactUserId);
            }
        })
        .subscribe();
}

async function forceCreateContactNow(contactName, contactUserId, profilePicture = null) {
        
    if (window._creatingContact === contactName) {
                return;
    }
    
    window._creatingContact = contactName;
    
    try {
        const currentUserName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'User';
        const currentUserEmail = window.currentUser?.email || '';
        
        const isCurrentUser = (contactName === currentUserName || 
                              contactName === currentUserEmail || 
                              contactName === currentUserEmail.split('@')[0] ||
                              contactName === 'veiyontop@gmail' || 
                              contactUserId === currentUser.id);
        
        if (isCurrentUser) {
            if (window.currentUserRealProfile?.profilePicture) {
                profilePicture = window.currentUserRealProfile.profilePicture;
                            } else if (window.userProfile?.profilePicture) {
                profilePicture = window.userProfile.profilePicture;
                            }
        }
        
        if (profilePicture) {
            if (!window.userProfiles) window.userProfiles = {};
            window.userProfiles[contactName] = {
                name: contactName,
                profilePicture: profilePicture
            };

            if (window.profileCache) {
                window.profileCache.set(contactName, {
                    name: contactName,
                    profilePicture: profilePicture
                });
            }

            if (!window.profilePictureCache) {
                window.profilePictureCache = new Map();
            }
            window.profilePictureCache.set(contactName, profilePicture);
        }
        
        const existingContact = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
        if (existingContact) {
                        if (isCurrentUser && window.currentUserRealProfile?.profilePicture) {
                const avatar = existingContact.querySelector('.user-avatar');
                if (avatar && !avatar.style.backgroundImage.includes(window.currentUserRealProfile.profilePicture)) {
                    avatar.style.cssText = `
                        width: 48px !important;
                        height: 48px !important;
                        border-radius: 50% !important;
                        background-image: url('${window.currentUserRealProfile.profilePicture}') !important;
                        background-size: cover !important;
                        background-position: center !important;
                        flex-shrink: 0 !important;
                    `;
                }
            }
            selectContact(contactName);
            return;
        }
        
        if (window.closedDMsList && window.closedDMsList.has(contactName)) {
            window.closedDMsList.delete(contactName);
            
            let closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
            closedDMs = closedDMs.filter(dm => dm !== contactName);
            localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
        }
        
        let contactsList = document.getElementById('contacts-list');
        if (!contactsList) return;
        
        const emptyState = document.getElementById('empty-contacts-state');
        if (emptyState) emptyState.style.display = 'none';
        
        let lastMessageInfo = null;
        try {
            const { data: messages } = await supabase
                .from('messages')
                .select('*')
                .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
                .or(`sender_id.eq.${contactUserId},receiver_id.eq.${contactUserId}`)
                .order('created_at', { ascending: false })
                .limit(1);

            if (messages && messages.length > 0) {
                const lastMsg = messages[0];
                lastMessageInfo = {
                    content: lastMsg.content,
                    timestamp: lastMsg.created_at,
                    isSentByMe: lastMsg.sender_id === currentUser.id,
                    isRead: lastMsg.is_read,
                    messageId: lastMsg.id
                };
            }
        } catch (error) {
            console.log('Error loading last message:', error);
        }
        
        const contact = document.createElement('div');
        contact.className = 'conversation-item active';
        contact.setAttribute('data-name', contactName);
        contact.style.cssText = 'display: flex !important; background: rgba(255,255,255,0.15);';
        
        let lastMessageHTML = 'Click to start chatting';
        let timeDisplay = '';
        
        if (lastMessageInfo && lastMessageInfo.content) {
            let displayContent = lastMessageInfo.content.length > 30 
                ? lastMessageInfo.content.substring(0, 30) + '...'
                : lastMessageInfo.content;
            
            const msgDate = new Date(lastMessageInfo.timestamp);
            const today = new Date();
            const isToday = msgDate.toDateString() === today.toDateString();
            
            if (isToday) {
                timeDisplay = msgDate.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true
                });
            } else {
                timeDisplay = msgDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                });
            }
            
            if (lastMessageInfo.isSentByMe) {
                const checkmarkUrl = lastMessageInfo.isRead 
                    ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                    : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
                
                lastMessageHTML = `${displayContent} <img src="${checkmarkUrl}" style="width: 14px !important; height: 14px !important; margin-left: 4px !important; vertical-align: middle !important; display: inline-block !important; filter: brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%) !important;" class="contact-checkmark" data-message-id="${lastMessageInfo.messageId}">`;
            } else {
                lastMessageHTML = `<span style="font-weight: normal;">${displayContent}</span>`;
            }
        }
        
        let avatarHtml = '';
        
        if (window.profilePictureCache && window.profilePictureCache.has(contactName)) {
            profilePicture = window.profilePictureCache.get(contactName);
        }
        
        if (isCurrentUser && (window.currentUserRealProfile?.profilePicture || window.userProfile?.profilePicture)) {
            const realPicture = window.currentUserRealProfile?.profilePicture || window.userProfile.profilePicture;
            avatarHtml = `<div class="user-avatar" style="
                width: 48px !important;
                height: 48px !important;
                border-radius: 50% !important;
                background-image: url('${realPicture}') !important;
                background-size: cover !important;
                background-position: center !important;
                flex-shrink: 0 !important;
            "></div>`;
        } else if (profilePicture) {
            avatarHtml = `<div class="user-avatar" style="
                width: 48px !important;
                height: 48px !important;
                border-radius: 50% !important;
                background-image: url('${profilePicture}') !important;
                background-size: cover !important;
                background-position: center !important;
                flex-shrink: 0 !important;
            "></div>`;
        } else {
            const initials = contactName ? contactName[0].toUpperCase() : '';
            avatarHtml = `<div class="user-avatar" style="
                width: 48px !important;
                height: 48px !important;
                border-radius: 50% !important;
                background-color: #6B7280 !important;
                color: white !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 600 !important;
                font-size: 18px !important;
                flex-shrink: 0 !important;
            ">${initials}</div>`;
        }
        
        contact.innerHTML = avatarHtml + `
            <div class="contact-info" style="flex: 1; margin-left: 12px;">
                <div class="contact-header" style="display: flex; justify-content: space-between; align-items: center;">
                    <div class="contact-name" style="font-weight: 600; font-size: 15px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${contactName}</div>
                    <div class="contact-time" style="font-size: 11px; color: #888;">${timeDisplay}</div>
                </div>
                <div class="contact-last-message" style="font-size: 13px; color: #888; font-weight: normal; display: flex; align-items: center;">
                    ${lastMessageHTML}
                </div>
            </div>
        `;
        
        contact.onclick = () => selectContact(contactName);
        
        contactsList.insertBefore(contact, contactsList.firstChild);
        
        selectContact(contactName);
        
    } finally {
        setTimeout(() => {
            if (window._creatingContact === contactName) {
                window._creatingContact = null;
            }
        }, 500);
    }
}

// ==========================================
// MESSAGE LISTENER WITH FRIENDSHIP STATUS UPDATE
// ==========================================

const processedMessages = new Map();

window.addEventListener('message', async function(event) {
    if (event.data.type === 'closeContactsPanel') {
        const contactsOverlay = document.getElementById('contacts-popup-overlay');
        if (contactsOverlay) {
            contactsOverlay.classList.remove('show');
        }
        const contactsIframe = document.querySelector('iframe[src*="Contacts.html"]');
        if (contactsIframe) {
            contactsIframe.style.display = 'none';
            setTimeout(() => {
                contactsIframe.style.display = '';
            }, 500);
        }
    }
    
    if (event.data.type === 'friendRequestAccepted') {
        const contactName = event.data.senderName;
        if (contactName) {
            window.userFriendStatus[contactName] = true;
                    }
                if (typeof checkFriendRequests === 'function') {
            await checkFriendRequests();
        }
    }
    
    if (event.data.type === 'friendRequestRejected') {
                if (typeof checkFriendRequests === 'function') {
            await checkFriendRequests();
        }
    }
    
    if (event.data.type === 'FORCE_CONTACT_CREATE' || 
        event.data.type === 'INSTANT_OPEN_CHAT' || 
        event.data.type === 'contactSelected') {
        
        const contactName = event.data.contactName;
        const contactUserId = event.data.contactUserId;
        const profilePicture = event.data.profilePicture;
        const timestamp = event.data.timestamp || Date.now();
        
        const messageKey = `${contactName}-${timestamp}`;
        
        const lastProcessed = processedMessages.get(contactName);
        if (lastProcessed && (Date.now() - lastProcessed) < 1000) {
                        return;
        }
        
        processedMessages.set(contactName, Date.now());
        
        setTimeout(() => {
            processedMessages.delete(contactName);
        }, 5000);
        
        if (contactName && contactUserId) {
                        
            const existingContact = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
            if (existingContact) {
                                selectContact(contactName);
                return;
            }
            
            if (typeof getFriendshipStatusDetailed === 'function') {
                const friendStatus = await getFriendshipStatusDetailed(contactName);
                if (friendStatus === 'friends') {
                    window.userFriendStatus[contactName] = true;
                } else if (friendStatus === 'pending_sent') {
                    window.userFriendStatus[contactName] = 'pending';
                } else {
                    window.userFriendStatus[contactName] = false;
                }
                            }
            
            await forceCreateContactNow(contactName, contactUserId, profilePicture);
        }
    }
});

// ==========================================
// INITIALIZE CONTACTS SYSTEM
// ==========================================
async function initializeContactsSystem() {
    if (currentUser) {
        try {
            console.log('Initializing contacts system');
            const { data: inactiveContacts } = await supabase
                .from('user_contacts')
                .select('contact_username, friend_status')
                .eq('user_id', currentUser.id)
                .eq('is_active', false);

            const closedDMs = [];

            if (inactiveContacts) {
                inactiveContacts.forEach(contact => {
                    if (contact.friend_status !== 'unfriended') {
                        closedDMs.push(contact.contact_username);
                    }
                });
            }

            const localClosedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
            localClosedDMs.forEach(dm => {
                if (!closedDMs.includes(dm)) {
                    closedDMs.push(dm);
                }
            });

            localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
            window.closedDMsList = new Set(closedDMs);

        } catch (error) {
            console.log('Error initializing contacts system:', error);
        }
    }

    if (typeof createContactElement === 'function') {
        window.createContactElement = createContactElement;
    }
    if (typeof selectContact === 'function') {
        window.selectContact = selectContact;
    }
    if (typeof loadMessagesForContactSmooth === 'function') {
        window.loadMessagesForContactSmooth = loadMessagesForContactSmooth;
    }

    console.log('Contacts system initialized');
}

// ==========================================
// PRELOAD USER PROFILES
// ==========================================
async function preloadAllUserProfiles() {
    try {
        console.log('Preloading all user profiles');

        // Add timeout to prevent infinite hang
        const profilePromise = supabase
            .from('profiles')
            .select('username, profile_picture')
            .limit(100); // Limit to 100 profiles max

        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Profile preload timeout')), 10000)
        );

        const { data: profiles } = await Promise.race([profilePromise, timeoutPromise])
            .catch(err => {
                console.log('Profile preload error:', err);
                return { data: null };
            });

        if (profiles) {
            if (!window.userProfiles) window.userProfiles = {};
            if (!window.profilePictureCache) window.profilePictureCache = new Map();

            const imagePreloads = [];

            profiles.forEach(profile => {
                if (profile.profile_picture) {

                    window.userProfiles[profile.username] = {
                        name: profile.username,
                        profilePicture: profile.profile_picture
                    };

                    window.profilePictureCache.set(profile.username, profile.profile_picture);

                    // Only preload first 20 images to avoid hang
                    if (imagePreloads.length < 20) {
                        imagePreloads.push(new Promise((resolve) => {
                            const img = new Image();
                            img.onload = () => resolve();
                            img.onerror = () => resolve();
                            // Add timeout for each image
                            setTimeout(() => resolve(), 2000);
                            img.src = profile.profile_picture;
                        }));
                    }
                }
            });

            // Don't wait more than 5 seconds total for images
            await Promise.race([
                Promise.all(imagePreloads),
                new Promise(resolve => setTimeout(resolve, 5000))
            ]);

            console.log('User profiles preloaded:', profiles.length);
        }
    } catch (error) {
        console.log('Error preloading profiles:', error);
        // Don't let this stop the app from loading
    }
}

// ==========================================
// LOAD USER PROFILE
// ==========================================
async function loadUserProfile() {
    if (!currentUser) return;

    try {
        console.log('Loading user profile for:', currentUser.id);
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', currentUser.id)
            .single();

        if (error) throw error;

        // Format the join date properly from the actual created_at timestamp
        let formattedJoinDate = 'Unknown';
        if (data.created_at) {
            const joinDate = new Date(data.created_at);
            // Check if the date is valid
            if (!isNaN(joinDate.getTime())) {
                formattedJoinDate = joinDate.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
            }
        }

        const processedProfilePic = processAvatarUrl(data.profile_picture);
        
        userProfile = {
            name: data.username,
            profilePicture: processedProfilePic,
            bannerImage: processAvatarUrl(data.banner_image),
            bio: data.bio || '',
            avatarColorIndex: data.avatar_color_index,
            joinDate: formattedJoinDate,
            actualJoinDate: data.created_at // Keep the raw timestamp too
        };

        window.userProfile = userProfile;

        // Save userProfile to localStorage for immediate availability
        localStorage.setItem('userProfile', JSON.stringify(userProfile));

        // Also save username separately for menu avatar reliability
        if (userProfile.name) {
            localStorage.setItem('currentUsername', userProfile.name);
        }

        // Update menu name
        const menuName = document.getElementById('menu-name');
        if (menuName) {
            menuName.textContent = userProfile.name;
        }
        
        // Update View Profile menu item to show username
        const viewProfileMenuItem = document.querySelector('#view-profile-btn span');
        if (viewProfileMenuItem) {
            viewProfileMenuItem.innerHTML = `View Profile <span style="font-size: 12px; opacity: 0.7;">(@${userProfile.name})</span>`;
        }

        // Force update menu avatar - only update content, not style
        const forceUpdateMenuAvatar = () => {
            const menuAvatar = document.getElementById('menu-avatar');
            if (menuAvatar) {
                if (userProfile.profilePicture && userProfile.profilePicture !== null) {
                    // Has profile picture
                    menuAvatar.style.setProperty('background-image', `url("${userProfile.profilePicture}")`, 'important');
                    menuAvatar.style.setProperty('background-size', 'cover', 'important');
                    menuAvatar.style.setProperty('background-position', 'center', 'important');
                    menuAvatar.textContent = '';
                } else {
                    // No profile picture - just update the initial
                    const initial = (userProfile.name && userProfile.name.length > 0) ? userProfile.name.charAt(0).toUpperCase() : '';
                    menuAvatar.style.setProperty('background-image', 'none', 'important');
                    menuAvatar.textContent = initial;
                }
            }
        };

        forceUpdateMenuAvatar();
        setTimeout(forceUpdateMenuAvatar, 100);
        setTimeout(forceUpdateMenuAvatar, 500);
        
        if (typeof updateAllAvatars === 'function') {
            setTimeout(updateAllAvatars, 200);
        }
        
    } catch (error) {
                // Set a fallback date if there's an error
        userProfile.joinDate = 'Unknown';
    }
}

function processAvatarUrl(url) {
    if (!url) {
        return null;
    }
    return url;
}

// ==========================================
// MAIN INITIALIZATION
// ==========================================
async function initializeApp() {

    document.body.style.visibility = 'visible';

    // Check if we're restoring a specific DM/channel from URL
    const hasURLRoute = window.location.hash &&
                       (window.location.hash.startsWith('#/dm/') ||
                        window.location.hash.startsWith('#/channel/'));

    // CRITICAL: Keep the initial loading indicator visible!
    // The HTML already has <div id="initial-loading-indicator">Loading...</div>
    // DO NOT clear innerHTML here - let switchToAllTab handle it atomically
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        // Make sure contacts list is visible but DON'T clear the loading message
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';

        // If there's no loading indicator, add one
        if (!contactsList.querySelector('#initial-loading-indicator')) {
            contactsList.innerHTML = '<div id="initial-loading-indicator" style="display: flex; align-items: center; justify-content: center; padding: 40px 20px; color: rgba(255, 255, 255, 0.5); font-size: 14px;">Loading...</div>';
        }
    }
    const emptyContactsState = document.getElementById('empty-contacts-state');
    if (emptyContactsState) {
        emptyContactsState.style.display = 'none';
    }

    window.currentActiveContact = null;
    window.userFriendStatus = {};
    window.processedMessageIds = new Set();
    window.closedDMsList = new Set();
    window.profilePictureCache = new Map();

    // NOTE: sendMessage is defined in JS/message_system.js - DO NOT override it here!

    await preloadClosedDMs();
   
    if (typeof window.supabase === 'undefined') {
                showErrorMessage('Failed to load Supabase. Please refresh the page.');
        return;
    }

    try {
        if (typeof supabase === 'undefined') {
                        return;
        }
        
                const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
                        window.location.href = 'index.html';
            return;
        }
        
        if (!user) {
                        window.location.href = 'index.html';
            return;
        }
        
        currentUser = user;
        isAuthenticated = true;

        if (!window.userFriendStatus) {
            window.userFriendStatus = {};
        }

        // Initialize friend request notifications
        if (window.FriendRequestNotifications) {
            console.log('Initializing friend request notifications from app_initialization_system');
            window.FriendRequestNotifications.init(user);
        }

        await loadUserProfile();
        await ensureCurrentUserProfileCached();
        await preloadProfilePictures();
        await preloadAllUserProfiles();
        await initializeAllSystems();

        // CRITICAL: Load All tab (contacts + servers mixed together)
        console.log('📍 Loading All tab (contacts + servers)...');

        // Call switchToAllTab which loads contacts, servers, and mixes them
        if (typeof window.switchToAllTab === 'function') {
            await window.switchToAllTab();
        } else {
            // Fallback: load contacts and servers separately
            if (typeof window.loadFriendsToSidebar === 'function') {
                await window.loadFriendsToSidebar();
            } else if (typeof loadFriendsToSidebar === 'function') {
                await loadFriendsToSidebar();
            }

            if (typeof window.loadUserServers === 'function') {
                await window.loadUserServers();
            }
        }

        // Mark sidebar loading as complete now that contacts/channels have loaded
        if (typeof window.markSidebarLoadComplete === 'function') {
            window.markSidebarLoadComplete();
            console.log('✅ Sidebar loading marked as complete');
        }

        // Check if we need to restore navigation from URL
        const hasURLRoute = window.location.hash &&
                           (window.location.hash.startsWith('#/dm/') ||
                            window.location.hash.startsWith('#/channel/'));

        if (hasURLRoute) {
            console.log('📍 URL route detected, restoring navigation...');

            // Restore navigation state from URL IMMEDIATELY (no delay!)
            if (typeof window.restoreNavigationFromURL === 'function') {
                // Use requestAnimationFrame for instant, smooth restoration
                requestAnimationFrame(async () => {
                    const restored = await window.restoreNavigationFromURL();
                    if (restored) {
                        console.log('✅ Navigation state restored from URL');
                    } else {
                        console.log('⚠️ Failed to restore navigation from URL');
                    }
                });
            }
        } else {
            console.log('📍 No URL route, showing default view');
        }
        
        document.body.classList.add('authenticated');
               
    } catch (error) {
                showErrorMessage('Failed to initialize app: ' + error.message);
    }
}

// ==========================================
// ATTACH FILE HANDLER
// ==========================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('Setting up attach file button handler');
    const attachBtn = document.getElementById('attach-file-btn');
    if (attachBtn) {
        attachBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();

            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = true;
            input.accept = 'image/*,video/*';
            input.style.display = 'none';

            input.addEventListener('change', handleFileSelect);

            document.body.appendChild(input);
            input.click();

            setTimeout(() => {
                document.body.removeChild(input);
            }, 100);
        });
    }
});

// ==========================================
// ERROR MESSAGE
// ==========================================
function showErrorMessage(message) {
        
    const container = document.querySelector('.app-container');
    if (container) {
        container.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100vh;
                background: #0a0a0a;
                color: white;
                text-align: center;
                padding: 20px;
            ">
                <div>
                    <i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #ef4444; margin-bottom: 20px;"></i>
                    <h2>Initialization Error</h2>
                    <p style="color: #888; margin: 20px 0;">${message}</p>
                    <p style="color: #666; font-size: 14px;">Redirecting to home page...</p>
                </div>
            </div>
        `;
    }
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 3000);
}

// ==========================================
// LOGOUT
// ==========================================
async function handleLogout() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        
        localStorage.clear();
        window.location.href = 'index.html';
        
    } catch (error) {
                window.location.href = 'index.html';
    }
}

window.handleLogout = handleLogout;

// ==========================================
// INITIALIZE ALL SYSTEMS
// ==========================================
async function initializeAllSystems() {
        
    try {
        initializeElements();
        setupMessageInputHandlers();
        setupFileHandlers();
        setupHamburgerMenu();
        setupProfileHandlers();
        await setupContactsSystem();
        
        if (typeof loadFriendStatusFromDatabase === 'function') {
            await loadFriendStatusFromDatabase();
                    }
        
        if (typeof setupRealtimeSubscription === 'function') {
                        await setupRealtimeSubscription();
                        
            // Force reconnect after page load
            setTimeout(async () => {
                                if (window.realtimeChannel && window.realtimeChannel.state !== 'joined') {
                                        await setupRealtimeSubscription();
                }
            }, 2000);
            
            // Setup periodic check to ensure connection stays alive
            setInterval(async () => {
                if (!window.realtimeChannel || window.realtimeChannel.state !== 'joined') {
                                        await setupRealtimeSubscription();
                }
            }, 10000);
        } else {
                    }
        
        setupAdditionalSystems();
        performFinalSetupTasks();
        
            } catch (error) {
            }
}

// ==========================================
// INITIALIZE ELEMENTS
// ==========================================
function initializeElements() {
    elements = {
        menuToggle: document.getElementById('menu-toggle'),
        menuOverlay: document.getElementById('menu-overlay'),
        messageInput: document.getElementById('message-input'),
        messagesContainer: document.getElementById('messages-container'),
        messagesArea: document.getElementById('messages-area'),
        chatHeader: document.getElementById('chat-header'),
        showServersBtn: document.getElementById('show-servers'),
        showBothBtn: document.getElementById('show-both'),
        showFriendsBtn: document.getElementById('show-friends'),
        contactsList: document.getElementById('contacts-list'),
        serversList: document.getElementById('servers-list'),
        emptyChatState: document.getElementById('empty-chat-state'),
        emptyContactsState: document.getElementById('empty-contacts-state'),
        contactsButton: document.getElementById('contacts-button'),
        inputContainer: document.getElementById('input-container'),
        topContactInfo: document.getElementById('top-contact-info'),
        topContactName: document.getElementById('top-contact-name'),
        topBackArrow: document.getElementById('top-back-arrow'),
        chatHeaderName: document.getElementById('chat-header-name'),
        chatHeaderAvatar: document.getElementById('chat-header-avatar'),
        pinnedMessages: document.getElementById('pinned-messages'),
        pinnedContent: document.getElementById('pinned-content'),
        pinnedClose: document.getElementById('pinned-close'),
        pinsBtn: document.getElementById('pins-btn'),
        pinsPanel: document.getElementById('pins-panel'),
        pinsPanelClose: document.getElementById('pins-panel-close'),
        emptyConversationState: document.getElementById('empty-conversation-state'),
        deleteModalOverlay: document.getElementById('delete-modal-overlay'),
        deleteCancelBtn: document.getElementById('delete-cancel-btn'),
        deleteConfirmBtn: document.getElementById('delete-confirm-btn'),
        characterCounter: document.getElementById('character-counter'),
        emptyServersState: document.getElementById('empty-servers-state'),
        addServerButton: document.getElementById('add-server-button'),
        attachFileBtn: document.getElementById('attach-file-btn'),
        filePreviewArea: document.getElementById('file-preview-area'),
        fileLimitWarning: document.getElementById('file-limit-warning'),
        viewProfileBtn: document.getElementById('view-profile-btn'),
        profileModalOverlay: document.getElementById('profile-modal-overlay'),
        serverBar: document.getElementById('server-bar'),
    };
    }

// ==========================================
// SETUP MESSAGE INPUT HANDLERS
// ==========================================
function setupMessageInputHandlers() {
   // REMOVED: Duplicate handler - event_handlers_setup.js already handles this
   // This was causing sendMessage() to be called multiple times
   }

// ==========================================
// SETUP FILE HANDLERS
// ==========================================
function setupFileHandlers() {
    if (elements.attachFileBtn) {
        elements.attachFileBtn.addEventListener('click', function() {
            console.log('Attach file button clicked');
            if (typeof createFileInput === 'function') {
                createFileInput('image/*,video/*', handleFileSelect);
            }
        });
    }
}

function handleFileSelect(e) {
    console.log('File selected:', e.target?.files?.length || 0, 'files');
}

// ==========================================
// SETUP HAMBURGER MENU
// ==========================================
function setupHamburgerMenu() {
    const menuToggle = document.getElementById('menu-toggle');
    const menuOverlay = document.getElementById('menu-overlay');

    if (!menuToggle || !menuOverlay) {
        return;
    }

    // Check if already initialized
    if (menuToggle.dataset.hamburgerInitialized === 'true') {
        return;
    }

    menuToggle.dataset.hamburgerInitialized = 'true';

    // Store reference in elements object
    elements.menuToggle = menuToggle;
    elements.menuOverlay = menuOverlay;

    // Add click handler - GET FRESH ELEMENT REFERENCE EVERY TIME
    menuToggle.addEventListener('click', function(e) {
        e.stopPropagation();

        // CRITICAL DEBUG: Check what's in the DOM
        console.log('🔍 Searching for menu-overlay...');
        console.log('📍 document.body exists:', !!document.body);
        console.log('📍 All elements with menu-overlay class:', document.querySelectorAll('.menu-overlay').length);

        const freshMenuOverlay = document.getElementById('menu-overlay');
        console.log('📍 menu-overlay by ID:', freshMenuOverlay);

        if (!freshMenuOverlay) {
            console.log('❌ Menu overlay not found!');
            console.log('🔍 Trying to find by class instead...');
            const byClass = document.querySelector('.menu-overlay');
            console.log('📍 Found by class:', byClass);
            if (byClass) {
                console.log('📍 Element ID:', byClass.id);
                byClass.classList.toggle('active');
                return;
            }
            return;
        }

        console.log('✅ Menu overlay found, toggling...');
        freshMenuOverlay.classList.toggle('active');
    });

    // Close when clicking outside - GET FRESH ELEMENT REFERENCES
    document.addEventListener('click', function(e) {
        const freshMenuOverlay = document.getElementById('menu-overlay');
        const freshMenuToggle = document.getElementById('menu-toggle');

        if (freshMenuOverlay && freshMenuOverlay.classList.contains('active')) {
            if (!freshMenuOverlay.contains(e.target) && freshMenuToggle && !freshMenuToggle.contains(e.target)) {
                freshMenuOverlay.classList.remove('active');
            }
        }
    });

    // ==========================================
    // CRITICAL DEBUGGING: Watch for menu-overlay being removed!
    // ==========================================
    const menuOverlayWatcher = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.removedNodes.forEach((node) => {
                if (node.id === 'menu-overlay' || node.classList?.contains('menu-overlay')) {
                    console.error('🚨 MENU-OVERLAY WAS REMOVED FROM DOM!');
                    console.error('🚨 Stack trace:', new Error().stack);
                    console.error('🚨 Mutation:', mutation);
                    console.error('🚨 Parent that removed it:', mutation.target);
                }
            });
        });
    });
    menuOverlayWatcher.observe(document.body, { childList: true, subtree: true });
    console.log('👀 Menu overlay watcher installed');
}

// ==========================================
// SETUP PROFILE HANDLERS
// ==========================================
function setupProfileHandlers() {
    // DISABLED: Now handled by HamburgerMenu.js
    console.log('Profile handlers now managed by HamburgerMenu.js');
}

// ==========================================
// SETUP CONTACTS SYSTEM
// ==========================================
async function setupContactsSystem() {
    if (typeof initializeContactsSystem === 'function') {
        await initializeContactsSystem();
    }
    
    if (typeof setupContactClickHandlers === 'function') {
        setupContactClickHandlers();
    }

    // REMOVED: Auto-clicking Contacts tab was causing flashing on page load
    // User should land on All tab by default (controlled by tab_switching.js)
    // const showFriendsBtn = document.getElementById('show-friends');
    // if (showFriendsBtn) {
    //     showFriendsBtn.click();
    // }
}

// ==========================================
// SETUP ADDITIONAL SYSTEMS
// ==========================================
function setupAdditionalSystems() {
    if (typeof setupFriendRequestNotifications === 'function') {
        setupFriendRequestNotifications();
    }
    
    if (typeof setupPinSync === 'function') {
        setupPinSync();
    }
    
    if (typeof setupDeleteModalHandlers === 'function') {
        setupDeleteModalHandlers();
    }
    
    if (typeof setupSearchSystem === 'function') {
        setupSearchSystem();
    }
    
    if (typeof setupConnectionMonitoring === 'function') {
        setupConnectionMonitoring();
    }
    
    if (typeof setupMessageContextMenu === 'function') {
        setupMessageContextMenu();
    }
    
    if (typeof setupDoubleClickReply === 'function') {
        setupDoubleClickReply();
    }
    
    if (typeof setupPinsHandlers === 'function') {
        setupPinsHandlers();
    }
    
    setupRealtimeContactListener();
}

// ==========================================
// PERFORM FINAL SETUP TASKS
// ==========================================
function performFinalSetupTasks() {
    setTimeout(async () => {
        if (typeof loadPinnedMessages === 'function') {
            await loadPinnedMessages();
        }
        if (typeof clearDuplicatePins === 'function') {
            await clearDuplicatePins();
        }

        // Load notification badges from database (both contacts and channels)
                if (typeof NotificationSystem !== 'undefined' && typeof NotificationSystem.loadAllBadges === 'function') {
            await NotificationSystem.loadAllBadges();
                    }
        if (typeof ChannelNotificationSystem !== 'undefined' && typeof ChannelNotificationSystem.loadAllBadges === 'function') {
            await ChannelNotificationSystem.loadAllBadges();
                    }
    }, 1500);

    if (!window.processedMessageIds) {
        window.processedMessageIds = new Set();
    }

    if (typeof hideEmptyContactsState === 'function') {
        hideEmptyContactsState();
    }
}

// ==========================================
// CLEANUP ON UNLOAD
// ==========================================
window.addEventListener('beforeunload', async () => {
    // Scroll position saving removed
    console.log('Page unloading, cleaning up');

    if (window.realtimeChannel) {
        supabase.removeChannel(window.realtimeChannel);
    }
});

// ==========================================
// VISIBILITY CHANGE HANDLER
// ==========================================
document.addEventListener('visibilitychange', async () => {
    if (document.hidden) {
        // Scroll position saving removed
        console.log('Page hidden');
    } else if (currentUser) {
        console.log('Page visible, checking realtime connection');
        if (!window.realtimeChannel || window.realtimeChannel.state !== 'joined') {
            if (typeof cleanupRealtimeSubscriptions === 'function') {
                await cleanupRealtimeSubscriptions();
            }
            if (typeof setupRealtimeSubscription === 'function') {
                await setupRealtimeSubscription();
            }
        }

        // BUGFIX: Ensure input container icons remain visible after tab switch
        const inputContainer = document.getElementById('input-container');
        const attachBtn = document.getElementById('attach-file-btn');
        if (inputContainer && inputContainer.style.display !== 'none' && attachBtn) {
            attachBtn.style.display = '';
            attachBtn.style.visibility = 'visible';
            attachBtn.style.opacity = '1';
        }
    }
});

// ==========================================
// NETWORK RECONNECTION HANDLER
// ==========================================
window.addEventListener('online', async () => {
    console.log('Network reconnected');
    if (currentUser) {
        if (typeof cleanupRealtimeSubscriptions === 'function') {
            await cleanupRealtimeSubscriptions();
        }
        if (typeof setupRealtimeSubscription === 'function') {
            await setupRealtimeSubscription();
        }
    }
});

// ==========================================
// PROTECT CHAT HEADER FROM PROFILE UPDATES
// ==========================================
Object.defineProperty(window, 'protectChatHeader', {
    value: function() {
        const header = document.getElementById('chat-header-avatar');
        if (header && header.dataset.lockedContact) {
            const contact = header.dataset.lockedContact;
            const prof = window.userProfiles?.[contact];
            if (prof?.profilePicture) {
                header.style.backgroundImage = `url('${prof.profilePicture}')`;
            }
        }
    },
    writable: false
});

// Call protection after any profile update
window.addEventListener('storage', function(e) {
    if (e.key && e.key.includes('profile')) {
        console.log('Profile storage update detected');
        window.protectChatHeader();
    }
});

// ==========================================
// MESSAGE INPUT HANDLER ON PAGE LOAD
// ==========================================
// REMOVED: Duplicate handler - event_handlers_setup.js already handles this properly
// This was causing sendMessage() to be called multiple times