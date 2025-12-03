// ==========================================
// UNIFIED NOTIFICATION SYSTEM - REFACTORED
// ==========================================

const NotificationSystem = {
    // Configuration
    config: {
        badgeColor: '#3390ec',
        friendRequestBadgeColor: '#ef4444',
        maxDisplayCount: 99,
        checkInterval: 5000, // Changed from 1000ms to 5000ms to reduce load
    },

    intervals: {
        friendRequests: null
    },

    // ==========================================
    // MESSAGE BADGES
    // ==========================================

    /**
     * Show notification badge for a contact
     * @param {string} contactName - The contact username
     * @param {number} count - Number to increment badge by (default 1)
     */
    async showBadge(contactName, count = 1) {
        
        const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
        if (!contactElement) {
            console.log('Contact element not found for badge:', contactName);
            return;
        }

        // Don't show badge if currently viewing this contact
        if (currentActiveContact === contactName) {
            console.log('Not showing badge for active contact:', contactName);
            this.removeBadgeFromElement(contactElement);
            return;
        }

        let finalCount = count;

        try {
            // Get current count from database
            const { data: existing } = await supabase
                .from('unread_notifications')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('contact_username', contactName)
                .single();

            if (existing) {
                finalCount = existing.unread_count + count;
            }

            // Save to database
            await supabase
                .from('unread_notifications')
                .upsert({
                    user_id: currentUser.id,
                    contact_username: contactName,
                    unread_count: finalCount,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }, { onConflict: 'user_id,contact_username' });

        } catch (error) {
            console.log('Error updating badge count:', error);
        }

        // Update or create badge UI
        this.updateBadgeUI(contactElement, finalCount);
    },

    /**
     * Hide notification badge for a contact
     * @param {string} contactName - The contact username
     */
    async hideBadge(contactName) {
        
        const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
        if (contactElement) {
            this.removeBadgeFromElement(contactElement);
        }

        // Remove from database
        try {
            const { error } = await supabase
                .from('unread_notifications')
                .delete()
                .eq('user_id', currentUser.id)
                .eq('contact_username', contactName);

            if (!error) {
                console.log('Badge removed from database for:', contactName);
            }
        } catch (error) {
            console.log('Error removing badge:', error);
        }
    },

    /**
     * Update badge count for a contact
     * @param {string} contactName - The contact username
     * @param {number} count - The new count (if 0 or less, badge is hidden)
     */
    async updateBadgeCount(contactName, count) {
        if (count <= 0) {
            await this.hideBadge(contactName);
            return;
        }

        await this.showBadge(contactName, 0);
    },

    /**
     * Load all badges from database on startup
     */
    async loadAllBadges() {
        if (!currentUser) return;

        try {
            console.log('Loading all badges from database');
            const { data: badges } = await supabase
                .from('unread_notifications')
                .select('*')
                .eq('user_id', currentUser.id);

            if (badges && badges.length > 0) {
                badges.forEach(badge => {
                    const contactElement = document.querySelector(`.conversation-item[data-name="${badge.contact_username}"]`);
                    if (contactElement && currentActiveContact !== badge.contact_username) {
                        this.updateBadgeUI(contactElement, badge.unread_count);
                    }
                });
            } else {
                console.log('No badges to load');
            }
        } catch (error) {
            console.log('Error loading badges:', error);
        }
    },

    /**
     * Clear all badges for current user
     */
    async clearAllBadges() {
        if (!currentUser) return;

        try {
            // Remove from database
            await supabase
                .from('unread_notifications')
                .delete()
                .eq('user_id', currentUser.id);

            // Remove from UI
            document.querySelectorAll('.message-notification-badge').forEach(badge => {
                badge.remove();
            });
        } catch (error) {
            console.log('Error clearing all badges:', error);
        }
    },

    /**
     * Cleanup stuck badges on startup
     */
    async cleanupStuckBadges() {
        setTimeout(async () => {
            if (currentUser) {
                console.log('Cleaning up stuck badges');
                const { data: badges } = await supabase
                    .from('unread_notifications')
                    .select('*')
                    .eq('user_id', currentUser.id);

                if (badges) {
                    for (const badge of badges) {
                        if (currentActiveContact === badge.contact_username || badge.unread_count <= 0) {
                            await supabase
                                .from('unread_notifications')
                                .delete()
                                .eq('user_id', currentUser.id)
                                .eq('contact_username', badge.contact_username);
                            console.log('Removed stuck badge for:', badge.contact_username);
                        }
                    }
                }
            }
        }, 2000);
    },

    // ==========================================
    // UI HELPER METHODS
    // ==========================================

    /**
     * Update or create badge UI element
     * @param {HTMLElement} contactElement - The contact list item element
     * @param {number} count - The badge count to display
     */
    updateBadgeUI(contactElement, count) {
        let badge = contactElement.querySelector('.message-notification-badge');

        if (badge) {
            // Update existing badge
            badge.textContent = this.formatBadgeCount(count);
        } else {
            // Create new badge
            badge = this.createBadgeElement(count, this.config.badgeColor);
            contactElement.style.position = 'relative';
            contactElement.appendChild(badge);
        }
    },

    /**
     * Remove badge from element
     * @param {HTMLElement} element - The element to remove badge from
     */
    removeBadgeFromElement(element) {
        element.querySelectorAll('.message-notification-badge, [style*="3390ec"]').forEach(badge => {
            badge.remove();
        });
    },

    /**
     * Create a badge DOM element
     * @param {number} count - The count to display
     * @param {string} color - Background color for the badge
     * @returns {HTMLElement} The created badge element
     */
    createBadgeElement(count, color) {
        const badge = document.createElement('div');
        badge.className = 'message-notification-badge';
        badge.style.cssText = `
            position: absolute !important;
            top: 38px !important;
            right: 8px !important;
            background: ${color} !important;
            color: white !important;
            border-radius: 50% !important;
            min-width: 24px !important;
            height: 24px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-size: 14px !important;
            font-weight: 600 !important;
            z-index: 9999 !important;
            border: none !important;
            visibility: visible !important;
            opacity: 1 !important;
        `;
        badge.textContent = this.formatBadgeCount(count);
        return badge;
    },

    /**
     * Format badge count for display
     * @param {number} count - The count to format
     * @returns {string} Formatted count string
     */
    formatBadgeCount(count) {
        return count > this.config.maxDisplayCount ? `${this.config.maxDisplayCount}+` : count.toString();
    },

    // ==========================================
    // FRIEND REQUEST BADGES
    // ==========================================

    /**
     * Check for pending friend requests and update badge
     */
    async checkFriendRequests() {
        if (!currentUser) return;

        try {
            const { data: requests } = await supabase

            const requestCount = (requests || []).length;
            
            const contactsButton = document.getElementById('bottom-contacts-btn') ||
                                  document.getElementById('contacts-button');

            if (contactsButton) {
                if (requestCount > 0) {
                    this.showFriendRequestBadge(contactsButton, requestCount);
                } else {
                    this.hideFriendRequestBadge(contactsButton);
                }
            }
        } catch (error) {
                    }
    },

    /**
     * Show friend request badge on contacts button
     * @param {HTMLElement} button - The contacts button element
     * @param {number} count - Number of pending requests
     */
    showFriendRequestBadge(button, count) {
        let badge = button.querySelector('.contacts-notification');

        if (!badge) {
            badge = document.createElement('div');
            badge.className = 'contacts-notification';
            badge.style.cssText = `
                position: absolute;
                top: -5px;
                right: -5px;
                background: ${this.config.friendRequestBadgeColor};
                color: white;
                border-radius: 50%;
                min-width: 18px;
                height: 18px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 11px;
                font-weight: 600;
                z-index: 1000;
            `;
            button.style.position = 'relative';
            button.appendChild(badge);
        }

        badge.textContent = count;
        badge.classList.add('show');
            },

    /**
     * Hide friend request badge from contacts button
     * @param {HTMLElement} button - The contacts button element
     */
    hideFriendRequestBadge(button) {
        const badge = button.querySelector('.contacts-notification');
        if (badge) {
            badge.classList.remove('show');
            badge.remove();
        }
    },

    /**
     * Setup friend request notifications with real-time updates
     */
    setupFriendRequestNotifications() {
        
        // Check immediately
        this.checkFriendRequests();

        // Set up real-time listener
        supabase
            .channel('friend-requests')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'friend_requests' },
                () => {
                    console.log('Friend request update detected');
                    this.checkFriendRequests();
                }
            )
            .subscribe();

        // Periodic check (reduced from 1s to 5s to prevent memory issues)
        this.intervals.friendRequests = setInterval(() => {
            this.checkFriendRequests();
        }, this.config.checkInterval);
    },

    /**
     * Handle friend request acceptance
     * @param {string} requestId - The friend request ID
     * @param {string} senderUsername - The sender's username
     */
    async handleFriendRequestAccepted(requestId, senderUsername) {

        try {
            // Get sender profile first
            const { data: senderProfile } = await supabase
                .from('profiles')
                .select('*')
                .eq('username', senderUsername)
                .single();

            if (!senderProfile) {
                console.log('Error: sender profile not found');
                return;
            }

            // Check if already friends with this user
            const { data: existingFriendship } = await supabase
                .from('contacts')
                .select('*')
                .or(`and(user_id.eq.${currentUser.id},contact_user_id.eq.${senderProfile.id}),and(user_id.eq.${senderProfile.id},contact_user_id.eq.${currentUser.id})`)
                .maybeSingle();

            if (existingFriendship) {
                console.log('Already friends with this user, deleting request');
                // Remove the request since they're already friends
                await supabase
                    .from('friend_requests')
                    .delete()
                    .eq('id', requestId);
                await this.checkFriendRequests();
                return;
            }

            // Update request status
            const { error } = await supabase
                .from('friend_requests')
                .update({ status: 'accepted' })
                .eq('id', requestId);

            if (error) {
                console.log('Error updating friend request:', error);
                return;
            }

            // Remove badge instantly
            await this.checkFriendRequests();

            // Add to contacts table
            if (senderProfile) {
                await supabase
                    .from('contacts')
                    .upsert([
                        {
                            user_id: currentUser.id,
                            contact_user_id: senderProfile.id,
                            status: 'accepted'
                        },
                        {
                            user_id: senderProfile.id,
                            contact_user_id: currentUser.id,
                            status: 'accepted'
                        }
                    ]);

                // Update friend status in memory
                if (!window.userFriendStatus) window.userFriendStatus = {};
                window.userFriendStatus[senderUsername] = true;
            }

        } catch (error) {
            console.log('Error accepting friend request:', error);
        }
    },

    /**
     * Handle friend request rejection
     * @param {string} requestId - The friend request ID
     */
    async handleFriendRequestRejected(requestId) {
        
        try {
            const { error } = await supabase

            if (error) {
                                return;
            }

            // Remove badge instantly
            await this.checkFriendRequests();
                    } catch (error) {
                    }
    },

    // ==========================================
    // BROWSER NOTIFICATIONS
    // ==========================================

    /**
     * Show browser notification
     * @param {string} senderName - Name of message sender
     * @param {string} messageText - The message content
     */
    showBrowserNotification(senderName, messageText) {
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }

        if (Notification.permission === 'granted') {
            const notification = new Notification(`New message from ${senderName}`, {
                body: messageText.length > 50 ? messageText.substring(0, 50) + '...' : messageText,
                icon: DEFAULT_PROFILE_PICTURE
            });

            setTimeout(() => notification.close(), 5000);
        }
    },

    // ==========================================
    // LIFECYCLE METHODS
    // ==========================================

    /**
     * Initialize the notification system
     */
    initialize() {
        console.log('Initializing notification system');
        this.setupFriendRequestNotifications();
        this.loadAllBadges();
        this.cleanupStuckBadges();

        // Check when window gains focus
        window.addEventListener('focus', () => this.checkFriendRequests());
    },

    /**
     * Cleanup and stop all intervals
     */
    cleanup() {
        
        if (this.intervals.friendRequests) {
            clearInterval(this.intervals.friendRequests);
            this.intervals.friendRequests = null;
        }

            }
};

// ==========================================
// GLOBAL FUNCTIONS (for backwards compatibility)
// ==========================================

function hideNotificationBadge(contactName) {
    NotificationSystem.hideBadge(contactName);
}

function showBrowserNotification(senderName, messageText) {
    NotificationSystem.showBrowserNotification(senderName, messageText);
}

function setupFriendRequestNotifications() {
    NotificationSystem.setupFriendRequestNotifications();
}

async function checkFriendRequests() {
    await NotificationSystem.checkFriendRequests();
}

async function handleFriendRequestAccepted(requestId, senderUsername) {
    await NotificationSystem.handleFriendRequestAccepted(requestId, senderUsername);
}

async function handleFriendRequestRejected(requestId) {
    await NotificationSystem.handleFriendRequestRejected(requestId);
}

// Wrapper function for profile management system
async function acceptFriendRequest(requestId) {
    // Get the friend request to find the sender
    const { data: request } = await supabase
        .from('friend_requests')
        .select('*, sender_profile:profiles!friend_requests_sender_id_fkey(username)')
        .eq('id', requestId)
        .single();

    if (request && request.sender_profile) {
        await NotificationSystem.handleFriendRequestAccepted(requestId, request.sender_profile.username);
    }
}

// Make functions globally available
window.handleFriendRequestAccepted = handleFriendRequestAccepted;
window.handleFriendRequestRejected = handleFriendRequestRejected;
window.acceptFriendRequest = acceptFriendRequest;
window.NotificationSystem = NotificationSystem;

// Cleanup function for logout/page unload
window.clearNotificationInterval = function() {
    NotificationSystem.cleanup();
};

