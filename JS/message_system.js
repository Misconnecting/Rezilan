// ==========================================
// UNIFIED MESSAGE SYSTEM - CONTACTS & CHANNELS
// ==========================================

/**
 * Escape HTML to prevent XSS attacks
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

if (!window.pendingFiles) {
    window.pendingFiles = [];
}

// SECURITY FIX: Rate limiting (10 messages per minute)
if (!window.messageTimestamps) {
    window.messageTimestamps = [];
}

function checkRateLimit() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000; // 60 seconds

    // Remove timestamps older than 1 minute
    window.messageTimestamps = window.messageTimestamps.filter(timestamp => timestamp > oneMinuteAgo);

    // Check if user has sent 10 or more messages in the last minute
    if (window.messageTimestamps.length >= 10) {
        return false; // Rate limit exceeded
    }

    // Add current timestamp
    window.messageTimestamps.push(now);
    return true; // OK to send
}

async function sendMessage() {
    // CRITICAL FIX: Prevent duplicate sends
    if (window.isSendingMessage) {
        console.log('⚠️ Already sending a message, ignoring duplicate call');
        return;
    }
    window.isSendingMessage = true;

    const messageInput = window.elements?.messageInput || document.getElementById('message-input');
    if (!messageInput) {
        window.isSendingMessage = false;
        return;
    }

    const messageText = messageInput.value.trim();

    if (!messageText && (!pendingFiles || pendingFiles.length === 0)) {
        window.isSendingMessage = false;
        return;
    }


    // Check if user is logged in
    if (!window.currentUser && !currentUser) {
        alert('Error: You must be logged in to send messages');
        window.isSendingMessage = false;
        return;
    }

    // ============ HANDLE IMAGE UPLOADS ============
    let imageUrls = [];
    if (pendingFiles && pendingFiles.length > 0) {
        console.log('📤 Uploading', pendingFiles.length, 'file(s)...');

        try {
            for (const fileData of pendingFiles) {
                if (fileData.type === 'image') {
                    const file = fileData.file;
                    const fileExt = file.name.split('.').pop();
                    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

                    // Upload to Supabase storage
                    const { data: uploadData, error: uploadError } = await supabase.storage
                        .from('message-attachments')
                        .upload(fileName, file, {
                            cacheControl: '3600',
                            upsert: false
                        });

                    if (uploadError) {
                        console.error('Upload error:', uploadError);
                        alert(`Failed to upload ${file.name}: ${uploadError.message}`);
                        continue;
                    }

                    // Get public URL
                    const { data: urlData } = supabase.storage
                        .from('message-attachments')
                        .getPublicUrl(fileName);

                    imageUrls.push(urlData.publicUrl);
                    console.log('✅ Uploaded:', file.name);
                }
            }
        } catch (error) {
            console.error('Error uploading images:', error);
            alert('Failed to upload images. Please try again.');
            window.isSendingMessage = false;
            return;
        }
    }

    // RATE LIMITING REMOVED - Users can send unlimited messages
    // if (!checkRateLimit()) {
    //     alert('⏱️ Slow down! You can only send 10 messages per minute.');
    //         //     return;
    // }
    const user = window.currentUser || currentUser;
    
    // CRITICAL DEBUG: Log all channel detection variables
                                
    // Determine if we're in a channel or contact context
    const currentChannelId = window.currentChannelId || window.activeChannelId;
    const isInChannel = !!(currentChannelId || window.currentChannel);
    
            
    // ============ CHANNEL MESSAGE HANDLING ============
    if (isInChannel) {
        
        if (!currentChannelId) {
                                    if (window.currentChannel && window.currentChannel.id) {
                                window.currentChannelId = window.currentChannel.id;
                window.activeChannelId = window.currentChannel.id;
            } else {
                                alert('Error: Channel not properly loaded. Please refresh and try again.');
                return;
            }
        }
        
        // Clear input immediately for channels
        messageInput.value = '';
        messageInput.focus();
        
        const tempId = 'temp_' + Date.now();
        const now = new Date();
        const timestamp = now.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
        console.log('Sending channel message at:', timestamp);

        // Get the channel ID to use
        const channelIdForMessage = window.currentChannelId || window.activeChannelId;

        // Get current user
        const currentUserObj = window.currentUser || currentUser;
        const currentProfile = window.userProfile || userProfile;

        // DON'T add date separator here - displayChannelMessage will handle it!
        // This prevents duplicate separators and ensures correct order

        // Add to UI immediately - use displayChannelMessage for channels
        if (typeof window.displayChannelMessage === 'function') {
            console.log('Displaying channel message using window.displayChannelMessage');
            window.displayChannelMessage({
                id: tempId,
                content: messageText,
                sender_id: currentUserObj?.id,
                channel_id: channelIdForMessage,
                created_at: now.toISOString(),
                attachments: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
                profiles: {
                    id: currentUserObj?.id,
                    username: currentProfile?.name || currentUserObj?.email?.split('@')[0] || 'You',
                    profile_picture: currentProfile?.profilePicture || null
                },
                is_system_message: false
            });
        } else if (typeof displayChannelMessage === 'function') {
            console.log('Displaying channel message using displayChannelMessage');
            displayChannelMessage({
                id: tempId,
                content: messageText,
                sender_id: currentUserObj?.id,
                channel_id: channelIdForMessage,
                created_at: now.toISOString(),
                profiles: {
                    id: currentUserObj?.id,
                    username: currentProfile?.name || currentUserObj?.email?.split('@')[0] || 'You',
                    profile_picture: currentProfile?.profilePicture || null
                },
                is_system_message: false
            });
        } else {
            console.log('displayChannelMessage function not available');
        }

        // Clear reply if exists
        if (currentReplyTo && typeof cancelReply === 'function') {
            cancelReply();
        }
        
                                        
        // Save to database in background
        try {
            const channelIdToUse = window.currentChannelId || window.activeChannelId;
            
            if (!channelIdToUse) {
                throw new Error('No channel ID available for database insert');
            }
            
            const currentUserForSend = window.currentUser || currentUser;
            if (!currentUserForSend || !currentUserForSend.id) {
                throw new Error('No current user available');
            }


            const { data, error} = await supabase
                .from('channel_messages')
                .insert({
                    channel_id: channelIdToUse,
                    sender_id: currentUserForSend.id,
                    content: messageText,
                    attachments: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
                    created_at: new Date().toISOString()
                })
                .select()
                .single();


            if (error) {
                console.log('Error sending channel message:', error);
                throw error;
            }

            console.log('Channel message sent successfully');

            // AUTO-SCROLL TO BOTTOM when user sends message
            const messagesContainer = document.getElementById('messages-container');
            if (messagesContainer) {
                console.log('Auto-scrolling to bottom');
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        // Scroll past content + extra space to ensure last message is fully visible
                        messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                    });
                });
            } else {
                console.log('Messages container not found for auto-scroll');
            }

            // Update temp message with real ID - use specific selector
            const tempElement = document.querySelector(`.channel-message[data-message-id="${tempId}"], .message[data-message-id="${tempId}"]`);
            if (tempElement && data) {
                tempElement.dataset.messageId = data.id;
                console.log('Updated temp message with real ID:', data.id);
            }

            // Update sidebar last message
            if (data && typeof window.updateChannelLastMessageInSidebar === 'function') {
                // Get server ID - try multiple sources
                let serverId = window.currentServer?.id || window.currentChannel?.server_id;


                if (serverId) {

                    // Prepare full message data with profile info
                    const messageDataForSidebar = {
                        id: data.id,
                        content: messageText,
                        sender_id: currentUserForSend.id,
                        channel_id: channelIdToUse,
                        created_at: data.created_at,
                        is_read: false,
                        profiles: {
                            username: currentUserForSend.username || window.userProfile?.username,
                            id: currentUserForSend.id
                        }
                    };

                    window.updateChannelLastMessageInSidebar(serverId, messageDataForSidebar);
                                    } else {
                                    }
            } else {
                            }

            // Start monitoring channel message read status
            if (data && data.id && typeof window.startChannelMessageMonitoring === 'function') {
                console.log('🔍 Starting channel message read status monitoring for message:', data.id);
                window.startChannelMessageMonitoring(data.id, channelIdToUse);
            }

        } catch (error) {
                        alert('Failed to send message: ' + error.message);
            // Show error but don't restore message since it's already in UI
        }

        // Clear pending files
        if (pendingFiles) {
            pendingFiles.length = 0;
            if (typeof updateFilePreviewDisplay === 'function') {
                updateFilePreviewDisplay();
            }
        }

        messageInput.focus();
        // Reset sending flag
        window.isSendingMessage = false;
        return; // Exit here for channels
    }

    // ============ CONTACT MESSAGE HANDLING ============

    // Get the current active contact name (it's a string, not an object)
    const currentActiveContactName = window.currentActiveContact;

    if (!currentActiveContactName) {
        alert('Error: No contact selected. Please select a contact first.');
        return;
    }

    // Now we need to get the contact's profile to get their user ID
    let recipientUserId = null;
    let contactName = currentActiveContactName;

    // Try to get the contact's profile from cache first
    if (window.userProfiles && window.userProfiles[contactName]) {
        recipientUserId = window.userProfiles[contactName].id;
    } else {
        // Need to fetch the profile
        try {
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('username', contactName)
                .single();

            if (profile) {
                recipientUserId = profile.id;
                // Cache the profile for future use
                if (!window.userProfiles) window.userProfiles = {};
                window.userProfiles[contactName] = {
                    id: profile.id,
                    name: profile.username,
                    profilePicture: profile.profile_picture
                };
            }
        } catch (error) {
            console.log('Error fetching contact profile:', error);
            alert('Error: Unable to find contact profile.');
            return;
        }
    }

    if (!recipientUserId) {
        alert('Error: Unable to find contact ID.');
        return;
    }

    
    // Add message to UI immediately
    const tempId = 'temp_' + Date.now();
    const now = new Date();

    // Format the message properly for display - FIXED: Only call once!
    if (typeof addMessageToChat === 'function') {
        const senderName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You';

        addMessageToChat({
            text: messageText,
            type: 'sent',
            username: senderName,
            senderId: window.currentUser?.id,
            timestamp: now.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            }),
            messageId: tempId,
            createdAt: now.toISOString(),
            is_read: false,
            attachments: imageUrls
        });
    } else if (typeof window.addMessageToChat === 'function') {
        const senderName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'You';

        window.addMessageToChat({
            text: messageText,
            type: 'sent',
            username: senderName,
            senderId: window.currentUser?.id,
            timestamp: now.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            }),
            messageId: tempId,
            createdAt: now.toISOString(),
            is_read: false,
            attachments: imageUrls
        });
    } else {
        console.error('addMessageToChat function not available');
    }

    // Clear input
    messageInput.value = '';
    messageInput.focus();

    // Ensure messages area is visible
    const messagesArea = document.getElementById('messages-area');
    if (messagesArea) {
        messagesArea.style.display = 'flex';
        messagesArea.style.visibility = 'visible';
        messagesArea.style.opacity = '1';
    }

    // AUTO-SCROLL TO BOTTOM (EXACT SAME AS CHANNELS)
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        messagesContainer.style.display = 'flex';
        messagesContainer.style.visibility = 'visible';
        messagesContainer.style.opacity = '1';
        console.log('Auto-scrolling to bottom for contact message');

        // Immediate scroll BOTH containers (like channels do)
        messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
        if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;

        // Scroll after DOM update
        requestAnimationFrame(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;

            // Double scroll to ensure it works
            requestAnimationFrame(() => {
                messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
                if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
            });
        });

        // Scroll after 50ms
        setTimeout(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
        }, 50);

        // Final scroll after 100ms
        setTimeout(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
            console.log('✅ Autoscroll complete');
        }, 100);
    }

    // Save to database FIRST
    try {
        const { data, error } = await supabase
            .from('messages')
            .insert({
                sender_id: user.id,
                receiver_id: recipientUserId,
                content: messageText,
                attachments: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
                is_read: false,
                created_at: new Date().toISOString() // Use client's local time converted to UTC
            })
            .select()
            .single();

        if (error) throw error;

        console.log('✅ Message saved to database successfully:', data.id);

        // Update temp message with real ID
        const tempElement = document.querySelector(`[data-message-id="${tempId}"]`);
        if (tempElement && data) {
            tempElement.dataset.messageId = data.id;

            // Update checkmark if it exists - check for both class names
            const checkmark = tempElement.querySelector('.checkmark-icon, .message-checkmark');
            if (checkmark) {
                checkmark.dataset.messageId = data.id;
                // Apply blue filter styling immediately
                checkmark.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
                checkmark.style.opacity = '1';
                checkmark.style.visibility = 'visible';
                checkmark.style.display = 'inline-block';
            }
        }

        // Start monitoring read status for sent messages
        if (data && data.id) {
            console.log('🔍 Starting read status monitoring for contact message:', data.id);
            // Start monitoring using the checkmark system
            if (typeof window.checkmarkSystem !== 'undefined' && typeof window.checkmarkSystem.startMonitoring === 'function') {
                window.checkmarkSystem.startMonitoring(data.id, contactName);
            } else if (typeof window.startLiveReadStatusMonitoring === 'function') {
                window.startLiveReadStatusMonitoring(data.id, contactName);
            }
        }

        // ONLY update contact preview AFTER successful database save
        updateContactLastMessageInstant(
            contactName,
            messageText,
            data.created_at,
            true,
            false,
            false,
            data.id
        );

        // FINAL AUTO-SCROLL after database save (like channels)
        requestAnimationFrame(() => {
            const messagesContainer = document.getElementById('messages-container');
            const messagesArea = document.getElementById('messages-area');
            if (messagesContainer) messagesContainer.scrollTop = messagesContainer.scrollHeight + 1000;
            if (messagesArea) messagesArea.scrollTop = messagesArea.scrollHeight + 1000;
            console.log('✅ Final scroll after database save');
        });
    } catch (error) {
        console.error('❌ Error saving message to database:', error);
        alert('Failed to send message: ' + error.message);

        // Remove the temp message from UI since save failed
        const tempElement = document.querySelector(`[data-message-id="${tempId}"]`);
        if (tempElement) {
            tempElement.remove();
            console.log('Removed temp message from UI due to save failure');
        }
    }

    // Clear pending files
    if (pendingFiles) {
        pendingFiles.length = 0;
        if (typeof updateFilePreviewDisplay === 'function') {
            updateFilePreviewDisplay();
        }
    }

    // Reset sending flag
    window.isSendingMessage = false;
    }

function updateContactLastMessageInstant(contactName, messageContent, timestamp, isSentByMe, isRead, hasAttachments, messageId) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;

    contactElement.dataset.lastMessageTime = timestamp || new Date().toISOString();

    const lastMessageElement = contactElement.querySelector('.contact-last-message');
    const timeElement = contactElement.querySelector('.contact-time');

    if (!lastMessageElement) return;

    // Format time display
    let timeDisplay = '';
    if (timestamp) {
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
        timeElement.style.color = '#888';
    }

    // Format message content
    let displayContent = '';
    if (hasAttachments) {
        displayContent = 'Media';
    } else if (messageContent) {
        displayContent = messageContent.length > 30 ?
            messageContent.substring(0, 30) + '...' :
            messageContent;

        displayContent = displayContent
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    } else {
        displayContent = 'Click to start chatting';
    }

    // Update message text
    lastMessageElement.textContent = ''; // Clear existing content
    const span = document.createElement('span');
    span.textContent = displayContent;
    lastMessageElement.appendChild(span);
}

function moveContactToTopInstant(contactName) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;
    
    const contactsList = document.getElementById('contacts-list');
    if (contactsList && contactElement.parentNode === contactsList) {
        contactsList.removeChild(contactElement);
        contactsList.insertBefore(contactElement, contactsList.firstChild);
        
        // Brief highlight
        contactElement.style.backgroundColor = 'rgba(51, 144, 236, 0.1)';
        setTimeout(() => {
            contactElement.style.backgroundColor = '';
        }, 400);
    }
}

// startLiveReadStatusMonitoring is now provided by checkmark_system.js

function updateCheckmarksEverywhere(messageId, isRead) {
    const checkmarkUrl = isRead
        ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
        : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

    
    // Update checkmarks in chat messages - BOTH selectors to catch all cases
    const chatCheckmarks1 = document.querySelectorAll(`[data-message-id="${messageId}"] .checkmark-icon`);
    const chatCheckmarks2 = document.querySelectorAll(`.checkmark-icon[data-message-id="${messageId}"]`);
    const allChatCheckmarks = new Set([...chatCheckmarks1, ...chatCheckmarks2]);

        allChatCheckmarks.forEach(chk => {
        console.log('Updating chat checkmark for message:', messageId);
        chk.src = checkmarkUrl;
        chk.dataset.status = isRead ? 'read' : 'sent';
        chk.dataset.isRead = isRead ? 'true' : 'false';
        // Apply blue filter styling
        chk.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
        chk.style.opacity = '1';
        chk.style.visibility = 'visible';
        chk.style.setProperty('display', 'inline-block', 'important');
    });

    // Update checkmarks in contact list
    const contactCheckmarks = document.querySelectorAll(`.contact-checkmark[data-message-id="${messageId}"]`);
    contactCheckmarks.forEach(chk => {
        console.log('Updating contact checkmark for message:', messageId);
        chk.src = checkmarkUrl;
        chk.dataset.isRead = isRead.toString();
        // Apply blue filter styling
        chk.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
        chk.style.opacity = '1';
        chk.style.visibility = 'visible';
        chk.style.setProperty('display', 'inline-block', 'important');
    });

    // Also call the checkmark system if available
    if (typeof window.checkmarkSystem !== 'undefined' && typeof window.checkmarkSystem.updateAll === 'function') {
        window.checkmarkSystem.updateAll(messageId, isRead);
    }
}

async function checkReadStatus(messageId, contactName) {
    try {
        const { data: message } = await supabase
            .from('messages')
            .select('*')
            .eq('id', messageId)
            .single();

        if (message) {
            updateCheckmarksEverywhere(messageId, message.is_read);
        }
    } catch (error) {
        // Silent fail
    }
}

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

// Make functions globally available
window.sendMessage = sendMessage;
window.updateContactLastMessageInstant = updateContactLastMessageInstant;
window.moveContactToTopInstant = moveContactToTopInstant;
// window.startLiveReadStatusMonitoring is provided by checkmark_system.js
window.checkReadStatus = checkReadStatus;
window.updateCheckmarksEverywhere = updateCheckmarksEverywhere;

