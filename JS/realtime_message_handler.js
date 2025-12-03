// ==========================================
// REAL-TIME MESSAGING SYSTEM - COMPLETE INSTANT VERSION
// ==========================================

async function setupRealtimeSubscription() {
    if (!currentUser) {
        
        return;
    }
    
    
    
    // Clean up existing subscriptions first
    await cleanupRealtimeSubscriptions();
    
    // Create channel with instant processing
    const channelName = `messages-instant-${Date.now()}`;
    
    console.log('Setting up realtime subscription for messages');

    const channel = supabase
        .channel(channelName)
        .on('postgres_changes', 
            { 
                event: 'INSERT',
                schema: 'public', 
                table: 'messages'
            },
            async (payload) => {
                
                const message = payload.new;
                
                if (message.receiver_id === currentUser.id) {
                    
                    await handleIncomingMessageInstant(message);
                }
                
                // ALWAYS update sender's contact list too
                if (message.sender_id === currentUser.id) {
                    
                    
                    // Get receiver info to update YOUR contact list
                    const { data: receiver } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', message.receiver_id)
                        .single();

                    if (receiver) {
                        // Update YOUR contact list immediately with GREY timestamp
                        updateContactLastMessageInstant(
                            receiver.username,
                            message.content,
                            message.created_at,
                            message.attachments?.length > 0,
                            true,  // sent by me
                            false, // not read yet
                            message.id
                        );

                        // Move to top
                        moveContactToTopInstant(receiver.username);
                        
                        // Start monitoring for read status
                        startLiveReadStatusMonitoring(message.id, receiver.username);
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
                
// Handle read status changes INSTANTLY
if (message.is_read && !oldMessage.is_read) {
    
    
    // FORCE IMMEDIATE UPDATE IN CHAT AND CONTACT LIST
    const doubleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
    
    // Method 1: Update by message element data-message-id
    const chatMessages = document.querySelectorAll(`.message[data-message-id="${message.id}"]`);
    chatMessages.forEach(msgElement => {
        const allImages = msgElement.querySelectorAll('img');
        allImages.forEach(img => {
            if (img.src && img.src.includes('done') && !img.src.includes('done_all')) {
                img.src = doubleCheckUrl;
                img.dataset.status = 'read';
                img.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
            }
        });
    });

    // Method 2: Direct search for checkmarks with this message ID
    const directCheckmarks = document.querySelectorAll(`img[data-message-id="${message.id}"]`);
    directCheckmarks.forEach(img => {
        if (img.src && img.src.includes('done') && !img.src.includes('done_all')) {
            img.src = doubleCheckUrl;
            img.dataset.status = 'read';
            img.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
        }
    });

    // Method 3: Search all sent messages for matching checkmarks
    document.querySelectorAll('.message.sent').forEach(msgElement => {
        if (msgElement.dataset.messageId === message.id) {
            const imgs = msgElement.querySelectorAll('img');
            imgs.forEach(img => {
                if (img.src && img.src.includes('done') && !img.src.includes('done_all')) {
                    img.src = doubleCheckUrl;
                    img.dataset.status = 'read';
                    img.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
                }
            });
        }
    });

chatMessages.forEach(msgElement => {
    // Look for ALL img elements that could be checkmarks
    const allImages = msgElement.querySelectorAll('img');
    allImages.forEach(img => {
        if (img.src && img.src.includes('done') && !img.src.includes('done_all')) {
            img.src = doubleCheckUrl;
            img.dataset.status = 'read';
            img.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';

            console.log('Updated checkmark to read status');
        }
    });
});

// Also update by searching the entire messages area
const messagesArea = document.getElementById('messages-area');
if (messagesArea) {
    const allCheckmarks = messagesArea.querySelectorAll(`img[data-message-id="${message.id}"]`);
    allCheckmarks.forEach(chk => {
        if (chk.src.includes('done') && !chk.src.includes('done_all')) {
            chk.src = doubleCheckUrl;
            chk.dataset.status = 'read';
            chk.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';

            console.log('Updated checkmark in messages area');
        }
    });
}

                    // Update in contact list
                    document.querySelectorAll(`.contact-checkmark[data-message-id="${message.id}"]`).forEach(chk => {
                        chk.src = doubleCheckUrl;
                        chk.dataset.isRead = 'true';
                        chk.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
                    });

                    // Update via all systems
                    if (typeof updateCheckmarks === 'function') {
                        updateCheckmarks(message.id, true);
                    }
                    if (typeof syncCheckmarksEverywhere === 'function') {
                        syncCheckmarksEverywhere(message.id, true);
                    }

                    await handleInstantReadStatusUpdate(message);
                }
            })
        .subscribe(async (status) => {
            
            if (status === 'SUBSCRIBED') {
                
                window.realtimeConnected = true;
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                
                window.realtimeConnected = false;
                setTimeout(async () => {
                    await cleanupRealtimeSubscriptions();
                    await setupRealtimeSubscription();
                }, 2000);
            }
        });

    window.realtimeChannel = channel;

    console.log('Realtime subscription setup complete');
}

/**
 * Handle incoming real-time message with INSTANT updates
 */
async function handleIncomingMessageInstant(message) {
    try {
        
        
        // Prevent duplicate processing
        if (window.processedMessageIds?.has(message.id)) {
            
            return;
        }
        window.processedMessageIds?.add(message.id);
        
     // Get sender info and handle username changes
const { data: sender } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', message.sender_id)
    .single();

if (sender) {
    // Update contact username if it has changed
    const existingContact = document.querySelector(`.conversation-item[data-id="${sender.id}"]`);
    if (existingContact && existingContact.dataset.name !== sender.username) {
        existingContact.dataset.name = sender.username;
        const nameElement = existingContact.querySelector('.contact-name');
        if (nameElement) nameElement.textContent = sender.username;
    }
}

if (!sender) {
            
            return;
        }
        
        const senderName = sender.username;
        
        
        // Cache sender profile
        if (!window.userProfiles) window.userProfiles = {};
        window.userProfiles[senderName] = {
            name: senderName,
            displayName: senderName,
            profilePicture: sender.profile_picture
        };
        
        // Check if this contact was previously closed
        const wasClosedDM = window.closedDMsList && window.closedDMsList.has(senderName);

        // INSTANT contact list update - NO BLUE indicators for previously closed DMs
        updateContactLastMessageInstant(
            senderName,
            message.content,
            message.created_at,
            message.attachments?.length > 0,
            false, // received message
            false, // not read yet
            message.id,
            wasClosedDM // pass closed DM status
        );

        // ALWAYS ensure contact exists in sidebar, even for closed DMs
        await forceEnsureContactInSidebar(senderName);
        
        // Move to top INSTANTLY
        moveContactToTopInstant(senderName);
        
        // Check if user is viewing this conversation
        const isViewingThisChat = currentActiveContact === senderName;
        
        if (isViewingThisChat) {
            // INSTANT: Add message to active chat
            

            addMessageToChat({
                text: message.content,
                type: 'received',
                username: senderName,
                senderId: message.sender_id,
                timestamp: new Date(message.created_at).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true
                }),
                messageId: message.id,
                createdAt: message.created_at,
                isRealTime: true,
                attachments: message.attachments || [],
                is_read: false
            });

            // Only auto-scroll if user is near bottom (standard messaging app behavior)
            setTimeout(() => {
                const messagesContainer = document.getElementById('messages-container');
                const messagesArea = document.getElementById('messages-area');
                const container = messagesArea || messagesContainer;

                if (container && !window.isRestoringScrollPosition) {
                    // Check if user is near bottom (within 150px)
                    const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;

                    if (isNearBottom) {
                        // User is at bottom, AGGRESSIVE auto-scroll to show new message
                        // Immediate scroll
                        container.scrollTop = container.scrollHeight + 1000;

                        // Scroll after 1 frame
                        requestAnimationFrame(() => {
                            container.scrollTop = container.scrollHeight + 1000;
                        });

                        // Scroll after 2 frames
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                container.scrollTop = container.scrollHeight + 1000;
                            });
                        });
                    } else {
                        // User has scrolled up, don't interrupt their reading

                    }
                }
            }, 50);

            // Mark as read since user is viewing
            setTimeout(() => markMessagesAsRead(senderName), 1000);
            
        } else {
            // User NOT viewing - show notification (even for previously closed DMs)
            
            
            // ALWAYS show badge for new messages, regardless of previous close status
            if (typeof NotificationSystem !== 'undefined') {
                await NotificationSystem.showBadge(senderName, 1);
            }
            
            // Show browser notification if permitted
            if (Notification.permission === 'granted') {
                new Notification(`New message from ${senderName}`, {
                    body: message.content.substring(0, 100),
                    icon: sender.profile_picture || '/default-avatar.png'
                });
            }
        }

        console.log('Handled incoming message:', message.id);

    } catch (error) {
        console.log('Error handling incoming message:', error);
    }
}

/**
 * Force ensure contact exists in sidebar - even for previously closed DMs
 */
async function forceEnsureContactInSidebar(contactName) {
    
    
    // Check if contact already exists
    let contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    
    if (contactElement) {
        
        return contactElement;
    }
    
    
    
    // Remove from closed DMs list if present
    if (window.closedDMsList) {
        window.closedDMsList.delete(contactName);
    }
    
    // Remove from localStorage closed DMs
    let closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
    closedDMs = closedDMs.filter(dm => dm !== contactName);
    localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
    
    // Reactivate in database
    if (currentUser && supabase) {
        try {
            const { data: contactProfile } = await supabase
                .from('profiles')
                .select('*')
                .eq('username', contactName)
                .single();

            if (contactProfile) {
                await supabase
                    .from('user_contacts')
                    .upsert({
                        user_id: currentUser.id,
                        contact_username: contactName,
                        contact_id: contactProfile.id,
                        is_active: true,
                        last_interaction: new Date().toISOString()
                    }, {
                        onConflict: 'user_id,contact_username'
                    });
            }
        } catch (error) {
            console.log('Error upserting contact:', error);
        }
    }
    
    // Get contact's profile data for avatar
    let profilePicture = null;
    try {
        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (profile && profile.profile_picture) {
            profilePicture = profile.profile_picture;
            
            // Cache profile
            if (!window.userProfiles) window.userProfiles = {};
            window.userProfiles[contactName] = {
                name: contactName,
                displayName: contactName,
                profilePicture: profilePicture
            };
        }
    } catch (error) {
        
    }
    
    // Create contact element
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) return null;
    
    // Hide empty state
    const emptyState = document.getElementById('empty-contacts-state');
    if (emptyState) emptyState.style.display = 'none';
    contactsList.style.display = 'block';
    
    contactElement = document.createElement('div');
    contactElement.className = 'conversation-item';
    contactElement.setAttribute('data-name', contactName);
    contactElement.style.position = 'relative';
    
    const initials = contactName ? contactName[0].toUpperCase() : 'U';
    
    let avatarHtml;
    if (profilePicture && !profilePicture.includes('github')) {
        avatarHtml = `
            <div class="user-avatar" style="
                background-image: url('${profilePicture}'); 
                background-size: cover; 
                background-position: center; 
                background-repeat: no-repeat;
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
    
    contactElement.innerHTML = avatarHtml + `
        <div class="contact-info" style="
            flex: 1; 
            margin-left: 12px; 
            display: flex; 
            flex-direction: column; 
            justify-content: center;
            min-width: 0;
        ">
            <div class="contact-header" style="
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 4px;
            ">
                <div class="contact-name" style="
                    font-weight: 600;
                    font-size: 15px;
                    color: #ffffff;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    max-width: 180px;
                ">${contactName}</div>
                <div class="contact-time" style="
                    font-size: 11px;
                    color: #888;
                    opacity: 0.7;
                ">now</div>
            </div>
            <div class="contact-last-message" style="
                font-size: 13px; 
                color: var(--text-secondary); 
                opacity: 0.7;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                display: flex;
                align-items: center;
            ">New message</div>
        </div>
    `;
    
    // Add click handler
    contactElement.addEventListener('click', function(e) {
        if (typeof selectContact === 'function') {
            selectContact(contactName);
        }
    });

    // Add to TOP of contacts list with animation
    contactElement.style.opacity = '0';
    contactElement.style.transform = 'translateY(-20px)';
    contactsList.insertBefore(contactElement, contactsList.firstChild);
    
    // Animate in
    requestAnimationFrame(() => {
        contactElement.style.transition = 'all 0.3s ease';
        contactElement.style.opacity = '1';
        contactElement.style.transform = 'translateY(0)';
    });

    console.log('Force ensured contact in sidebar:', contactName);

    return contactElement;
}

function updateContactLastMessageInstant(contactName, messageContent, timestamp, hasAttachments, isSentByMe, isRead, messageId, wasClosedDM = false) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) {

        return;
    }

    // Store timestamp for sorting
    contactElement.dataset.lastMessageTime = timestamp || new Date().toISOString();

    const lastMessageElement = contactElement.querySelector('.contact-last-message');
    const timeElement = contactElement.querySelector('.contact-time');

    if (!lastMessageElement) return;

    // Format time display - ALWAYS GREY
    let timeDisplay = '';
    if (timestamp && messageContent.trim() !== 'Click to start chatting') {
        const messageDate = new Date(timestamp);

        if (isToday(messageDate)) {
            timeDisplay = messageDate.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        } else if (isYesterday(messageDate)) {
            timeDisplay = 'Yesterday';
        } else {
            timeDisplay = messageDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
            });
        }
    }

    if (timeElement) {
        timeElement.textContent = timeDisplay;
        // ALWAYS GREY - NO BLUE
        timeElement.style.color = '#888';
        timeElement.style.fontWeight = '400';
        timeElement.style.opacity = '1';
    }

    // Format message content
    let displayContent = '';
    if (hasAttachments) {
        displayContent = '📎 Media';
    } else if (messageContent && messageContent.trim() !== 'Click to start chatting') {
        displayContent = messageContent.length > 30 ?
            messageContent.substring(0, 30) + '...' :
            messageContent;

        // Escape HTML
        displayContent = displayContent
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    } else {
        displayContent = '<span style="color: #888; font-style: italic;">Click to start chatting</span>';
    }

    // Update message text
    lastMessageElement.innerHTML = `<span style="font-weight: normal;">${displayContent}</span>`;

    // Add or update status icon in contact-header (below timestamp)
    const contactHeader = contactElement.querySelector('.contact-header');
    if (!wasClosedDM && isSentByMe && messageContent.trim() !== 'Click to start chatting' && contactHeader) {
        const checkmarkUrl = isRead
            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

        // Check if icon already exists in time container
        const timeEl = contactHeader.querySelector('.contact-time');
        const timeContainer = timeEl ? timeEl.parentElement : null;
        let existingIcon = timeContainer ? timeContainer.querySelector('.contact-checkmark') : null;

        if (existingIcon) {
            // Update existing icon instead of removing and recreating
            existingIcon.src = checkmarkUrl;
            existingIcon.dataset.messageId = messageId || '';
            existingIcon.dataset.contact = contactName;
            existingIcon.dataset.isRead = isRead ? 'true' : 'false';
        } else {
            // Remove any icon from wrong location first
            const contactInfo = contactElement.querySelector('.contact-info');
            const iconInInfo = contactInfo ? contactInfo.querySelector('.contact-checkmark') : null;
            if (iconInInfo) {
                iconInInfo.remove();
            }

            // Create new icon only if it doesn't exist
            const img = document.createElement('img');
            img.src = checkmarkUrl;
            img.className = 'contact-checkmark'; // Use only contact-checkmark class
            img.dataset.messageId = messageId || '';
            img.dataset.contact = contactName;
            // NO inline styles - let CSS handle it

            // Find the time container to add checkmark below timestamp
            const timeEl = contactHeader.querySelector('.contact-time');
            if (timeEl && timeEl.parentElement) {
                timeEl.parentElement.appendChild(img);
            } else {
                contactHeader.appendChild(img);
            }
        }
    } else {
        // Remove checkmark if not sent by me
        const contactHeader = contactElement.querySelector('.contact-header');
        if (contactHeader) {
            const timeEl = contactHeader.querySelector('.contact-time');
            const timeContainer = timeEl ? timeEl.parentElement : null;
            if (timeContainer) {
                const existingCheckmark = timeContainer.querySelector('.contact-checkmark');
                if (existingCheckmark) {
                    existingCheckmark.remove();
                }
            }
        }
    }

    // Move to top for new messages (but without blue highlighting)
    if (messageContent.trim() !== 'Click to start chatting') {
        moveContactToTopInstant(contactName);
    }
}

/**
 * Instant contact movement to top
 */
function moveContactToTopInstant(contactName) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;
    
    const contactsList = document.getElementById('contacts-list');
    if (contactsList && contactElement.parentNode === contactsList) {
        // INSTANT movement with visual feedback
        contactElement.style.transition = 'none';
        contactsList.removeChild(contactElement);
        contactsList.insertBefore(contactElement, contactsList.firstChild);
        
        // Brief highlight to show movement
        contactElement.style.backgroundColor = 'rgba(51, 144, 236, 0.15)';
        setTimeout(() => contactElement.style.backgroundColor = '', 800);
    }
}

/**
 * Continuous monitoring for read status changes
 */
function startLiveReadStatusMonitoring(messageId, contactName) {
    // Check immediately
    checkReadStatus(messageId, contactName);

    let checkCount = 0;
    const maxChecks = 60; // Optimized from 240

    const monitor = setInterval(async () => {
        checkCount++;

        try {
            const { data: message } = await supabase
                .from('messages')
                .select('*')
                .eq('id', messageId)
                .single();

            if (message && message.is_read) {
                

                // Update CHAT MESSAGE checkmark LIVE
                if (window.updateChatCheckmark) {
                    window.updateChatCheckmark(messageId, true);
                }

                // Update contact list checkmark INSTANTLY
                const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
                if (contactElement) {
                    const checkmark = contactElement.querySelector(`[data-message-id="${messageId}"]`);
                    if (checkmark) {
                        checkmark.src = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';

                        // Persist the state
                        if (typeof persistCheckmarkState === 'function') {
                            persistCheckmarkState(messageId, true);
                        }
                    }
                }

                // Also update checkmarks in chat
                if (typeof updateCheckmarks === 'function') {
                    updateCheckmarks(messageId, true);
                }

                clearInterval(monitor);
                return;
            }

            if (checkCount >= maxChecks) {
                clearInterval(monitor);
            }
        } catch (error) {
            // Silent fail
        }
    }, 2000); // Optimized from 500ms to 2000ms
}

/**
 * Check read status immediately
 */
async function checkReadStatus(messageId, contactName) {
    try {
        const { data: message } = await supabase
            .from('messages')
            .select('*')
            .eq('id', messageId)
            .single();

        if (message) {
            const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
            if (contactElement) {
                const checkmark = contactElement.querySelector(`[data-message-id="${messageId}"]`);
                if (checkmark) {
                    const checkmarkUrl = message.is_read
                        ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                        : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
                    checkmark.src = checkmarkUrl;
                    
                    // Persist the state
                    if (typeof persistCheckmarkState === 'function') {
                        persistCheckmarkState(messageId, message.is_read);
                    }
                }
            }
        }
    } catch (error) {
        // Silent fail
    }
}

async function handleInstantReadStatusUpdate(message) {
    
    console.log('Handling instant read status update for message:', message.id);

    // Get sender info to find the correct contact
    const { data: senderProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', message.sender_id)
        .single();

    if (senderProfile) {
        // Find the contact element
        const contactElement = document.querySelector(`.conversation-item[data-name="${senderProfile.username}"]`);
        if (contactElement) {
            // Update ANY checkmark in this contact's last message
            const lastMessageElement = contactElement.querySelector('.contact-last-message');
            if (lastMessageElement) {
                const checkmark = lastMessageElement.querySelector('.contact-checkmark');
                if (checkmark) {
                    const doubleCheckUrl = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
                    checkmark.src = doubleCheckUrl;
                    checkmark.dataset.isRead = 'true';
                    checkmark.dataset.messageId = message.id;
                    checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';

                    console.log('Updated checkmark in contact list');
                }
            }
        }
    }

    // Also update by exact message ID
    const chatMessages = document.querySelectorAll(`.message[data-message-id="${message.id}"]`);
    chatMessages.forEach(msgElement => {
        // Find ALL possible checkmark locations
        const checkmarks = msgElement.querySelectorAll('.checkmark-icon, .message-status-icon img, img[data-message-id]');
        checkmarks.forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                checkmark.src = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
                checkmark.dataset.status = 'read';
                checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
            }
        });

        // Also check inside message-text divs
        const messageText = msgElement.querySelector('.message-text');
        if (messageText) {
            const inlineCheckmark = messageText.querySelector('img[data-message-id]');
            if (inlineCheckmark) {
                inlineCheckmark.src = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
                inlineCheckmark.dataset.status = 'read';
            }
        }
    });

    // Update checkmarks in CONTACT LIST
    const contactCheckmarks = document.querySelectorAll(`.contact-checkmark[data-message-id="${message.id}"]`);
    contactCheckmarks.forEach(checkmark => {
        checkmark.src = 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg';
        checkmark.dataset.isRead = 'true';
    });

    // Persist the state
    if (typeof persistCheckmarkState === 'function') {
        persistCheckmarkState(message.id, true);
    }
    
    // Also update via main checkmark system
    if (typeof updateCheckmarks === 'function') {
        updateCheckmarks(message.id, true);
    }
    
    // Force sync everywhere
    if (typeof syncCheckmarksEverywhere === 'function') {
        syncCheckmarksEverywhere(message.id, true);
    }
}

/**
 * Ensure contact exists in sidebar for incoming messages
 */
async function ensureContactInSidebar(contactName) {
    
    
    // Check if contact already exists
    let contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    
    if (contactElement) {
        
        return contactElement;
    }
    
    
    
    // Get contact's profile data
    let profilePicture = null;
    try {
        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (profile && profile.profile_picture) {
            profilePicture = profile.profile_picture;
            
            // Cache profile
            if (!window.userProfiles) window.userProfiles = {};
            window.userProfiles[contactName] = {
                name: contactName,
                displayName: contactName,
                profilePicture: profilePicture
            };
            
            // Save to user_contacts table
            await supabase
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
    } catch (error) {
        console.log('Error saving contact:', error);
    }
    
    // Create contact element
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) return null;
    
    // Hide empty state
    const emptyState = document.getElementById('empty-contacts-state');
    if (emptyState) emptyState.style.display = 'none';
    contactsList.style.display = 'block';
    
    contactElement = document.createElement('div');
    contactElement.className = 'conversation-item';
    contactElement.setAttribute('data-name', contactName);
    contactElement.style.position = 'relative';
    
    const initials = contactName ? contactName[0].toUpperCase() : 'U';
    
    let avatarHtml;
    if (profilePicture && !profilePicture.includes('github')) {
        avatarHtml = `
            <div class="user-avatar" style="
                background-image: url('${profilePicture}'); 
                background-size: cover; 
                background-position: center; 
                background-repeat: no-repeat;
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
    
    // Get the actual message content for display
    let displayContent = message.content || 'New message';
    if (displayContent.length > 30) {
        displayContent = displayContent.substring(0, 30) + '...';
    }

    // Format time properly
    const messageDate = new Date(message.created_at);
    let timeDisplay = 'now';
    if (isToday(messageDate)) {
        timeDisplay = messageDate.toLocaleTimeString('en-US', { 
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    } else if (isYesterday(messageDate)) {
        timeDisplay = 'Yesterday';
    } else {
        timeDisplay = messageDate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    }

    contactElement.innerHTML = avatarHtml + `
        <div class="contact-info" style="
            flex: 1; 
            margin-left: 12px; 
            display: flex; 
            flex-direction: column; 
            justify-content: center;
            min-width: 0;
        ">
            <div class="contact-header" style="
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 4px;
            ">
                <div class="contact-name" style="
                    font-weight: 600;
                    font-size: 15px;
                    color: #ffffff;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    max-width: 180px;
                ">${contactName}</div>
                <div class="contact-time" style="
                    font-size: 11px;
                    color: #888;
                    opacity: 0.7;
                ">${timeDisplay}</div>
            </div>
            <div class="contact-last-message" style="
                font-size: 13px; 
                color: var(--text-secondary); 
                opacity: 0.7;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                display: flex;
                align-items: center;
            ">${displayContent}</div>
        </div>
    `;
    
    // Add click handler
    contactElement.addEventListener('click', function(e) {
        if (typeof selectContact === 'function') {
            selectContact(contactName);
        }
    });

    // Add to TOP of contacts list with animation
    contactElement.style.opacity = '0';
    contactElement.style.transform = 'translateX(-100%)';
    contactsList.insertBefore(contactElement, contactsList.firstChild);
    
    // Animate in
    requestAnimationFrame(() => {
        contactElement.style.transition = 'all 0.3s ease';
        contactElement.style.opacity = '1';
        contactElement.style.transform = 'translateX(0)';
    });

    console.log('Contact added to sidebar:', contactName);

    return contactElement;
}

/**
 * Clean up real-time subscriptions
 */
async function cleanupRealtimeSubscriptions() {
    
    console.log('Cleaning up realtime subscriptions');

    // Remove all existing channels
    const channels = supabase.getChannels();
    for (const channel of channels) {
        await supabase.removeChannel(channel);
        console.log('Removed channel:', channel.topic);
    }
    
    // Clear global references
    window.realtimeChannel = null;
    window.statusChannel = null;

    console.log('Realtime subscriptions cleaned up');
}

/**
 * Monitor connection and reconnect if needed
 */
function setupConnectionMonitoring() {
    setInterval(() => {
        if (currentUser && window.realtimeChannel && window.realtimeChannel.state !== 'joined') {
            console.log('Realtime connection lost, reconnecting');
            setupRealtimeSubscription();
        }
    }, 15000); // Check every 15 seconds
}

/**
 * Utility functions
 */
function isToday(date) {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}

function isYesterday(date) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return date.getDate() === yesterday.getDate() &&
           date.getMonth() === yesterday.getMonth() &&
           date.getFullYear() === yesterday.getFullYear();
}

// Export main functions
window.setupRealtimeSubscription = setupRealtimeSubscription;
window.updateContactLastMessageInstant = updateContactLastMessageInstant;
window.moveContactToTopInstant = moveContactToTopInstant;
window.handleIncomingMessageInstant = handleIncomingMessageInstant;
window.checkReadStatus = checkReadStatus;
window.forceEnsureContactInSidebar = forceEnsureContactInSidebar;

// Initialize connection monitoring
if (typeof currentUser !== 'undefined' && currentUser) {
    setupConnectionMonitoring();
}

