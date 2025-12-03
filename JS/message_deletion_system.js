// ==========================================
// MESSAGE DELETION SYSTEM - COMPLETE FIXED VERSION
// ==========================================

// Store reference to message being deleted - use window scope to avoid conflicts
if (typeof window.messageToDelete === 'undefined') {
    window.messageToDelete = null;
}
if (!window.deletedMessageIds) {
    window.deletedMessageIds = new Set();
}

/**
 * Delete a message - stores reference and shows modal
 */
function deleteMessage(messageElement) {
    console.log('Delete message requested');

    // CRITICAL: Store the message element but DON'T delete it yet
    window.messageToDelete = messageElement;
    messageToDelete = messageElement;

    // Show the delete modal
    showDeleteModal();
}

/**
 * Show delete modal
 */
function showDeleteModal() {
    const deleteModal = document.getElementById('delete-modal-overlay');
    if (deleteModal) {
        deleteModal.style.display = 'flex';
        deleteModal.classList.add('show');
        
        // Setup handlers immediately when showing
        setupDeleteModalHandlers();
    }
}

/**
 * Hide delete modal
 */
function hideDeleteModal() {
    console.log('Hiding delete modal');
    const deleteModal = document.getElementById('delete-modal-overlay');
    if (deleteModal) {
        deleteModal.classList.remove('show');
        deleteModal.style.display = 'none';
    }
    messageToDelete = null;
    window.messageToDelete = null;
}

/**
 * Setup delete modal handlers
 */
function setupDeleteModalHandlers() {
    console.log('Setting up delete modal handlers');

    // Wait a moment for DOM to be ready
    setTimeout(() => {
        const deleteConfirmBtn = document.getElementById('delete-confirm-btn');
        const deleteCancelBtn = document.getElementById('delete-cancel-btn');

        if (deleteConfirmBtn) {
            // Remove old handlers
            deleteConfirmBtn.replaceWith(deleteConfirmBtn.cloneNode(true));
            const newConfirmBtn = document.getElementById('delete-confirm-btn');

            // Add new handler
            newConfirmBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Delete confirm clicked');
                confirmDeleteMessage();
            });
        }

        if (deleteCancelBtn) {
            // Remove old handlers
            deleteCancelBtn.replaceWith(deleteCancelBtn.cloneNode(true));
            const newCancelBtn = document.getElementById('delete-cancel-btn');

            // Add new handler
            newCancelBtn.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                console.log('Delete cancel clicked');
                hideDeleteModal();
            });
        }
    }, 100);
}

/**
 * Fix avatars after deleting a grouped message
 */
function fixAvatarsAfterDeletion(deletedMessage) {
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) return;
    
    // Get the next message element
    const nextElement = deletedMessage.nextElementSibling;
    
    // Skip date separators to find the next actual message
    let actualNextMessage = nextElement;
    while (actualNextMessage && actualNextMessage.classList.contains('date-separator')) {
        actualNextMessage = actualNextMessage.nextElementSibling;
    }
    
    // Check if the deleted message was grouped (no avatar)
    const deletedContent = deletedMessage.querySelector('.message-content');
    const wasGrouped = deletedContent && deletedContent.classList.contains('grouped-message');
    
    if (wasGrouped && actualNextMessage && actualNextMessage.classList.contains('message')) {
        // Check if next message is from same sender
        const isSameSender = actualNextMessage.dataset.username === deletedMessage.dataset.username;
        const nextContent = actualNextMessage.querySelector('.message-content');
        const nextHasAvatar = actualNextMessage.querySelector('.message-avatar');
        
        if (isSameSender && nextContent && !nextHasAvatar) {
            // Remove grouped class from next message
            nextContent.classList.remove('grouped-message');
            
            // Create and add avatar to next message
            const avatar = document.createElement('div');
            avatar.className = 'message-avatar';
            actualNextMessage.insertBefore(avatar, nextContent);
            
            // Set avatar based on message type
            const isSent = actualNextMessage.classList.contains('sent');
            const username = actualNextMessage.dataset.username;
            
            if (isSent) {
                // Use current user's avatar
                const userProfileData = window.userProfile || window.currentUserRealProfile;
                if (userProfileData?.profilePicture && 
                    !userProfileData.profilePicture.includes('github')) {
                    avatar.style.cssText = `
                        width: 40px !important;
                        height: 40px !important;
                        border-radius: 50% !important;
                        background-image: url("${userProfileData.profilePicture}") !important;
                        background-size: cover !important;
                        background-position: center !important;
                        flex-shrink: 0 !important;
                    `;
                } else {
                    const userName = userProfileData?.name || 'User';
                    const initial = userName.charAt(0).toUpperCase();
                    avatar.style.cssText = `
                        width: 40px !important;
                        height: 40px !important;
                        border-radius: 50% !important;
                        background-color: #6B7280 !important;
                        color: white !important;
                        display: flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        font-weight: 600 !important;
                        font-size: 16px !important;
                        flex-shrink: 0 !important;
                    `;
                    avatar.textContent = initial;
                }
            } else if (window.setAvatar) {
                // Use contact's avatar
                window.setAvatar(avatar, username);
            }
            
                    }
    }
}

/**
 * Force update contact list with latest message
 */
async function forceUpdateContactList(contactName) {
    if (!contactName || !currentUser) return;
    
    try {
        // Get the contact's profile ID
        const { data: contactProfile } = await supabase

        if (!contactProfile) return;
        
        // Get ALL messages and find the actual last one
        const { data: messages } = await supabase

        const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
        if (!contactElement) return;
        
        const lastMessageElement = contactElement.querySelector('.contact-last-message');
        const timeElement = contactElement.querySelector('.contact-time');
        
        // Filter out deleted messages
        const validMessages = messages ? messages.filter(msg => !window.deletedMessageIds.has(msg.id)) : [];
        
        if (validMessages && validMessages.length > 0) {
            const lastMsg = validMessages[0];
            
            // Format message content
            let displayContent = lastMsg.content || '';
            if (displayContent.length > 30) {
                displayContent = displayContent.substring(0, 30) + '...';
            }
            
            displayContent = displayContent.replace(/\n/g, ' ');

            // Format time
            const msgDate = new Date(lastMsg.created_at);
            let timeText = '';

            const today = new Date();
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);

            if (msgDate.toDateString() === today.toDateString()) {
                timeText = msgDate.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true
                });
            } else if (msgDate.toDateString() === yesterday.toDateString()) {
                timeText = 'Yesterday';
            } else {
                timeText = msgDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                });
            }
            
            // Update time
            if (timeElement) {
                timeElement.textContent = timeText;
            }
            
            // Update message with checkmark if sent by current user
            if (lastMessageElement) {
                if (lastMsg.sender_id === currentUser.id) {
                    const checkmarkUrl = lastMsg.is_read 
                        ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                        : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
                    
                    lastMessageElement.innerHTML = `<span style="display: inline-block; position: relative; padding-right: 18px;">${displayContent}<img src="${checkmarkUrl}" style="width: 14px !important; height: 14px !important; position: absolute !important; right: 0 !important; top: 50% !important; transform: translateY(-50%) !important; filter: brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%) !important;" class="contact-checkmark" data-message-id="${lastMsg.id}" data-is-read="${lastMsg.is_read}"></span>`;
                } else {
                    lastMessageElement.innerHTML = displayContent;
                }
            }
        } else {
            // No messages left - show "Click to start chatting"
            if (lastMessageElement) {
                lastMessageElement.innerHTML = '<span style="color: #888; font-weight: 400; font-style: normal;">Click to start chatting</span>';
            }
            if (timeElement) {
                timeElement.textContent = '';
            }
        }

    } catch (error) {
        console.log('Error updating contact after message deletion:', error);
    }
}

/**
 * Confirm message deletion
 */
async function confirmDeleteMessage() {
    console.log('Confirm delete message');

    // Check both window and local reference
    const messageElement = window.messageToDelete || messageToDelete;
    if (!messageElement) {
        console.log('No message to delete');
        hideDeleteModal();
        return;
    }
    
    const messageText = messageElement.querySelector('.message-text')?.textContent || '';
    const messageId = messageElement.dataset.messageId;
    const messageDate = messageElement.dataset.createdAt;

    // Track this message as deleted
    window.deletedMessageIds.add(messageId);
    
    // DELETE FROM DATABASE FIRST
    if (messageId && messageId !== 'unknown' && currentUser) {
        try {
            console.log('Deleting message from database:', messageId);
            const { error } = await supabase
                .from('messages')
                .delete()
                .eq('id', messageId);

            if (error) {
                console.log('Error deleting message:', error);
                window.deletedMessageIds.delete(messageId);
                alert('Failed to delete message: ' + error.message);
                hideDeleteModal();
                return;
            }

            // Delete from pinned messages
            await supabase
                .from('pinned_messages')
                .delete()
                .eq('message_id', messageId);

        } catch (error) {
            console.log('Exception deleting message:', error);
            window.deletedMessageIds.delete(messageId);
            alert('Failed to delete message: ' + error.message);
            hideDeleteModal();
            return;
        }
    }
    
    // Fix avatars BEFORE removing the element
    fixAvatarsAfterDeletion(messageElement);
    
    // NOW remove from DOM
    messageElement.remove();
    
    // Force update contact list
    if (currentActiveContact) {
        await forceUpdateContactList(currentActiveContact);
    }
    
    // Check and remove date separator if needed
    if (messageDate) {
        checkAndRemoveDateSeparator(messageDate);
    }
    
    // Remove from persistent storage
    if (typeof persistentChats !== 'undefined' && persistentChats[currentActiveContact]) {
        persistentChats[currentActiveContact] = persistentChats[currentActiveContact].filter(msg =>
            msg.messageId !== messageId
        );
    }
    
    // Remove from pinned messages if pinned
    if (typeof pinnedMessages !== 'undefined' && pinnedMessages.length > 0) {
        const pinnedIndex = pinnedMessages.findIndex(pin => pin.messageId === messageId);
        if (pinnedIndex !== -1) {
            pinnedMessages.splice(pinnedIndex, 1);
            if (typeof updatePinsPanel === 'function') {
                updatePinsPanel();
            }
        }
    }

    // Hide the modal
    hideDeleteModal();
}

/**
 * Check if date separator should be removed after deleting a message
 */
function checkAndRemoveDateSeparator(messageDateString) {
    if (!messageDateString) return;
    
    const deletedMessageDate = new Date(messageDateString);
    const deletedDateString = deletedMessageDate.toDateString();
    
    const messagesArea = document.getElementById('messages-area');
    if (!messagesArea) return;
    
    // Get all remaining messages
    const allMessages = messagesArea.querySelectorAll('.message');
    let hasMessagesOnSameDate = false;
    
    // Check if any remaining messages have the same date
    allMessages.forEach(message => {
        if (message.dataset.createdAt) {
            const messageDate = new Date(message.dataset.createdAt);
            if (messageDate.toDateString() === deletedDateString) {
                hasMessagesOnSameDate = true;
            }
        }
    });

    // If no messages remain for this date, remove the date separator
    if (!hasMessagesOnSameDate) {
        const dateSeparators = messagesArea.querySelectorAll('.date-separator');
        
        dateSeparators.forEach(separator => {
            const separatorText = separator.querySelector('.date-separator-text');
            if (!separatorText) return;
            
            const separatorContent = separatorText.textContent.toLowerCase();
            const today = new Date();
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            
            let shouldRemove = false;
            
            // Check different date formats
            if (separatorContent === 'today' && deletedDateString === today.toDateString()) {
                shouldRemove = true;
            } else if (separatorContent === 'yesterday' && deletedDateString === yesterday.toDateString()) {
                shouldRemove = true;
            } else {
                // Check for full date format
                const formattedDeletedDate = deletedMessageDate.toLocaleDateString('en-US', {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric'
                }).toLowerCase();
                
                if (separatorContent === formattedDeletedDate) {
                    shouldRemove = true;
                }
            }

            if (shouldRemove) {
                console.log('Removing date separator');
                separator.remove();
            }
        });
    }
}

// Make functions globally available
window.deleteMessage = deleteMessage;
window.showDeleteModal = showDeleteModal;
window.hideDeleteModal = hideDeleteModal;
window.confirmDeleteMessage = confirmDeleteMessage;

