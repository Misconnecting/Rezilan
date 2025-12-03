// ==========================================
// CHANNEL CHECKMARK AND READ STATUS SYSTEM
// Same logic as contacts, adapted for channels
// ==========================================

if (!window.channelCheckmarkSystemLoaded) {
    window.channelCheckmarkSystemLoaded = true;

    const CHECKMARK_ICONS = {
        single: 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg',
        double: 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
    };

    const channelCheckmarkStates = new Map();

    function initializeChannelCheckmarkSystem() {
                loadChannelCheckmarkStatesFromStorage();
        setupRealtimeChannelCheckmarkUpdates();
        startPeriodicChannelStatusCheck();
    }

    function loadChannelCheckmarkStatesFromStorage() {
        try {
            const stored = localStorage.getItem('channelCheckmarkStates');
            if (stored) {
                const states = JSON.parse(stored);
                Object.entries(states).forEach(([messageId, isRead]) => {
                    channelCheckmarkStates.set(messageId, isRead);
                });
            }
        } catch (error) {
                        localStorage.removeItem('channelCheckmarkStates');
        }
    }

    function saveChannelCheckmarkStatesToStorage() {
        try {
            const states = Object.fromEntries(channelCheckmarkStates);
            localStorage.setItem('channelCheckmarkStates', JSON.stringify(states));
        } catch (error) {
            // Silent fail
        }
    }

    function updateChannelCheckmarkState(messageId, isRead) {
        if (!messageId || messageId === 'unknown') return;

        const previousState = channelCheckmarkStates.get(messageId);
        if (previousState !== isRead) {
            channelCheckmarkStates.set(messageId, isRead);
            saveChannelCheckmarkStatesToStorage();
            updateChannelCheckmarkUI(messageId, isRead);
        }
    }

    function updateChannelCheckmarkUI(messageId, isRead) {
        const iconUrl = isRead ? CHECKMARK_ICONS.double : CHECKMARK_ICONS.single;

        // Update checkmarks in chat messages - use multiple selectors to catch all variations
        const chatCheckmarks = document.querySelectorAll(`
            [data-message-id="${messageId}"] .channel-checkmark-icon,
            [data-message-id="${messageId}"] .checkmark-icon,
            [data-message-id="${messageId}"] .message-status-icon img,
            .channel-checkmark-icon[data-message-id="${messageId}"],
            .checkmark-icon[data-message-id="${messageId}"]
        `);
        chatCheckmarks.forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                checkmark.src = iconUrl;
                checkmark.dataset.status = isRead ? 'read' : 'sent';
                checkmark.dataset.isRead = isRead.toString();
                applyChannelCheckmarkStyling(checkmark);
            }
        });

        // Update checkmarks in sidebar (server last message)
        const sidebarCheckmarks = document.querySelectorAll(`.contact-checkmark[data-message-id="${messageId}"]`);
        sidebarCheckmarks.forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                checkmark.src = iconUrl;
                checkmark.dataset.status = isRead ? 'read' : 'sent';
                checkmark.dataset.isRead = isRead.toString();
                applyChannelCheckmarkStyling(checkmark);
            }
        });

        // Animate checkmark update
        [...chatCheckmarks, ...sidebarCheckmarks].forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                checkmark.style.transform = 'scale(1.1)';
                setTimeout(() => {
                    checkmark.style.transform = 'scale(1)';
                }, 200);
            }
        });
    }

    function applyChannelCheckmarkStyling(checkmarkElement) {
        if (checkmarkElement.tagName === 'IMG') {
            checkmarkElement.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
            checkmarkElement.style.opacity = '1';
            checkmarkElement.style.visibility = 'visible';
            checkmarkElement.style.display = 'inline-block';
        }
    }

    function createChannelCheckmarkElement(messageId, isRead = false) {
        const checkmark = document.createElement('img');
        checkmark.className = 'channel-checkmark-icon';
        checkmark.src = isRead ? CHECKMARK_ICONS.double : CHECKMARK_ICONS.single;
        checkmark.dataset.messageId = messageId;
        checkmark.dataset.status = isRead ? 'read' : 'sent';

        checkmark.style.cssText = `
            width: 14px !important;
            height: 14px !important;
            margin: 2px auto 0 auto !important;
            flex-shrink: 0 !important;
            min-width: 14px !important;
            min-height: 14px !important;
            vertical-align: middle !important;
            display: block !important;
            opacity: 1 !important;
            visibility: visible !important;
        `;

        applyChannelCheckmarkStyling(checkmark);
        updateChannelCheckmarkState(messageId, isRead);

        return checkmark;
    }

    function addCheckmarkToChannelMessage(messageElement, messageId, isRead = false) {
        if (!messageElement || !messageId || messageId === 'unknown') return;
        if (!messageElement.classList.contains('sent')) return;

        const existingCheckmark = messageElement.querySelector('.channel-checkmark-icon');
        if (existingCheckmark) {
            updateChannelCheckmarkUI(messageId, isRead);
            return;
        }

        const messageText = messageElement.querySelector('.message-text');
        if (!messageText) return;

        let textContainer = messageText.querySelector('.text-with-checkmark');
        if (!textContainer) {
            const textContent = messageText.innerHTML;
            messageText.innerHTML = `
                <div class="text-with-checkmark" style="display: flex; align-items: center; gap: 6px;">
                    <span class="text-content" style="flex: 1;">${textContent}</span>
                </div>
            `;
            textContainer = messageText.querySelector('.text-with-checkmark');
        }

        const checkmark = createChannelCheckmarkElement(messageId, isRead);
        textContainer.appendChild(checkmark);
    }

    function updateAllCheckmarksForChannelMessage(messageId, isRead) {
        if (!messageId || messageId === 'unknown') return;

                updateChannelCheckmarkState(messageId, isRead);
        updateChannelCheckmarkUI(messageId, isRead);
    }

    async function monitorChannelMessageReadStatus(messageId, channelId, maxChecks = 120) {
        if (!messageId || messageId === 'unknown' || !window.currentUser) return;

        // Clean up existing monitor for this message
        if (window.activeChannelMonitors && window.activeChannelMonitors.has(messageId)) {
            clearInterval(window.activeChannelMonitors.get(messageId));
            window.activeChannelMonitors.delete(messageId);
        }

        let checkCount = 0;
        const interval = 2000; // Check every 2 seconds

        const monitor = setInterval(async () => {
            checkCount++;

            try {
                const { data: message } = await supabase
                    .from('channel_messages')
                    .select('*')
                    .eq('id', messageId)
                    .single();

                if (message && message.is_read === true) {
                                        updateAllCheckmarksForChannelMessage(messageId, true);
                    clearInterval(monitor);
                    if (window.activeChannelMonitors) {
                        window.activeChannelMonitors.delete(messageId);
                    }
                    return;
                }

                if (checkCount >= maxChecks) {
                    clearInterval(monitor);
                    if (window.activeChannelMonitors) {
                        window.activeChannelMonitors.delete(messageId);
                    }
                }
            } catch (error) {
                                clearInterval(monitor);
                if (window.activeChannelMonitors) {
                    window.activeChannelMonitors.delete(messageId);
                }
            }
        }, interval);

        if (!window.activeChannelMonitors) window.activeChannelMonitors = new Map();
        window.activeChannelMonitors.set(messageId, monitor);
    }

    function startChannelMessageMonitoring(messageId, channelId) {
        if (!messageId || messageId === 'unknown') return;

        updateAllCheckmarksForChannelMessage(messageId, false);

        setTimeout(() => {
            monitorChannelMessageReadStatus(messageId, channelId);
        }, 1000);
    }

    function handleRealtimeChannelReadStatusUpdate(payload) {
        const message = payload.new;
        const oldMessage = payload.old;

        if (message.is_read && !oldMessage.is_read) {
                        updateAllCheckmarksForChannelMessage(message.id, true);

            if (window.activeChannelMonitors && window.activeChannelMonitors.has(message.id)) {
                clearInterval(window.activeChannelMonitors.get(message.id));
                window.activeChannelMonitors.delete(message.id);
            }
        }
    }

    function setupRealtimeChannelCheckmarkUpdates() {
        if (!window.currentUser || typeof supabase === 'undefined') return;

        const channelName = 'channel-checkmarks-' + window.currentUser.id;
        supabase.channel(channelName)
            .on('postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'channel_messages'
                },
                (payload) => {
                    console.log('Channel checkmark update received:', payload);
                    handleRealtimeChannelReadStatusUpdate(payload);
                }
            )
            .subscribe((status) => {
                console.log('Channel checkmark subscription:', status);
            });
    }

    async function refreshAllChannelCheckmarks() {
        if (!window.currentUser) return;

        const messageElements = document.querySelectorAll('[data-message-id]');
        const messageIds = Array.from(messageElements)
            .map(el => el.dataset.messageId)
            .filter(id => id && id !== 'unknown');

        if (messageIds.length > 0 && window.currentChannelId) {
            try {
                const { data: messages } = await supabase
                    .from('channel_messages')
                    .select('*')
                    .in('id', messageIds)
                    .eq('channel_id', window.currentChannelId);

                if (messages) {
                    messages.forEach(message => {
                        updateAllCheckmarksForChannelMessage(message.id, message.is_read);
                    });
                }
            } catch (error) {
                console.log('Error refreshing checkmarks:', error);
            }
        }
    }

    function startPeriodicChannelStatusCheck() {
        setInterval(async () => {
            if (window.currentChannelId && window.currentUser) {
                try {
                    const { data: recentMessages } = await supabase
                        .from('channel_messages')
                        .select('*')
                        .eq('channel_id', window.currentChannelId)
                        .eq('sender_id', window.currentUser.id)
                        .order('created_at', { ascending: false })
                        .limit(50);

                    if (recentMessages) {
                        recentMessages.forEach(message => {
                            const currentState = channelCheckmarkStates.get(message.id);
                            if (currentState !== message.is_read) {
                                updateAllCheckmarksForChannelMessage(message.id, message.is_read);
                            }
                        });
                    }
                } catch (error) {
                    // Silent failure
                }
            }
        }, 30000); // Check every 30 seconds
    }

    function cleanupChannelCheckmarkMonitoring() {
        if (window.activeChannelMonitors) {
            window.activeChannelMonitors.forEach((monitor, messageId) => {
                clearInterval(monitor);
            });
            window.activeChannelMonitors.clear();
        }
    }

    // Expose to window
    window.channelCheckmarkSystem = {
        initialize: initializeChannelCheckmarkSystem,
        updateState: updateChannelCheckmarkState,
        addToMessage: addCheckmarkToChannelMessage,
        startMonitoring: startChannelMessageMonitoring,
        updateAll: updateAllCheckmarksForChannelMessage,
        refreshAll: refreshAllChannelCheckmarks,
        cleanup: cleanupChannelCheckmarkMonitoring
    };

    window.updateChannelCheckmarks = updateAllCheckmarksForChannelMessage;
    window.startChannelMessageMonitoring = startChannelMessageMonitoring;

    // Auto-initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeChannelCheckmarkSystem);
    } else {
        initializeChannelCheckmarkSystem();
    }

    }
