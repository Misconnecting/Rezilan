// ==========================================
// HEADER AVATAR MANAGER
// Ensures avatar appears for both contacts and channels
// ==========================================

(function() {
    console.log('🎯 Header Avatar Manager loading...');

    // Function to update the header avatar based on current context
    async function updateHeaderAvatar() {
        const chatHeader = document.getElementById('chat-header');
        const chatHeaderName = document.getElementById('chat-header-name');
        const chatHeaderAvatar = document.getElementById('chat-header-avatar');

        if (!chatHeader || !chatHeaderName || !chatHeaderAvatar) {
            return;
        }

        // Check if header is visible
        if (chatHeader.style.display === 'none') {
            return;
        }

        const headerText = chatHeaderName.textContent.trim();
        if (!headerText) {
            return;
        }

        console.log('🔄 Updating header avatar for:', headerText);

        // IMPORTANT: Check if avatar is already properly set by unified_avatar_system
        // Don't interfere if it has valid content (either background image or initials)
        const hasBackgroundImage = chatHeaderAvatar.style.backgroundImage &&
                                   chatHeaderAvatar.style.backgroundImage !== 'none' &&
                                   chatHeaderAvatar.style.backgroundImage !== '';
        const hasInitials = chatHeaderAvatar.textContent &&
                           chatHeaderAvatar.textContent.trim() !== '';
        const hasDataInitials = chatHeaderAvatar.getAttribute('data-initials');

        // If avatar is already set with initials or image, don't interfere
        if ((hasInitials || hasBackgroundImage) && hasDataInitials) {
            console.log('✅ Avatar already set by unified system, skipping update');
            return;
        }

        // Clear existing content only if we need to update
        chatHeaderAvatar.innerHTML = '';
        chatHeaderAvatar.style.display = 'flex';

        // Check if it's a channel (starts with #)
        if (headerText.startsWith('#')) {
            // Channel avatar
            chatHeaderAvatar.style.cssText = `
                width: 40px !important;
                height: 40px !important;
                border-radius: 50% !important;
                background: #4caf50 !important;
                color: white !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                font-weight: 600 !important;
                font-size: 20px !important;
                flex-shrink: 0 !important;
            `;
            chatHeaderAvatar.textContent = '#';
            console.log('✅ Channel avatar set for:', headerText);
        } else {
            // Contact avatar - try to use the unified avatar system
            if (typeof window.setAvatar === 'function') {
                await window.setAvatar(chatHeaderAvatar, headerText);
                console.log('✅ Contact avatar set using setAvatar for:', headerText);
            } else if (typeof window.createInitialAvatar === 'function') {
                await window.createInitialAvatar(chatHeaderAvatar, headerText);
                console.log('✅ Contact avatar set using createInitialAvatar for:', headerText);
            } else {
                // Fallback - create initials (use only first initial to match Contacts.html)
                const initials = headerText[0].toUpperCase();
                chatHeaderAvatar.style.cssText = `
                    width: 40px !important;
                    height: 40px !important;
                    border-radius: 50% !important;
                    background: #6B7280 !important;
                    background-color: #6B7280 !important;
                    background-image: none !important;
                    color: white !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    font-weight: 600 !important;
                    font-size: 16px !important;
                    flex-shrink: 0 !important;
                    text-indent: 0 !important;
                    overflow: visible !important;
                    opacity: 1 !important;
                    visibility: visible !important;
                    text-align: center !important;
                    line-height: 1 !important;
                `;
                chatHeaderAvatar.textContent = initials;
                console.log('✅ Fallback avatar (initials) set for:', headerText);
            }
        }
    }

    // Watch for changes in the header
    function watchHeaderChanges() {
        const chatHeaderName = document.getElementById('chat-header-name');
        if (!chatHeaderName) {
            setTimeout(watchHeaderChanges, 500);
            return;
        }

        // Create observer to watch for text changes
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList' || mutation.type === 'characterData') {
                    updateHeaderAvatar();
                }
            });
        });

        // Observe the header name element
        observer.observe(chatHeaderName, {
            childList: true,
            characterData: true,
            subtree: true
        });

        // Also watch the chat header for visibility changes
        const chatHeader = document.getElementById('chat-header');
        if (chatHeader) {
            const headerObserver = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                        updateHeaderAvatar();
                    }
                });
            });

            headerObserver.observe(chatHeader, {
                attributes: true,
                attributeFilter: ['style']
            });
        }

        console.log('✅ Header avatar watcher initialized');
    }

    // Override functions that might change the header
    function interceptHeaderUpdates() {
        // Intercept selectContact if it exists
        const originalSelectContact = window.selectContact;
        if (originalSelectContact) {
            window.selectContact = async function(...args) {
                const result = await originalSelectContact.apply(this, args);
                setTimeout(updateHeaderAvatar, 100);
                return result;
            };
        }

        // Intercept any server/channel selection functions
        const originalLoadServerChannels = window.loadServerChannels;
        if (originalLoadServerChannels) {
            window.loadServerChannels = async function(...args) {
                const result = await originalLoadServerChannels.apply(this, args);
                setTimeout(updateHeaderAvatar, 100);
                return result;
            };
        }

        // Add click listener for any conversation items
        document.addEventListener('click', function(e) {
            const conversationItem = e.target.closest('.conversation-item');
            const serverItem = e.target.closest('.server-item');
            const channelItem = e.target.closest('.channel-item');

            if (conversationItem || serverItem || channelItem) {
                setTimeout(updateHeaderAvatar, 200);
            }
        }, true);
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            watchHeaderChanges();
            interceptHeaderUpdates();
            updateHeaderAvatar();
        });
    } else {
        watchHeaderChanges();
        interceptHeaderUpdates();
        updateHeaderAvatar();
    }

    // Export function for manual updates
    window.updateHeaderAvatar = updateHeaderAvatar;

    console.log('✅ Header Avatar Manager loaded');
})();