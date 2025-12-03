// ==========================================
// FIX VIEW SWITCHING BETWEEN CONTACTS AND CHANNELS
// ==========================================

console.log('Installing view switching fix...');

// Track what view we're in to prevent conflicts
window.currentViewType = null;

// Prevent duplicate message loading
window.messagesLoading = false;
window.loadedMessageIds = new Set();

// GLOBAL LOADING STATE MANAGEMENT
window.conversationSwitching = false;
window.switchQueue = [];
window.currentLoadingConversation = null;

// Fix contact selection to prevent duplicate messages and add proper loading
const originalSelectContact = window.selectContact;
window.selectContact = async function(contactName) {
    if (!contactName) return;

    // If already switching, queue this request
    if (window.conversationSwitching) {
        console.log('⏳ Currently switching, queueing:', contactName);
        window.switchQueue = [contactName]; // Replace queue with latest request
        return;
    }

    console.log('🔄 ========================================');
    console.log('🔄 SWITCHING TO CONTACT:', contactName);
    console.log('🔄 ========================================');

    // Prevent duplicate calls
    if (window.currentViewType === 'contact' && window.currentActiveContact === contactName) {
        console.log('⚠️ Already viewing this contact, skipping');
        return;
    }

    window.messagesLoading = true;
    window.conversationSwitching = true;
    window.currentLoadingConversation = contactName;
    console.log('🔒 Locked message loading');

    // Disable all conversation items during switch
    const allItems = document.querySelectorAll('.conversation-item');
    allItems.forEach(item => {
        item.style.pointerEvents = 'none';
        item.style.opacity = '0.7';
    });

    // Clear any channel state COMPLETELY
    console.log('🧹 Clearing channel state...');
    window.currentChannelId = null;
    window.currentChannel = null;
    window.activeChannelId = null;
    window.currentServer = null;

    // Clear loaded messages tracker
    window.loadedMessageIds.clear();
    console.log('✅ Channel state cleared');

    // Clean up channel UI elements
    console.log('🧹 Removing channel UI elements...');
    const channelElements = document.querySelectorAll('.channel-list-container, .server-header-icon, .members-icon, .server-menu-icon');
    channelElements.forEach(el => el.remove());
    console.log('✅ Removed', channelElements.length, 'channel elements');

    // Remove any overlays (EXCEPT persistent ones!)
    console.log('🧹 Cleaning up overlays...');
    const keepOverlays = [
        'menu-overlay',
        'contacts-popup-overlay',
        'settings-popup-overlay',
        'profile-modal-overlay',
        'image-view-modal',
        'confirmation-modal-overlay'
    ];

    const overlays = document.querySelectorAll('[class*="overlay"], .members-panel');
    let removedCount = 0;
    overlays.forEach(el => {
        if (!keepOverlays.includes(el.id) && !el.classList.contains('menu-overlay')) {
            el.remove();
            removedCount++;
        }
    });
    console.log('✅ Removed', removedCount, 'overlays');

    // Update view type
    console.log('📝 Setting view type to: contact');
    window.currentViewType = 'contact';
    window.currentActiveContact = contactName;

    console.log('🎨 Setting up contact UI...');

    // FORCE CLEAR AND SHOW messages area
    const messagesArea = document.getElementById('messages-area');
    if (messagesArea) {
        messagesArea.innerHTML = '';
        messagesArea.style.cssText = 'display: flex !important; flex-direction: column !important; flex: 1 !important; overflow-y: auto !important; padding: 12px !important; visibility: visible !important; opacity: 1 !important;';
        console.log('✅ Messages area cleared and shown');
    }

    // FORCE SHOW messages container
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        messagesContainer.style.cssText = 'display: flex !important; flex-direction: column !important; flex: 1 !important; visibility: visible !important; opacity: 1 !important;';
        console.log('✅ Messages container shown');
    }

    // FORCE SHOW input container
    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        inputContainer.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important;';
        console.log('✅ Input container shown');
    }

    // Fix chat header
    const chatHeader = document.getElementById('chat-header');
    if (chatHeader) {
        chatHeader.classList.remove('server-header');
        chatHeader.style.cssText = 'display: flex !important; visibility: visible !important; opacity: 1 !important;';
        console.log('✅ Chat header shown');
    }

    // Update chat header name
    const chatHeaderName = document.getElementById('chat-header-name');
    if (chatHeaderName) {
        chatHeaderName.textContent = contactName;
    }

    // Update the chat header avatar
    const chatHeaderAvatar = document.getElementById('chat-header-avatar');
    if (chatHeaderAvatar) {
        // Use the unified avatar system to fill the avatar (exported as setAvatar)
        if (typeof window.setAvatar === 'function') {
            window.setAvatar(chatHeaderAvatar, contactName);
            console.log('✅ Chat header avatar updated for:', contactName);
        } else if (typeof window.createInitialAvatar === 'function') {
            window.createInitialAvatar(chatHeaderAvatar, contactName);
            console.log('✅ Chat header avatar created for:', contactName);
        } else {
            // Fallback: just show initials if avatar functions not available (use only first initial to match Contacts.html)
            chatHeaderAvatar.innerHTML = '';
            chatHeaderAvatar.textContent = contactName[0].toUpperCase();
            chatHeaderAvatar.style.cssText = `
                width: 40px !important;
                height: 40px !important;
                border-radius: 50% !important;
                background: #6B7280 !important;
                background-color: #6B7280 !important;
                background-image: none !important;
                color: white !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 600 !important;
                font-size: 16px !important;
                text-indent: 0 !important;
                overflow: visible !important;
                opacity: 1 !important;
                visibility: visible !important;
                text-align: center !important;
                line-height: 1 !important;
            `;
            console.log('✅ Chat header avatar set to initials for:', contactName);
        }
    }

    // Show input container
    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        inputContainer.style.display = 'block';
        inputContainer.style.visibility = 'visible';
    }

    // Fix message input
    const messageInput = document.getElementById('message-input');
    if (messageInput) {
        messageInput.disabled = false;
        messageInput.placeholder = `Type a message`;
    }

    // REMOVE any empty state messages/placeholders
    const emptyStates = document.querySelectorAll('#empty-conversation-state, #empty-chat-state, #no-messages-placeholder, .empty-state');
    emptyStates.forEach(el => {
        if (el) {
            el.style.display = 'none';
            el.remove();
        }
    });

    // Update sidebar selection
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.classList.remove('active');
        item.style.background = '';
    });

    const selectedItem = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (selectedItem) {
        selectedItem.classList.add('active');
        selectedItem.style.background = 'rgba(255, 255, 255, 0.15)';
    }

    // Load messages (prevent duplicates)
    try {
        if (originalSelectContact) {
            await originalSelectContact.call(this, contactName);
        } else {
            // Fallback: Load messages manually
            await loadContactMessages(contactName);
        }

        // CRITICAL: Ensure scroll to bottom after loading (extra safety)
        const messagesContainer = document.getElementById('messages-container');
        if (messagesContainer) {
            setTimeout(() => {
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
                console.log('📍 Contact switched - final autoscroll');
            }, 200);
        }
    } catch (error) {
        console.error('❌ Error loading contact:', error);
    }

    window.messagesLoading = false;
    window.conversationSwitching = false;
    window.currentLoadingConversation = null;

    // Re-enable all conversation items
    const allItems = document.querySelectorAll('.conversation-item');
    allItems.forEach(item => {
        item.style.pointerEvents = '';
        item.style.opacity = '1';
    });

    console.log('🔓 Unlocked message loading');
    console.log('✅ ========================================');
    console.log('✅ CONTACT SWITCH COMPLETE:', contactName);
    console.log('✅ ========================================');

    // Process queue if any
    if (window.switchQueue.length > 0) {
        const nextContact = window.switchQueue.shift();
        console.log('📋 Processing queued switch to:', nextContact);
        setTimeout(() => window.selectContact(nextContact), 100);
    }
};

// Helper to load contact messages without duplicates
async function loadContactMessages(contactName) {
    if (!window.currentUser || !contactName) return;

    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) return;

    try {
        // Get contact profile
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (!contactProfile) return;

        // Get messages
        const { data: messages } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${window.currentUser.id},receiver_id.eq.${contactProfile.id}),and(sender_id.eq.${contactProfile.id},receiver_id.eq.${window.currentUser.id})`)
            .order('created_at', { ascending: true });

        if (messages && messages.length > 0) {
            messages.forEach(msg => {
                // Prevent duplicates
                if (!window.loadedMessageIds.has(msg.id)) {
                    window.loadedMessageIds.add(msg.id);

                    // Check if message already in DOM
                    if (!document.querySelector(`[data-message-id="${msg.id}"]`)) {
                        // Add message using the app's addMessageToChat function if available
                        if (window.addMessageToChat) {
                            const isSent = msg.sender_id === window.currentUser.id;
                            window.addMessageToChat({
                                text: msg.content,
                                type: isSent ? 'sent' : 'received',
                                username: isSent ? 'You' : contactName,
                                timestamp: new Date(msg.created_at).toLocaleTimeString('en-US', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true
                                }),
                                messageId: msg.id,
                                createdAt: msg.created_at,
                                is_read: msg.is_read,
                                attachments: msg.attachments || []
                            });
                        }
                    }
                }
            });

            // Scroll to bottom - MULTIPLE ATTEMPTS for reliability (like Telegram)
            const messagesContainer = document.getElementById('messages-container');
            if (messagesContainer) {
                // Immediate scroll (attempt 1)
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
                console.log('📍 Contact autoscroll attempt 1');

                // Retry after 50ms (attempt 2)
                setTimeout(() => {
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                    console.log('📍 Contact autoscroll attempt 2');
                }, 50);

                // Final retry after 150ms (attempt 3)
                setTimeout(() => {
                    messagesContainer.scrollTop = messagesContainer.scrollHeight;
                    console.log('📍 Contact autoscroll attempt 3 - FINAL');
                }, 150);
            }
        }
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

// Fix channel switching to not affect contacts
document.addEventListener('click', function(e) {
    const serverItem = e.target.closest('.server-item');
    if (serverItem) {
        // Switching to channel - clear contact state
        window.currentViewType = 'channel';
        window.currentActiveContact = null;
        window.loadedMessageIds.clear();

        // Ensure contact UI is hidden
        const contactElements = document.querySelectorAll('.contact-header-icon');
        contactElements.forEach(el => el.style.display = 'none');
    }
});

// Fix sidebar glitch by ensuring smooth transitions
const sidebarStyle = document.createElement('style');
sidebarStyle.textContent = `
    .conversation-item {
        transition: background 0.2s ease, opacity 0.2s ease !important;
    }

    .conversation-item.active {
        background: rgba(255, 255, 255, 0.15) !important;
    }

    #contacts-list {
        transition: none !important;
    }

    .user-avatar {
        transition: none !important;
    }
`;
document.head.appendChild(sidebarStyle);

// Ensure avatars are preserved when switching views
window.preserveAvatars = function() {
    document.querySelectorAll('.user-avatar').forEach(avatar => {
        if (avatar.dataset.preserved !== 'true') {
            avatar.dataset.preserved = 'true';
            const currentStyle = avatar.style.cssText;
            const currentContent = avatar.innerHTML;
            avatar.dataset.originalStyle = currentStyle;
            avatar.dataset.originalContent = currentContent;
        }
    });
};

// Call preserve on any view switch and add loading state management
const originalLoadServerChannels = window.loadServerChannels;
if (originalLoadServerChannels) {
    window.loadServerChannels = async function(...args) {
        // If already switching, queue this request
        if (window.conversationSwitching) {
            console.log('⏳ Currently switching, cannot load server/channel');
            return;
        }

        window.conversationSwitching = true;
        window.messagesLoading = true;

        // Disable all conversation items during switch
        const allItems = document.querySelectorAll('.conversation-item, .server-item, .channel-item');
        allItems.forEach(item => {
            item.style.pointerEvents = 'none';
            item.style.opacity = '0.7';
        });

        preserveAvatars();

        try {
            const result = await originalLoadServerChannels.apply(this, args);

            // Add small delay to ensure everything loads
            await new Promise(resolve => setTimeout(resolve, 200));

            return result;
        } finally {
            // Re-enable everything
            window.conversationSwitching = false;
            window.messagesLoading = false;

            const allItems = document.querySelectorAll('.conversation-item, .server-item, .channel-item');
            allItems.forEach(item => {
                item.style.pointerEvents = '';
                item.style.opacity = '1';
            });

            console.log('✅ Server/Channel load complete');
        }
    };
}

console.log('View switching fix installed!');