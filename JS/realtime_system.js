// ==========================================
// REAL-TIME SYSTEM - COMPLETE FIXED VERSION
// ==========================================

/**
 * Setup real-time subscription for messages
 */
async function setupRealtimeSubscription() {
    if (!currentUser) {
        console.log('No current user, cannot setup realtime');
        return;
    }

    // CRITICAL: Prevent duplicate subscriptions
    if (window.isSettingUpRealtime) {
        console.log('Already setting up realtime');
        return;
    }

    window.isSettingUpRealtime = true;

    // Clean up existing subscriptions properly
    if (window.realtimeChannel) {
        console.log('Removing existing channel');
        await supabase.removeChannel(window.realtimeChannel);
        window.realtimeChannel = null;
    }

    const channel = supabase
        .channel('messages-channel')
        .on('postgres_changes',
            {
                event: 'INSERT',
                schema: 'public',
                table: 'messages'
            },
            async (payload) => {
                console.log('New message received:', payload.new.id);
                const message = payload.new;

                // Handle incoming messages
                if (message.receiver_id === currentUser.id) {
                    await handleIncomingMessage(message);

                    // AUTO-CREATE CONTACT for sender
                    const { data: senderProfile } = await supabase
                        .from('profiles')
                        .select('username')
                        .eq('id', message.sender_id)
                        .single();

                    if (senderProfile && window.autoCreateContact) {
                        window.autoCreateContact(senderProfile.username, message.sender_id);
                    }
                }

                // Handle sent messages (update checkmarks)
                if (message.sender_id === currentUser.id) {
                    await handleSentMessage(message);

                    // AUTO-CREATE CONTACT for receiver
                    const { data: receiverProfile } = await supabase
                        .from('profiles')
                        .select('username')
                        .eq('id', message.receiver_id)
                        .single();

                    if (receiverProfile && window.autoCreateContact) {
                        window.autoCreateContact(receiverProfile.username, message.receiver_id);
                    }
                }
            })
        .on('postgres_changes',
            {
                event: 'UPDATE',
                schema: 'public',
                table: 'messages'
            },
            async (payload) => {
                const message = payload.new;
                const oldMessage = payload.old;

                // Handle read status changes
                if (message.is_read && !oldMessage.is_read) {
                    console.log('Message marked as read:', message.id);
                    updateCheckmarks(message.id, true);
                }

                // Handle edited messages
                if (message.is_edited && !oldMessage.is_edited) {
                    console.log('Message edited:', message.id);
                    await handleEditedMessage(message);
                }
            })
        .subscribe((status) => {
            console.log('Realtime subscription status:', status);
            if (status === 'SUBSCRIBED') {
                window.isSettingUpRealtime = false;
            }
        });

    window.realtimeChannel = channel;
    
    // Fallback: Release lock after 5 seconds even if subscription didn't complete
    setTimeout(() => {
        window.isSettingUpRealtime = false;
    }, 5000);
}

/**
 * Handle incoming real-time message
 */
async function handleIncomingMessage(message) {
    try {
        
        // Prevent duplicate processing
        if (window.processedMessageIds && window.processedMessageIds.has(message.id)) {
                        return;
        }
        window.processedMessageIds.add(message.id);
        
        // Get sender info
        const { data: sender } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', message.sender_id)
            .single();

        if (!sender) {
            console.log('Sender not found');
            return;
        }
        
        const senderName = sender.username;
                
        // Cache sender profile
        if (!window.userProfiles) window.userProfiles = {};
        window.userProfiles[senderName] = {
            name: senderName,
            profilePicture: sender.profile_picture
        };
        
        // Ensure contact exists in sidebar
        await ensureContactInSidebar(senderName, message);

        // Update contact's last message
        if (typeof updateContactLastMessage === 'function') {
            updateContactLastMessage(
                senderName,
                message.content,
                message.created_at,
                message.attachments?.length > 0,
                false, // received message
                false, // not read yet
                message.id
            );
        } else {
            console.log('updateContactLastMessage function not available');
        }

        // Move contact to top
        if (typeof moveContactToTop === 'function') {
            moveContactToTop(senderName);
        } else {
            console.log('moveContactToTop function not available');
        }
        
        // Check if user is viewing this conversation
        const isViewingThisChat = currentActiveContact === senderName;
        
        if (isViewingThisChat) {
            // Add message to active chat
            // DON'T add date separator here - addMessageToChat will handle it!
            // This prevents duplicate separators and ensures correct order (date BEFORE message)

            addMessageToChat({
                text: message.content,
                type: 'received',
                username: senderName,
                timestamp: new Date(message.created_at).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true
                }),
                messageId: message.id,
                createdAt: message.created_at,
                isRealTime: true,
                attachments: message.attachments || [],
                is_read: false,
                is_edited: message.is_edited || false
            });

            // Mark as read since user is viewing
            await markMessagesAsRead(senderName);

        } else {
            // User NOT viewing - show notification
            console.log('User not viewing chat, showing notification');

            // Show badge on contact
            if (typeof NotificationSystem !== 'undefined') {
                await NotificationSystem.showBadge(senderName, 1);
            } else {
                console.log('NotificationSystem not available');
            }

            // Show browser notification if permitted
            if (Notification.permission === 'granted') {
                new Notification(`New message from ${senderName}`, {
                    body: message.content.substring(0, 100),
                    icon: sender.profile_picture || '/default-avatar.png'
                });
            }
        }

    } catch (error) {
        console.log('Error handling incoming message:', error);
    }
}

/**
 * Handle sent message updates
 */
async function handleSentMessage(message) {
    try {
        // Get receiver info
        const { data: receiver } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', message.receiver_id)
            .single();

        if (!receiver) {
            console.log('Receiver not found');
            return;
        }
        
        const contactName = receiver.username;
        
        // Update contact's last message with checkmark
        updateContactLastMessage(
            contactName,
            message.content,
            message.created_at,
            message.attachments?.length > 0,
            true,  // sent by me
            false, // not read yet (single checkmark)
            message.id
        );

        // Start monitoring for read status
        monitorReadStatus(message.id, contactName);

    } catch (error) {
        console.log('Error handling sent message:', error);
    }
}

/**
 * Monitor read status for sent messages
 */
async function monitorReadStatus(messageId, contactName) {
    let checkCount = 0;
    const maxChecks = 60; // Check for 1 minute
    
    const interval = setInterval(async () => {
        checkCount++;
        
        try {
            const { data: message } = await supabase
                .from('messages')
                .select('*')
                .eq('id', messageId)
                .single();

            if (message && message.is_read) {
                updateCheckmarks(messageId, true);
                updateContactCheckmark(contactName, messageId, true);
                clearInterval(interval);
                return;
            }
            
            if (checkCount >= maxChecks) {
                clearInterval(interval);
            }
        } catch (error) {
            // Silent fail
        }
    }, 1000);
}

/**
 * Update checkmarks for a message
 */
function updateCheckmarks(messageId, isRead) {
    // Update in chat
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
    if (messageElement && messageElement.classList.contains('sent')) {
        const checkmark = messageElement.querySelector('.checkmark-icon, .message-status-icon img');
        if (checkmark) {
            const checkmarkUrl = isRead 
                ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
            checkmark.src = checkmarkUrl;
            checkmark.dataset.status = isRead ? 'read' : 'sent';
        }
    }
    
    // Update all instances of this checkmark
    document.querySelectorAll(`[data-message-id="${messageId}"]`).forEach(element => {
        const checkmark = element.querySelector('.checkmark-icon, img');
        if (checkmark && checkmark.tagName === 'IMG') {
            const checkmarkUrl = isRead
                ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
            checkmark.src = checkmarkUrl;
        }
    });
}

/**
 * Update contact list checkmark
 */
function updateContactCheckmark(contactName, messageId, isRead) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;
    
    const checkmark = contactElement.querySelector(`[data-message-id="${messageId}"]`);
    if (checkmark && checkmark.tagName === 'IMG') {
        checkmark.src = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
        checkmark.dataset.isRead = 'true';
    }
}

/**
 * Handle edited message
 */
async function handleEditedMessage(message) {
    // Update message in chat if visible
    const messageElement = document.querySelector(`[data-message-id="${message.id}"]`);
    if (messageElement) {
        const textElement = messageElement.querySelector('.message-text');
        if (textElement) {
            // Add edited label if not present
            if (!textElement.querySelector('.edited-label')) {
                const editedLabel = document.createElement('div');
                editedLabel.className = 'edited-label';
                editedLabel.style.cssText = 'font-size: 10px; color: #72767d; font-style: italic;';
                editedLabel.textContent = '(edited)';
                textElement.insertBefore(editedLabel, textElement.firstChild);
            }
            
            // Update message content
            const contentSpan = textElement.querySelector('span:not(.edited-label)');
            if (contentSpan) {
                contentSpan.textContent = message.content;
            }
        }
    }
    
    // Update in contact list
    const otherUserId = message.sender_id === currentUser.id ? message.receiver_id : message.sender_id;
    const { data: otherUser } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', otherUserId)
        .single();

    if (otherUser) {
        updateContactLastMessage(
            otherUser.username,
            message.content,
            message.created_at,
            message.attachments?.length > 0,
            message.sender_id === currentUser.id,
            message.is_read,
            message.id
        );
    }
}

/**
 * Ensure contact exists in sidebar
 */
async function ensureContactInSidebar(contactName, message) {
    let contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    
    if (contactElement) {
        return contactElement;
    }
    
    // Create new contact
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) return null;
    
    // Get profile info
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', contactName)
        .single();

    if (profile) {
        // Save to user_contacts
        await supabase
            .from('user_contacts')
            .upsert({
                user_id: currentUser.id,
                contact_username: contactName,
                contact_id: profile.id,
                is_active: true,
                last_interaction: new Date().toISOString()
            }, {
                onConflict: 'user_id,contact_username'
            });
    }
    
    // Hide empty state
    const emptyState = document.getElementById('empty-contacts-state');
    if (emptyState) emptyState.style.display = 'none';
    contactsList.style.display = 'block';
    
    contactElement = document.createElement('div');
    contactElement.className = 'conversation-item';
    contactElement.setAttribute('data-name', contactName);
    
    const initials = contactName ? contactName[0].toUpperCase() : 'U';
    const profilePicture = profile?.profile_picture;
    
    let avatarHtml;
    if (profilePicture && !profilePicture.includes('github')) {
        avatarHtml = `
            <div class="user-avatar" style="
                background-image: url('${profilePicture}'); 
                background-size: cover; 
                background-position: center;
                width: 48px;
                height: 48px;
                border-radius: 50%;
                flex-shrink: 0;
            "></div>`;
    } else {
        avatarHtml = `
            <div class="user-avatar" style="
                background-color: #6B7280;
                width: 48px;
                height: 48px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-weight: 600;
                font-size: 18px;
                flex-shrink: 0;
            ">${initials}</div>`;
    }
    
    // Format message preview
    let displayContent = message.content || 'New message';
    if (displayContent.length > 30) {
        displayContent = displayContent.substring(0, 30) + '...';
    }
    
    contactElement.innerHTML = avatarHtml + `
        <div class="contact-info" style="flex: 1; margin-left: 12px;">
            <div class="contact-header" style="display: flex; justify-content: space-between; align-items: center;">
                <div class="contact-name" style="font-weight: 600; font-size: 15px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${contactName}</div>
                <div class="contact-time" style="font-size: 11px; color: #888;">now</div>
            </div>
            <div class="contact-last-message" style="font-size: 13px; color: #888;">${displayContent}</div>
        </div>
    `;
    
    contactElement.addEventListener('click', () => selectContact(contactName));
    
    contactsList.insertBefore(contactElement, contactsList.firstChild);
    
    return contactElement;
}

/**
 * Setup typing indicators - DISABLED
 */
async function setupTypingIndicators() {
    // Typing indicators disabled by user request
    return;
}

/**
 * Handle typing state changes - DISABLED
 */
function handleTypingState(state) {
    // Typing indicators disabled by user request
    return;
}

/**
 * Show typing indicator for a user - DISABLED
 */
function showTypingIndicator(username) {
    // Typing indicators disabled by user request
    return;
}

/**
 * Send typing indicator - DISABLED
 */
async function sendTypingIndicator() {
    // Typing indicators disabled by user request
    return;
}

/**
 * Setup message input typing detection - DISABLED
 */
function setupTypingDetection() {
    // Typing indicators disabled by user request
    return;
}

/**
 * Setup online status - DISABLED
 */
/*
async function setupOnlineStatus() {
    if (!currentUser) return;

    // SECURITY FIX: Prevent duplicate subscriptions
    if (window.statusChannel) {
                await supabase.removeChannel(window.statusChannel);
        window.statusChannel = null;
    }

    const statusChannel = supabase
        .channel('online-status')
        .on('presence', { event: 'sync' }, () => {
            const state = statusChannel.presenceState();
            updateOnlineStatuses(state);
        })
        .subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                await statusChannel.track({
                    user_id: currentUser.id,
                    username: userProfile?.name || 'Unknown',
                    online_at: new Date().toISOString()
                });
            }
        });

    window.statusChannel = statusChannel;
}
*/

/**
 * Update online status indicators - DISABLED
 */
/*
function updateOnlineStatuses(state) {
    // Reset all status indicators
    document.querySelectorAll('.online-indicator').forEach(el => {
        el.classList.remove('online');
    });

    // Update online users
    Object.values(state).flat().forEach(presence => {
        const contactElement = document.querySelector(`.conversation-item[data-name="${presence.username}"]`);
        if (contactElement) {
            let indicator = contactElement.querySelector('.online-indicator');
            if (!indicator) {
                indicator = document.createElement('div');
                indicator.className = 'online-indicator';
                contactElement.style.position = 'relative';
                contactElement.appendChild(indicator);
            }
            indicator.classList.add('online');
        }
    });
}
*/

/**
 * Cleanup function
 */
function cleanupRealtime() {
    if (window.realtimeChannel) {
        supabase.removeChannel(window.realtimeChannel);
    }
    if (window.typingChannel) {
        supabase.removeChannel(window.typingChannel);
    }
    if (window.statusChannel) {
        supabase.removeChannel(window.statusChannel);
    }
}

// Auto-setup on auth
if (typeof supabase !== 'undefined') {
    supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
            setTimeout(() => {
                setupRealtimeSubscription();
                // setupTypingIndicators(); // DISABLED - typing indicators removed
                // setupOnlineStatus(); // DISABLED - online status removed
                // setupTypingDetection(); // DISABLED - typing indicators removed
            }, 1000);
        } else if (event === 'SIGNED_OUT') {
            cleanupRealtime();
        }
    });
}

// Export functions
window.setupRealtimeSubscription = setupRealtimeSubscription;
window.sendTypingIndicator = sendTypingIndicator;
window.updateCheckmarks = updateCheckmarks;
window.cleanupRealtime = cleanupRealtime;

