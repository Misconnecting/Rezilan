// ==========================================
// CONTACT SELECTION SYSTEM - FULLY COMPLETED WITH STATE TRACKING
// ==========================================

// CRITICAL: Define selectContact stub immediately to prevent "not found" errors
// This will be replaced with the actual function below
window.selectContact = window.selectContact || function(contactName) {
    console.warn('⚠️ selectContact called before fully loaded, queueing:', contactName);
    const checkAndCall = () => {
        if (window._selectContactReady) {
            window.selectContact(contactName);
        } else {
            setTimeout(checkAndCall, 50);
        }
    };
    setTimeout(checkAndCall, 50);
};

const messageCache = new Map();
let isLoadingMessages = false;
let loadingContactName = null;

// ==========================================
// FORCE CLEAN ALL AVATARS
// ==========================================
function forceCleanAllAvatars() {
        
    // Clean chat header avatar - but keep class
    const chatHeaderAvatar = document.getElementById('chat-header-avatar');
    if (chatHeaderAvatar) {
        chatHeaderAvatar.removeAttribute('style');
        chatHeaderAvatar.className = 'chat-header-avatar';  // Keep the proper class
        chatHeaderAvatar.innerHTML = '';
        chatHeaderAvatar.textContent = '';
        chatHeaderAvatar.style.display = 'flex';  // Keep it visible
        chatHeaderAvatar.style.backgroundImage = '';
        delete chatHeaderAvatar.dataset.serverId;
        delete chatHeaderAvatar.dataset.channelId;
        delete chatHeaderAvatar.dataset.isServer;
    }
    
    // CRITICAL: Clean ALL server avatars in sidebar
    document.querySelectorAll('.server-avatar').forEach(avatar => {
        const serverId = avatar.dataset.serverId;
        const serverColor = avatar.dataset.serverColor;
        
        if (serverId && window.userServers) {
            const server = window.userServers.find(s => s.id === serverId);
            if (server) {
                const colors = ['#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#00bcd4', '#009688', '#4caf50', '#ff9800', '#ff5722'];
                const colorIndex = server.name.charCodeAt(0) % colors.length;
                const color = serverColor || colors[colorIndex];

                // Force reset to original
                avatar.style.background = color + ' !important';
                avatar.style.backgroundImage = 'none !important';
                avatar.innerHTML = server.name.substring(0, 2).toUpperCase();
                avatar.textContent = '';
            }
        }
    });

    console.log('Cleaned all avatars');
}

// ==========================================
// CLEANUP CHANNEL VIEW - PROPER STATE-AWARE CLEANUP
// ==========================================
function cleanupChannelView() {
    console.log('🧹 Cleaning up channel view (switching to contact)...');

    // Clear server state
    window.currentServer = null;
    window.currentChannel = null;
    window.currentChannelId = null;
    window.activeChannelId = null;

    // Unsubscribe from server realtime
    if (window.channelRealtimeSubscription) {
        try {
            window.channelRealtimeSubscription.unsubscribe();
        } catch (e) {
            console.log('Error unsubscribing from channel:', e);
        }
        window.channelRealtimeSubscription = null;
    }

    // ============================================
    // NUCLEAR CLEAN: Remove ALL channel interference
    // ============================================
    console.log('🧹🧹🧹 COMPLETE HEADER RESET - Removing ALL channel data...');

    const chatHeader = document.getElementById('chat-header');
    const chatHeaderAvatar = document.getElementById('chat-header-avatar');
    const chatHeaderName = document.getElementById('chat-header-name');
    const chatActions = document.querySelector('.chat-actions');

    // 1. NUCLEAR RESET HEADER CONTAINER
    if (chatHeader) {
        chatHeader.classList.remove('server-header', 'channel-header');
        chatHeader.classList.add('contact-header');
        chatHeader.onclick = null;

        // Complete style reset
        chatHeader.removeAttribute('style');
        void chatHeader.offsetHeight; // Force reflow

        // Apply base header styles (from CSS)
        chatHeader.style.cssText = 'display: flex !important; align-items: center !important;';

        console.log('✅ Header container COMPLETELY reset');
    }

    // 2. NUCLEAR CLEAN AVATAR - Remove EVERYTHING
    if (chatHeaderAvatar) {
        // Remove ALL data attributes
        const allAttributes = [...chatHeaderAvatar.attributes];
        allAttributes.forEach(attr => {
            if (attr.name.startsWith('data-')) {
                chatHeaderAvatar.removeAttribute(attr.name);
            }
        });

        // Remove ALL inline styles but keep display flex
        chatHeaderAvatar.removeAttribute('style');

        // Reset to base class only
        chatHeaderAvatar.className = 'chat-header-avatar';

        // IMPORTANT: Ensure avatar stays visible after cleanup
        chatHeaderAvatar.style.display = 'flex';

        // Clear all event handlers
        chatHeaderAvatar.onclick = null;

        // Clear all content (will be set by contact selection)
        chatHeaderAvatar.innerHTML = '';
        chatHeaderAvatar.textContent = '';

        // Clear data attributes to prevent old data from persisting
        chatHeaderAvatar.removeAttribute('data-initials');
        chatHeaderAvatar.removeAttribute('data-username');

        console.log('✅ Avatar COMPLETELY cleaned and kept visible');
    }

    // 3. CLEAN NAME FIELD
    if (chatHeaderName) {
        chatHeaderName.textContent = '';
        chatHeaderName.removeAttribute('style');
        console.log('✅ Name cleared');
    }

    // 4. NUCLEAR RESET CHAT ACTIONS (for icons) - Remove ALL inline styles first!
    if (chatActions) {
        // Step 1: Remove ALL inline styles completely
        chatActions.removeAttribute('style');

        // Step 2: Force reflow to ensure styles are cleared
        void chatActions.offsetHeight;

        // Step 3: Apply ONLY the exact styles needed (fresh start)
        chatActions.style.cssText = 'display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; margin-left: auto !important; gap: 8px !important; align-items: center !important; flex-shrink: 0 !important;';

        console.log('✅ Chat actions container COMPLETELY reset with fresh styles');
    }

    // 5. REMOVE SERVER DOM ELEMENTS FROM HEADER ONLY (NOT SIDEBAR!)
    const chatHeaderContainer = document.getElementById('chat-header');
    if (chatHeaderContainer) {
        const serverElements = chatHeaderContainer.querySelectorAll(
            '.server-header-icon, .members-icon, .server-menu-icon, ' +
            '.channel-selector, .server-info, .channel-header-icon'
        );
        serverElements.forEach(el => el.remove());
        console.log(`✅ Removed ${serverElements.length} server elements from HEADER only`);
    }

    // Also remove any floating server elements NOT in sidebar
    document.querySelectorAll('.server-only-element:not(.conversation-sidebar *)').forEach(el => el.remove());

    // 6. RESET INPUT
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.placeholder = 'Type a message';
    }

    console.log('✅✅✅ HEADER 100% CLEAN - No channel data remains!');
}

// ==========================================
// BACKWARD COMPATIBILITY - OLD FUNCTION NAME
// ==========================================
function fastCleanupServerView() {

    cleanupChannelView();
}

// ==========================================
// SELECT CONTACT - MAIN FUNCTION WITH STATE TRACKING
// ==========================================
async function selectContact(contactName) {
    console.log('🎯 selectContact called with:', contactName);

    if (!contactName || contactName.trim() === '') {
        console.log('❌ Empty contact name, aborting');
        return;
    }

    // PERFORMANCE: Async cleanup to avoid blocking
    requestAnimationFrame(() => {
        // CRITICAL: Don't remove persistent overlays (menu, popups, modals)!
        const keepOverlays = [
            'menu-overlay',
            'contacts-popup-overlay',
            'settings-popup-overlay',
            'profile-modal-overlay',
            'image-view-modal',
            'confirmation-modal-overlay'
        ];

        document.querySelectorAll('[class*="overlay"], .members-panel').forEach(el => {
            // Keep if it's in the keep list OR has menu-overlay class
            if (!keepOverlays.includes(el.id) && !el.classList.contains('menu-overlay')) {
                el.remove();
            }
        });
    });

    // Check current state
    const currentState = window.currentViewState || { type: null };
    console.log('📊 Current view state:', currentState);

    // Check if already on this contact
    if (currentState.type === 'contact' && currentState.contactName === contactName) {
        console.log('⚠️ Already on this contact, skipping');
        return;
    }

    // Prevent double-clicking
    if (window.isSelectingContact) {
        console.log('⚠️ Already selecting a contact, skipping');
        return;
    }

    console.log('✅ All checks passed, proceeding with contact selection');

    // Close the contacts popup if it's open
    if (typeof hideContactsPopup === 'function') {
        hideContactsPopup();
    }

    window.isSelectingContact = true;

    // CRITICAL: Set navigation flag FIRST
    window._navigatingToContact = true;
    window._currentlySelectingContact = contactName;
    console.log('🔒 Navigation flags set for:', contactName);

    try {
        // CRITICAL: ALWAYS clean up header completely before showing contact
        // This ensures NO channel data interferes, regardless of previous state
        cleanupChannelView();
        
        // PERFORMANCE: Fast clear messages area
        const messagesArea = document.getElementById('messages-area');
        if (messagesArea) {
            // Use requestAnimationFrame for smooth transition
            requestAnimationFrame(() => {
                messagesArea.scrollTop = 0; // Reset scroll before clearing
                messagesArea.innerHTML = '';
                messagesArea.style.display = 'flex';
                messagesArea.style.visibility = 'visible';
                messagesArea.style.opacity = '1';
            });
        }

        // Set active contact
        currentActiveContact = contactName;
        window.currentActiveContact = contactName;
        
        // Update UI
        updateContactSelectionUI(contactName);

        // Update chat header - AWAIT to ensure avatar loads before continuing
        await updateChatHeader(contactName);

        // Show chat elements
        showChatElements();

        // CRITICAL: Ensure messages container is FULLY visible
        const messagesContainer = document.getElementById('messages-container');
        if (messagesContainer) {
            messagesContainer.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important; flex-direction: column !important; flex: 1 !important;';
            console.log('✅ Messages container made visible');
        }

        // CRITICAL: Ensure chat header is visible
        const chatHeader = document.getElementById('chat-header');
        if (chatHeader) {
            chatHeader.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important;';
            console.log('✅ Chat header made visible');
        }

        // CRITICAL: Ensure input container is visible
        const inputContainer = document.getElementById('input-container');
        if (inputContainer) {
            inputContainer.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important;';
            console.log('✅ Input container made visible');
        }

        // CRITICAL: Ensure main content area is visible
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.style.display = 'flex';
            mainContent.style.visibility = 'visible';
            mainContent.style.opacity = '1';
            console.log('✅ Main content made visible');
        }

        // CRITICAL: Hide ALL empty states immediately
        const emptyChatState = document.getElementById('empty-chat-state');
        if (emptyChatState) {
            emptyChatState.style.cssText = 'display: none !important;';
        }

        const emptyConversationState = document.getElementById('empty-conversation-state');
        if (emptyConversationState) {
            emptyConversationState.style.cssText = 'display: none !important;';
        }

        // REMOVED: No more tab switching - we only have one unified view now
        // Keep activeTab as 'all' always
        if (typeof window.currentActiveTab !== 'undefined') {
            window.currentActiveTab = 'all';
        }
        localStorage.setItem('activeTab', 'all');

        // Load messages - use Promise for non-blocking
        const loadMessagesPromise = loadMessagesForContactSmooth(contactName);

        // Reset scroll-to-bottom system for new chat
        if (typeof ScrollToBottomSystem !== 'undefined') {
            ScrollToBottomSystem.reset();
        }

        // Hide notification badge
        if (typeof NotificationSystem !== 'undefined') {
            NotificationSystem.hideBadge(contactName);
        }

        // Mark messages as read - use requestAnimationFrame for instant execution
        requestAnimationFrame(() => {
            if (typeof markMessagesAsRead === 'function') {
                markMessagesAsRead(contactName);
            }
        });

        // Wait for messages to finish loading
        await loadMessagesPromise;

        // AUTO-SCROLL TO BOTTOM AFTER MESSAGES ARE LOADED (like channels)
        // This ensures we scroll to the actual bottom after content is rendered
        if (messagesContainer) {
            console.log('Auto-scrolling to bottom after messages loaded');

            // Immediate scroll
            messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;

            // Scroll after DOM update
            requestAnimationFrame(() => {
                messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;

                // Double scroll to ensure it works
                requestAnimationFrame(() => {
                    messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                    console.log('✅ Auto-scroll to recent messages complete');
                });
            });

            // Final scroll after a short delay to handle any remaining renders
            setTimeout(() => {
                messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            }, 100);
        }

        // UPDATE STATE - We're now viewing a contact
        window.currentViewState = {
            type: 'contact',
            contactName: contactName,
            serverId: null,
            channelId: null
        };

        // UPDATE URL IMMEDIATELY (not in setTimeout) to avoid race conditions
        if (typeof window.updateNavigationURL === 'function') {
            window.updateNavigationURL('contact', { contactName: contactName });
            console.log('📍 URL updated immediately for:', contactName);
        }

        // CRITICAL: Final safety check - ensure icons are visible
        requestAnimationFrame(() => {
            // Ensure pins and search buttons exist and are visible for contacts
            let pinsBtn = document.getElementById('pins-btn');
            let searchBtn = document.getElementById('search-btn');
            const chatActions = document.querySelector('.chat-actions');

            // COMPLETE RESET: Remove all styles, force reflow, then apply fresh
            if (chatActions) {
                chatActions.removeAttribute('style');
                void chatActions.offsetHeight; // Force reflow
                chatActions.style.cssText = 'display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; margin-left: auto !important; gap: 8px !important; align-items: center !important; flex-shrink: 0 !important;';

                // RE-CREATE search button if it doesn't exist (was removed for channels)
                if (!searchBtn && chatActions) {
                    searchBtn = document.createElement('div');
                    searchBtn.id = 'search-btn';
                    searchBtn.className = 'chat-action-btn';
                    searchBtn.title = 'Search Messages';
                    searchBtn.innerHTML = '<img src="https://raw.githubusercontent.com/google/material-design-icons/master/src/action/search/materialicons/24px.svg" style="width: 24px; height: 24px; filter: brightness(0) saturate(100%) invert(62%) sepia(0%) saturate(0%) hue-rotate(0deg) brightness(95%) contrast(95%);" />';
                    chatActions.appendChild(searchBtn);
                    console.log('✅ Re-created search button for contact');

                    // Re-initialize search button handlers
                    if (typeof initializeSearchButton === 'function') {
                        initializeSearchButton();
                    }
                }

                // RE-CREATE pins button if it doesn't exist (was removed for channels)
                if (!pinsBtn && chatActions) {
                    pinsBtn = document.createElement('div');
                    pinsBtn.id = 'pins-btn';
                    pinsBtn.className = 'chat-action-btn';
                    pinsBtn.title = 'Pinned Messages';
                    pinsBtn.setAttribute('onclick', 'event.stopPropagation();');
                    pinsBtn.innerHTML = '<img src="https://raw.githubusercontent.com/google/material-design-icons/master/src/content/push_pin/materialicons/24px.svg" style="width: 24px; height: 24px; filter: brightness(0) saturate(100%) invert(62%) sepia(0%) saturate(0%) hue-rotate(0deg) brightness(95%) contrast(95%); transform: rotate(45deg);" />';
                    chatActions.appendChild(pinsBtn);
                    console.log('✅ Re-created pins button for contact');

                    // Re-initialize pins handlers (from pinned_messages_system.js)
                    if (typeof setupPinsHandlers === 'function') {
                        setupPinsHandlers();
                    }
                }
            }

            // Make sure they're visible
            if (pinsBtn) {
                pinsBtn.style.display = 'flex';
                pinsBtn.style.visibility = 'visible';
                pinsBtn.style.opacity = '1';
                pinsBtn.style.pointerEvents = 'auto';
            }
            if (searchBtn) {
                searchBtn.style.display = 'flex';
                searchBtn.style.visibility = 'visible';
                searchBtn.style.opacity = '1';
                searchBtn.style.pointerEvents = 'auto';
            }

            console.log('✅ Final visibility check completed for contact:', contactName);
        });


    } catch (error) {
        console.error('❌ ERROR selecting contact:', error);
        // Clear flags immediately if there's an error
        window.isSelectingContact = false;
        window._navigatingToContact = false;
        window._currentlySelectingContact = null;
    } finally {
        // Always clear isSelectingContact immediately
        window.isSelectingContact = false;
        console.log('🔓 isSelectingContact cleared');

        // Clear navigation flags AFTER a delay to ensure hashchange has processed
        setTimeout(() => {
            window._navigatingToContact = false;
            window._currentlySelectingContact = null;
            console.log('🔓 All navigation flags cleared');
        }, 1000); // 1 second to be absolutely sure
    }
}

// CRITICAL: Export selectContact to window immediately so it's available when contact_management.js loads
window.selectContact = selectContact;
window._selectContactReady = true;

// Message grouping is now handled by message_grouping_system.js

// ==========================================
// SHOW CHAT ELEMENTS
// ==========================================
function showChatElements() {
    const serverInputContainer = document.getElementById('server-input-container');
    if (serverInputContainer) {
        serverInputContainer.style.display = 'none';
    }

    const serverMessages = document.getElementById('server-messages');
    if (serverMessages) {
        serverMessages.style.display = 'none';
    }

    const elements = {
        emptyChatState: document.getElementById('empty-chat-state'),
        messagesContainer: document.getElementById('messages-container'),
        chatHeader: document.getElementById('chat-header'),
        inputContainer: document.getElementById('input-container'),
        pinsBtn: document.getElementById('pins-btn'),
        searchBtn: document.getElementById('search-btn'),
        messageInput: document.getElementById('message-input'),
        attachBtn: document.getElementById('attach-btn'),
        sendBtn: document.getElementById('send-btn'),
        messagesArea: document.getElementById('messages-area')
    };

    if (elements.emptyChatState) elements.emptyChatState.style.display = 'none';

    if (elements.messagesContainer) {
        elements.messagesContainer.style.display = 'flex';
        elements.messagesContainer.style.visibility = 'visible';
        elements.messagesContainer.style.opacity = '1';
    }

    if (elements.messagesArea) {
        elements.messagesArea.style.display = 'flex';
        elements.messagesArea.style.visibility = 'visible';
    }

    if (elements.chatHeader) {
        elements.chatHeader.style.display = 'flex';
        elements.chatHeader.style.visibility = 'visible';
        elements.chatHeader.style.opacity = '1';
    }

    if (elements.inputContainer) {
        elements.inputContainer.style.display = 'block';
        elements.inputContainer.style.visibility = 'visible';
        elements.inputContainer.style.opacity = '1';
    }

    if (elements.messageInput) {
        elements.messageInput.style.display = 'block';
        elements.messageInput.disabled = false;
    }

    if (elements.attachBtn) {
        elements.attachBtn.style.display = 'flex';
        elements.attachBtn.disabled = false;
    }

    if (elements.sendBtn) {
        elements.sendBtn.style.display = 'flex';
        elements.sendBtn.disabled = false;
    }

    // CRITICAL: COMPLETE RESET of chat-actions before showing buttons
    const chatActionsContainer = document.querySelector('.chat-actions');
    if (chatActionsContainer) {
        chatActionsContainer.removeAttribute('style');
        void chatActionsContainer.offsetHeight; // Force reflow
        chatActionsContainer.style.cssText = 'display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; margin-left: auto !important; gap: 8px !important; align-items: center !important; flex-shrink: 0 !important;';
    }

    if (elements.pinsBtn) {
        elements.pinsBtn.style.display = 'flex';
        elements.pinsBtn.style.visibility = 'visible';
        elements.pinsBtn.style.opacity = '1';
        elements.pinsBtn.style.pointerEvents = 'auto';
    }

    if (elements.searchBtn) {
        elements.searchBtn.style.display = 'flex';
        elements.searchBtn.style.visibility = 'visible';
        elements.searchBtn.style.opacity = '1';
        elements.searchBtn.style.pointerEvents = 'auto';
    }
}

function showEmptyChatState() {
    const elements = {
        emptyChatState: document.getElementById('empty-chat-state'),
        messagesContainer: document.getElementById('messages-container'),
        messagesArea: document.getElementById('messages-area'),
        chatHeader: document.getElementById('chat-header'),
        inputContainer: document.getElementById('input-container'),
        pinsBtn: document.getElementById('pins-btn'),
        searchBtn: document.getElementById('search-btn')
    };
    
    if (elements.emptyChatState) elements.emptyChatState.style.display = 'flex';
    if (elements.messagesContainer) elements.messagesContainer.style.display = 'none';
    if (elements.messagesArea) {
        elements.messagesArea.innerHTML = '';
        elements.messagesArea.style.display = 'none';
    }
    if (elements.chatHeader) elements.chatHeader.style.display = 'none';
    if (elements.inputContainer) elements.inputContainer.style.display = 'none';
    if (elements.pinsBtn) elements.pinsBtn.style.display = 'none';
    if (elements.searchBtn) elements.searchBtn.style.display = 'none';
    
    currentActiveContact = null;
    window.currentActiveContact = null;
}

function updateContactSelectionUI(contactName) {
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.remove('active');
        item.style.background = '';
    });

    const selectedItem = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (selectedItem) {
        selectedItem.classList.add('active');
        selectedItem.style.background = 'rgba(255, 255, 255, 0.15)';
    }
}

// ==========================================
// UPDATE CHAT HEADER - SIMPLIFIED
// ==========================================
async function updateChatHeader(contactName) {
    if (!contactName) return;

    console.log('🔄 Updating chat header for CONTACT:', contactName);

    const chatHeaderName = document.getElementById('chat-header-name');
    if (chatHeaderName) {
        chatHeaderName.textContent = contactName;
        console.log('✅ Chat header name set to:', contactName);
    }

    // Update the chat header avatar
    const chatHeaderAvatar = document.getElementById('chat-header-avatar');
    if (chatHeaderAvatar) {
        // Force clear any old content first
        chatHeaderAvatar.innerHTML = '';
        chatHeaderAvatar.textContent = '';
        chatHeaderAvatar.style.backgroundImage = '';

        // Use the unified avatar system to fill the avatar (exported as setAvatar)
        if (typeof window.setAvatar === 'function') {
            await window.setAvatar(chatHeaderAvatar, contactName);
            console.log('✅ Chat header avatar updated for:', contactName);

            // Double-check the avatar was set correctly with multiple retries
            setTimeout(() => {
                const hasBackground = chatHeaderAvatar.style.backgroundImage &&
                                     chatHeaderAvatar.style.backgroundImage !== 'none' &&
                                     chatHeaderAvatar.style.backgroundImage !== '';
                const hasText = chatHeaderAvatar.textContent && chatHeaderAvatar.textContent.trim() !== '';

                if (!hasBackground && !hasText) {
                    console.log('⚠️ Avatar not set after 100ms, retrying...');
                    window.setAvatar(chatHeaderAvatar, contactName);

                    // Additional check after retry
                    setTimeout(() => {
                        const stillHasBackground = chatHeaderAvatar.style.backgroundImage &&
                                                  chatHeaderAvatar.style.backgroundImage !== 'none' &&
                                                  chatHeaderAvatar.style.backgroundImage !== '';
                        const stillHasText = chatHeaderAvatar.textContent && chatHeaderAvatar.textContent.trim() !== '';

                        if (!stillHasBackground && !stillHasText) {
                            console.log('⚠️⚠️ Avatar still not set after retry, forcing initials...');
                            // Force set initials as last resort
                            const initials = contactName[0].toUpperCase();
                            chatHeaderAvatar.textContent = initials;
                            chatHeaderAvatar.setAttribute('data-initials', initials);
                            chatHeaderAvatar.style.setProperty('background-color', '#6B7280', 'important');
                            chatHeaderAvatar.style.setProperty('background-image', 'none', 'important');
                            chatHeaderAvatar.style.setProperty('color', 'white', 'important');
                            chatHeaderAvatar.style.setProperty('display', 'flex', 'important');
                            chatHeaderAvatar.style.setProperty('align-items', 'center', 'important');
                            chatHeaderAvatar.style.setProperty('justify-content', 'center', 'important');
                            chatHeaderAvatar.style.setProperty('font-size', '16px', 'important');
                            chatHeaderAvatar.style.setProperty('text-indent', '0', 'important');
                            chatHeaderAvatar.style.setProperty('overflow', 'visible', 'important');
                            chatHeaderAvatar.style.setProperty('opacity', '1', 'important');
                            chatHeaderAvatar.style.setProperty('visibility', 'visible', 'important');
                        }
                    }, 150);
                }
            }, 100);
        } else if (typeof window.createInitialAvatar === 'function') {
            await window.createInitialAvatar(chatHeaderAvatar, contactName);
            console.log('✅ Chat header avatar created for:', contactName);
        } else {
            // Fallback: just show initials if avatar functions not available
            // Use only first initial to match Contacts.html behavior
            const initials = contactName[0].toUpperCase();

            // Use original grey color for contacts
            const avatarColor = '#6B7280';

            chatHeaderAvatar.innerHTML = '';
            chatHeaderAvatar.textContent = initials;
            chatHeaderAvatar.style.cssText = `
                width: 40px !important;
                height: 40px !important;
                border-radius: 50% !important;
                background: ${avatarColor} !important;
                background-color: ${avatarColor} !important;
                background-image: none !important;
                color: white !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 600 !important;
                font-size: 16px !important;
                margin-right: 12px !important;
                text-indent: 0 !important;
                overflow: visible !important;
                opacity: 1 !important;
                visibility: visible !important;
                text-align: center !important;
                line-height: 1 !important;
            `;
            console.log('✅ Chat header avatar set to initials for:', contactName, 'Initials:', initials, 'Color:', avatarColor);
        }
    }

    const chatHeader = document.getElementById('chat-header');
    if (chatHeader) {
        // CRITICAL: Remove server header class and add contact header class
        chatHeader.classList.remove('server-header');
        chatHeader.classList.add('contact-header');

        // Prevent text selection on header
        chatHeader.addEventListener('selectstart', function(e) {
            e.preventDefault();
            return false;
        });

        // CRITICAL: Set contact header click handler
        chatHeader.onclick = async function(e) {
            // Prevent text selection
            e.preventDefault();

            // Don't trigger if clicking on action buttons
            if (e.target.closest('.header-icon') ||
                e.target.closest('.chat-header-actions') ||
                e.target.closest('.pins-btn') ||
                e.target.closest('.search-btn')) {
                return;
            }

            console.log('Chat header clicked for contact:', contactName);

            // Show contact profile
            if (typeof window.showContactProfile === 'function') {
                await window.showContactProfile(contactName);
            } else if (typeof window.showOtherUserProfile === 'function') {
                // Try to get the user ID for this contact
                try {
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('username', contactName)
                        .single();

                    if (profile) {
                        await window.showOtherUserProfile(profile.id);
                    }
                } catch (error) {
                    console.log('Error loading profile:', error);
                }
            } else {
                console.log('No profile function available');
            }
        };

        console.log('✅ Chat header class and onclick handler updated for contact');
    }

    console.log('✅ Header updated for contact:', contactName);
}

function preserveChatHeader() {
    const chatHeaderName = document.getElementById('chat-header-name');
    if (chatHeaderName && currentActiveContact) {
        if (chatHeaderName.textContent === 'Loading...') {
            chatHeaderName.textContent = currentActiveContact;
        }
    }
}

async function loadMessagesForContactSmooth(contactName) {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) {
        console.error('Messages area not found!');
        return;
    }

    console.log('Loading messages for contact smooth:', contactName);

    // CRITICAL: Make messages area visible FIRST
    messagesArea.style.cssText = 'display: flex !important; flex-direction: column !important; flex: 1 !important; overflow-y: auto !important; visibility: visible !important; opacity: 1 !important;';

    // Hide empty state
    const emptyConversationState = document.getElementById('empty-conversation-state');
    if (emptyConversationState) {
        emptyConversationState.style.display = 'none';
    }
    const emptyChatState = document.getElementById('empty-chat-state');
    if (emptyChatState) {
        emptyChatState.style.display = 'none';
    }

    messagesArea.innerHTML = '';

    const messagesWithSeparators = await loadMessagesFromSupabase(contactName);

    console.log('Messages loaded:', messagesWithSeparators ? messagesWithSeparators.length : 0);

    if (messagesWithSeparators && messagesWithSeparators.length > 0) {
        console.log('✅ Displaying', messagesWithSeparators.length, 'items (messages + separators)');
        let messageCount = 0;
        messagesWithSeparators.forEach((item, index) => {
            if (item.type === 'date-separator') {
                console.log(`  ${index + 1}. DATE SEPARATOR: ${new Date(item.date).toDateString()}`);
                addDateSeparator(new Date(item.date));
            } else {
                messageCount++;
                const messageType = item.sender_id === currentUser.id ? 'sent' : 'received';
                const senderName = messageType === 'sent'
                    ? (userProfile?.name || window.userProfile?.name || currentUser?.email?.split('@')[0] || 'You')
                    : contactName;

                console.log(`  ${index + 1}. MESSAGE: ID=${item.id}, Content="${item.content}", Type=${messageType}`);

                // Debug logging (commented out for production)
                // console.log(`📨 Adding message ${index + 1}:`, {
                //     sender_id: item.sender_id,
                //     type: messageType,
                //     username: senderName
                // });

                addMessageToChat({
                    text: item.content,
                    type: messageType,
                    username: senderName,
                    senderId: item.sender_id,
                    sender_id: item.sender_id, // Add both formats to be sure
                    timestamp: new Date(item.created_at).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    }),
                    messageId: item.id,
                    createdAt: item.created_at,
                    attachments: item.attachments || [],
                    is_read: item.is_read,
                    is_edited: item.is_edited
                });
            }
        });

        console.log(`📊 Total messages added to chat: ${messageCount}`);

        // Recalculate message grouping after all messages are loaded
        if (window.recalculateMessageGrouping) {
            setTimeout(() => {
                window.recalculateMessageGrouping();
            }, 100); // Small delay to ensure DOM is ready
        }

        forceScrollToBottom();
    } else {
        const emptyConversationState = document.getElementById('empty-conversation-state');
        if (emptyConversationState) {
            emptyConversationState.style.display = 'flex';
        }
    }
}

async function loadMessagesFromSupabase(contactName) {
    if (!currentUser || !contactName) {
                return [];
    }

    try {
        console.log('Loading messages from Supabase for:', contactName);

        const { data: contactProfile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (profileError) {
            console.log('Error loading contact profile:', profileError);
            return [];
        }

        if (!contactProfile) {
            console.log('Contact profile not found');
            return [];
        }

        const { data: messages, error } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${contactProfile.id}),and(sender_id.eq.${contactProfile.id},receiver_id.eq.${currentUser.id})`)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Error loading messages:', error);
            return [];
        }

        console.log('📨 Raw messages loaded from database:', messages ? messages.length : 0);
        if (messages && messages.length > 0) {
            console.log('📊 Message details:');
            messages.forEach((msg, index) => {
                console.log(`  ${index + 1}. ID: ${msg.id}, Content: "${msg.content}", Created: ${msg.created_at}`);
            });
        }

        const messagesWithSeparators = [];
        let lastDate = null;

        (messages || []).forEach(message => {
            const messageDate = new Date(message.created_at).toDateString();
            
            if (lastDate !== messageDate) {
                messagesWithSeparators.push({
                    type: 'date-separator',
                    date: message.created_at,
                    id: 'sep_' + messageDate
                });
                lastDate = messageDate;
            }

            messagesWithSeparators.push(message);
        });

        console.log('Returning messages with separators:', messagesWithSeparators.length);
        return messagesWithSeparators;
        
    } catch (error) {
        console.error('Exception loading messages from Supabase:', error);
        return [];
    }
}

function processMessageLinks(text) {
    if (!text) return '';
    
    let processedText = text

    const urlRegex = /(https?:\/\/[^\s]+)|(\b(?:www\.|[a-zA-Z0-9-]+\.(?:com|org|net|edu|gov|io|co|uk|de|fr|jp|cn|app|dev|gg|tv|me|info|biz))[^\s]*)/gi;
    const imageRegex = /\.(jpg|jpeg|png|gif|webp|bmp|svg|ico)(\?[^\s]*)?$/i;
    
    processedText = processedText.replace(urlRegex, (match) => {
        let url = match.trim();

        let fullUrl = url;
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            fullUrl = 'https://' + url;
        }

        if (imageRegex.test(url)) {
            const imageId = 'img_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

            return `<div class="message-link-container" style="display: block; margin: 4px 0;">
                        <a href="${fullUrl}" target="_blank" rel="noopener noreferrer"
                           style="color: #3390ec; text-decoration: underline; word-break: break-all; display: inline-block;">${url}</a>
                        <img id="${imageId}"
                             src="${fullUrl}"
                             style="max-width: 300px; max-height: 300px; border-radius: 8px; margin-top: 8px; cursor: pointer; display: none;"
                             onload="this.style.display='block';"
                             onerror="this.remove();"
                             onclick="openImageModal('${fullUrl}')"
                             loading="lazy" />
                    </div>`;
        }

        return `<a href="${fullUrl}" target="_blank" rel="noopener noreferrer" style="color: #3390ec; text-decoration: underline; word-break: break-all;">${url}</a>`;
    });

    return processedText;
}

function openImageModal(imageUrl) {
    const existingModal = document.getElementById('image-modal');
    if (existingModal) existingModal.remove();
    
    const modal = document.createElement('div');
    modal.id = 'image-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.9);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100000;
        cursor: pointer;
    `;
    
    modal.innerHTML = `
        <div style="position: relative; max-width: 90%; max-height: 90%; display: flex; flex-direction: column; align-items: center;">
            <button style="
                background: rgba(255,255,255,0.2);
                border: none;
                color: white;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                font-size: 24px;
                cursor: pointer;
                margin-bottom: 10px;
            " 
            onclick="this.closest('#image-modal').remove()">×</button>
            <img src="${imageUrl}" style="max-width: 100%; max-height: 85vh; border-radius: 8px;" />
        </div>
    `;
    
    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };
    
    document.body.appendChild(modal);
}

// Utility function to recalculate message grouping for all messages in the chat
function recalculateMessageGrouping() {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) {
        console.warn('⚠️ Messages area not found for recalculation');
        return;
    }

    const allMessages = messagesArea.querySelectorAll('.message');
    // console.log(`🔄 Recalculating grouping for ${allMessages.length} messages`);

    allMessages.forEach((message, index) => {
        // Remove existing grouping class
        message.classList.remove('grouped');

        // Skip first message - it can't be grouped
        if (index === 0) {
            // console.log(`  Message 1: First message - can't be grouped`);
            ensureMessageHeader(message);
            return;
        }

        const prevMessage = allMessages[index - 1];
        const currentSenderId = message.dataset.senderId;
        const prevSenderId = prevMessage.dataset.senderId;
        const currentTimestamp = new Date(message.dataset.createdAt);
        const prevTimestamp = new Date(prevMessage.dataset.createdAt);
        const timeDiffMinutes = (currentTimestamp - prevTimestamp) / (1000 * 60);

        // Check for date separator between messages
        let hasDateSeparator = false;
        let element = message.previousElementSibling;
        while (element && element !== prevMessage) {
            if (element.classList.contains('date-separator')) {
                hasDateSeparator = true;
                break;
            }
            element = element.previousElementSibling;
        }

        const shouldGroup = currentSenderId === prevSenderId &&
                           timeDiffMinutes <= 5 &&
                           !hasDateSeparator;

        // Debug logging (commented out for production)
        // console.log(`  Message ${index + 1}:`, {
        //     currentSender: currentSenderId,
        //     prevSender: prevSenderId,
        //     sameSender: currentSenderId === prevSenderId,
        //     timeDiff: timeDiffMinutes.toFixed(2) + ' min',
        //     hasDateSep: hasDateSeparator,
        //     grouped: shouldGroup
        // });

        // Group if same sender, within 5 minutes, and no date separator
        if (shouldGroup) {
            message.classList.add('grouped');
            // Grouped messages don't have avatar elements at all
        } else {
            ensureMessageHeader(message);
            // Non-grouped messages already have their avatars set up
        }
    });

    // console.log('✅ Grouping recalculation complete');
}

// Helper function to ensure non-grouped messages have headers
function ensureMessageHeader(message) {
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
window.recalculateMessageGrouping = recalculateMessageGrouping;

// Debug function to test message grouping
window.debugMessageGrouping = function() {
    console.log('========== MESSAGE GROUPING DEBUG ==========');
    const messagesArea = document.getElementById('messages-area');

    if (!messagesArea) {
        console.error('❌ Messages area not found!');
        return;
    }

    const allMessages = messagesArea.querySelectorAll('.message');
    console.log(`Found ${allMessages.length} messages`);

    allMessages.forEach((msg, i) => {
        const isGrouped = msg.classList.contains('grouped');
        const senderId = msg.dataset.senderId;
        const timestamp = msg.dataset.createdAt;
        const text = msg.querySelector('.message-text')?.textContent?.substring(0, 30) || '';
        const hasAvatar = msg.querySelector('.message-avatar') !== null;

        console.log(`${i + 1}. ${isGrouped ? '📦 GROUPED' : '👤 FULL'}:`, {
            senderId: senderId,
            time: new Date(timestamp).toLocaleTimeString(),
            text: text + '...',
            hasAvatar: hasAvatar,
            classes: msg.className
        });

        // Add visual debug border
        if (isGrouped) {
            msg.style.border = '2px solid green';
            msg.style.borderLeft = '5px solid green';
        } else {
            msg.style.border = '2px solid blue';
            msg.style.borderLeft = '5px solid blue';
        }
    });

    // Check if CSS is loaded properly
    const styles = getComputedStyle(document.querySelector('.message.grouped') || document.body);
    console.log('CSS Check - grouped message styles:', {
        marginTop: styles.marginTop,
        paddingTop: styles.paddingTop
    });

    console.log('========== END DEBUG ==========');
    console.log('💡 TIP: Green border = grouped, Blue border = not grouped');
    console.log('💡 Run window.recalculateMessageGrouping() to recalculate');
};

// Verify CSS is being applied
window.verifyGroupingCSS = function() {
    console.log('🎨 Verifying CSS Application...');

    const groupedMessage = document.querySelector('.message.grouped');
    if (!groupedMessage) {
        console.error('❌ No grouped messages found to test!');
        return;
    }

    const avatar = groupedMessage.querySelector('.message-avatar');
    if (!avatar) {
        console.error('❌ No avatar found in grouped message!');
        return;
    }

    const styles = window.getComputedStyle(avatar);
    console.log('Avatar CSS properties:', {
        opacity: styles.opacity,
        visibility: styles.visibility,
        display: styles.display,
        width: styles.width,
        height: styles.height,
        background: styles.background,
        backgroundImage: styles.backgroundImage,
        pointerEvents: styles.pointerEvents
    });

    // Check if avatar has inline styles that might override CSS
    console.log('Inline styles on avatar:', avatar.style.cssText);

    // Test if CSS file is loaded
    const allStyleSheets = Array.from(document.styleSheets);
    let hasGroupingCSS = false;

    try {
        allStyleSheets.forEach(sheet => {
            if (sheet.cssRules) {
                Array.from(sheet.cssRules).forEach(rule => {
                    if (rule.selectorText && rule.selectorText.includes('.message.grouped')) {
                        hasGroupingCSS = true;
                        console.log('✅ Found grouping CSS rule:', rule.selectorText);
                    }
                });
            }
        });
    } catch(e) {
        console.log('⚠️ Could not check all stylesheets due to CORS');
    }

    if (!hasGroupingCSS) {
        console.warn('⚠️ No .message.grouped CSS rules found in stylesheets!');
    }

    // Apply a test style to see if CSS works
    const testElement = document.createElement('div');
    testElement.className = 'message grouped';
    testElement.innerHTML = '<div class="message-avatar">TEST</div>';
    document.body.appendChild(testElement);

    const testAvatar = testElement.querySelector('.message-avatar');
    const testStyles = window.getComputedStyle(testAvatar);

    console.log('Test element avatar visibility:', testStyles.visibility);
    console.log('Test element avatar opacity:', testStyles.opacity);

    document.body.removeChild(testElement);

    return {
        cssLoaded: hasGroupingCSS,
        avatarHidden: styles.opacity === '0' && styles.visibility === 'hidden'
    };
};

// Auto-fix function
window.fixMessageGrouping = function() {
    console.log('🔧 Attempting to fix message grouping...');

    // First, ensure all messages have proper senderId
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) {
        console.error('❌ Messages area not found!');
        return;
    }

    const messages = messagesArea.querySelectorAll('.message');
    messages.forEach((msg, index) => {
        // If senderId is undefined or 'undefined', try to fix it
        if (!msg.dataset.senderId || msg.dataset.senderId === 'undefined' || msg.dataset.senderId === 'null') {
            // For sent messages, use currentUser.id
            if (msg.classList.contains('sent')) {
                msg.dataset.senderId = window.currentUser?.id || 'current-user';
                console.log(`Fixed sent message ${index + 1} senderId:`, msg.dataset.senderId);
            } else {
                // For received messages, use the username as a fallback
                const username = msg.dataset.username;
                msg.dataset.senderId = username || `user-${index}`;
                console.log(`Fixed received message ${index + 1} senderId:`, msg.dataset.senderId);
            }
        }
    });

    // Now recalculate grouping
    window.recalculateMessageGrouping();
    console.log('✅ Fix attempt complete! Check messages for green/blue borders');
};

// Adjust grouped message padding for alignment
window.adjustGroupedPadding = function(pixels) {
    if (!pixels) {
        console.log('Current padding: Check computed styles');
        console.log('Usage: adjustGroupedPadding(60) to set to 60px');
        console.log('Try values: 70, 72, 74, 76, 78, 80');

        // Show current measurements
        const nonGrouped = document.querySelector('.message:not(.grouped)');
        const grouped = document.querySelector('.message.grouped');

        if (nonGrouped) {
            const avatar = nonGrouped.querySelector('.message-avatar');
            const content = nonGrouped.querySelector('.message-content');
            if (avatar && content) {
                const avatarRect = avatar.getBoundingClientRect();
                const contentRect = content.getBoundingClientRect();
                console.log('Non-grouped message text starts at:', contentRect.left, 'px from left');
                console.log('Avatar width:', avatarRect.width, 'Avatar left:', avatarRect.left);
            }
        }

        if (grouped) {
            const content = grouped.querySelector('.message-content');
            if (content) {
                const contentRect = content.getBoundingClientRect();
                console.log('Grouped message text starts at:', contentRect.left, 'px from left');
            }
        }

        return;
    }

    const groupedMessages = document.querySelectorAll('.message.grouped');
    groupedMessages.forEach(msg => {
        msg.style.paddingLeft = `${pixels}px`;
    });

    console.log(`✅ Set grouped message padding to ${pixels}px`);

    // Show alignment check
    const nonGrouped = document.querySelector('.message:not(.grouped) .message-content');
    const grouped = document.querySelector('.message.grouped .message-content');

    if (nonGrouped && grouped) {
        const nonGroupedLeft = nonGrouped.getBoundingClientRect().left;
        const groupedLeft = grouped.getBoundingClientRect().left;
        const diff = groupedLeft - nonGroupedLeft;

        if (Math.abs(diff) < 1) {
            console.log('✅ PERFECT ALIGNMENT!');
        } else if (diff > 0) {
            console.log(`⚠️ Grouped messages are ${diff.toFixed(1)}px too far RIGHT`);
        } else {
            console.log(`⚠️ Grouped messages are ${Math.abs(diff).toFixed(1)}px too far LEFT`);
        }
    }
};

// Visual alignment guide
window.showAlignmentGuide = function() {
    // Remove existing guide if any
    const existing = document.getElementById('alignment-guide');
    if (existing) existing.remove();

    const nonGrouped = document.querySelector('.message:not(.grouped) .message-content');
    if (!nonGrouped) {
        console.log('No non-grouped messages found to align with');
        return;
    }

    const rect = nonGrouped.getBoundingClientRect();
    const guide = document.createElement('div');
    guide.id = 'alignment-guide';
    guide.style.cssText = `
        position: fixed;
        left: ${rect.left}px;
        top: 0;
        bottom: 0;
        width: 2px;
        background: red;
        z-index: 99999;
        pointer-events: none;
    `;

    document.body.appendChild(guide);
    console.log(`📏 Red line shows where text should start (${rect.left}px from left)`);
    console.log('Grouped messages should align with this line');
    console.log('Use window.adjustGroupedPadding(X) to adjust');
    console.log('Call showAlignmentGuide() again to remove');
};

// Force alignment with inline styles (nuclear option)
window.forceAlignment = function() {
    const groupedMessages = document.querySelectorAll('.message.grouped');
    groupedMessages.forEach(msg => {
        msg.style.cssText = `${msg.style.cssText}; padding-left: 76px !important;`;
    });
    console.log(`✅ Forced ${groupedMessages.length} grouped messages to 76px padding with inline styles`);
    console.log('This should definitely work now!');
};

// Auto-fix alignment - measures exact positions and fixes it
window.fixAlignment = function() {
    const regular = document.querySelector('.message:not(.grouped)');
    const grouped = document.querySelector('.message.grouped');

    if (!regular || !grouped) {
        console.log('❌ Need both grouped and non-grouped messages visible');
        console.log('Send a few messages to test with');
        return;
    }

    // Get the text elements specifically
    const regularText = regular.querySelector('.message-text');
    const groupedText = grouped.querySelector('.message-text');

    if (!regularText || !groupedText) {
        console.log('❌ Could not find message text elements');
        return;
    }

    // Measure exact positions
    const regularLeft = regularText.getBoundingClientRect().left;
    const groupedLeft = groupedText.getBoundingClientRect().left;
    const difference = regularLeft - groupedLeft;

    console.log('📏 Measurements:');
    console.log('Regular message text starts at:', regularLeft.toFixed(2), 'px');
    console.log('Grouped message text starts at:', groupedLeft.toFixed(2), 'px');
    console.log('Difference:', difference.toFixed(2), 'px');

    if (Math.abs(difference) < 0.5) {
        console.log('✅ Messages are already perfectly aligned!');
        return;
    }

    // Calculate the correct padding
    const currentPadding = parseInt(window.getComputedStyle(grouped).paddingLeft);
    const newPadding = Math.round(currentPadding + difference);

    console.log('');
    console.log('🔧 Fixing alignment...');
    console.log('Current padding:', currentPadding, 'px');
    console.log('New padding:', newPadding, 'px');

    // Apply the fix in CSS
    let style = document.getElementById('alignment-fix-style');
    if (!style) {
        style = document.createElement('style');
        style.id = 'alignment-fix-style';
        document.head.appendChild(style);
    }

    style.textContent = `.message.grouped { padding-left: ${newPadding}px !important; }`;

    // Verify the fix
    setTimeout(() => {
        const newRegularLeft = regularText.getBoundingClientRect().left;
        const newGroupedLeft = groupedText.getBoundingClientRect().left;
        const newDiff = Math.abs(newRegularLeft - newGroupedLeft);

        if (newDiff < 0.5) {
            console.log('');
            console.log('✅ SUCCESS! Messages are now perfectly aligned!');
            console.log(`Update your CSS with: padding-left: ${newPadding}px`);
        } else {
            console.log('⚠️ Still', newDiff.toFixed(2), 'px off. Run fixAlignment() again.');
        }
    }, 100);
};

// Check avatar presence in messages
window.checkAvatarPresence = function() {
    console.log('🔍 Checking avatar presence in messages...');

    const groupedMessages = document.querySelectorAll('.message.grouped');
    let groupedWithAvatar = 0;
    let groupedWithoutAvatar = 0;

    groupedMessages.forEach((msg) => {
        const avatar = msg.querySelector('.message-avatar');
        if (avatar) {
            groupedWithAvatar++;
            console.warn(`⚠️ Grouped message ${msg.dataset.messageId} has avatar element!`);
        } else {
            groupedWithoutAvatar++;
        }
    });

    const nonGroupedMessages = document.querySelectorAll('.message:not(.grouped)');
    let nonGroupedWithAvatar = 0;
    let nonGroupedWithoutAvatar = 0;

    nonGroupedMessages.forEach((msg) => {
        const avatar = msg.querySelector('.message-avatar');
        if (avatar) {
            nonGroupedWithAvatar++;
        } else {
            nonGroupedWithoutAvatar++;
            console.warn(`⚠️ Non-grouped message ${msg.dataset.messageId} missing avatar element!`);
        }
    });

    console.log('📊 Results:');
    console.log(`  Grouped messages: ${groupedWithoutAvatar} correct (no avatar), ${groupedWithAvatar} incorrect (has avatar)`);
    console.log(`  Non-grouped messages: ${nonGroupedWithAvatar} correct (has avatar), ${nonGroupedWithoutAvatar} incorrect (no avatar)`);

    return groupedWithAvatar === 0 && nonGroupedWithoutAvatar === 0;
};

// Apply all fixes at once
window.applyAllFixes = function() {
    console.log('🚀 Applying all message grouping fixes...');

    // Step 1: Fix sender IDs and recalculate grouping
    window.fixMessageGrouping();

    // Step 2: Check avatar presence
    setTimeout(() => {
        const isCorrect = window.checkAvatarPresence();
        if (isCorrect) {
            console.log('✅ All messages have correct avatar setup!');
        } else {
            console.warn('⚠️ Some messages have incorrect avatar setup - refresh the page');
        }
    }, 200);

    // Step 3: Show debug borders
    setTimeout(() => {
        window.debugMessageGrouping();
    }, 400);

    console.log('✅ All fixes applied! Check the messages now.');
};

function addMessageToChat(messageData) {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) {
        console.log('⚠️ addMessageToChat: messages-area not found');
        return;
    }

    // CRITICAL: Prevent duplicate messages - check if already in DOM
    if (messageData.messageId) {
        const existingMessage = document.querySelector(`[data-message-id="${messageData.messageId}"]`);
        if (existingMessage) {
            console.log(`⚠️ Skipping duplicate message: ID=${messageData.messageId}, Content="${messageData.text}"`);
            return;
        }
    }

    console.log(`➕ Adding message to chat: ID=${messageData.messageId}, Content="${messageData.text}", Type=${messageData.type}`);

    const emptyConversationState = document.getElementById('empty-conversation-state');
    if (emptyConversationState) {
        emptyConversationState.style.display = 'none';
    }

    // CHECK IF WE NEED A DATE SEPARATOR (before adding the message)
    const lastElement = messagesArea.lastElementChild;
    if (lastElement && lastElement.classList.contains('message')) {
        const lastDate = new Date(lastElement.dataset.createdAt).toDateString();
        const currentDate = new Date(messageData.createdAt).toDateString();

        // Add date separator if dates are different
        if (lastDate !== currentDate) {
            addDateSeparator(new Date(messageData.createdAt));
        }
    } else if (!lastElement || (!lastElement.classList.contains('message') && !lastElement.classList.contains('date-separator'))) {
        // First message in chat OR after a non-message element - add date separator
        addDateSeparator(new Date(messageData.createdAt));
    }

    // ===== MESSAGE GROUPING LOGIC =====
    let shouldGroup = false;
    const currentSenderId = messageData.senderId || messageData.sender_id || (messageData.type === 'sent' ? currentUser?.id : null);
    const currentTimestamp = new Date(messageData.createdAt || new Date().toISOString());

    // Debug logging (commented out for production)
    // console.log('🔍 MESSAGE GROUPING CHECK:', {
    //     text: messageData.text?.substring(0, 30),
    //     senderId: currentSenderId,
    //     timestamp: currentTimestamp,
    //     type: messageData.type
    // });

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

        // Debug logging (commented out for production)
        // console.log('  Previous message:', {
        //     senderId: lastSenderId,
        //     timestamp: lastTimestamp,
        //     timeDiff: timeDiffMinutes + ' minutes'
        // });

        // Group if: same sender AND within 5 minutes AND no date separator between
        shouldGroup = (lastSenderId === currentSenderId) && (timeDiffMinutes <= 5);

        // console.log('  Same sender?', lastSenderId === currentSenderId);
        // console.log('  Within 5 min?', timeDiffMinutes <= 5);

        // Don't group if there's a date separator as the last element
        const lastElement = messagesArea.lastElementChild;
        if (lastElement && lastElement.classList.contains('date-separator')) {
            shouldGroup = false;
            // console.log('  Date separator found - breaking group');
        }

        // console.log('  → Should group?', shouldGroup);
    } else {
        // console.log('  No previous message found');
    }

    const messageElement = document.createElement('div');
    messageElement.className = `message ${messageData.type || 'received'}${shouldGroup ? ' grouped' : ''}`;
    messageElement.dataset.messageId = messageData.messageId || 'unknown';
    messageElement.dataset.username = messageData.username || '';
    messageElement.dataset.createdAt = messageData.createdAt || new Date().toISOString();
    messageElement.dataset.senderId = currentSenderId || 'unknown-sender';
    messageElement.style.position = 'relative';

    // Debug logging (commented out for production)
    // console.log('📦 Created message element:', {
    //     classes: messageElement.className,
    //     senderId: messageElement.dataset.senderId,
    //     grouped: shouldGroup
    // });

    // Only include avatar HTML for non-grouped messages
    let messageHTML = shouldGroup ?
        '<div class="message-content">' :
        '<div class="message-avatar"></div><div class="message-content">';

    // Add header (username + timestamp) for non-grouped messages
    if (!shouldGroup) {
        const displayName = messageData.type === 'sent' ?
            (window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You') :
            (messageData.username || 'Unknown');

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

    if (messageData.is_edited) {
        messageHTML += '<div class="edited-label" style="font-size: 10px; color: #72767d; font-style: italic; margin-bottom: 2px;">(edited)</div>';
    }
    
    if (messageData.text) {
        const processedText = processMessageLinks(messageData.text);

        // EXACT SAME AS CHANNELS - Add checkmark INLINE for sent messages
        if (messageData.type === 'sent') {
            const singleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
            const doubleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
            const checkmarkUrl = messageData.is_read === true ? doubleCheckUrl : singleCheckUrl;

            messageHTML += `<div class="message-text" style="display: inline-flex !important; align-items: center !important; gap: 6px !important;">
                <span style="display: inline !important;">${processedText}</span>
                <img src="${checkmarkUrl}"
                     style="width: 16px !important; height: 16px !important; display: inline-block !important; margin-left: 4px !important; filter: brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%) !important; opacity: 1 !important; visibility: visible !important;"
                     class="checkmark-icon message-checkmark"
                     data-message-id="${messageData.messageId}"
                     data-is-read="${messageData.is_read === true ? 'true' : 'false'}" />
            </div>`;
        } else {
            messageHTML += `<div class="message-text">${processedText}</div>`;
        }
    }

    // ============ DISPLAY IMAGES FROM ATTACHMENTS ============
    if (messageData.attachments) {
        try {
            const imageUrls = typeof messageData.attachments === 'string'
                ? JSON.parse(messageData.attachments)
                : messageData.attachments;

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

    // Close message content div (no separate meta section - matching channels)
    messageHTML += `</div>`;
    messageElement.innerHTML = messageHTML;

    // Add hover timestamp for ALL messages
    const msgDate = messageData.createdAt ? new Date(messageData.createdAt) : new Date();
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

    messagesArea.appendChild(messageElement);

    // No need to force hide avatar again - it's already handled above

    // Notify scroll-to-bottom system of new message (for received messages only)
    if (messageData.type === 'received' && messageData.isRealTime && typeof ScrollToBottomSystem !== 'undefined') {
        ScrollToBottomSystem.onNewMessage();
    }

    // Start monitoring for sent messages
    if (messageData.type === 'sent' && messageData.messageId && messageData.messageId !== 'unknown') {
        const verifyCheckmark = document.querySelector(`.message[data-message-id="${messageData.messageId}"] .checkmark-icon`);
        if (verifyCheckmark) {
            console.log('✅ Checkmark found for message:', messageData.messageId);
            // Apply blue filter styling
            verifyCheckmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
            verifyCheckmark.style.opacity = '1';
            verifyCheckmark.style.visibility = 'visible';

            // Start monitoring if not a temp ID
            if (!messageData.messageId.startsWith('temp_')) {
                if (typeof window.checkmarkSystem !== 'undefined' && typeof window.checkmarkSystem.startMonitoring === 'function') {
                    window.checkmarkSystem.startMonitoring(messageData.messageId, messageData.username);
                } else if (typeof window.startLiveReadStatusMonitoring === 'function') {
                    window.startLiveReadStatusMonitoring(messageData.messageId, messageData.username);
                }
            }
        } else {
            console.log('⚠️ Checkmark not found for message:', messageData.messageId);
        }
    }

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

            if (messageData.type === 'sent') {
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
                    avatar.style.background = '#0096FF'; // Blue for your messages (MATCHING CHANNELS)
                    avatar.style.color = 'white';
                }
            } else {
                // For received messages, use contact's profile picture
                if (window.setAvatar) {
                    window.setAvatar(avatar, messageData.username);
                }
            }
        }
    }
    
    if (messageData.type === 'sent' || messageData.isRealTime) {
        // AGGRESSIVE AUTO-SCROLL - Multiple attempts with different timings
        const messagesContainer = document.getElementById('messages-container');
        if (messagesContainer) {
            console.log('Auto-scrolling to bottom');

            // Optimized scroll - single RAF call
            requestAnimationFrame(() => {
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
                console.log('✅ Autoscroll complete');
            });
        }
    }
}

function syncCheckmarksEverywhere(messageId, isRead) {
    const singleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
    const doubleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
    const checkmarkUrl = isRead ? doubleCheckUrl : singleCheckUrl;

    // Update checkmarks in chat messages - BOTH selectors to catch all cases
    const chatCheckmarks1 = document.querySelectorAll(`[data-message-id="${messageId}"] .checkmark-icon`);
    const chatCheckmarks2 = document.querySelectorAll(`.checkmark-icon[data-message-id="${messageId}"]`);
    const allChatCheckmarks = new Set([...chatCheckmarks1, ...chatCheckmarks2]);

        allChatCheckmarks.forEach(checkmark => {
        checkmark.src = checkmarkUrl;
        checkmark.dataset.status = isRead ? 'read' : 'sent';
        checkmark.dataset.isRead = isRead ? 'true' : 'false';
        checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
        checkmark.style.opacity = '1';
        checkmark.style.visibility = 'visible';
        checkmark.style.setProperty('display', 'inline-block', 'important');
    });

    // Update checkmarks in contact list
    const contactCheckmarks = document.querySelectorAll(`.contact-checkmark[data-message-id="${messageId}"]`);
    contactCheckmarks.forEach(checkmark => {
        checkmark.src = checkmarkUrl;
        checkmark.dataset.isRead = isRead.toString();
        checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
        checkmark.style.opacity = '1';
        checkmark.style.visibility = 'visible';
        checkmark.style.setProperty('display', 'inline-block', 'important');
    });

    // Also call the checkmark system if available
    if (typeof window.checkmarkSystem !== 'undefined' && typeof window.checkmarkSystem.updateAll === 'function') {
        window.checkmarkSystem.updateAll(messageId, isRead);
    }
}

window.syncCheckmarksEverywhere = syncCheckmarksEverywhere;

function addDateSeparator(messageDate) {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) return;

    const separator = document.createElement('div');
    separator.className = 'date-separator';

    const msgDate = new Date(messageDate);

    // Show ONLY "November 6" format (no weekday, no year)
    const dateText = msgDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric'
    });

    separator.innerHTML = `
        <div style="background: transparent; color: rgba(255, 255, 255, 0.5); padding: 6px 14px; border-radius: 14px; font-size: 13px; font-weight: 500; border: 1px solid rgba(255, 255, 255, 0.3);">${dateText}</div>
    `;
    separator.style.cssText = 'display: flex; align-items: center; justify-content: center; margin: 20px 0;';

    messagesArea.appendChild(separator);
}

// Expose to window so channels can use the EXACT same function
window.addDateSeparator = addDateSeparator;

function forceScrollToBottom() {
    const messagesContainer = document.getElementById('messages-container');
    const messagesArea = document.getElementById('messages-area');

    // AGGRESSIVE AUTO-SCROLL (matching channel behavior)
    // Immediate scroll
    if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
    }
    if (messagesArea) {
        messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
    }

    // Scroll after DOM update
    requestAnimationFrame(() => {
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
        }
        if (messagesArea) {
            messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
        }

        // Double scroll to ensure it works
        requestAnimationFrame(() => {
            if (messagesContainer) {
                messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            }
            if (messagesArea) {
                messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
            }
        });
    });

    // Final scroll after delay for any remaining renders
    setTimeout(() => {
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
        }
        if (messagesArea) {
            messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
        }
    }, 100);
}

let contactClickDebounce = null;

// DISABLED: This delegated event handler was causing duplicate contact clicks
// Individual contact elements already have their own click handlers in contact_management.js and database_operations.js
/*
function setupContactClickHandlers() {
    document.addEventListener('click', (e) => {
        const contactItem = e.target.closest('.conversation-item');

        if (!contactItem) return;

        // Check if it's a server item - let server handler deal with it
        const isServerItem = contactItem.classList.contains('server-item') ||
                            contactItem.dataset.isServer === 'true' ||
                            contactItem.dataset.itemType === 'server';

        if (isServerItem) {
                        return;
        }

        // It's a contact - handle it
        const contactName = contactItem.dataset.name;
        if (contactName) {
            console.log('Contact clicked:', contactName);

            // Check if currently in a channel view - if so, don't load contact chat
            const currentState = window.currentViewState || { type: null };
            if (currentState.type === 'channel') {
                console.log('Cannot switch to contact while in channel view');
                return;
            }

            if (contactClickDebounce) clearTimeout(contactClickDebounce);
            contactClickDebounce = setTimeout(() => {
                selectContact(contactName);
                contactClickDebounce = null;
            }, 50);
        }
    });
}
*/

function initializeContactSelection() {
    // setupContactClickHandlers(); // DISABLED - individual contact elements have their own handlers
    setInterval(preserveChatHeader, 500);
}

function addHoverStyles() {
    if (document.getElementById('contact-selection-hover-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'contact-selection-hover-styles';
    style.textContent = `
        .message { position: relative; transition: background 0.2s ease; }
        .message:hover { background: rgba(255, 255, 255, 0.02); }
        .message.sent .checkmark-icon { display: inline-block !important; opacity: 1 !important; }
        .message.sent .message-text { display: flex !important; align-items: center !important; gap: 6px !important; }
        .message-link-container { line-height: 1.5; }
        .message-link-container a { display: inline-block; margin-bottom: 4px; }
        .message-link-container img { display: block; }
        
        /* CRITICAL: Prevent avatar contamination */
        .server-avatar {
            background-image: none !important;
        }
        
        .server-avatar[data-type="server"] {
            background-image: none !important;
        }
        
        .conversation-item[data-is-server="true"] .user-avatar {
            background-image: none !important;
        }
        
        .server-item .user-avatar {
            background-image: none !important;
        }
    `;
    
    document.head.appendChild(style);
}

window.selectContact = selectContact;
window.fastCleanupServerView = fastCleanupServerView;
window.forceCleanAllAvatars = forceCleanAllAvatars;
window.loadMessagesForContactSmooth = loadMessagesForContactSmooth;
window.showEmptyChatState = showEmptyChatState;
window.forceScrollToBottom = forceScrollToBottom;
window.preserveChatHeader = preserveChatHeader;
window.addMessageToChat = addMessageToChat;
window.updateContactSelectionUI = updateContactSelectionUI;
window.showChatElements = showChatElements;
window.openImageModal = openImageModal;
window.processMessageLinks = processMessageLinks;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initializeContactSelection();
        addHoverStyles();
    });
} else {
    initializeContactSelection();
    addHoverStyles();
}

