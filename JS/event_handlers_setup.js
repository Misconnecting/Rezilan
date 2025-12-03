// ==========================================
// COMPLETE WORKING EVENT HANDLERS SETUP - FIXED FOR CHANNELS
// ==========================================

// Prevent multiple initializations
if (!window.eventHandlersInitialized) {
    window.eventHandlersInitialized = true;

function setupMessageInputHandlers() {
    
    const messageInput = document.getElementById('message-input');
    if (!messageInput) {
        console.log('Message input not found, retrying...');
        setTimeout(setupMessageInputHandlers, 500);
        return;
    }

    // Store reference globally for other functions
    if (!window.elements) window.elements = {};
    window.elements.messageInput = messageInput;

    // Clean up existing handlers completely
    if (messageInput.hasAttribute('data-handlers-attached')) {
        console.log('Handlers already attached, skipping');
        return;
    }

    // Clone element to remove all event listeners
    const newMessageInput = messageInput.cloneNode(true);
    messageInput.parentNode.replaceChild(newMessageInput, messageInput);
    
    // Update global reference
    window.elements.messageInput = newMessageInput;

    // Add fresh event listeners
    newMessageInput.addEventListener('keydown', handleMessageKeydown, { passive: false });
    newMessageInput.addEventListener('input', handleMessageInput, { passive: true });
    newMessageInput.addEventListener('focus', handleMessageFocus, { passive: true });
    
    // Mark as having handlers attached
    newMessageInput.setAttribute('data-handlers-attached', 'true');
    console.log('Message input handlers setup complete');
}

function handleMessageKeydown(e) {
    // Only handle Enter key
    if (e.key !== 'Enter') return;
    
    // Allow Shift+Enter for new lines
    if (e.shiftKey) return;
    
    // Prevent default form submission
    e.preventDefault();
    e.stopPropagation();
    
    // Get the message text
    const messageInput = e.target || document.getElementById('message-input');
    if (!messageInput) return;
    
    const messageText = messageInput.value.trim();
    if (!messageText) return;
    
    // CRITICAL FIX: Check if we're in a contact OR channel
    const activeContact = window.currentActiveContact;
    const inChannel = window.currentChannelId || window.activeChannelId || window.currentChannel;
    
    // Must be in either a contact chat OR a channel
    if (!activeContact && !inChannel) {
        console.log('No active contact or channel, cannot send message');
        return;
    }

    // Call sendMessage IMMEDIATELY
    if (typeof window.sendMessage === 'function') {
        window.sendMessage();
    } else if (typeof sendMessage === 'function') {
        sendMessage();
    } else {
        console.log('sendMessage function not available');
    }
}

// Add this function to prevent stuck sending flags
function resetSendingFlags() {
    if (window.isSendingMessage) {
        console.log('Resetting stuck sending flags');
        window.isSendingMessage = false;
        window.lastSendTime = null;
    }
}

// Reset flags every 5 seconds as a safety measure
setInterval(resetSendingFlags, 5000);

// Also reset on page focus
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        resetSendingFlags();
    }
});

/**
 * Handle input events for auto-resize and character count
 */
function handleMessageInput(e) {
    const input = e.target;
    
    // Auto-resize textarea
    input.style.height = 'auto';
    const newHeight = Math.min(input.scrollHeight, 120); // Max height
    input.style.height = newHeight + 'px';
    
    // Character limit (2000 characters)
    if (input.value.length > 2000) {
        input.value = input.value.substring(0, 2000);
        showError('Message too long. Maximum 2000 characters.');
    }
    
    // Update send button state
    const sendBtn = document.getElementById('send-btn');
    const sendIcon = document.getElementById('send-icon');
    
    if (sendBtn && sendIcon) {
        const hasText = input.value.trim().length > 0;
        
        // Only update if state actually changed
        const currentlyActive = sendBtn.classList.contains('active');
        if (hasText !== currentlyActive) {
            if (hasText) {
                sendBtn.classList.add('active');
                sendIcon.classList.add('show');
            } else {
                sendBtn.classList.remove('active');
                sendIcon.classList.remove('show');
            }
        }
    }
}

/**
 * Handle focus events to ensure chat stays visible
 */
function handleMessageFocus(e) {
    // Keep chat interface visible when typing
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
}

/**
 * Setup send button handler - FIXED TO ACTUALLY CALL sendMessage()
 */
function setupSendButtonHandler() {

    const sendBtn = document.getElementById('send-btn');
    const sendIcon = document.getElementById('send-icon');

    // Try both possible button IDs
    const sendButton = sendBtn || sendIcon;

    if (sendButton) {
        // CRITICAL FIX: Check if handler already attached to prevent duplicates
        if (sendButton.dataset.sendHandlerAttached === 'true') {
            console.log('Send button handler already attached, skipping');
            return;
        }
        sendButton.dataset.sendHandlerAttached = 'true';

        sendButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();

            const messageInput = document.getElementById('message-input') || window.elements?.messageInput;
            if (!messageInput) {
                console.log('Message input not found');
                return;
            }
            
            const messageText = messageInput.value.trim();
            if (!messageText) {
                console.log('No message text');
                return;
            }
            
            // Check if we're in a contact OR channel
            const activeContact = window.currentActiveContact;
            const inChannel = window.currentChannelId || window.activeChannelId || window.currentChannel;

            if (!activeContact && !inChannel) {
                console.log('No active contact or channel');
                return;
            }

            // Reset any stuck flags
            window.isSendingMessage = false;

            // Call sendMessage directly
            console.log('Send button clicked, calling sendMessage');
            if (typeof window.sendMessage === 'function') {
                window.sendMessage();
            } else if (typeof sendMessage === 'function') {
                sendMessage();
            } else {
                console.log('sendMessage function not found');
            }
        });
    }
}

/**
 * Setup file attachment handler
 */
function setupFileAttachmentHandler() {
    const attachBtn = document.getElementById('attach-file-btn');
    if (attachBtn) {
        attachBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Create file input
            const fileInput = document.createElement('input');
            fileInput.type = 'file';
            fileInput.multiple = true;
            fileInput.accept = 'image/*,video/*,audio/*,.pdf,.doc,.docx';
            
            fileInput.addEventListener('change', function(e) {
                const files = Array.from(e.target.files);
                console.log('Files selected:', files.length);
                if (files.length > 0) {
                    handleFileSelection(files);
                }
            });

            fileInput.click();
        });
    }
}

/**
 * Handle file selection for attachments
 */
function handleFileSelection(files) {
        
    // Add files to pending attachments
    if (!window.pendingFiles) {
        window.pendingFiles = [];
    }
    
    files.forEach(file => {
        if (file.size > 10 * 1024 * 1024) { // 10MB limit
            showError(`File "${file.name}" is too large. Maximum size is 10MB.`);
            return;
        }

        window.pendingFiles.push({
            file: file,
            name: file.name,
            type: file.type.startsWith('image/') ? 'image' : 'document',
            size: file.size
        });
    });

    // Update file preview
    console.log('Files added to pending:', window.pendingFiles.length);
    if (typeof updateFilePreview === 'function') {
        updateFilePreview();
    }
}

/**
 * Setup emoji picker handler
 */
function setupEmojiPickerHandler() {
    const emojiBtn = document.getElementById('emoji-btn');
    if (emojiBtn) {
        emojiBtn.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Emoji picker button clicked');

            // Toggle emoji picker
            const emojiPicker = document.getElementById('emoji-picker');
            if (emojiPicker) {
                emojiPicker.classList.toggle('show');
            } else {
                // Create simple emoji picker
                createEmojiPicker();
            }
        });
    }
}

/**
 * Create simple emoji picker
 */
function createEmojiPicker() {
    const emojis = ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '😴', '🤤', '😪', '😵', '🤐', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾'];
    
    const picker = document.createElement('div');
    picker.id = 'emoji-picker';
    picker.className = 'emoji-picker';
    picker.style.cssText = `
        position: absolute;
        bottom: 60px;
        left: 50px;
        width: 300px;
        height: 200px;
        background: #2a2a2a;
        border: 1px solid #444;
        border-radius: 8px;
        padding: 10px;
        display: grid;
        grid-template-columns: repeat(8, 1fr);
        gap: 5px;
        overflow-y: auto;
        z-index: 1000;
    `;
    
    emojis.forEach(emoji => {
        const emojiBtn = document.createElement('button');
        emojiBtn.textContent = emoji;
        emojiBtn.style.cssText = `
            background: transparent;
            border: none;
            font-size: 20px;
            cursor: pointer;
            padding: 5px;
            border-radius: 4px;
        `;
        emojiBtn.onmouseover = () => emojiBtn.style.background = '#444';
        emojiBtn.onmouseout = () => emojiBtn.style.background = 'transparent';
        emojiBtn.onclick = () => {
            const messageInput = document.getElementById('message-input');
            if (messageInput) {
                messageInput.value += emoji;
                messageInput.focus();
            }
            picker.remove();
        };
        picker.appendChild(emojiBtn);
    });

    document.body.appendChild(picker);
    
    // Close picker when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closePicker(e) {
            if (!picker.contains(e.target) && e.target.id !== 'emoji-btn') {
                picker.remove();
                document.removeEventListener('click', closePicker);
            }
        });
    }, 100);
}

/**
 * Show error message to user
 */
function showError(message) {
        
    // Remove existing error
    const existingError = document.getElementById('error-message');
    if (existingError) {
        existingError.remove();
    }
    
    // Create error element
    const errorDiv = document.createElement('div');
    errorDiv.id = 'error-message';
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        animation: slideInRight 0.3s ease;
    `;
    errorDiv.textContent = message;
    
    document.body.appendChild(errorDiv);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.remove();
        }
    }, 4000);
}

/**
 * Initialize all event handlers
 */
function initializeEventHandlers() {
        
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeEventHandlers);
        return;
    }
    
    // Initialize message input handlers
    setupMessageInputHandlers();
    
    // Initialize other handlers
    setupSendButtonHandler();
    setupFileAttachmentHandler();
    setupEmojiPickerHandler();
    
    // Initialize global variables if needed
    if (!window.elements) window.elements = {};
    if (!window.pendingFiles) window.pendingFiles = [];
    if (!window.isSendingMessage) window.isSendingMessage = false;
    
    // Add CSS animations
    addEventHandlerStyles();

    console.log('All event handlers initialized');
}

/**
 * Add required CSS styles for handlers
 */
function addEventHandlerStyles() {
    if (document.getElementById('event-handler-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'event-handler-styles';
    style.textContent = `
        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        
        .emoji-picker {
            box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        }
        
        .emoji-picker::-webkit-scrollbar {
            width: 6px;
        }
        
        .emoji-picker::-webkit-scrollbar-track {
            background: #444;
        }
        
        .emoji-picker::-webkit-scrollbar-thumb {
            background: #666;
            border-radius: 3px;
        }
        
        #send-btn.active {
            background-color: #3390ec !important;
            opacity: 1 !important;
        }
    `;
    
    document.head.appendChild(style);
}

// Auto-initialize when script loads
initializeEventHandlers();

// Make functions globally available for debugging
window.debugEventHandlers = {
    reinitialize: initializeEventHandlers,
    test: () => {
        console.log('Event handlers test function called');
    },
    sendTest: () => {
        const input = document.getElementById('message-input');
        if (input) {
            input.value = 'Test message from debug';
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        }
    }
};

console.log('Event handlers setup completed');

} // Close the initialization check