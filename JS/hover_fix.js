// ==========================================
// FIX HOVER EFFECTS FOR CONTACTS AND CHANNELS
// ==========================================

console.log('Fixing hover effects...');

// Add consistent hover styles for all items
const hoverStyles = document.createElement('style');
hoverStyles.textContent = `
    /* Consistent hover effect for all conversation items */
    .conversation-item {
        position: relative;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        transition: all 0.2s ease;
        border-radius: 8px;
        margin: 2px 8px;
    }

    .conversation-item:hover {
        background: rgba(255, 255, 255, 0.08) !important;
        transform: translateX(2px);
    }

    .conversation-item:active {
        transform: translateX(0);
        background: rgba(255, 255, 255, 0.12) !important;
    }

    /* Active/selected state */
    .conversation-item.active {
        background: rgba(255, 255, 255, 0.15) !important;
    }

    .conversation-item.active:hover {
        background: rgba(255, 255, 255, 0.18) !important;
    }

    /* Server/Channel items - same hover effect */
    .server-item {
        position: relative;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        gap: 12px;
        cursor: pointer;
        transition: all 0.2s ease;
        border-radius: 8px;
        margin: 2px 8px;
    }

    .server-item:hover {
        background: rgba(255, 255, 255, 0.08) !important;
        transform: translateX(2px);
    }

    .server-item:active {
        transform: translateX(0);
        background: rgba(255, 255, 255, 0.12) !important;
    }

    .server-item.active {
        background: rgba(255, 255, 255, 0.15) !important;
    }

    /* Channel items in the server list */
    .channel-item {
        position: relative;
        padding: 8px 16px 8px 32px;
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        transition: all 0.2s ease;
        border-radius: 6px;
        margin: 2px 8px;
    }

    .channel-item:hover {
        background: rgba(255, 255, 255, 0.06) !important;
        transform: translateX(2px);
    }

    .channel-item:active {
        transform: translateX(0);
        background: rgba(255, 255, 255, 0.1) !important;
    }

    .channel-item.active {
        background: rgba(255, 255, 255, 0.12) !important;
    }

    /* Contact info text styling */
    .conversation-item .contact-info {
        flex: 1;
        overflow: hidden;
    }

    .conversation-item .contact-name {
        font-weight: 600;
        font-size: 15px;
        color: #e4e6eb;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .conversation-item:hover .contact-name {
        color: #ffffff;
    }

    .conversation-item .contact-last-message {
        font-size: 13px;
        color: #8b9398;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
    }

    /* Avatar hover effect */
    .conversation-item .user-avatar,
    .conversation-item .server-avatar {
        transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .conversation-item:hover .user-avatar,
    .conversation-item:hover .server-avatar {
        transform: scale(1.05);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    }

    /* Time stamp on hover */
    .conversation-item .contact-time {
        font-size: 11px;
        color: #72767d;
        transition: color 0.2s ease;
    }

    .conversation-item:hover .contact-time {
        color: #a0a4a8;
    }

    /* Smooth transitions for all interactive elements */
    #contacts-list {
        padding: 4px 0;
    }

    /* Remove any conflicting styles */
    .conversation-item:not(.active) {
        background: transparent !important;
    }

    /* Ensure server items have consistent styling */
    .server-item .server-avatar {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        font-size: 16px;
        color: white;
        flex-shrink: 0;
    }

    /* HIDE ONLINE INDICATORS COMPLETELY */
    .online-indicator {
        display: none !important;
        visibility: hidden !important;
        opacity: 0 !important;
    }

    /* ENSURE CHECKMARKS ARE VISIBLE */
    .checkmark-icon, .contact-checkmark {
        display: inline-block !important;
        visibility: visible !important;
        opacity: 1 !important;
    }

    .message.sent .checkmark-icon {
        display: inline-block !important;
        visibility: visible !important;
        opacity: 1 !important;
        width: 16px !important;
        height: 16px !important;
    }

    .message-status-icon {
        display: inline-flex !important;
        visibility: visible !important;
        opacity: 1 !important;
    }

    .message-status-icon img {
        display: inline-block !important;
        visibility: visible !important;
        opacity: 1 !important;
        width: 18px !important;
        height: 18px !important;
    }

    /* Badge positioning */
    .conversation-item .notification-badge {
        position: absolute;
        top: 8px;
        right: 16px;
        min-width: 18px;
        height: 18px;
        background: #ed4245;
        border-radius: 9px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 600;
        color: white;
        padding: 0 6px;
    }

    /* Prevent layout shift on hover */
    .conversation-item,
    .server-item,
    .channel-item {
        backface-visibility: hidden;
        -webkit-font-smoothing: antialiased;
    }
`;

document.head.appendChild(hoverStyles);

// Ensure hover effects work on dynamically added items
document.addEventListener('mouseover', function(e) {
    const item = e.target.closest('.conversation-item, .server-item, .channel-item');
    if (item) {
        // Hover effect is handled by CSS, but we can add additional effects here if needed
    }
});

// Fix any inline styles that might override hover effects
function fixInlineStyles() {
    const items = document.querySelectorAll('.conversation-item, .server-item');
    items.forEach(item => {
        // Remove inline background style if not active
        if (!item.classList.contains('active')) {
            item.style.background = '';
        }
    });
}

// Run fix after a delay to catch dynamically added items
setTimeout(fixInlineStyles, 1000);
setInterval(fixInlineStyles, 5000);

console.log('Hover effects fixed - consistent styling applied!');