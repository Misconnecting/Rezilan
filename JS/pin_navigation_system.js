// ==========================================
// COMPLETE PIN NAVIGATION SYSTEM - ALL ISSUES FIXED
// ==========================================

(function() {
    'use strict';
    
    // Global pin storage
    window.pinnedMessages = window.pinnedMessages || [];
    
    // Pin message function
    window.pinMessage = async function(text, messageId) {
        if (!text || !messageId || !currentUser || messageId === 'unknown' || !currentActiveContact) {
            return false;
        }
        
        // Check if already pinned
        const isPinned = pinnedMessages.some(pin => 
            pin.messageId === messageId && 
            pin.contact === currentActiveContact
);
        if (isPinned) {
            // Unpin if already pinned
            return await unpinMessage(text, messageId);
        }
        
        // Update icon immediately
        updatePinIcon(messageId, true);
        
        try {
            // Check for existing pin in database
            const { data: existingDbPin } = await supabase
                .from('pinned_messages')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('message_id', messageId)
                .eq('contact_name', currentActiveContact)
                .single();



            if (existingDbPin) {
                // Update existing pin
                const { data, error } = await supabase
                    .from('pinned_messages')
                    .update({
                        is_viewed: false,
                        pinned_at: new Date().toISOString()
                    })
                    .eq('id', existingDbPin.id)
                    .select()
                    .single();


                if (!error && data) {
                    const localPin = pinnedMessages.find(pin => 
                        pin.messageId === existingDbPin.message_id && 
                        pin.contact === currentActiveContact
);
                    if (!localPin) {
                        pinnedMessages.push(createPinObject(data, text, existingDbPin.sender_name));
                    } else {
                        localPin.is_viewed = false;
                        localPin.pinnedAt = data.pinned_at;
                    }
                }
            } else {
                // Create new pin
                const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
                let senderName = currentActiveContact;
                
                if (messageElement && messageElement.classList.contains('sent')) {
                    senderName = userProfile?.name || window.userProfile?.username || 'You';
                }

                const { data, error} = await supabase
                    .from('pinned_messages')
                    .insert({
                        user_id: currentUser.id,
                        message_id: messageId,
                        message_text: text,
                        contact_name: currentActiveContact,
                        sender_name: senderName,
                        pinned_at: new Date().toISOString(),
                        is_viewed: false
                    })
                    .select()
                    .single();


                if (!error && data) {
                    pinnedMessages.push(createPinObject(data, text, senderName));
                }
            }
            
            updatePinsPanel();
            showPinsNotification();
            return true;
            
        } catch (error) {
                        updatePinIcon(messageId, false);
            return false;
        }
    };
    
    // Unpin message function
    window.unpinMessage = async function(text, messageId) {
        if (!messageId || messageId === 'unknown' || !currentUser) return false;
        
        try {
            const { error } = await supabase
                .from('pinned_messages')
                .delete()
                .eq('user_id', currentUser.id)
                .eq('message_id', messageId)
                .eq('contact_name', currentActiveContact);


            if (error) return false;
            
            // Remove from local array
            const index = pinnedMessages.findIndex(pin => 
                pin.messageId === messageId && 
                pin.contact === currentActiveContact
);
            if (index !== -1) {
                pinnedMessages.splice(index, 1);
            }
            
            updatePinsPanel();
            updatePinIcon(messageId, false);
            
            // Update notification
            const unviewedCount = pinnedMessages.filter(pin => 
                !pin.is_viewed && pin.contact === currentActiveContact
            ).length;
            if (unviewedCount === 0) {
                hidePinsNotification();
            }
            
            return true;

        } catch (error) {
                        return false;
        }
    };
    
    // Create pin object
    function createPinObject(data, text, senderName) {
        return {
            messageId: data.message_id,
            text: text,
            contact: data.contact_name,
            senderName: senderName,
            timestamp: new Date().toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            }),
            id: data.id,
            dbId: data.id,
            pinnedAt: data.pinned_at,
            is_viewed: data.is_viewed || false,
            is_edited: data.is_edited || false
        };
    }
    
    // Update pin icon
    function updatePinIcon(messageId, isPinned) {
        const message = document.querySelector(`[data-message-id="${messageId}"]`);
        if (!message) return;
        
        const pinButton = message.querySelector('[data-action="pin"], [data-action="unpin"]');
        const pinIcon = pinButton?.querySelector('i');
        
        if (!pinButton || !pinIcon) return;
        
        if (isPinned) {
            pinIcon.className = 'fas fa-times';
            pinButton.dataset.action = 'unpin';
            pinButton.setAttribute('title', 'Unpin Message');
        } else {
            pinIcon.className = 'fas fa-thumbtack';
            pinButton.dataset.action = 'pin';
            pinButton.setAttribute('title', 'Pin Message');
        }
    }
    
    // Load pinned messages
    window.loadPinnedMessages = async function() {
        if (!currentUser || !currentActiveContact) return;
        
        try {
            const { data: pins, error } = await supabase
                .from('pinned_messages')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('contact_name', currentActiveContact)
                .order('pinned_at', { ascending: false });


            if (error) {
                                return;
            }
            
            // Clear existing pins for this contact
            pinnedMessages = pinnedMessages.filter(pin => pin.contact !== currentActiveContact);
            
            if (pins && pins.length > 0) {
                pins.forEach(pin => {
                    pinnedMessages.push({
                        messageId: pin.message_id,
                        text: pin.message_text,
                        contact: pin.contact_name,
                        senderName: pin.sender_name || pin.contact_name,
                        timestamp: new Date(pin.pinned_at).toLocaleString(),
                        id: pin.id,
                        dbId: pin.id,
                        pinnedAt: pin.pinned_at,
                        is_viewed: pin.is_viewed || false,
                        is_edited: pin.is_edited || false
                    });
                });

                updatePinsPanel();
                
                // Show notification for unviewed pins
                const unviewedCount = pinnedMessages.filter(pin => 
                    !pin.is_viewed && pin.contact === currentActiveContact
                ).length;
                if (unviewedCount > 0) {
                    showPinsNotification();
                }
            } else {
                hidePinsNotification();
            }
            
        } catch (error) {
                    }
    };
    
    // Update pins panel
    window.updatePinsPanel = function() {
        const pinsContent = document.getElementById('pins-content');
        
        if (!pinsContent) return;
        
        // Filter pins for current contact only
        const currentContactPins = pinnedMessages.filter(pin => 
            pin.contact === currentActiveContact
);
        if (!currentContactPins || currentContactPins.length === 0) {
            showEmptyPinsState(pinsContent);
            hidePinsNotification();
            return;
        }
        
        pinsContent.innerHTML = generatePinnedMessagesHTML(currentContactPins);
        
        // Show notification if there are unviewed pins
        const unviewedCount = currentContactPins.filter(pin => !pin.is_viewed).length;
        if (unviewedCount > 0) {
            showPinsNotification();
        }
    };
    
    // Show empty pins state
    function showEmptyPinsState(pinsContent) {
        pinsContent.innerHTML = `
            <div class="pins-empty" style="
                text-align: center;
                padding: 80px 20px;
                color: rgba(255, 255, 255, 0.3);
                font-size: 14px;
            ">
                <i class="fas fa-thumbtack" style="
                    font-size: 64px;
                    margin-bottom: 20px;
                    opacity: 0.2;
                    display: block;
                "></i>
                <div style="margin-bottom: 8px;">No pinned messages yet</div>
                <div style="font-size: 12px; opacity: 0.8;">Pin important messages to find them easily</div>
            </div>
        `;
    }
    
    // Generate pinned messages HTML
    function generatePinnedMessagesHTML(pinsToShow) {
        const sortedPins = [...pinsToShow].sort((a, b) => {
            const dateA = new Date(a.pinnedAt || 0);
            const dateB = new Date(b.pinnedAt || 0);
            return dateB - dateA;
        });

        return sortedPins.map((pin, index) => {
            let contentDisplay = (pin.text || 'Media message').trim();
            contentDisplay = contentDisplay.replace(/\s+/g, ' ');
            
            const maxLength = 80;
            if (contentDisplay.length > maxLength) {
                let truncated = contentDisplay.substring(0, maxLength);
                const lastSpace = truncated.lastIndexOf(' ');
                
                if (lastSpace > maxLength * 0.7) {
                    truncated = truncated.substring(0, lastSpace);
                }
                
                contentDisplay = truncated + '...';
            }
            
            const displayName = pin.senderName || pin.contact;
            const userProfile = window.userProfiles?.[displayName] || {};
            const avatarUrl = processAvatarUrl(userProfile.profilePicture) || DEFAULT_PROFILE_PICTURE;
            
            let dateDisplay = pin.timestamp;
            if (pin.pinnedAt) {
                const pinnedDate = new Date(pin.pinnedAt);
                if (!isNaN(pinnedDate.getTime())) {
                    dateDisplay = pinnedDate.toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    });
                }
            }
            
            // FIXED: Use onclick with proper message ID only
            return `
                <div class="pinned-item" 
                     data-message-id="${pin.messageId}"
                     onclick="handlePinClick(event, '${pin.messageId}')"
                     style="
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                    padding: 12px;
                    margin-bottom: 8px;
                    background: #1a1a1a;
                    border-radius: 8px;
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    cursor: pointer;
                    position: relative;
                    transition: background 0.2s ease;
                "
                onmouseover="this.style.background='#2a2a2a'" 
                onmouseout="this.style.background='#1a1a1a'">
                    
                    <div style="
                        width: 36px;
                        height: 36px;
                        border-radius: 50%;
                        background-image: url('${avatarUrl}');
                        background-size: cover;
                        background-position: center;
                        background-repeat: no-repeat;
                        flex-shrink: 0;
                    "></div>
                    
                    <div style="flex: 1; min-width: 0; overflow: hidden;">
                        <div style="font-weight: 600; font-size: 14px; color: #ffffff; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            ${displayName}
                            ${pin.is_edited ? '<span style="font-size: 10px; color: #72767d; font-style: italic; margin-left: 6px;">(edited)</span>' : ''}
                        </div>
                        <div style="
                            color: rgba(255, 255, 255, 0.7); 
                            font-size: 13px; 
                            line-height: 1.4;
                            word-wrap: break-word;
                            overflow-wrap: break-word;
                            hyphens: auto;
                            max-width: 100%;
                        ">${contentDisplay}</div>
                        <div style="color: rgba(255, 255, 255, 0.4); font-size: 11px; margin-top: 4px;">${dateDisplay}</div>
                    </div>
                    
                    <button onclick="event.stopPropagation(); removePinnedMessage(${index})" style="
                        position: absolute;
                        top: 12px;
                        right: 12px;
                        background: transparent;
                        border: none;
                        color: rgba(255, 255, 255, 0.4);
                        cursor: pointer;
                        padding: 4px;
                        border-radius: 4px;
                        font-size: 14px;
                        transition: color 0.2s;
                    " onmouseover="this.style.color='rgba(255, 255, 255, 0.8)'" 
                       onmouseout="this.style.color='rgba(255, 255, 255, 0.4)'">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');
    }
    
    // FIXED: Jump to message function
    window.jumpToMessage = function(messageId) {
                
        // Close pins panel
        const pinsPanel = document.getElementById('pins-panel');
        if (pinsPanel) {
            pinsPanel.classList.remove('show');
        }
        
        // Find the message element
        const targetMessage = document.querySelector(`[data-message-id="${messageId}"]`);
        
        if (targetMessage) {
            const messagesContainer = document.getElementById('messages-container');
            if (messagesContainer) {
                // Calculate scroll position
                const messageRect = targetMessage.getBoundingClientRect();
                const containerRect = messagesContainer.getBoundingClientRect();
                
                const scrollTop = messagesContainer.scrollTop;
                const messageTop = messageRect.top - containerRect.top;
                const targetScrollTop = scrollTop + messageTop - (containerRect.height / 2) + (messageRect.height / 2);
                
                // Scroll to message
                messagesContainer.scrollTo({
                    top: Math.max(0, targetScrollTop),
                    behavior: 'smooth'
                });

                // FIXED: Highlight without blue border
                highlightMessage(targetMessage);
            }
        } else {
            showMessageNotFound();
        }
    };
    
    // FIXED: Highlight message without blue border
    function highlightMessage(messageElement) {
        // Remove any existing highlights
        document.querySelectorAll('.message').forEach(msg => {
            msg.style.backgroundColor = '';
            msg.style.boxShadow = '';
        });

        // Apply subtle highlight WITHOUT border
        messageElement.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
        messageElement.style.boxShadow = '0 0 10px rgba(255, 255, 255, 0.1)';
        
        // Remove highlight after 3 seconds
        setTimeout(() => {
            messageElement.style.backgroundColor = '';
            messageElement.style.boxShadow = '';
        }, 3000);
    }
    
    // Show message not found notification
    function showMessageNotFound() {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: #ef4444;
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 100000;
            font-size: 14px;
            animation: slideIn 0.3s ease;
        `;
        
        notification.innerHTML = `<i class="fas fa-exclamation-circle"></i> Message not found in current view`;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
    
    // Remove pinned message
    window.removePinnedMessage = async function(index) {
        const currentContactPins = pinnedMessages.filter(pin => 
            pin.contact === currentActiveContact
);
        if (index >= 0 && index < currentContactPins.length) {
            const pinToRemove = currentContactPins[index];
            
            if (pinToRemove.messageId !== 'unknown') {
                try {
                    await supabase
                        .from('pinned_messages')
                        .delete()
                        .eq('user_id', currentUser.id)
                        .eq('message_id', pinToRemove.messageId)
                        .eq('contact_name', currentActiveContact);


                } catch (error) {
                                        return;
                }
            }
            
            // Remove from global array
            const globalIndex = pinnedMessages.findIndex(pin => 
                pin.messageId === pinToRemove.messageId && 
                pin.contact === currentActiveContact
);
            if (globalIndex !== -1) {
                pinnedMessages.splice(globalIndex, 1);
            }
            
            updatePinsPanel();
            updatePinIcon(pinToRemove.messageId, false);
        }
    };
    
    // Mark pins as viewed
    async function markPinsAsViewed() {
        if (!currentUser || !currentActiveContact) return;
        
        try {
            const currentContactPins = pinnedMessages.filter(pin => 
                pin.contact === currentActiveContact && !pin.is_viewed
);
            for (const pin of currentContactPins) {
                if (pin.dbId) {
                    await supabase
                        .from('pinned_messages')
                        .update({ is_viewed: true })
                        .eq('id', pin.dbId);

                    pin.is_viewed = true;
                }
            }
            
            hidePinsNotification();
        } catch (error) {
                    }
    }
    
    // Show pins notification
    window.showPinsNotification = function() {
        const pinsBtn = document.getElementById('pins-btn');
        if (!pinsBtn) return;
        
        let notification = pinsBtn.querySelector('.pins-notification');
        if (!notification) {
            notification = document.createElement('span');
            notification.className = 'pins-notification';
            notification.style.cssText = `
                position: absolute;
                top: -5px;
                right: -5px;
                width: 10px;
                height: 10px;
                background: #ef4444;
                border-radius: 50%;
                border: 2px solid #0f0f0f;
            `;
            pinsBtn.style.position = 'relative';
            pinsBtn.appendChild(notification);
        }
    };
    
    // Hide pins notification
    window.hidePinsNotification = function() {
        const notification = document.querySelector('.pins-notification');
        if (notification) {
            notification.remove();
        }
    };
    
    // Setup pins panel handlers
    function setupPinsHandlers() {
        // Pins button handler
        const pinsBtn = document.getElementById('pins-btn');
        if (pinsBtn) {
            // Remove existing handlers
            const newPinsBtn = pinsBtn.cloneNode(true);
            pinsBtn.parentNode.replaceChild(newPinsBtn, pinsBtn);
            
            newPinsBtn.addEventListener('click', async function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                if (!currentActiveContact) {
                                        return;
                }
                
                const pinsPanel = document.getElementById('pins-panel');
                if (pinsPanel) {
                    const isShowing = pinsPanel.classList.contains('show');
                    
                    if (isShowing) {
                        pinsPanel.classList.remove('show');
                    } else {
                        await loadPinnedMessages();
                        pinsPanel.classList.add('show');
                        updatePinsPanel();
                        await markPinsAsViewed();
                    }
                }
            });
        }

        // Close button handler
        const pinsPanelClose = document.getElementById('pins-panel-close');
        if (pinsPanelClose) {
            pinsPanelClose.addEventListener('click', async function() {
                const pinsPanel = document.getElementById('pins-panel');
                if (pinsPanel) {
                    pinsPanel.classList.remove('show');
                }
                await markPinsAsViewed();
            });
        }

        // Click outside to close
        document.addEventListener('click', function(e) {
            const pinsPanel = document.getElementById('pins-panel');
            const pinsBtn = document.getElementById('pins-btn');
            
            if (pinsPanel?.classList.contains('show')) {
                if (!pinsPanel.contains(e.target) && !pinsBtn?.contains(e.target)) {
                    pinsPanel.classList.remove('show');
                    markPinsAsViewed();
                }
            }
        });
    }

    // Setup real-time sync
    function setupPinSync() {
        if (!currentUser) return;
        
        const channel = supabase
            .channel('pin-sync-' + currentUser.id)
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'pinned_messages' },
                async (payload) => {
                    if ((payload.new?.user_id === currentUser.id || payload.old?.user_id === currentUser.id) &&
                        (payload.new?.contact_name === currentActiveContact || payload.old?.contact_name === currentActiveContact)) {
                        await loadPinnedMessages();
                    }
                }
            )
            .subscribe();
    }
    
    // Initialize pin system
    function initializePinSystem() {
                
        setupPinsHandlers();
        setupPinSync();
        
        // Load pins if we have an active contact
        if (window.currentActiveContact) {
            loadPinnedMessages();
        }

        console.log('Pin system initialized');
    }
    
    // Add CSS for animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateX(100%);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes slideOut {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(100%);
            }
        }
        
        .pinned-item {
            transition: all 0.3s ease;
        }
        
        .pinned-item:hover {
            transform: translateX(2px);
        }
    `;
    document.head.appendChild(style);
    
    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializePinSystem);
    } else {
        initializePinSystem();
    }
    
    // Ensure initialization after delay
    setTimeout(initializePinSystem, 1000);
    
})();