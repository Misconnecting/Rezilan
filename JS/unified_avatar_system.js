// ==========================================
// UNIFIED AVATAR SYSTEM - COMPLETE FIX
// ==========================================

(function() {
    'use strict';
    
    if (window.AVATAR_INITIALIZED) return;
    window.AVATAR_INITIALIZED = true;
    
    // Core caches
    const profileCache = new Map();
    const imageCache = new Map();
    const pendingLoads = new Map();
    const elementStates = new WeakMap();
    const SIDEBAR_LOCKED = { locked: false, savedStates: new Map() };
    
    function getInitials(name) {
        if (!name) return '';  // Return empty instead of 'U'
        name = name.trim();
        if (name.includes('@')) {
            name = name.split('@')[0];
        }

        // Return only the first character (single initial) to match Contacts.html
        if (name.length === 0) return '';  // Return empty instead of 'U'
        return name[0].toUpperCase();
    }
    
    function getAvatarColor(username) {
        // CONTACTS should always use grey color
        // Only channels/servers use dynamic colors
        return '#6B7280';  // Original grey color for all contacts
    }
    
    function isValidImageUrl(url) {
        if (!url) return false;
        if (typeof url !== 'string') return false;

        // Convert to string and trim
        const urlStr = String(url).trim();

        // Check for invalid values
        if (urlStr === '' ||
            urlStr === 'null' ||
            urlStr === 'undefined' ||
            urlStr.includes('Click to add') ||
            urlStr === 'false') {
            return false;
        }

        // Check for valid URL patterns
        const isValid = urlStr.startsWith('http://') ||
                       urlStr.startsWith('https://') ||
                       urlStr.startsWith('data:') ||
                       urlStr.includes('supabase.co') ||
                       urlStr.includes('supabase.in');

        if (isValid) {
            console.log('✓ Valid image URL:', urlStr.substring(0, 50) + '...');
        }

        return isValid;
    }
    
    async function preloadImage(url) {
        if (!isValidImageUrl(url)) return false;
        if (imageCache.has(url)) return imageCache.get(url);
        if (pendingLoads.has(url)) return pendingLoads.get(url);
        
        const promise = new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                imageCache.set(url, true);
                pendingLoads.delete(url);
                resolve(true);
            };
            img.onerror = () => {
                imageCache.set(url, false);
                pendingLoads.delete(url);
                resolve(false);
            };
            img.src = url;
        });

        pendingLoads.set(url, promise);
        return promise;
    }
    
    function getProfileFromCache(username) {
        if (profileCache.has(username)) {
            return profileCache.get(username);
        }

        if (window.userProfiles?.[username]) {
            const profile = window.userProfiles[username];
            // Also check profile_picture property (from database)
            const profilePictureUrl = profile.profilePicture || profile.profile_picture;
            if (profile && isValidImageUrl(profilePictureUrl)) {
                const normalizedProfile = {
                    name: profile.name || profile.username || username,
                    profilePicture: profilePictureUrl
                };
                profileCache.set(username, normalizedProfile);
                return normalizedProfile;
            }
        }

        const currentUserName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'User';
        if (username === currentUserName || username === 'You') {
            // Check both profilePicture and profile_picture properties
            const profilePictureUrl = window.userProfile?.profilePicture || window.userProfile?.profile_picture;
            if (window.userProfile && isValidImageUrl(profilePictureUrl)) {
                const normalizedProfile = {
                    name: window.userProfile.name || window.userProfile.username || username,
                    profilePicture: profilePictureUrl
                };
                profileCache.set(username, normalizedProfile);
                return normalizedProfile;
            }
        }

        return null;
    }
    
    async function loadProfileFromDB(username) {
        const cached = getProfileFromCache(username);
        if (cached) return cached;

        try {
            const { data } = await supabase
                .from('profiles')
                .select('*')
                .eq('username', username)
                .single();

            if (data && isValidImageUrl(data.profile_picture)) {
                const profile = {
                    name: data.username,
                    profilePicture: data.profile_picture,
                    profile_picture: data.profile_picture // Keep both for compatibility
                };

                profileCache.set(username, profile);
                if (!window.userProfiles) window.userProfiles = {};
                window.userProfiles[username] = profile;

                await preloadImage(data.profile_picture);
                return profile;
            }
        } catch (e) {
            // Silent error
        }

        // Even if no profile picture, still cache the username to avoid repeated DB lookups
        profileCache.set(username, null);
        return null;
    }
    
    function applyAvatarStyle(element, username, profile, size = 48) {
        if (!element) return;

        // BLOCK server/channel avatars - they have their own styling
        if (element.classList.contains('server-avatar')) {
            return;
        }

        // ABSOLUTE BLOCK - if sidebar is locked and this is a sidebar avatar, DO NOT TOUCH
        if (SIDEBAR_LOCKED.locked && element.closest('.conversation-item')) {
            return;
        }

        const currentState = elementStates.get(element);
        const newState = `${username}-${profile?.profilePicture || 'initials'}`;

        // For chat header, always force update
        if (element.id === 'chat-header-avatar') {
            window.forceAvatarUpdate = true;
        }

        if (currentState === newState && !window.forceAvatarUpdate) {
            return;
        }

        const hasRealPicture = profile?.profilePicture && isValidImageUrl(profile.profilePicture);

        if (hasRealPicture && imageCache.get(profile.profilePicture) !== false) {
            console.log('🎨 Applying profile picture to element:', element.id, 'URL:', profile.profilePicture);

            // Clear any existing content first
            element.innerHTML = '';
            element.textContent = '';

            // Apply the profile picture styles with MAXIMUM priority
            // Use setAttribute to bypass any CSS specificity issues
            element.setAttribute('style', `
                width: ${size}px !important;
                height: ${size}px !important;
                min-width: ${size}px !important;
                min-height: ${size}px !important;
                border-radius: 50% !important;
                background: url("${profile.profilePicture}") center/cover no-repeat !important;
                background-image: url("${profile.profilePicture}") !important;
                background-size: cover !important;
                background-position: center center !important;
                background-repeat: no-repeat !important;
                background-color: transparent !important;
                display: flex !important;
                flex-shrink: 0 !important;
                cursor: pointer !important;
                z-index: 10 !important;
                position: relative !important;
                overflow: hidden !important;
                text-indent: -9999px !important;
                font-size: 0 !important;
                color: transparent !important;
            `);

            // Double-check and force the background image using JavaScript property
            element.style.setProperty('background-image', `url("${profile.profilePicture}")`, 'important');
            element.style.setProperty('background', `url("${profile.profilePicture}") center/cover no-repeat`, 'important');

            // Remove any child elements that might be covering the background
            while (element.firstChild) {
                element.removeChild(element.firstChild);
            }

            // Verify the style was applied
            if (element.id === 'chat-header-avatar') {
                console.log('✅ Chat header avatar styles applied. Background-image:', element.style.backgroundImage);
                console.log('✅ Computed style check:', window.getComputedStyle(element).backgroundImage);

                // Add margin for chat header
                element.style.setProperty('margin-right', '12px', 'important');

                // Additional force refresh for chat header
                setTimeout(() => {
                    if (element.id === 'chat-header-avatar') {
                        element.style.setProperty('background-image', `url("${profile.profilePicture}")`, 'important');
                        element.style.setProperty('background', `url("${profile.profilePicture}") center/cover no-repeat`, 'important');
                        element.style.setProperty('margin-right', '12px', 'important');
                    }
                }, 10);
            }
        } else {
            const initials = getInitials(username);
            const avatarColor = getAvatarColor(username);  // Will always be grey (#6B7280) for contacts
            console.log('📝 Applying initials to element:', element.id, 'Initials:', initials, 'Color:', avatarColor);

            // Clear any existing background image
            element.style.backgroundImage = '';
            element.innerHTML = '';

            element.style.cssText = `
                width: ${size}px !important;
                height: ${size}px !important;
                min-width: ${size}px !important;
                min-height: ${size}px !important;
                border-radius: 50% !important;
                background-image: none !important;
                background-color: ${avatarColor} !important;
                background: ${avatarColor} !important;
                color: white !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 600 !important;
                font-size: ${Math.round(size * 0.4)}px !important;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
                flex-shrink: 0 !important;
                cursor: pointer !important;
                line-height: 1 !important;
                text-align: center !important;
                text-indent: 0 !important;
                overflow: visible !important;
                opacity: 1 !important;
                visibility: visible !important;
            `;
            element.textContent = initials;

            // Force text to be visible for ALL avatars, especially chat header
            if (element.id === 'chat-header-avatar' || element.id === 'profilePic') {
                console.log('🔤 Setting initials for', element.id, ':', initials, 'User:', username, 'Color:', avatarColor);

                if (element.id === 'chat-header-avatar') {
                    element.style.setProperty('margin-right', '12px', 'important');
                }

                // Store initials in data attribute to preserve them
                element.setAttribute('data-initials', initials);
                element.setAttribute('data-username', username);

                // Force immediate display
                element.style.setProperty('line-height', element.id === 'profilePic' ? 'normal' : '40px', 'important');
                element.style.setProperty('text-align', 'center', 'important');

                // Double ensure the text is visible
                setTimeout(() => {
                    if (element.textContent !== initials) {
                        console.log('⚠️ Initials were cleared, re-setting:', initials);
                        element.textContent = initials;
                    }
                    element.style.setProperty('color', 'white', 'important');
                    element.style.setProperty('font-size', element.id === 'profilePic' ? '36px' : '16px', 'important');
                    element.style.setProperty('display', 'flex', 'important');
                    element.style.setProperty('text-indent', '0', 'important');
                    element.style.setProperty('overflow', 'visible', 'important');
                    element.style.setProperty('opacity', '1', 'important');
                    element.style.setProperty('visibility', 'visible', 'important');
                    if (element.id === 'chat-header-avatar') {
                        element.style.setProperty('margin-right', '12px', 'important');
                    }
                }, 10);

                // Additional check after a longer delay
                setTimeout(() => {
                    if ((element.id === 'chat-header-avatar' || element.id === 'profilePic') && element.getAttribute('data-initials') === initials) {
                        if (!element.textContent || element.textContent.trim() === '') {
                            console.log('⚠️ Initials were completely cleared, restoring:', initials);
                            element.textContent = initials;
                        }
                        element.style.setProperty('color', 'white', 'important');
                        element.style.setProperty('font-size', element.id === 'profilePic' ? '36px' : '16px', 'important');
                        element.style.setProperty('text-indent', '0', 'important');
                        element.style.setProperty('overflow', 'visible', 'important');
                        element.style.setProperty('opacity', '1', 'important');
                        element.style.setProperty('visibility', 'visible', 'important');
                    }
                }, 100);

                // CRITICAL: Add even longer delays to fight against header_avatar_manager interference
                setTimeout(() => {
                    if ((element.id === 'chat-header-avatar' || element.id === 'profilePic') && element.getAttribute('data-initials') === initials) {
                        if (!element.textContent || element.textContent.trim() === '') {
                            console.log('⚠️⚠️ Initials cleared after 250ms, restoring:', initials);
                            element.textContent = initials;
                        }
                        element.style.setProperty('color', 'white', 'important');
                        element.style.setProperty('font-size', element.id === 'profilePic' ? '36px' : '16px', 'important');
                        element.style.setProperty('background-color', avatarColor, 'important');
                        element.style.setProperty('background-image', 'none', 'important');
                        element.style.setProperty('display', 'flex', 'important');
                        element.style.setProperty('text-indent', '0', 'important');
                        element.style.setProperty('overflow', 'visible', 'important');
                        element.style.setProperty('opacity', '1', 'important');
                        element.style.setProperty('visibility', 'visible', 'important');
                    }
                }, 250);

                // FINAL CHECK: Restore after 500ms to catch any late interference
                setTimeout(() => {
                    if ((element.id === 'chat-header-avatar' || element.id === 'profilePic') && element.getAttribute('data-initials') === initials) {
                        if (!element.textContent || element.textContent.trim() === '') {
                            console.log('⚠️⚠️⚠️ Initials cleared after 500ms, final restore:', initials);
                            element.textContent = initials;
                        }
                        element.style.setProperty('color', 'white', 'important');
                        element.style.setProperty('font-size', element.id === 'profilePic' ? '36px' : '16px', 'important');
                        element.style.setProperty('background-color', avatarColor, 'important');
                        element.style.setProperty('background-image', 'none', 'important');
                        element.style.setProperty('display', 'flex', 'important');
                        element.style.setProperty('align-items', 'center', 'important');
                        element.style.setProperty('justify-content', 'center', 'important');
                        element.style.setProperty('text-indent', '0', 'important');
                        element.style.setProperty('overflow', 'visible', 'important');
                        element.style.setProperty('opacity', '1', 'important');
                        element.style.setProperty('visibility', 'visible', 'important');
                    }
                }, 500);
            }
        }

        elementStates.set(element, newState);

        // Reset the force update flag
        if (element.id === 'chat-header-avatar') {
            window.forceAvatarUpdate = false;
        }
    }
    
    function getAvatarSize(element) {
        if (element.classList.contains('message-avatar')) return 40;
        if (element.id === 'profilePic') return 100;
        if (element.id === 'menu-avatar') return 48;
        if (element.id === 'chat-header-avatar') return 40;
        if (element.classList.contains('pin-avatar')) return 36;
        if (element.classList.contains('user-avatar')) return 48;
        return 48;
    }
    
    async function fillAvatar(element, username) {
        if (!element || !username) {
            console.log('❌ fillAvatar: Missing element or username');
            return;
        }

        // BLOCK server/channel avatars - they have their own styling
        if (element.classList.contains('server-avatar')) {
            return;
        }

        // BLOCK menu-avatar if it was already initialized inline
        if (element.id === 'menu-avatar' && window.MENU_AVATAR_INITIALIZED) {
            return;
        }

        // BLOCK sidebar avatars when locked
        if (SIDEBAR_LOCKED.locked && element.closest('.conversation-item')) {
            return;
        }

        const size = getAvatarSize(element);

        // FORCE FRESH LOAD FOR CHAT HEADER AVATAR
        if (element.id === 'chat-header-avatar') {
            console.log('🎯 Loading chat header avatar for:', username);
            elementStates.delete(element);

            // Clear any existing styles to force refresh
            element.style.backgroundImage = '';
            element.textContent = '';

            // ALWAYS try to load from database for chat header to ensure we have latest data
            try {
                const { data } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('username', username)
                    .single();

                if (data) {
                    console.log('📸 Profile loaded from DB:', username, 'Has picture:', !!data.profile_picture);

                    if (data.profile_picture && isValidImageUrl(data.profile_picture)) {
                        console.log('✅ Valid profile picture found:', data.profile_picture);

                        // Create normalized profile object
                        const profile = {
                            name: data.username,
                            profilePicture: data.profile_picture,
                            profile_picture: data.profile_picture
                        };

                        // Update all caches
                        profileCache.set(username, profile);
                        if (!window.userProfiles) window.userProfiles = {};
                        window.userProfiles[username] = profile;

                        // Preload the image
                        const loaded = await preloadImage(data.profile_picture);
                        console.log('🖼️ Image preload result:', loaded);

                        if (loaded) {
                            // Apply the profile picture
                            applyAvatarStyle(element, username, profile, size);
                            console.log('✨ Profile picture applied to chat header');
                        } else {
                            // Image failed to load, show initials
                            console.log('⚠️ Image failed to load, showing initials');
                            applyAvatarStyle(element, username, null, size);
                        }
                    } else {
                        // No valid profile picture, show initials
                        console.log('ℹ️ No profile picture for', username, ', showing initials');
                        profileCache.set(username, { name: username, profilePicture: null });
                        applyAvatarStyle(element, username, null, size);
                    }
                } else {
                    // No profile found, show initials
                    console.log('❌ No profile found in DB for:', username, ', showing initials');
                    profileCache.set(username, { name: username, profilePicture: null });
                    applyAvatarStyle(element, username, null, size);
                }
            } catch (error) {
                console.error('Error loading profile from DB:', error);
                // Fallback to checking window.userProfiles
                if (window.userProfiles && window.userProfiles[username]) {
                    const profileFromWindow = window.userProfiles[username];
                    const profilePictureUrl = profileFromWindow.profilePicture || profileFromWindow.profile_picture;

                    if (profilePictureUrl && isValidImageUrl(profilePictureUrl)) {
                        const normalizedProfile = {
                            name: profileFromWindow.name || username,
                            profilePicture: profilePictureUrl
                        };

                        const loaded = await preloadImage(profilePictureUrl);
                        if (loaded) {
                            applyAvatarStyle(element, username, normalizedProfile, size);
                        } else {
                            applyAvatarStyle(element, username, null, size);
                        }
                    } else {
                        applyAvatarStyle(element, username, null, size);
                    }
                } else {
                    // Final fallback - just show initials
                    applyAvatarStyle(element, username, null, size);
                }
            }
            return;
        }

        const cachedProfile = getProfileFromCache(username);

        if (cachedProfile?.profilePicture && isValidImageUrl(cachedProfile.profilePicture)) {
            const isImageReady = imageCache.get(cachedProfile.profilePicture);

            if (isImageReady === true) {
                applyAvatarStyle(element, username, cachedProfile, size);
                return;
            } else {
                // Show initials first, then try to load image
                applyAvatarStyle(element, username, null, size);
                const loaded = await preloadImage(cachedProfile.profilePicture);
                if (loaded) {
                    applyAvatarStyle(element, username, cachedProfile, size);
                }
                return;
            }
        } else if (cachedProfile === null) {
            applyAvatarStyle(element, username, null, size);
            return;
        }

        applyAvatarStyle(element, username, null, size);

        const profile = await loadProfileFromDB(username);
        if (profile?.profilePicture && isValidImageUrl(profile.profilePicture)) {
            applyAvatarStyle(element, username, profile, size);
        }
    }
    
    async function processAllAvatars(skipProfileModal = false) {
        // BLOCK all processing if sidebar is locked
        if (SIDEBAR_LOCKED.locked) {
            return;
        }
        
        let selector = '.user-avatar, .message-avatar, .pin-avatar, #menu-avatar, #chat-header-avatar';
        
        if (!skipProfileModal) {
            selector += ', #profilePic';
        }
        
        const avatarElements = document.querySelectorAll(selector);
        const tasks = [];
        
        avatarElements.forEach(element => {
            // Skip sidebar avatars if locked
            if (SIDEBAR_LOCKED.locked && element.closest('.conversation-item')) {
                return;
            }
            
            let username = element.dataset.username;
            
            if (!username) {
                const parent = element.closest('.conversation-item, .message, .pinned-item');
                if (parent) {
                    if (parent.classList.contains('conversation-item')) {
                        username = parent.dataset.name;
                    } else if (parent.classList.contains('message')) {
                        username = parent.classList.contains('sent') ? 
                            window.userProfile?.name : 
                            (parent.dataset.username || window.currentActiveContact);
                    } else if (parent.classList.contains('pinned-item')) {
                        username = parent.dataset.username || element.dataset.username;
                    }
                }
                
                if (element.id === 'menu-avatar') {
    // Force menu avatar to use current user's actual username
    username = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'User';
                } else if (element.id === 'chat-header-avatar') {
                    username = window.currentActiveContact;
                } else if (element.id === 'profilePic' && !skipProfileModal) {
                    username = window.viewingContactProfile || window.userProfile?.name;
                }
            }
            
            if (username) {
                tasks.push(fillAvatar(element, username));
            }
        });

        await Promise.all(tasks);
    }
    
    async function preloadAllProfiles() {
        try {
            const { data: profiles } = await supabase
                .from('profiles')
                .select('*');

            if (profiles) {
                const imagePreloads = [];

                profiles.forEach(profile => {
                    if (isValidImageUrl(profile.profile_picture)) {
                        const profileData = {
                            name: profile.username,
                            profilePicture: profile.profile_picture,
                            profile_picture: profile.profile_picture // Keep both for compatibility
                        };

                        profileCache.set(profile.username, profileData);
                        if (!window.userProfiles) window.userProfiles = {};
                        window.userProfiles[profile.username] = profileData;

                        imagePreloads.push(preloadImage(profile.profile_picture));
                    }
                });

                await Promise.all(imagePreloads);
            }
        } catch (error) {
            console.log('Error preloading profiles:', error);
        }
    }
    
    // Mutation observer - BLOCKED during sidebar lock
    const observer = new MutationObserver((mutations) => {
        if (SIDEBAR_LOCKED.locked) return;
        
        const nodesToProcess = new Set();
        
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(node => {
                if (node.nodeType === 1 && node.querySelector) {
                    const avatars = node.querySelectorAll('.user-avatar, .message-avatar, .pin-avatar');
                    avatars.forEach(avatar => {
                        // Skip server avatars - they have their own styling
                        if (avatar.classList.contains('server-avatar')) {
                            return;
                        }
                        if (!SIDEBAR_LOCKED.locked || !avatar.closest('.conversation-item')) {
                            nodesToProcess.add(avatar);
                        }
                    });
                }
            });
        });

        nodesToProcess.forEach(element => {
            const parent = element.closest('.conversation-item, .message, .pinned-item');
            if (parent) {
                const username = parent.dataset.name || 
                               parent.dataset.username || 
                               element.dataset.username ||
                               (parent.classList.contains('sent') ? 
                                window.userProfile?.name : 
                                window.currentActiveContact);
                if (username) {
                    fillAvatar(element, username);
                }
            }
        });
    });

    observer.observe(document.body, { childList: true, subtree: true });
    
    // Override showContactProfile with COMPLETE LOCK
    const originalShowContactProfile = window.showContactProfile;
    if (originalShowContactProfile) {
        window.showContactProfile = function(contactName) {
            // SAVE AND LOCK all sidebar avatars
            SIDEBAR_LOCKED.locked = true;
            SIDEBAR_LOCKED.savedStates.clear();

            document.querySelectorAll('.conversation-item .user-avatar').forEach(avatar => {
                // Skip server avatars - they have their own styling
                if (avatar.classList.contains('server-avatar')) {
                    return;
                }
                SIDEBAR_LOCKED.savedStates.set(avatar, {
                    style: avatar.style.cssText,
                    content: avatar.textContent,
                    html: avatar.innerHTML
                });
            });

            window.isShowingProfile = true;
            window.viewingContactProfile = contactName;
            
            const result = originalShowContactProfile.apply(this, arguments);
            
            // Only update profile pic
            const profilePic = document.getElementById('profilePic');
            if (profilePic) {
                fillAvatar(profilePic, contactName);
            }
            
            // Unlock and restore
            setTimeout(() => {
                SIDEBAR_LOCKED.savedStates.forEach((state, avatar) => {
                    if (avatar && avatar.parentNode) {
                        avatar.style.cssText = state.style;
                        if (state.content && !state.style.includes('background-image')) {
                            avatar.textContent = state.content;
                        }
                    }
                });
                SIDEBAR_LOCKED.locked = false;
                SIDEBAR_LOCKED.savedStates.clear();
                window.isShowingProfile = false;
            }, 500);
            
            return result;
        };
    }
    
    // Clear failed image caches
    window.clearAvatarCaches = () => {
        imageCache.clear();
        profileCache.clear();
    };

    // Global function overrides
    window.updateAllAvatars = () => {
        if (!SIDEBAR_LOCKED.locked) {
            processAllAvatars(false);
        }
    };
    window.setAvatar = fillAvatar;
    window.extractInitials = getInitials;
    window.generateAvatarColor = getAvatarColor;
    window.processAvatarUrl = (url) => url;
    window.createInitialAvatar = fillAvatar;
    window.preloadAllProfiles = preloadAllProfiles;

    // Force refresh chat header avatar
    window.refreshChatHeaderAvatar = async function() {
        const chatHeaderAvatar = document.getElementById('chat-header-avatar');
        const contactName = window.currentActiveContact;

        if (chatHeaderAvatar && contactName) {
            console.log('🔄 Force refreshing chat header avatar for:', contactName);
            // Clear cache for this user to force fresh load
            profileCache.delete(contactName);
            elementStates.delete(chatHeaderAvatar);
            // Force reload
            await fillAvatar(chatHeaderAvatar, contactName);
        }
    };

    // EMERGENCY FIX: Direct function to force show profile picture
    window.forceShowProfilePicture = async function(username) {
        const element = document.getElementById('chat-header-avatar');
        if (!element || !username) {
            console.log('❌ No element or username');
            return;
        }

        console.log('🚨 FORCING profile picture for:', username);

        try {
            // Directly query the database
            const { data } = await supabase
                .from('profiles')
                .select('profile_picture')
                .eq('username', username)
                .single();

            if (data && data.profile_picture) {
                const url = data.profile_picture;
                console.log('💾 Found profile picture URL:', url);

                // NUCLEAR OPTION: Clear EVERYTHING
                element.className = '';
                element.innerHTML = '';
                element.textContent = '';

                // Force apply the image with maximum priority
                const styleStr = `
                    width: 40px !important;
                    height: 40px !important;
                    border-radius: 50% !important;
                    background: url('${url}') center/cover no-repeat !important;
                    background-image: url('${url}') !important;
                    background-size: cover !important;
                    background-position: center !important;
                    display: block !important;
                    z-index: 999 !important;
                    position: relative !important;
                `;

                // Try multiple methods to apply the style
                element.setAttribute('style', styleStr);
                element.style.backgroundImage = `url('${url}')`;
                element.style.setProperty('background-image', `url('${url}')`, 'important');

                // Verify it was applied
                setTimeout(() => {
                    const computed = window.getComputedStyle(element);
                    console.log('🔍 Final check - background-image:', computed.backgroundImage);
                    console.log('🔍 Final check - background:', computed.background);

                    // If still not showing, try one more time
                    if (!computed.backgroundImage || computed.backgroundImage === 'none') {
                        console.log('⚠️ Still not showing, trying again...');
                        element.style.background = `url('${url}') center/cover no-repeat`;
                    }
                }, 100);

                return true;
            } else {
                console.log('❌ No profile picture in database');
                return false;
            }
        } catch (error) {
            console.error('❌ Error forcing profile picture:', error);
            return false;
        }
    };
    
    // Initialize
    async function init() {
        // Add critical CSS overrides to ensure profile pictures can show
        if (!document.getElementById('avatar-system-critical-css')) {
            const style = document.createElement('style');
            style.id = 'avatar-system-critical-css';
            style.textContent = `
                /* CRITICAL: Ensure chat header avatar can show background images */
                #chat-header-avatar,
                .chat-header-avatar {
                    background-color: transparent !important;
                    color: transparent !important;
                }

                #chat-header-avatar[style*="background-image"],
                .chat-header-avatar[style*="background-image"] {
                    background-color: transparent !important;
                    color: transparent !important;
                    text-indent: -9999px !important;
                    font-size: 0 !important;
                }

                /* Ensure no pseudo-elements cover the avatar */
                #chat-header-avatar::before,
                #chat-header-avatar::after,
                .chat-header-avatar::before,
                .chat-header-avatar::after {
                    display: none !important;
                    content: none !important;
                }

                /* Ensure avatar is on top */
                #chat-header-avatar {
                    position: relative !important;
                    z-index: 10 !important;
                }
            `;
            document.head.appendChild(style);
        }

        if (window.currentUser && window.userProfile) {
            // Clear any old caches to force fresh loads
            imageCache.clear();
            profileCache.clear();
            await preloadAllProfiles();
            await processAllAvatars();
        } else {
            setTimeout(init, 100);
        }
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();