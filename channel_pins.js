// ==========================================
// CHANNEL PINNED MESSAGES SYSTEM - SAME UI, CHANNEL LOGIC
// ==========================================

(function() {
    'use strict';
    
    // Global storage for channel pinned messages
    window.channelPinnedMessages = [];
    
    // ==========================================
    // CORE PIN/UNPIN FUNCTIONS FOR CHANNELS
    // ==========================================
    
    window.pinChannelMessage = async function(text, messageId) {
        
        
        if (!text || !messageId || !window.currentUser || !window.currentChannel) {
            
            return false;
        }
        
        const existingPin = window.channelPinnedMessages.find(pin => 
            pin.messageId === messageId && 
            pin.channelId === window.currentChannel.id
        );
        
        if (existingPin) {
            
            return await unpinChannelMessage(text, messageId);
        }
        
        try {
            const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
            let senderName = 'Unknown User';
            
            if (messageElement) {
                const usernameEl = messageElement.querySelector('.message-text > div:first-child');
                if (usernameEl) {
                    senderName = usernameEl.textContent.trim();
                } else if (messageElement.classList.contains('sent')) {
                    senderName = window.userProfile?.username || 'You';
                }
            }
            
            const { data, error } = await supabase
                .from('channel_pinned_messages')
                .insert({
                    user_id: window.currentUser.id,
                    channel_id: window.currentChannel.id,
                    message_id: messageId,
                    message_text: text,
                    sender_name: senderName,
                    pinned_at: new Date().toISOString(),
                    is_viewed: false
                })
                .select()
                .single();
            
            if (error) {
                
                return false;
            }
            
            const pinObject = {
                messageId: data.message_id,
                text: text,
                channelId: window.currentChannel.id,
                channelName: window.currentChannel.name,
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
            
            window.channelPinnedMessages.push(pinObject);
            
            updateChannelPinsPanel();
            showChannelPinsNotification();
            
            
            return true;
            
        } catch (error) {
            
            return false;
        }
    };
    
    window.unpinChannelMessage = async function(text, messageId) {
        
        
        if (!messageId || !window.currentUser || !window.currentChannel) {
            
            return false;
        }
        
        try {
            const { error } = await supabase
                .from('channel_pinned_messages')
                .delete()
                .eq('message_id', messageId)
                .eq('user_id', window.currentUser.id)
                .eq('channel_id', window.currentChannel.id);
            
            if (error) {
                
                return false;
            }
            
            const index = window.channelPinnedMessages.findIndex(pin => 
                pin.messageId === messageId && 
                pin.channelId === window.currentChannel.id
            );
            
            if (index !== -1) {
                window.channelPinnedMessages.splice(index, 1);
            }
            
            updateChannelPinsPanel();
            
            const remainingUnviewed = window.channelPinnedMessages.filter(pin => 
                !pin.is_viewed && pin.channelId === window.currentChannel.id
            ).length;
            
            if (remainingUnviewed === 0) {
                hideChannelPinsNotification();
            }
            
            
            return true;
            
        } catch (error) {
            
            return false;
        }
    };
    
    // ==========================================
    // DATABASE OPERATIONS
    // ==========================================
    
    window.loadChannelPinnedMessages = async function() {
        if (!window.currentUser || !window.currentChannel) {
            
            return;
        }
        
        try {
            
            
            const { data: pins, error } = await supabase
                .from('channel_pinned_messages')
                .select('*')
                .eq('user_id', window.currentUser.id)
                .eq('channel_id', window.currentChannel.id)
                .order('pinned_at', { ascending: false });
            
            if (error) {
                
                return;
            }
            
            window.channelPinnedMessages = window.channelPinnedMessages.filter(pin => 
                pin.channelId !== window.currentChannel.id
            );
            
            if (pins && pins.length > 0) {
                pins.forEach(pin => {
                    window.channelPinnedMessages.push({
                        messageId: pin.message_id,
                        text: pin.message_text,
                        channelId: pin.channel_id,
                        channelName: window.currentChannel.name,
                        senderName: pin.sender_name,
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
                
                
                updateChannelPinsPanel();
                
                const unviewedCount = window.channelPinnedMessages.filter(pin => 
                    !pin.is_viewed && pin.channelId === window.currentChannel.id
                ).length;
                
                if (unviewedCount > 0) {
                    showChannelPinsNotification();
                }
            } else {
                
                hideChannelPinsNotification();
            }
            
        } catch (error) {
            
        }
    };
    
    async function markChannelPinsAsViewed() {
        if (!window.currentUser || !window.currentChannel) return;
        
        try {
            const unviewedPins = window.channelPinnedMessages.filter(pin => 
                pin.channelId === window.currentChannel.id && !pin.is_viewed
            );
            
            for (const pin of unviewedPins) {
                if (pin.dbId) {
                    await supabase
                        .from('channel_pinned_messages')
                        .update({ is_viewed: true })
                        .eq('id', pin.dbId)
                        .eq('user_id', window.currentUser.id);
                    
                    pin.is_viewed = true;
                }
            }
            
            hideChannelPinsNotification();
            
        } catch (error) {
            
        }
    }
    
    // ==========================================
    // UI UPDATE FUNCTIONS - SAME UI
    // ==========================================
    
    window.updateChannelPinsPanel = function() {
        const pinsContent = document.getElementById('channel-pins-content');
        
        if (!pinsContent) {
            
            return;
        }
        
        const currentChannelPins = window.channelPinnedMessages.filter(pin => 
            pin.channelId === window.currentChannel?.id
        );
        
        
        
        if (currentChannelPins.length === 0) {
            showEmptyChannelPinsState(pinsContent);
            hideChannelPinsNotification();
            return;
        }
        
        pinsContent.innerHTML = generateChannelPinnedMessagesHTML(currentChannelPins);
        
        setTimeout(() => {
            document.querySelectorAll('.channel-pinned-item-clickable').forEach(item => {
                item.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    const messageId = this.getAttribute('data-pin-message-id');
                    
                    
                    if (messageId) {
                        window.jumpToChannelMessage(messageId);
                    }
                });
            });
        }, 10);
        
        const unviewedCount = currentChannelPins.filter(pin => !pin.is_viewed).length;
        if (unviewedCount > 0) {
            showChannelPinsNotification();
        }
    };
    
    function showEmptyChannelPinsState(pinsContent) {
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
    
    function generateChannelPinnedMessagesHTML(pins) {
        const sortedPins = [...pins].sort((a, b) => {
            const dateA = new Date(a.pinnedAt || 0);
            const dateB = new Date(b.pinnedAt || 0);
            return dateB - dateA;
        });
        
        return sortedPins.map((pin, index) => {
            let contentDisplay = (pin.text || 'Media message').trim();
            contentDisplay = contentDisplay.replace(/\s+/g, ' ');
            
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
            
            const displayName = pin.senderName || 'Unknown User';
            const initials = displayName[0]?.toUpperCase() || 'U';
            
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
            
            return `
                <div class="channel-pinned-item-clickable" 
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
                        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                        user-select: none;
                    "
                    onmouseover="this.style.background='#2a2a2a'; this.style.transform='translateX(4px)'; this.style.boxShadow='0 4px 12px rgba(0, 0, 0, 0.3)'" 
                    onmouseout="this.style.background='#1a1a1a'; this.style.transform='translateX(0)'; this.style.boxShadow='none'">
                    
                    <div style="
                        width: 36px;
                        height: 36px;
                        border-radius: 50%;
                        background-color: #4a5568;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-weight: 600;
                        font-size: 16px;
                        flex-shrink: 0;
                        pointer-events: none;
                    ">${initials}</div>
                    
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
                    
                    <button onclick="event.stopPropagation(); removeChannelPinnedMessage(${index})" style="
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
    // NAVIGATION FUNCTION
    // ==========================================
    
    window.jumpToChannelMessage = function(messageId) {
        
        
        // Close pins panel
        const pinsPanel = document.getElementById('channel-pins-panel');
        if (pinsPanel) {
            pinsPanel.classList.remove('show');
        }
        
        let targetMessage = document.querySelector(`[data-message-id="${messageId}"]`);
        
        if (targetMessage) {
            
            scrollToChannelMessage(targetMessage);
        } else {
            
            showChannelMessageNotFound();
        }
    };
    
    function scrollToChannelMessage(messageElement) {
        const messagesContainer = document.getElementById('messages-container');
        if (!messagesContainer) return;
        
        const messageRect = messageElement.getBoundingClientRect();
        const containerRect = messagesContainer.getBoundingClientRect();
        
        const scrollTop = messagesContainer.scrollTop;
        const messageTop = messageRect.top - containerRect.top;
        const targetScrollTop = scrollTop + messageTop - (containerRect.height / 2) + (messageRect.height / 2);
        
        messagesContainer.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: 'smooth'
        });
        
        highlightChannelMessage(messageElement);
    }
    
    function highlightChannelMessage(messageElement) {
        document.querySelectorAll('.message').forEach(msg => {
            msg.style.backgroundColor = '';
            msg.style.boxShadow = '';
        });
        
        messageElement.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
        messageElement.style.boxShadow = '0 0 20px rgba(255, 255, 255, 0.1)';
        
        setTimeout(() => {
            messageElement.style.backgroundColor = '';
            messageElement.style.boxShadow = '';
        }, 3000);
    }
    
    function showChannelMessageNotFound() {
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
        `;
        notification.innerHTML = `Message not found`;
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    }
    
    // ==========================================
    // NOTIFICATION FUNCTIONS
    // ==========================================
    
    window.showChannelPinsNotification = function() {
        const pinsBtn = document.getElementById('pins-btn');
        if (!pinsBtn) return;
        
        let notification = pinsBtn.querySelector('.channel-pins-notification');
        if (!notification) {
            notification = document.createElement('span');
            notification.className = 'channel-pins-notification';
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
    
    window.hideChannelPinsNotification = function() {
        const notification = document.querySelector('.channel-pins-notification');
        if (notification) {
            notification.remove();
        }
    };
    
    // ==========================================
    // REMOVE PIN FUNCTION
    // ==========================================
    
    window.removeChannelPinnedMessage = async function(index) {
        const currentChannelPins = window.channelPinnedMessages.filter(pin => 
            pin.channelId === window.currentChannel?.id
        );
        
        if (index >= 0 && index < currentChannelPins.length) {
            const pinToRemove = currentChannelPins[index];
            
            
            
            try {
                const { error } = await supabase
                    .from('channel_pinned_messages')
                    .delete()
                    .eq('message_id', pinToRemove.messageId)
                    .eq('user_id', window.currentUser.id)
                    .eq('channel_id', window.currentChannel.id);
                
                if (error) {
                    
                    return;
                }
                
                const globalIndex = window.channelPinnedMessages.findIndex(pin => 
                    pin.messageId === pinToRemove.messageId && 
                    pin.channelId === window.currentChannel.id
                );
                
                if (globalIndex !== -1) {
                    window.channelPinnedMessages.splice(globalIndex, 1);
                }
                
                updateChannelPinsPanel();
                
                const remainingUnviewed = window.channelPinnedMessages.filter(pin => 
                    !pin.is_viewed && pin.channelId === window.currentChannel.id
                ).length;
                
                if (remainingUnviewed === 0) {
                    hideChannelPinsNotification();
                }
                
                
                
            } catch (error) {
                
            }
        }
    };
    
    // ==========================================
    // EVENT HANDLERS SETUP
    // ==========================================
    
function setupChannelPinsHandlers() {
    
    
    // Make function globally available
    window.showChannelPinsPanel = showChannelPinsPanel;
    
    
}
    
    function showChannelPinsPanel() {
        let pinsPanel = document.getElementById('channel-pins-panel');
        
        if (!pinsPanel) {
            // Create panel
            pinsPanel = document.createElement('div');
            pinsPanel.id = 'channel-pins-panel';
            pinsPanel.className = 'pins-panel';
           pinsPanel.innerHTML = `
                <div class="pins-header">
                    <div class="pins-title">Pinned Messages</div>
                    <div class="pins-close" id="channel-pins-panel-close">
                        ×
                    </div>
                </div>
                <div class="pins-content" id="channel-pins-content"></div>
            `;
            document.body.appendChild(pinsPanel);
            
            addChannelPinsPanelCSS();
            
            // Setup close button
            document.getElementById('channel-pins-panel-close').addEventListener('click', () => {
                pinsPanel.classList.remove('show');
                markChannelPinsAsViewed();
            });
        }
        
        const isShowing = pinsPanel.classList.contains('show');
        
        if (isShowing) {
            pinsPanel.classList.remove('show');
        } else {
            loadChannelPinnedMessages();
            pinsPanel.classList.add('show');
            updateChannelPinsPanel();
            markChannelPinsAsViewed();
        }
    }
    
    function addChannelPinsPanelCSS() {
        const existingStyles = document.getElementById('channel-pins-panel-styles');
        if (existingStyles) return;
        
        const style = document.createElement('style');
        style.id = 'channel-pins-panel-styles';
        style.textContent = `
.pins-panel {
            position: fixed;
            top: 0;
            right: -320px;
            width: 320px;
            height: 100vh;
            background: #0a0a0a;
            backdrop-filter: blur(15px);
            z-index: 20000;
            transition: right 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            border-left: 1px solid rgba(255, 255, 255, 0.15);
            display: flex;
            flex-direction: column;
            box-shadow: none;
            opacity: 0;
        }

        .pins-panel.show {
            right: 0;
            opacity: 1;
            animation: slideInRight 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }

        @keyframes slideInRight {
            from {
                right: -320px;
                opacity: 0;
            }
            to {
                right: 0;
                opacity: 1;
            }
        }
            
            .pins-header {
                padding: 16px 20px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                display: flex;
                align-items: center;
                justify-content: space-between;
                background: #0a0a0a;
            }
            
            .pins-title {
                font-weight: 600;
                font-size: 16px;
                color: var(--text-primary);
            }
            
.pins-close {
            color: rgba(255, 255, 255, 0.5);
            cursor: pointer;
            font-size: 28px;
            padding: 4px 8px;
            border-radius: 4px;
            font-weight: 300;
            line-height: 1;
        }
        
        .pins-close:hover {
            color: rgba(255, 255, 255, 0.9);
        }
            
            .pins-content {
                flex: 1;
                overflow-y: auto;
                padding: 16px 20px;
            }
            
            .pins-content::-webkit-scrollbar {
                width: 8px;
            }
            
            .pins-content::-webkit-scrollbar-track {
                background: rgba(255, 255, 255, 0.05);
            }
            
            .pins-content::-webkit-scrollbar-thumb {
                background: #606060;
                border-radius: 4px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            
            .pins-content::-webkit-scrollbar-thumb:hover {
                background: #707070;
            }
            
            @keyframes pulse {
                0% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.1); opacity: 0.7; }
                100% { transform: scale(1); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // ==========================================
    // INITIALIZATION
    // ==========================================
    
    function initializeChannelPinSystem() {
        
        
        setupChannelPinsHandlers();
        
        if (window.currentChannel) {
            loadChannelPinnedMessages();
        }
        
        
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeChannelPinSystem);
    } else {
        setTimeout(initializeChannelPinSystem, 1000);
    }
    
    window.addEventListener('channelChanged', function() {
        
        loadChannelPinnedMessages();
    });
    
})();

