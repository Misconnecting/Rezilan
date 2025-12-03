// ==========================================
// MESSAGE CONTEXT MENU SYSTEM - DARK VERSION WITH SUPABASE
// ==========================================

/**
 * Show context menu on right-click for messages
 */
function setupMessageContextMenu() {
    document.addEventListener('contextmenu', (e) => {
        const message = e.target.closest('.message');
        if (message) {
            // Block context menu for unsent/failed messages
            const messageId = message.dataset.messageId;
            
            // Check if it's a temp message (not saved to database)
            if (messageId && messageId.startsWith('temp_')) {
                console.log('Temp message, allowing default right-click');
                return; // Allow default right-click behavior
            }

            // Check if message failed to send (faded opacity)
            if (message.style.opacity === '0.5') {
                console.log('Failed message, allowing default right-click');
                return; // Allow default right-click behavior
            }

            e.preventDefault();
            showMessageContextMenu(e, message);
            return false;
        }
    });
}

/**
 * Show message context menu - DARK VERSION, ROUNDED, BIGGER
 */
function showMessageContextMenu(e, message) {
    // Remove any existing context menus
    const existingMenus = document.querySelectorAll('.message-context-menu');
    existingMenus.forEach(menu => menu.remove());
    
// Get message data - extract only the actual text content, not checkmarks
const messageTextElement = message.querySelector('.message-text');
let messageText = '';

if (messageTextElement) {
    // For sent messages with checkmarks, get only the text span
    const textSpan = messageTextElement.querySelector('span');
    if (textSpan) {
        messageText = textSpan.textContent || '';
    } else {
        // For received messages or messages without spans
        messageText = messageTextElement.textContent || '';
    }
}

// Clean up the text
messageText = messageText.replace(/\s+/g, ' ').trim();
    const messageId = message.dataset.messageId;
    const isSent = message.classList.contains('sent');
    
    // Create context menu
    const contextMenu = document.createElement('div');
    contextMenu.className = 'message-context-menu';
    
    // Calculate position to keep menu in viewport
    let menuX = e.clientX;
    let menuY = e.clientY;
    const menuWidth = 180;
    const menuHeight = isSent ? 180 : 140;

    if (menuX + menuWidth > window.innerWidth) {
        menuX = window.innerWidth - menuWidth - 10;
    }

    if (menuY + menuHeight > window.innerHeight) {
        menuY = window.innerHeight - menuHeight - 10;
    }
    
    contextMenu.style.cssText = `
        position: fixed;
        background: #0a0a0a;
        border: 1px solid #1a1a1a;
        border-radius: 8px;
        padding: 6px 0;
        min-width: 180px;
        z-index: 10000;
        left: ${menuX}px;
        top: ${menuY}px;
    `;

    // Create menu items based on message type
    let menuHTML = buildContextMenuHTML(isSent);
    contextMenu.innerHTML = menuHTML;
    
    document.body.appendChild(contextMenu);
    
    // Setup menu handlers
    setupContextMenuHandlers(contextMenu, message, messageText, messageId, isSent);
}

/**
 * Build context menu HTML - DARK VERSION, BIGGER
 */
function buildContextMenuHTML(isSent) {
    let menuHTML = '';

    // Copy text option
    menuHTML += `
        <div class="context-menu-item" data-action="copy" style="
            padding: 10px 16px;
            color: #e0e0e0;
            font-size: 14px;
            cursor: pointer;
            font-weight: 400;
        ">Copy Text</div>
    `;

    // Pin message option
    menuHTML += `
        <div class="context-menu-item" data-action="pin" style="
            padding: 10px 16px;
            color: #e0e0e0;
            font-size: 14px;
            cursor: pointer;
            font-weight: 400;
        ">Pin Message</div>
    `;

// Reply option removed - no longer needed

    // Add edit and delete for sent messages
    if (isSent) {
        menuHTML += `
            <div class="context-menu-separator" style="
                height: 1px;
                background: #1a1a1a;
                margin: 4px 0;
            "></div>
            <div class="context-menu-item" data-action="edit" style="
                padding: 10px 16px;
                color: #e0e0e0;
                font-size: 14px;
                cursor: pointer;
                font-weight: 400;
            ">Edit Message</div>
            <div class="context-menu-item" data-action="delete" style="
                padding: 10px 16px;
                color: #ef4444;
                font-size: 14px;
                cursor: pointer;
                font-weight: 400;
            ">Delete Message</div>
        `;
    }
    
    return menuHTML;
}

/**
 * Setup context menu event handlers WITH SUPABASE INTEGRATION
 */
function setupContextMenuHandlers(contextMenu, message, messageText, messageId, isSent) {
    // CLOSE ON SCROLL - IMMEDIATE
    const handleScroll = () => {
        contextMenu.remove();
        document.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('scroll', handleScroll, true);
    };
    document.addEventListener('scroll', handleScroll, true);
    window.addEventListener('scroll', handleScroll, true);

    // Close on window resize
    const handleResize = () => {
        contextMenu.remove();
        window.removeEventListener('resize', handleResize);
    };
    window.addEventListener('resize', handleResize);
    
    // Handle menu item clicks WITH SUPABASE
    contextMenu.addEventListener('click', async function(e) {
        const menuItem = e.target.closest('.context-menu-item');
        if (menuItem) {
            const action = menuItem.dataset.action;
            await handleContextMenuAction(action, message, messageText, messageId, isSent);
            contextMenu.remove();
        }
    });

    // Simple hover effect - NO ANIMATION
    contextMenu.querySelectorAll('.context-menu-item').forEach(item => {
        item.addEventListener('mouseenter', function() {
            this.style.background = '#1a1a1a';
        });
        item.addEventListener('mouseleave', function() {
            this.style.background = 'transparent';
        });
    });

    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!contextMenu.contains(e.target)) {
                contextMenu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 10);
}

/**
 * Handle context menu actions WITH FULL SUPABASE INTEGRATION
 */
async function handleContextMenuAction(action, message, messageText, messageId, isSent) {
    switch(action) {
        case 'copy':
            copyMessageText(messageText);
            break;
            
        case 'pin':
            // PIN TO SUPABASE
            if (currentUser && messageId && messageId !== 'unknown') {
                try {
                    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
                    let senderName = currentActiveContact;
                    if (messageElement && messageElement.classList.contains('sent')) {
                        senderName = userProfile.name;
                    }
                    
                    const { error } = await supabase
                        .from('pinned_messages')
                        .insert({
                            user_id: currentUser.id,
                            message_id: messageId,
                            message_text: messageText,
                            contact_name: currentActiveContact,
                            sender_name: senderName,
                            pinned_at: new Date().toISOString(),
                            is_viewed: false
                        });

                    if (!error) {
                        console.log('Message pinned successfully');
                        if (typeof pinMessage === 'function') {
                            pinMessage(messageText, messageId);
                        }
                    }
                } catch (error) {
                    console.log('Error pinning message:', error);
                }
            }
            break;
            
        case 'edit':
            // EDIT IN SUPABASE
            if (currentUser && messageId && messageId !== 'unknown') {
                if (typeof startEditMessage === 'function') {
                    await startEditMessage(message, messageText);
                }
            }
            break;
            
case 'delete':
    // Just show the modal, don't delete anything yet
    if (typeof deleteMessage === 'function') {
        deleteMessage(message);
    }
    break;
            
// Reply case removed - no longer needed
    }
}



function copyMessageText(text) {
    // Clean the text - remove HTML entities and extra whitespace
    let cleanText = text;
    
    // Decode HTML entities
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = text;
    cleanText = tempDiv.textContent || tempDiv.innerText || '';
    
    // Remove multiple spaces and trim
    cleanText = cleanText.replace(/\s+/g, ' ').trim();
    
    if (navigator.clipboard) {
        navigator.clipboard.writeText(cleanText).then(() => {
            console.log('Text copied to clipboard');
        });
    } else {
        const textArea = document.createElement('textarea');
        textArea.value = cleanText;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        console.log('Text copied using fallback method');
    }
}