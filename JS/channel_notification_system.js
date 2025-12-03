// ==========================================
// CHANNEL NOTIFICATION SYSTEM - COMPLETELY REWRITTEN
// Clean, simple badge system for server channels
// ==========================================

const ChannelNotificationSystem = {
    config: {
        badgeColor: '#6B7280',
        maxDisplayCount: 99
    },

    // Track which servers currently have badges
    activeBadges: new Set(),

    /**
     * Show badge for a server
     * @param {string} serverId - The server ID
     * @param {number} count - The unread count
     */
    async showBadge(serverId, count) {
        
        // Validate inputs
        if (!serverId || count <= 0) {
            console.log('Invalid badge input, hiding badge');
            await this.hideBadge(serverId);
            return;
        }

        // CRITICAL: Never show badge for currently viewed server
        if (window.currentServer && window.currentServer.id === serverId) {
            console.log('Not showing badge for current server');
            await this.hideBadge(serverId);
            return;
        }

        // Find server element
        const serverElement = this.findServerElement(serverId);
        if (!serverElement) {
            console.log('Server element not found:', serverId);
            return;
        }

        // Remove any existing badges first
        this.removeBadgeFromElement(serverElement);

        // Create and add new badge
        const badge = this.createBadgeElement(count);
        serverElement.style.position = 'relative';
        serverElement.appendChild(badge);

        this.activeBadges.add(serverId);
        
        // Save to database
        await this.saveBadgeToDatabase(serverId, count);
    },

    /**
     * Hide badge for a server
     * @param {string} serverId - The server ID
     */
    async hideBadge(serverId) {
        
        if (!serverId) return;

        // Remove from UI
        const serverElement = this.findServerElement(serverId);
        if (serverElement) {
            this.removeBadgeFromElement(serverElement);
        }

        this.activeBadges.delete(serverId);

        // Remove from database
        await this.removeBadgeFromDatabase(serverId);
    },

    /**
     * Load all badges from database on startup
     */
    async loadAllBadges() {
        if (!window.currentUser) {
            console.log('No user, cannot load badges');
            return;
        }

        try {
            console.log('Loading all channel badges');
            const { data: badges, error } = await supabase
                .from('channel_notifications')
                .select('*')
                .eq('user_id', window.currentUser.id);

            if (error) {
                console.log('⚠️ Channel notifications table not found or error:', error.message);
                console.log('This is OK - badges are optional');
                return;
            }

            if (!badges || badges.length === 0) {
                console.log('No badges to load');
                return;
            }

            
            for (const badge of badges) {
                // Skip if this is the currently viewed server
                if (window.currentServer && window.currentServer.id === badge.server_id) {
                    console.log('Skipping badge for current server');
                    continue;
                }

                const serverElement = this.findServerElement(badge.server_id);
                if (serverElement) {
                    this.removeBadgeFromElement(serverElement);
                    const badgeEl = this.createBadgeElement(badge.unread_count);
                    serverElement.style.position = 'relative';
                    serverElement.appendChild(badgeEl);
                    this.activeBadges.add(badge.server_id);
                }
            }
        } catch (error) {
            console.log('Error loading badges:', error);
        }
    },

    /**
     * Clear all badges
     */
    async clearAllBadges() {
        
        // Remove from UI
        document.querySelectorAll('.channel-notification-badge').forEach(badge => {
            badge.remove();
        });

        this.activeBadges.clear();

        // Remove from database
        if (window.currentUser) {
            try {
                await supabase
                    .from('channel_notifications')
                    .delete()
                    .eq('user_id', window.currentUser.id);
            } catch (error) {
                console.log('Error clearing badges:', error);
            }
        }
    },

    /**
     * Refresh badges - recount all unread messages and update badges
     * @param {boolean} immediate - If true, refresh immediately. If false, wait 500ms for DB to update
     */
    async refreshBadges(immediate = false) {
        
        if (!window.currentUser) return;

        // Wait a bit for database updates to propagate if not immediate
        if (!immediate) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        try {
            // Get all servers user is member of
            const { data: memberships } = await supabase
                .from('server_members')
                .select('*')
                .eq('user_id', window.currentUser.id);

            if (!memberships) return;

            for (const membership of memberships) {
                const serverId = membership.server_id;

                // CRITICAL: Skip currently viewed server - NEVER show badge
                if (window.currentServer && window.currentServer.id === serverId) {
                    console.log('Hiding badge for current server');
                    await this.hideBadge(serverId);
                    continue;
                }

                // Get all channels in this server
                const { data: channels } = await supabase
                    .from('channels')
                    .select('*')
                    .eq('server_id', serverId);



                if (!channels || channels.length === 0) continue;

                const channelIds = channels.map(c => c.id);

                // Count unread messages (with timestamp to avoid caching)
                const { count: unreadCount } = await supabase
                    .from('channel_messages')
                    .select('*', { count: 'exact', head: true })
                    .in('channel_id', channelIds)
                    .neq('sender_id', window.currentUser.id)
                    .eq('is_read', false)
                    .gte('created_at', '2020-01-01'); // Cache buster

                
                if (unreadCount && unreadCount > 0) {
                    await this.showBadge(serverId, unreadCount);
                } else {
                    await this.hideBadge(serverId);
                }
            }
        } catch (error) {
            console.log('Error refreshing badges:', error);
        }
    },

    // ==========================================
    // HELPER METHODS
    // ==========================================

    /**
     * Find server element in DOM
     */
    findServerElement(serverId) {
        return document.querySelector(`.server-item[data-server-id="${serverId}"], .conversation-item[data-server-id="${serverId}"]`);
    },

    /**
     * Remove badge from element
     */
    removeBadgeFromElement(element) {
        element.querySelectorAll('.channel-notification-badge').forEach(badge => {
            badge.remove();
        });
    },

    /**
     * Create badge DOM element
     */
    createBadgeElement(count) {
        const badge = document.createElement('div');
        badge.className = 'channel-notification-badge';
        badge.style.cssText = `
            position: absolute !important;
            top: 38px !important;
            right: 8px !important;
            background: ${this.config.badgeColor} !important;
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
        badge.textContent = count > this.config.maxDisplayCount ? `${this.config.maxDisplayCount}+` : count.toString();
        return badge;
    },

    /**
     * Save badge to database
     */
    async saveBadgeToDatabase(serverId, count) {
        if (!window.currentUser) return;

        try {
            await supabase
                .from('channel_notifications')
                .upsert({
                    user_id: window.currentUser.id,
                    server_id: serverId,
                    unread_count: count,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                }, { onConflict: 'user_id,server_id' });
        } catch (error) {
            console.log('Could not save badge to database (table may not exist):', error.message);
        }
    },

    /**
     * Remove badge from database
     */
    async removeBadgeFromDatabase(serverId) {
        if (!window.currentUser) return;

        try {
            await supabase
                .from('channel_notifications')
                .delete()
                .eq('user_id', window.currentUser.id)
                .eq('server_id', serverId);
        } catch (error) {
            console.log('Could not remove badge from database (table may not exist):', error.message);
        }
    }
};

// Make globally available
window.ChannelNotificationSystem = ChannelNotificationSystem;
