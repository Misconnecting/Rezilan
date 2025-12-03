// ==========================================
// CHANNEL SEARCH SYSTEM - SAME UI, CHANNEL LOGIC
// ==========================================

/**
 * Initialize channel search button functionality
 */
function initializeChannelSearchButton() {
    
    
    // Make function globally available
    window.showChannelSearchPanel = showChannelSearchPanel;
    
    
}

/**
 * Show channel search panel - SAME UI
 */
function showChannelSearchPanel() {
    
    
    // Remove existing panel if exists
    let existingPanel = document.getElementById('channel-search-panel');
    if (existingPanel) {
        if (existingPanel.classList.contains('show')) {
            existingPanel.classList.remove('show');
            return;
        } else {
            existingPanel.remove();
        }
    }
    
    // Create search panel with SAME UI
    const searchPanel = document.createElement('div');
    searchPanel.id = 'channel-search-panel';
    searchPanel.className = 'search-panel';
    
    const channelName = window.currentChannel?.name || 'this channel';
    
searchPanel.innerHTML = `
        <div class="search-header">
            <div class="search-title">
                Search Messages
            </div>
<div class="search-close" id="channel-search-panel-close">
                ×
            </div>
        </div>
<div class="search-input-container" style="position: relative;">
            <svg style="position: absolute; left: 35px; top: 50%; transform: translateY(-50%); width: 20px; height: 20px; pointer-events: none; opacity: 0.5;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input type="text" class="search-message-input" id="channel-search-message-input" placeholder="Search channel messages..." maxlength="2000" style="padding-left: 48px;">
        </div>
        <div class="search-results" id="channel-search-results">
            <div style="text-align: center; color: #97979f; padding: 40px 20px; font-size: 14px;">
                Type to search messages in this channel
            </div>
        </div>
    `;
    document.body.appendChild(searchPanel);
    
    // Add the SAME CSS styling
    addChannelSearchPanelCSS();
    
    // Setup search panel handlers
    setupChannelSearchPanelHandlers(searchPanel);
    
// Show panel - slide in smoothly
    setTimeout(() => {
        searchPanel.classList.add('show');
        setTimeout(() => {
            const input = document.getElementById('channel-search-message-input');
            if (input) input.focus();
        }, 100);
    }, 10);
}

/**
 * Add CSS styling - SAME AS CONTACT SEARCH
 */
function addChannelSearchPanelCSS() {
    const existingStyles = document.getElementById('channel-search-panel-styles');
    if (existingStyles) {
        existingStyles.remove();
    }
    
    const style = document.createElement('style');
    style.id = 'channel-search-panel-styles';
    style.textContent = `
        /* Channel Search Panel Styles - CLEAN UI WITH ANIMATIONS */
        .search-panel {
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
        }
        
        .search-panel.show {
            right: 0;
        }
        
        .search-header {
            padding: 16px 20px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #0a0a0a;
            backdrop-filter: blur(10px);
        }
        
        .search-title {
            font-weight: 600;
            font-size: 16px;
            color: var(--text-primary);
        }
        
.search-close {
            color: rgba(255, 255, 255, 0.5);
            cursor: pointer;
            font-size: 28px;
            padding: 4px 8px;
            border-radius: 4px;
            font-weight: 300;
            line-height: 1;
        }
        
        .search-close:hover {
            color: rgba(255, 255, 255, 0.9);
        }
        
        .search-input-container {
            padding: 16px 20px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            background: #0a0a0a;
        }
        
        .search-message-input {
            width: 100%;
            padding: 12px 16px;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 8px;
            color: var(--text-primary);
            font-size: 14px;
            outline: none;
            transition: all 0.2s ease;
        }
        
        .search-message-input:focus {
            border-color: rgba(255, 255, 255, 0.2);
            box-shadow: none;
            outline: none;
            background: rgba(255, 255, 255, 0.08);
        }
        
        .search-message-input::placeholder {
            color: rgba(255, 255, 255, 0.4);
        }
        
        .search-results {
            flex: 1;
            overflow-y: auto;
            padding: 16px 20px;
            max-height: calc(100vh - 200px);
            scrollbar-width: thin;
        }
        
        .search-results::-webkit-scrollbar {
            width: 8px;
        }
        
        .search-results::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.05);
        }
        
        .search-results::-webkit-scrollbar-thumb {
            background: #606060;
            border-radius: 4px;
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        
        .search-results::-webkit-scrollbar-thumb:hover {
            background: #707070;
        }
        
        .search-no-results {
            text-align: center;
            color: var(--text-secondary);
            font-size: 14px;
            margin-top: 40px;
            padding: 20px;
        }
        
.search-result-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 12px;
            margin-bottom: 8px;
            background: #1a1a1a;
            border-radius: 8px;
            border: 1px solid rgba(255, 255, 255, 0.1);
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            transform: translateX(0);
        }
        
        .search-result-item:hover {
            background: #2a2a2a;
            border-color: rgba(255, 255, 255, 0.3);
            transform: translateX(4px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        }
        
        .search-result-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 16px;
            background-color: #4a5568;
            border: none;
            outline: none;
        }
        
        .search-result-content {
            flex: 1;
            min-width: 0;
        }
        
        .search-result-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 4px;
        }
        
        .search-result-author {
            font-weight: 500;
            font-size: 13px;
            color: var(--text-primary);
        }
        
        .search-result-timestamp {
            font-size: 11px;
            color: var(--text-secondary);
        }
        
        .search-result-text {
            color: var(--text-secondary);
            font-size: 12px;
            line-height: 1.3;
            word-break: break-word;
        }
        
        .search-highlight {
            background: #fbbf24;
            color: #000;
            padding: 1px 2px;
            border-radius: 2px;
        }
    `;
    document.head.appendChild(style);
}

/**
 * Setup channel search panel event handlers
 */
function setupChannelSearchPanelHandlers(searchPanel) {
    // Close button handler
    document.getElementById('channel-search-panel-close').addEventListener('click', () => {
        searchPanel.classList.remove('show');
    });
    
    // Click outside to close
    document.addEventListener('click', function(e) {
        if (searchPanel.classList.contains('show') && !searchPanel.contains(e.target)) {
            const searchBtn = document.getElementById('search-btn');
            if (!searchBtn || !searchBtn.contains(e.target)) {
                searchPanel.classList.remove('show');
            }
        }
    });
    
    // ESC key to close
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && searchPanel.classList.contains('show')) {
            searchPanel.classList.remove('show');
        }
    });
    
    // Search functionality for CHANNELS
    const searchInput = document.getElementById('channel-search-message-input');
    const searchResults = document.getElementById('channel-search-results');
    let searchTimeout;

    searchInput.addEventListener('input', async function() {
        const searchTerm = this.value.trim();
        
        if (this.value.length > 2000) {
            this.value = this.value.substring(0, 2000);
            return;
        }
        
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        if (searchTerm.length === 0) {
            searchResults.innerHTML = `<div style="text-align: center; color: #97979f; padding: 40px 20px; font-size: 14px;">Type to search messages in this channel</div>`;
            return;
        }
        
        searchTimeout = setTimeout(async () => {
            const messages = await searchChannelMessages(searchTerm);
            await displayChannelSearchResults(messages, searchTerm, searchResults);
        }, 300);
    });
}

/**
 * Search messages in CHANNEL using Supabase
 */
async function searchChannelMessages(searchTerm) {
    if (!window.currentUser || !window.currentChannel) return [];
    
    try {
        
        
        // Search in channel_messages table
        const { data: messages, error } = await supabase
            .from('channel_messages')
            .select('*, profiles:sender_id (id, username, profile_picture)')
            .eq('channel_id', window.currentChannel.id)
            .ilike('content', `%${searchTerm}%`)
            .order('created_at', { ascending: false })
            .limit(50);
        
        if (error) {
            
            return [];
        }
        
        
        
        // Format messages
        return (messages || []).map(msg => ({
            id: msg.id,
            text: msg.content,
            username: msg.profiles?.username || 'Unknown User',
            senderId: msg.sender_id,
            timestamp: new Date(msg.created_at).toLocaleTimeString('en-US', { 
                hour: 'numeric', 
                minute: '2-digit', 
                hour12: true 
            }),
            createdAt: msg.created_at,
            messageDate: new Date(msg.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            }),
            profile: msg.profiles
        }));
            
    } catch (error) {
        
        return [];
    }
}

/**
 * Display channel search results - SAME UI
 */
async function displayChannelSearchResults(results, searchTerm, container) {
    if (results.length === 0) {
        container.innerHTML = '<div class="search-no-results">No messages found</div>';
        return;
    }
    
    const resultsHTML = results.map(result => {
        let displayText = result.text;
        
        // Highlight search term
        const regex = new RegExp(`(${searchTerm})`, 'gi');
        displayText = displayText.replace(regex, '<span class="search-highlight">$1</span>');
        
        if (displayText.length > 100) {
            displayText = displayText.substring(0, 100) + '...';
        }
        
        const messageDate = result.messageDate || 'Unknown date';
        const messageTime = result.timestamp || 'Unknown time';
        
        // Avatar HTML
        let avatarHTML = '';
        if (result.profile && result.profile.profile_picture && result.profile.profile_picture.trim() !== '') {
            avatarHTML = `
                <div class="search-result-avatar" style="background-image: url('${result.profile.profile_picture}'); color: transparent;"></div>
            `;
        } else {
            const initials = (result.username || 'U')[0].toUpperCase();
            avatarHTML = `
                <div class="search-result-avatar" style="background-color: #4a5568;">
                    ${initials}
                </div>
            `;
        }
        
        return `
            <div class="search-result-item" onclick="jumpToChannelMessageByText(\`${result.text.replace(/`/g, '\\`')}\`)">
                ${avatarHTML}
                <div class="search-result-content">
                    <div class="search-result-header">
                        <div class="search-result-author">
                            ${result.username}
                        </div>
                        <div class="search-result-timestamp">
                            ${messageDate} at ${messageTime}
                        </div>
                    </div>
                    <div class="search-result-text">${displayText}</div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = resultsHTML;
}

/**
 * Jump to channel message by text
 */
function jumpToChannelMessageByText(messageText) {
    // Close search panel
    const searchPanel = document.getElementById('channel-search-panel');
    if (searchPanel) {
        searchPanel.classList.remove('show');
    }
    
    // Find the message by text content
    const allMessages = document.querySelectorAll('.message .message-text');
    let targetMessage = null;
    
    for (const msgElement of allMessages) {
        if (msgElement.textContent.trim() === messageText.trim()) {
            targetMessage = msgElement.closest('.message');
            break;
        }
    }
    
    if (targetMessage) {
        jumpToChannelMessageElement(targetMessage);
    } else {
        showChannelSearchNotFound();
    }
}

/**
 * Jump to specific channel message element
 */
function jumpToChannelMessageElement(messageElement) {
    if (!messageElement) return;
    
    
    
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        const messageRect = messageElement.getBoundingClientRect();
        const containerRect = messagesContainer.getBoundingClientRect();
        
        const scrollTop = messagesContainer.scrollTop;
        const messageTop = messageRect.top - containerRect.top;
        const targetScrollTop = scrollTop + messageTop - (containerRect.height / 2);
        
        messagesContainer.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: 'smooth'
        });
    }
    
    highlightChannelMessage(messageElement);
}

/**
 * Highlight channel message
 */
function highlightChannelMessage(messageElement) {
    // Clear existing highlights
    document.querySelectorAll('.message').forEach(msg => {
        msg.style.backgroundColor = '';
        msg.style.border = '';
    });
    
    // Simple highlight
    messageElement.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
    messageElement.style.border = '1px solid rgba(0, 95, 168, 0.5)';
    
    // Remove after 3 seconds
    setTimeout(() => {
        messageElement.style.backgroundColor = '';
        messageElement.style.border = '';
    }, 3000);
}

/**
 * Show not found notification
 */
function showChannelSearchNotFound() {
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

// Make functions globally available
window.showChannelSearchPanel = showChannelSearchPanel;
window.jumpToChannelMessageElement = jumpToChannelMessageElement;
window.highlightChannelMessage = highlightChannelMessage;

// Initialize on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeChannelSearchButton);
} else {
    setTimeout(initializeChannelSearchButton, 1000);
}

