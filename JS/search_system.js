// ==========================================
// MESSAGE SEARCH SYSTEM - COMPLETE FIXED VERSION
// ==========================================

/**
 * Initialize search button functionality
 */
function initializeSearchButton() {
    const searchBtn = document.getElementById('search-btn');
    if (searchBtn) {
                
        // Remove any existing event listeners by cloning
        const newSearchBtn = searchBtn.cloneNode(true);
        searchBtn.parentNode.replaceChild(newSearchBtn, searchBtn);
        
        // Add click handler with proper event handling
        newSearchBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
                        
            if (!currentActiveContact) {
                                return;
            }
            
            showSearchPanel();
        });

        // Make sure the button is always visible and clickable
        newSearchBtn.style.pointerEvents = 'auto';
        newSearchBtn.style.display = 'flex';
        newSearchBtn.style.visibility = 'visible';
    }
}

/**
 * Show search panel
 */
function showSearchPanel() {
    
    // Remove existing panel if exists
    let existingPanel = document.getElementById('search-panel');
    if (existingPanel) {
        // MEMORY LEAK FIX: Clean up event listeners before removing
        if (existingPanel._cleanup) {
            existingPanel._cleanup();
        }
        existingPanel.remove();
    }
    
    // Create search panel with fixed styling
    const searchPanel = document.createElement('div');
    searchPanel.id = 'search-panel';
    searchPanel.className = 'search-panel';
    searchPanel.innerHTML = `
        <div class="search-header">
            <div class="search-title">
                Search Messages
            </div>
            <div class="search-close" id="search-panel-close">
                <i class="fas fa-times"></i>
            </div>
        </div>
        <div class="search-input-container">
            <input type="text" class="search-message-input" id="search-message-input" placeholder="Search for messages..." maxlength="2000">
        </div>
        <div class="search-results" id="search-results">
            <div style="text-align: center; color: #97979f; padding: 40px 20px; font-size: 14px;">
                Type to search messages in this conversation
            </div>
        </div>
    `;
    document.body.appendChild(searchPanel);
    
    // Add the fixed CSS styling
    addSearchPanelCSS();
    
    // Setup search panel handlers
    setupSearchPanelHandlers(searchPanel);
    
    // Show panel
    setTimeout(() => {
        searchPanel.classList.add('show');
        document.getElementById('search-message-input').focus();
    }, 10);
}

/**
 * Add fixed CSS styling for search panel
 */
function addSearchPanelCSS() {
    // Remove existing search styles
    const existingStyles = document.getElementById('search-panel-styles');
    if (existingStyles) {
        existingStyles.remove();
    }
    
    const style = document.createElement('style');
    style.id = 'search-panel-styles';
    style.textContent = `
        /* Search Panel Styles - FIXED VERSION */
        .search-panel {
            position: fixed;
            top: 0;
            right: -320px;
            width: 320px;
            height: 100vh;
            background: #0a0a0a;
            backdrop-filter: blur(15px);
            z-index: 20000;
            transition: right 0.3s ease;
            border-left: 1px solid rgba(255, 255, 255, 0.1);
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
            color: var(--text-secondary);
            cursor: pointer;
            transition: color 0.2s ease;
            font-size: 18px;
            padding: 4px;
            border-radius: 4px;
        }
        
        .search-close:hover {
            color: var(--text-primary);
            background: rgba(255, 255, 255, 0.1);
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
        
        /* FIXED SCROLLBAR - GREY NOT WHITE */
        .search-results::-webkit-scrollbar {
            width: 8px;
        }
        
        .search-results::-webkit-scrollbar-track {
            background: transparent;
        }
        
/* VISIBLE GREY SCROLLBAR */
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
            transition: all 0.2s ease;
        }
        
        .search-result-item:hover {
            background: #2a2a2a;
            border-color: rgba(255, 255, 255, 0.2);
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
        
        /* Message highlighting in chat */
        .search-highlighted {
            background: rgba(251, 191, 36, 0.2) !important;
            border-radius: 8px !important;
            animation: searchHighlight 3s ease-out;
        }
        
        @keyframes searchHighlight {
            0% {
                background: rgba(251, 191, 36, 0.4) !important;
                transform: scale(1.02);
            }
            100% {
                background: rgba(251, 191, 36, 0.1) !important;
                transform: scale(1);
            }
        }
    `;
    document.head.appendChild(style);
}

/**
 * Setup search panel event handlers
 */
function setupSearchPanelHandlers(searchPanel) {
    // MEMORY LEAK FIX: Store handler references so we can clean them up
    const handleClickOutside = function(e) {
        if (searchPanel.classList.contains('show') && !searchPanel.contains(e.target)) {
            const searchBtn = document.getElementById('search-btn');
            if (!searchBtn || !searchBtn.contains(e.target)) {
                searchPanel.classList.remove('show');
            }
        }
    };

    const handleEscKey = function(e) {
        if (e.key === 'Escape' && searchPanel.classList.contains('show')) {
            searchPanel.classList.remove('show');
        }
    };

    // Close button handler with cleanup
    const closeBtn = document.getElementById('search-panel-close');
    const handleClose = () => {
        searchPanel.classList.remove('show');
    };
    closeBtn.addEventListener('click', handleClose);

    // Add event listeners
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleEscKey);

    // MEMORY LEAK FIX: Clean up event listeners when panel is removed
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            mutation.removedNodes.forEach((node) => {
                if (node === searchPanel) {
                    document.removeEventListener('click', handleClickOutside);
                    document.removeEventListener('keydown', handleEscKey);
                    closeBtn.removeEventListener('click', handleClose);
                    observer.disconnect();
                }
            });
        });
    });
    observer.observe(document.body, { childList: true });

    // Store cleanup function on the panel
    searchPanel._cleanup = () => {
        document.removeEventListener('click', handleClickOutside);
        document.removeEventListener('keydown', handleEscKey);
        closeBtn.removeEventListener('click', handleClose);
        observer.disconnect();
    };
    
    // Search functionality with real avatar loading
    const searchInput = document.getElementById('search-message-input');
    const searchResults = document.getElementById('search-results');
    let searchTimeout;

    searchInput.addEventListener('input', async function() {
        const searchTerm = this.value.trim();
        
        // Limit to 2000 characters maximum
        if (this.value.length > 2000) {
            this.value = this.value.substring(0, 2000);
            return;
        }
        
        // Clear previous timeout
        if (searchTimeout) {
            clearTimeout(searchTimeout);
        }
        
        // No minimum character requirement - search immediately
        if (searchTerm.length === 0) {
            searchResults.innerHTML = '<div style="text-align: center; color: #97979f; padding: 40px 20px; font-size: 14px;">Type to search messages in this conversation</div>';
            return;
        }
        
        // Debounce search
        searchTimeout = setTimeout(async () => {
            // Search in current chat messages
            const messages = await searchSupabaseMessages(searchTerm, currentActiveContact);
            await displaySearchResults(messages, searchTerm, searchResults);
        }, 300);
    });
}

/**
 * Search messages in Supabase database
 */
async function searchSupabaseMessages(searchTerm, contactName) {
    if (!currentUser || !contactName) return [];
    
    try {
        // Get contact profile
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (!contactProfile) return [];

        // Search messages
        const { data: messages } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${contactProfile.id}),and(sender_id.eq.${contactProfile.id},receiver_id.eq.${currentUser.id})`)
            .ilike('content', `%${searchTerm}%`)
            .order('created_at', { ascending: false })
            .limit(50);



        // Format messages
        return (messages || []).map(msg => ({
            id: msg.id,
            text: msg.content,
            username: msg.sender_id === currentUser.id ? 'You' : contactName,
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
            is_edited: msg.is_edited,
            contactProfile: contactProfile
        }));
            
    } catch (error) {
                return [];
    }
}

/**
 * Escape HTML to prevent XSS attacks
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Display search results with REAL AVATARS
 */
async function displaySearchResults(results, searchTerm, container) {
    if (results.length === 0) {
        container.innerHTML = '<div class="search-no-results">No messages found</div>';
        return;
    }

    // Get current user profile for avatar
    let currentUserProfile = null;
    try {
        const { data: userProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', window.currentUser.id)
            .single();

        currentUserProfile = userProfile;
    } catch (error) {
        console.log('Error loading user profile:', error);
    }

    const resultsHTML = await Promise.all(results.map(async result => {
        // SECURITY FIX: Escape user text to prevent XSS
        let displayText = escapeHtml(result.text);

        // Highlight search term AFTER escaping
        const escapedSearchTerm = escapeHtml(searchTerm);
        const regex = new RegExp(`(${escapedSearchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        displayText = displayText.replace(regex, '<span class="search-highlight">$1</span>');

        if (displayText.length > 100) {
            displayText = displayText.substring(0, 100) + '...';
        }
        
        // Format date and time properly
        const messageDate = result.messageDate || 'Unknown date';
        const messageTime = result.timestamp || 'Unknown time';
        
        // Determine avatar - REAL PROFILE PICTURES
        let avatarHTML = '';
        const isCurrentUser = result.senderId === currentUser.id;
        
        if (isCurrentUser) {
            // Current user's avatar
            if (currentUserProfile && currentUserProfile.profile_picture && currentUserProfile.profile_picture.trim() !== '') {
                // SECURITY FIX: Escape URL to prevent XSS
                const safeUrl = escapeHtml(currentUserProfile.profile_picture);
                avatarHTML = `
                    <div class="search-result-avatar" style="background-image: url('${safeUrl}'); color: transparent;"></div>
                `;
            } else {
                const initials = escapeHtml((currentUserProfile?.username || 'You')[0].toUpperCase());
                avatarHTML = `
                    <div class="search-result-avatar" style="background-color: #4a5568;">
                        ${initials}
                    </div>
                `;
            }
        } else {
            // Contact's avatar
            if (result.contactProfile && result.contactProfile.profile_picture && result.contactProfile.profile_picture.trim() !== '') {
                // SECURITY FIX: Escape URL to prevent XSS
                const safeUrl = escapeHtml(result.contactProfile.profile_picture);
                avatarHTML = `
                    <div class="search-result-avatar" style="background-image: url('${safeUrl}'); color: transparent;"></div>
                `;
            } else {
                const initials = escapeHtml((result.contactProfile?.username || result.username || 'U')[0].toUpperCase());
                avatarHTML = `
                    <div class="search-result-avatar" style="background-color: #4a5568;">
                        ${initials}
                    </div>
                `;
            }
        }
        
        // SECURITY FIX: Escape username to prevent XSS
        const safeUsername = escapeHtml(result.username);
        const safeMessageText = escapeHtml(result.text).replace(/`/g, '\\`').replace(/'/g, "\\'");

        return `
            <div class="search-result-item" onclick="jumpToMessageByText('${safeMessageText}')">
                ${avatarHTML}
                <div class="search-result-content">
                    <div class="search-result-header">
                        <div class="search-result-author">
                            ${safeUsername}
                            ${result.is_edited ? '<span style="font-size: 10px; color: #72767d; font-style: italic; margin-left: 6px;">(edited)</span>' : ''}
                        </div>
                        <div class="search-result-timestamp">
                            ${escapeHtml(messageDate)} at ${escapeHtml(messageTime)}
                        </div>
                    </div>
                    <div class="search-result-text">${displayText}</div>
                </div>
            </div>
        `;
    }));
    
    container.innerHTML = resultsHTML.join('');
}

/**
 * Jump to message by text from search results
 */
function jumpToMessageByText(messageText) {
    // Close search panel
    const searchPanel = document.getElementById('search-panel');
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
        // Use the same jump logic as pinned messages
        jumpToMessageElement(targetMessage);
    } else {
        showNotFound();
    }
}

/**
 * Jump to specific message element (shared with pins system)
 */
function jumpToMessageElement(messageElement) {
    if (!messageElement) return;
    
        
    // SMOOTH SCROLL WITHOUT LAYOUT ISSUES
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

    // SIMPLE HIGHLIGHT
    highlightMessage(messageElement);
}

/**
 * Find and highlight message (updated to use shared function)
 */
function findAndHighlightMessage(messageText) {
    const allMessages = document.querySelectorAll('.message .message-text');
    let targetMessage = null;
    
    for (const msgElement of allMessages) {
        if (msgElement.textContent.trim().includes(messageText.trim())) {
            targetMessage = msgElement.closest('.message');
            break;
        }
    }
    
    if (targetMessage) {
        jumpToMessageElement(targetMessage);
    } else {
        showNotFound();
    }
}

/**
 * Highlight message - NO LAYOUT CHANGES (shared function)
 */
function highlightMessage(messageElement) {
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
function showNotFound() {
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

/**
 * Enhanced search contacts functionality with highlighting
 */
function setupContactsSearch() {
    document.addEventListener('DOMContentLoaded', function() {
        // Wait for DOM to be fully loaded
        setTimeout(() => {
            const searchInput = document.getElementById('components-search__searchInputID--nCXdR');
            if (searchInput) {
                searchInput.addEventListener('input', function() {
                    const searchTerm = this.value.toLowerCase().trim();
                    const contacts = document.querySelectorAll('.conversation-item');
                    let visibleCount = 0;
                    
                    contacts.forEach(contact => {
                        const contactName = contact.dataset.name?.toLowerCase() || '';
                        const contactSpan = contact.querySelector('span');
                        const originalName = contact.dataset.name || '';

                        if (searchTerm.length === 0) {
                            contact.style.display = 'flex';
                            contact.style.backgroundColor = '';
                            // SECURITY FIX: Use textContent instead of innerHTML
                            if (contactSpan) contactSpan.textContent = originalName;
                            visibleCount++;
                        } else if (contactName.includes(searchTerm)) {
                            contact.style.display = 'flex';
                            contact.style.backgroundColor = 'rgba(0, 95, 168, 0.2)';

                            // SECURITY FIX: Safe highlighting without innerHTML
                            if (contactSpan) {
                                // Clear existing content
                                contactSpan.textContent = '';

                                // Find match position
                                const lowerOriginal = originalName.toLowerCase();
                                const matchIndex = lowerOriginal.indexOf(searchTerm);

                                if (matchIndex !== -1) {
                                    // Before match
                                    if (matchIndex > 0) {
                                        contactSpan.appendChild(document.createTextNode(originalName.substring(0, matchIndex)));
                                    }

                                    // Highlighted match
                                    const mark = document.createElement('mark');
                                    mark.style.cssText = 'background: #fbbf24; color: #000; padding: 2px 4px; border-radius: 3px;';
                                    mark.textContent = originalName.substring(matchIndex, matchIndex + searchTerm.length);
                                    contactSpan.appendChild(mark);

                                    // After match
                                    if (matchIndex + searchTerm.length < originalName.length) {
                                        contactSpan.appendChild(document.createTextNode(originalName.substring(matchIndex + searchTerm.length)));
                                    }
                                } else {
                                    contactSpan.textContent = originalName;
                                }
                            }
                            visibleCount++;
                        } else {
                            contact.style.display = 'none';
                            contact.style.backgroundColor = '';
                            // SECURITY FIX: Use textContent instead of innerHTML
                            if (contactSpan) contactSpan.textContent = originalName;
                        }
                    });
                });
            }
        }, 1000);
    });
}

/**
 * Setup search system initialization
 */
function setupSearchSystem() {
    // Initialize search button
    setTimeout(initializeSearchButton, 100);
    
    // Setup contacts search
    setupContactsSearch();

    console.log('Search system initialized');
}

// Make jump function available globally for consistency with pins
window.jumpToMessageElement = jumpToMessageElement;
window.highlightMessage = highlightMessage;
// Expose for dynamic button recreation
window.initializeSearchButton = initializeSearchButton;

