// ==========================================
// PINNED MESSAGES SYSTEM - LINK NAVIGATION FIXED
// ==========================================

(function() {
    'use strict';
    
    // Global storage for pinned messages
    window.pinnedMessages = [];
    window.currentActiveContact = window.currentActiveContact || null;
    window.currentUser = window.currentUser || null;
    
    // ==========================================
    // CORE PIN/UNPIN FUNCTIONS
    // ==========================================
    
    window.pinMessage = async function(text, messageId) {
        console.log('Attempting to pin message:', messageId);

        if (!text || !messageId || !currentUser || messageId === 'unknown' || !currentActiveContact) {
            console.log('Cannot pin message: missing required data');
            return false;
        }

        const existingPin = pinnedMessages.find(pin =>
            pin.messageId === messageId &&
            pin.contact === currentActiveContact
        );

        if (existingPin) {
            console.log('Message already pinned, unpinning instead');
            return await unpinMessage(text, messageId);
        }
        
        try {
            const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
            let senderName = currentActiveContact;
            
            if (messageElement && messageElement.classList.contains('sent')) {
                senderName = window.userProfile?.name || window.userProfile?.username || 'You';
            }
            
            const { data, error } = await supabase

                .insert({
                    user_id: currentUser.id,
                    message_id: messageId,
                    message_text: text,
                    contact_name: currentActiveContact,
                    sender_name: senderName,
                    pinned_at: new Date().toISOString(),
                    is_viewed: false
                })

            if (error) {
                                return false;
            }
            
            const pinObject = {
                messageId: data.message_id,
                text: text,
                contact: currentActiveContact,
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
                is_viewed: false
            };
            
            pinnedMessages.push(pinObject);
            
            updatePinIcon(messageId, true);
            updatePinsPanel();
            showPinsNotification();
            
                        return true;
            
        } catch (error) {
                        return false;
        }
    };
    
    window.unpinMessage = async function(text, messageId) {
                
        if (!messageId || messageId === 'unknown' || !currentUser || !currentActiveContact) {
                        return false;
        }
        
        try {
            const { error } = await supabase
                .from('pinned_messages')
                .delete()
                .eq('message_id', messageId)
                .eq('user_id', currentUser.id);

            if (error) {
                console.log('Error unpinning message:', error);
                return false;
            }

            const index = pinnedMessages.findIndex(pin =>
                pin.messageId === messageId &&
                pin.contact === currentActiveContact
            );

            if (index !== -1) {
                pinnedMessages.splice(index, 1);
            }

            updatePinIcon(messageId, false);
            updatePinsPanel();

            const remainingUnviewed = pinnedMessages.filter(pin =>
                !pin.is_viewed && pin.contact === currentActiveContact
            ).length;

            if (remainingUnviewed === 0) {
                hidePinsNotification();
            }

            console.log('Message unpinned successfully');
            return true;

        } catch (error) {
            console.log('Exception unpinning message:', error);
            return false;
        }
    };
    
    // ==========================================
    // DATABASE OPERATIONS
    // ==========================================
    
    window.loadPinnedMessages = async function() {
        if (!currentUser || !currentActiveContact) {
            console.log('Cannot load pinned messages: missing user or contact');
            return;
        }

        try {
            console.log('Loading pinned messages for:', currentActiveContact);

            const { data: pins, error } = await supabase
                .from('pinned_messages')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('contact_name', currentActiveContact)
                .order('pinned_at', { ascending: false });

            if (error) {
                console.log('Error loading pinned messages:', error);
                return;
            }

            pinnedMessages = pinnedMessages.filter(pin => pin.contact !== currentActiveContact);

            if (pins && pins.length > 0) {
                pins.forEach(pin => {
                    pinnedMessages.push({
                        messageId: pin.message_id,
                        text: pin.message_text,
                        contact: pin.contact_name,
                        senderName: pin.sender_name || pin.contact_name,
                        timestamp: new Date(pin.pinned_at).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                        }),
                        id: pin.id,
                        dbId: pin.id,
                        pinnedAt: pin.pinned_at,
                        is_viewed: pin.is_viewed || false
                    });
                });

                console.log('Loaded', pins.length, 'pinned messages');
                updatePinsPanel();

                const unviewedCount = pinnedMessages.filter(pin =>
                    !pin.is_viewed && pin.contact === currentActiveContact
                ).length;

                if (unviewedCount > 0) {
                    showPinsNotification();
                }
            } else {
                console.log('No pinned messages found');
                hidePinsNotification();
            }


        } catch (error) {
            console.log('Exception loading pinned messages:', error);
        }
    };
    
    async function markPinsAsViewed() {
        if (!currentUser || !currentActiveContact) return;

        try {
            const unviewedPins = pinnedMessages.filter(pin =>
                pin.contact === currentActiveContact && !pin.is_viewed
            );

            for (const pin of unviewedPins) {
                if (pin.dbId) {
                    await supabase
                        .from('pinned_messages')
                        .update({ is_viewed: true })
                        .eq('id', pin.dbId);

                    pin.is_viewed = true;
                }
            }

            hidePinsNotification();
            console.log('Marked pins as viewed');

        } catch (error) {
            console.log('Error marking pins as viewed:', error);
        }
    }
    
    // ==========================================
    // UI UPDATE FUNCTIONS
    // ==========================================
    
    window.updatePinsPanel = function() {
        const pinsContent = document.getElementById('pins-content');

        if (!pinsContent) {
            console.log('Pins content not found');
            return;
        }

        const currentContactPins = pinnedMessages.filter(pin =>
            pin.contact === currentActiveContact
        );

        if (currentContactPins.length === 0) {
            showEmptyPinsState(pinsContent);
            hidePinsNotification();
            return;
        }
        
        pinsContent.innerHTML = generatePinnedMessagesHTML(currentContactPins);
        
        // CRITICAL: Add event listeners after HTML generation
        setTimeout(() => {
            document.querySelectorAll('.pinned-item-clickable').forEach(item => {
                item.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();

                    const messageId = this.getAttribute('data-pin-message-id');
                    console.log('Jumping to pinned message:', messageId);

                    if (messageId) {
                        window.jumpToMessage(messageId);
                    }
                });
            });
        }, 10);

        const unviewedCount = currentContactPins.filter(pin => !pin.is_viewed).length;
        if (unviewedCount > 0) {
            showPinsNotification();
        }
    };
    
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
    
    function generatePinnedMessagesHTML(pins) {
        const sortedPins = [...pins].sort((a, b) => {
            const dateA = new Date(a.pinnedAt || 0);
            const dateB = new Date(b.pinnedAt || 0);
            return dateB - dateA;
        });

        return sortedPins.map((pin, index) => {
            let contentDisplay = (pin.text || 'Media message').trim();
            contentDisplay = contentDisplay.replace(/\s+/g, ' ');

            // Escape HTML to prevent links from becoming clickable
            contentDisplay = contentDisplay
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');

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
            const avatarUrl = processAvatarUrl?.(userProfile.profilePicture) || window.DEFAULT_PROFILE_PICTURE || '/default-avatar.png';
            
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
            
            // Use a wrapper div that will handle the click
            return `
                <div class="pinned-item-clickable" 
                     data-pin-message-id="${pin.messageId}"
                     style="
                        display: flex;
                        align-items: flex-start;
                        gap: 12px;
                        padding: 12px;
                        margin-bottom: 8px;
                        background: #1a1a1a;
                        border-radius: 8px;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        position: relative;
                        cursor: pointer;
                        transition: all 0.2s ease;
                        user-select: none;
                    "
                    onmouseover="this.style.background='#2a2a2a'; this.style.transform='translateX(2px)'" 
                    onmouseout="this.style.background='#1a1a1a'; this.style.transform='translateX(0)'">
                    
                    <div style="
                        width: 36px;
                        height: 36px;
                        border-radius: 50%;
                        background-image: url('${avatarUrl}');
                        background-size: cover;
                        background-position: center;
                        flex-shrink: 0;
                        pointer-events: none;
                    "></div>
                    
                    <div style="flex: 1; min-width: 0; overflow: hidden; pointer-events: none;">
                        <div style="font-weight: 600; font-size: 14px; color: #ffffff; margin-bottom: 4px;">
                            ${displayName}
                        </div>
                        <div style="color: rgba(255, 255, 255, 0.7); font-size: 13px; line-height: 1.4;">
                            ${contentDisplay}
                        </div>
                        <div style="color: rgba(255, 255, 255, 0.4); font-size: 11px; margin-top: 4px;">
                            ${dateDisplay}
                        </div>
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
                        transition: all 0.2s;
                        pointer-events: auto;
                        z-index: 10;
                    " onmouseover="this.style.color='rgba(255, 255, 255, 0.8)'" 
                       onmouseout="this.style.color='rgba(255, 255, 255, 0.4)'">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');
    }
    
    // ==========================================
    // FIXED NAVIGATION FUNCTION
    // ==========================================
    
    window.jumpToMessage = function(messageId) {
                
        // Close pins panel
        const pinsPanel = document.getElementById('pins-panel');
        if (pinsPanel) {
            pinsPanel.classList.remove('show');
        }
        
        // Try to find the message
        let targetMessage = document.querySelector(`[data-message-id="${messageId}"]`);
        
        if (targetMessage) {
                        scrollToMessage(targetMessage);
        } else {
                        
            // Try to load older messages by scrolling to top
            const messagesContainer = document.getElementById('messages-container');
            if (messagesContainer) {
                // Store current scroll position
                const originalScroll = messagesContainer.scrollTop;
                
                // Scroll to top to load older messages
                messagesContainer.scrollTop = 0;
                
                // Wait for messages to load
                setTimeout(() => {
                    targetMessage = document.querySelector(`[data-message-id="${messageId}"]`);
                    
                    if (targetMessage) {
                                                scrollToMessage(targetMessage);
                    } else {
                                                
                        // Try scrolling to middle
                        messagesContainer.scrollTop = messagesContainer.scrollHeight / 2;
                        
                        setTimeout(() => {
                            targetMessage = document.querySelector(`[data-message-id="${messageId}"]`);
                            
                            if (targetMessage) {
                                                                scrollToMessage(targetMessage);
                            } else {
                                                                // Return to original position
                                messagesContainer.scrollTop = originalScroll;
                            }
                        }, 500);
                    }
                }, 500);
            }
        }
    };
    
    function scrollToMessage(messageElement) {
        const messagesContainer = document.getElementById('messages-container');
        if (!messagesContainer) return;
        
        // Get positions
        const messageRect = messageElement.getBoundingClientRect();
        const containerRect = messagesContainer.getBoundingClientRect();
        
        // Calculate target scroll position (center the message)
        const scrollTop = messagesContainer.scrollTop;
        const messageTop = messageRect.top - containerRect.top;
        const targetScrollTop = scrollTop + messageTop - (containerRect.height / 2) + (messageRect.height / 2);
        
        // Scroll to message
        messagesContainer.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: 'smooth'
        });

        // Highlight the message
        highlightMessage(messageElement);
    }

    function highlightMessage(messageElement) {
        // Remove any existing highlights
        document.querySelectorAll('.message').forEach(msg => {
            msg.style.backgroundColor = '';
            msg.style.boxShadow = '';
        });

        // Apply highlight
        messageElement.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
        messageElement.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.1)';
        
        // Remove highlight after 3 seconds
        setTimeout(() => {
            messageElement.style.backgroundColor = '';
            messageElement.style.boxShadow = '';
        }, 3000);
    }
    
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
    
    // ==========================================
    // NOTIFICATION FUNCTIONS
    // ==========================================
    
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
                animation: pulse 2s infinite;
            `;
            pinsBtn.style.position = 'relative';
            pinsBtn.appendChild(notification);
        }
    };
    
    window.hidePinsNotification = function() {
        const notification = document.querySelector('.pins-notification');
        if (notification) {
            notification.remove();
        }
    };
    
    // ==========================================
    // REMOVE PIN FUNCTION
    // ==========================================
    
    window.removePinnedMessage = async function(index) {
        const currentContactPins = pinnedMessages.filter(pin =>
            pin.contact === currentActiveContact
        );

        if (index >= 0 && index < currentContactPins.length) {
            const pinToRemove = currentContactPins[index];

            try {
                if (pinToRemove.messageId !== 'unknown') {
                    const { error } = await supabase
                        .from('pinned_messages')
                        .delete()
                        .eq('message_id', pinToRemove.messageId)
                        .eq('user_id', currentUser.id);

                    if (error) {
                        console.log('Error removing pinned message:', error);
                        return;
                    }
                }

                const globalIndex = pinnedMessages.findIndex(pin =>
                    pin.messageId === pinToRemove.messageId &&
                    pin.contact === currentActiveContact
                );

                if (globalIndex !== -1) {
                    pinnedMessages.splice(globalIndex, 1);
                }
                
                updatePinsPanel();
                updatePinIcon(pinToRemove.messageId, false);
                
                const remainingUnviewed = pinnedMessages.filter(pin => 
                    !pin.is_viewed && pin.contact === currentActiveContact
                ).length;
                
                if (remainingUnviewed === 0) {
                    hidePinsNotification();
                }

            } catch (error) {
                            }
        }
    };
    
    // ==========================================
    // EVENT HANDLERS SETUP
    // ==========================================
    
    function setupPinsHandlers() {
        const pinsBtn = document.getElementById('pins-btn');
        if (pinsBtn) {
            const newPinsBtn = pinsBtn.cloneNode(true);
            pinsBtn.parentNode.replaceChild(newPinsBtn, pinsBtn);
            
            newPinsBtn.addEventListener('click', async function(e) {
                e.preventDefault();
                e.stopPropagation();

                if (!currentActiveContact) {
                    console.log('No active contact');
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
        
        const pinsPanelClose = document.getElementById('pins-panel-close');
        if (pinsPanelClose) {
            const newCloseBtn = pinsPanelClose.cloneNode(true);
            pinsPanelClose.parentNode.replaceChild(newCloseBtn, pinsPanelClose);
            
            newCloseBtn.addEventListener('click', async function() {
                const pinsPanel = document.getElementById('pins-panel');
                if (pinsPanel) {
                    pinsPanel.classList.remove('show');
                }
                await markPinsAsViewed();
            });
        }
        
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
    
    // ==========================================
    // CSS STYLES
    // ==========================================
    
    const style = document.createElement('style');
    style.textContent = `
        @keyframes pulse {
            0% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.1); opacity: 0.7; }
            100% { transform: scale(1); opacity: 1; }
        }
        
        .pinned-item-clickable {
            transition: all 0.3s ease;
            user-select: none;
        }
        
        .pins-notification {
            z-index: 10;
        }
    `;
    document.head.appendChild(style);
    
    // ==========================================
    // INITIALIZATION
    // ==========================================
    
    function initializePinSystem() {
        console.log('Initializing pin system');

        setupPinsHandlers();

        if (window.currentActiveContact) {
            loadPinnedMessages();
        }
    }

    // Expose globally for dynamic button recreation
    window.initializePinSystem = initializePinSystem;
    window.setupPinsHandlers = setupPinsHandlers;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializePinSystem);
    } else {
        initializePinSystem();
    }

    setTimeout(initializePinSystem, 1000);

    window.addEventListener('contactChanged', function() {
        console.log('Contact changed, loading pinned messages');
        loadPinnedMessages();
    });

})();