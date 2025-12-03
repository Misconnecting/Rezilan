// ==========================================
// CHECKMARK AND READ STATUS SYSTEM - PROFESSIONAL VERSION
// ==========================================

if (!window.checkmarkSystemLoaded) {
    window.checkmarkSystemLoaded = true;

    const CHECKMARK_ICONS = {
        single: 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg',
        double: 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
    };

    const checkmarkStates = new Map();
    const checkmarkUpdateQueue = new Map();

    function initializeCheckmarkSystem() {
        console.log('Initializing checkmark system');
        loadCheckmarkStatesFromStorage();
        setupRealtimeCheckmarkUpdates();
        startPeriodicStatusCheck();
    }

function loadCheckmarkStatesFromStorage() {
    try {
        const stored = localStorage.getItem('checkmarkStates');
        if (stored) {
            const states = JSON.parse(stored);
            Object.entries(states).forEach(([messageId, isRead]) => {
                checkmarkStates.set(messageId, isRead);
            });
        }
    } catch (error) {
        console.log('Error loading checkmark states:', error);
        localStorage.removeItem('checkmarkStates'); // Clear corrupted data
    }
}

    function saveCheckmarkStatesToStorage() {
        try {
            const states = Object.fromEntries(checkmarkStates);
            localStorage.setItem('checkmarkStates', JSON.stringify(states));
        } catch (error) {
            // Silent fail
        }
    }

    function updateCheckmarkState(messageId, isRead) {
        if (!messageId || messageId === 'unknown') return;
        
        const previousState = checkmarkStates.get(messageId);
        if (previousState !== isRead) {
            checkmarkStates.set(messageId, isRead);
            saveCheckmarkStatesToStorage();
            updateCheckmarkUI(messageId, isRead);
        }
    }

    function updateCheckmarkUI(messageId, isRead) {
        const iconUrl = isRead ? CHECKMARK_ICONS.double : CHECKMARK_ICONS.single;

        // APPROACH 1: Find message element first, then checkmark inside
        const messageElement = document.querySelector(`.message[data-message-id="${messageId}"]`);
        let directCheckmark = null;
        if (messageElement) {
            // Look for both .checkmark-icon and .message-checkmark classes
            directCheckmark = messageElement.querySelector('.checkmark-icon, .message-checkmark');
            if (directCheckmark) {
                console.log('Found direct checkmark in message element');
            } else {
                console.log('No direct checkmark in message element');
            }
        } else {
            console.log('Message element not found:', messageId);
        }

        // APPROACH 2: Try BOTH selector patterns to catch all checkmarks (including .message-checkmark)
        const chatCheckmarks1 = document.querySelectorAll(`[data-message-id="${messageId}"] .checkmark-icon, [data-message-id="${messageId}"] .message-checkmark`);
        const chatCheckmarks2 = document.querySelectorAll(`.checkmark-icon[data-message-id="${messageId}"], .message-checkmark[data-message-id="${messageId}"]`);
        const chatCheckmarks3 = document.querySelectorAll(`[data-message-id="${messageId}"] .message-status-icon img`);
        const allChatCheckmarks = [...new Set([...chatCheckmarks1, ...chatCheckmarks2, ...chatCheckmarks3, ...(directCheckmark ? [directCheckmark] : [])])];

        console.log('Updating checkmarks for message ID:', messageId);
        allChatCheckmarks.forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                checkmark.src = iconUrl;
                checkmark.dataset.status = isRead ? 'read' : 'sent';
                checkmark.dataset.isRead = isRead ? 'true' : 'false';
                applyCheckmarkStyling(checkmark);
            }
        });

        // Update contact checkmarks
        const contactCheckmarks = document.querySelectorAll(`.contact-checkmark[data-message-id="${messageId}"]`);
        contactCheckmarks.forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                checkmark.src = iconUrl;
                checkmark.dataset.status = isRead ? 'read' : 'sent';
                checkmark.dataset.isRead = isRead ? 'true' : 'false';
                // Ensure contact checkmarks keep their specific styling
                checkmark.style.width = '14px';
                checkmark.style.height = '14px';
                checkmark.style.marginTop = '2px';
                checkmark.style.display = 'block';
                applyCheckmarkStyling(checkmark);
            }
        });

        // Also check for checkmarks in containers
        const containers = document.querySelectorAll('.checkmark-container');
        containers.forEach(container => {
            const checkmark = container.querySelector(`.contact-checkmark[data-message-id="${messageId}"]`);
            if (checkmark && checkmark.tagName === 'IMG') {
                checkmark.src = iconUrl;
                checkmark.dataset.status = isRead ? 'read' : 'sent';
                checkmark.dataset.isRead = isRead ? 'true' : 'false';
                applyCheckmarkStyling(checkmark);
            }
        });

        // Update without any animation to prevent position shifts
        [...allChatCheckmarks, ...contactCheckmarks].forEach(checkmark => {
            if (checkmark.tagName === 'IMG') {
                // Keep the checkmark in exactly the same position
                checkmark.style.transition = 'none';
                checkmark.style.transform = 'none';
            }
        });
    }

    function applyCheckmarkStyling(checkmarkElement) {
        if (checkmarkElement.tagName === 'IMG') {
            checkmarkElement.style.filter = 'brightness(0) saturate(100%) invert(51%) sepia(96%) saturate(1257%) hue-rotate(186deg) brightness(103%) contrast(101%)';
            checkmarkElement.style.opacity = '1';
            checkmarkElement.style.visibility = 'visible';
            checkmarkElement.style.setProperty('display', 'inline-block', 'important');
            // Only set dimensions if not already set to prevent overriding
            if (!checkmarkElement.style.width) {
                checkmarkElement.style.width = '14px'; // ALWAYS 14px for consistency
            }
            if (!checkmarkElement.style.height) {
                checkmarkElement.style.height = '14px'; // ALWAYS 14px for consistency
            }
        }
    }

    function createCheckmarkElement(messageId, isRead = false) {
        const checkmark = document.createElement('img');
        checkmark.className = 'checkmark-icon message-checkmark';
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
            display: inline-block !important;
            opacity: 1 !important;
            visibility: visible !important;
            position: relative !important;
            transition: none !important;
            transform: none !important;
        `;

        applyCheckmarkStyling(checkmark);
        updateCheckmarkState(messageId, isRead);

        return checkmark;
    }

    function createContactCheckmarkElement(messageId, isRead = false) {
        const checkmark = document.createElement('img');
        checkmark.className = 'contact-checkmark';
        checkmark.src = isRead ? CHECKMARK_ICONS.double : CHECKMARK_ICONS.single;
        checkmark.dataset.messageId = messageId;
        checkmark.dataset.isRead = isRead.toString();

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

        applyCheckmarkStyling(checkmark);
        updateCheckmarkState(messageId, isRead);

        return checkmark;
    }

    function addCheckmarkToMessage(messageElement, messageId, isRead = false) {
        if (!messageElement || !messageId || messageId === 'unknown') return;
        if (!messageElement.classList.contains('sent')) return;

        // Check if a checkmark already exists - either as .checkmark-icon or .message-checkmark
        const existingCheckmark = messageElement.querySelector('.checkmark-icon, .message-checkmark');
        if (existingCheckmark) {
            // Just update the existing checkmark, don't add a new one
            updateCheckmarkUI(messageId, isRead);
            return;
        }

        const messageText = messageElement.querySelector('.message-text');
        if (!messageText) return;

        // Check if checkmark is already inline in the message-text
        const inlineCheckmark = messageText.querySelector('.checkmark-icon, .message-checkmark');
        if (inlineCheckmark) {
            // Checkmark already exists inline, just update it
            updateCheckmarkUI(messageId, isRead);
            return;
        }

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

        const checkmark = createCheckmarkElement(messageId, isRead);
        textContainer.appendChild(checkmark);
    }

    function addCheckmarkToContactMessage(contactElement, messageId, isRead = false, messageContent = '') {
        if (!contactElement || !messageId || messageId === 'unknown') return;
        
        const lastMessageElement = contactElement.querySelector('.contact-last-message');
        if (!lastMessageElement) return;
        
        let displayContent = messageContent;
        if (displayContent && displayContent.length > 30) {
            displayContent = displayContent.substring(0, 30) + '...';
        }
        
        displayContent = displayContent

        const checkmark = createContactCheckmarkElement(messageId, isRead);
        
        lastMessageElement.innerHTML = `
            <div style="display: flex; align-items: center; width: 100%; font-weight: 500;">
                <span style="flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${displayContent}</span>
            </div>
        `;
        
        const container = lastMessageElement.querySelector('div');
        if (container) {
            container.appendChild(checkmark);
        }
    }

    function updateAllCheckmarksForMessage(messageId, isRead) {
        if (!messageId || messageId === 'unknown') return;
        
        updateCheckmarkState(messageId, isRead);
        updateCheckmarkUI(messageId, isRead);
        
        if (typeof saveConversationState === 'function') {
            const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
            if (messageElement && currentActiveContact) {
                saveConversationState(
                    currentActiveContact,
                    messageId,
                    null,
                    null,
                    true
                );
            }
        }
    }

    async function monitorMessageReadStatus(messageId, contactName, maxChecks = 120) {
    if (!messageId || messageId === 'unknown' || !currentUser) return;

    // Clean up existing monitor for this message
    if (window.activeMonitors && window.activeMonitors.has(messageId)) {
        clearInterval(window.activeMonitors.get(messageId));
        window.activeMonitors.delete(messageId);
    }

    let checkCount = 0;
    const interval = 1000; // Check every 1 second for faster updates

    const monitor = setInterval(async () => {
        checkCount++;
        console.log('Monitoring read status for message:', messageId, 'check:', checkCount);

        try {
            const { data: message } = await supabase
                .from('messages')
                .select('*')
                .eq('id', messageId)
                .single();

            if (message && message.is_read === true) {
                console.log('Message marked as read:', messageId);
                updateAllCheckmarksForMessage(messageId, true);

                // Force call all update functions to be SURE
                if (typeof window.updateCheckmarksEverywhere === 'function') {
                    window.updateCheckmarksEverywhere(messageId, true);
                }
                if (typeof window.syncCheckmarksEverywhere === 'function') {
                    window.syncCheckmarksEverywhere(messageId, true);
                }

                clearInterval(monitor);
                if (window.activeMonitors) {
                    window.activeMonitors.delete(messageId);
                }
                return;
            } else {
                console.log('Message not read yet, continuing to monitor');
            }

            if (checkCount >= maxChecks) {
                console.log('Max checks reached for message:', messageId);
                clearInterval(monitor);
                if (window.activeMonitors) {
                    window.activeMonitors.delete(messageId);
                }
            }
        } catch (error) {
            console.log('Error monitoring read status:', error);
            clearInterval(monitor);
            if (window.activeMonitors) {
                window.activeMonitors.delete(messageId);
            }
        }
    }, interval);

    if (!window.activeMonitors) window.activeMonitors = new Map();
    window.activeMonitors.set(messageId, monitor);
    }

    function startMessageMonitoring(messageId, contactName) {
        if (!messageId || messageId === 'unknown') return;

        console.log('Starting message monitoring for:', messageId);
        updateAllCheckmarksForMessage(messageId, false);

        setTimeout(() => {
            monitorMessageReadStatus(messageId, contactName);
        }, 1000);
    }

    function handleRealtimeReadStatusUpdate(payload) {
        const message = payload.new;
        const oldMessage = payload.old;

        if (message.is_read && (!oldMessage || !oldMessage.is_read)) {
            console.log('Realtime read status update for message:', message.id);
            updateAllCheckmarksForMessage(message.id, true);

            // Force call ALL update functions to ensure checkmarks update
            if (typeof window.updateCheckmarksEverywhere === 'function') {
                window.updateCheckmarksEverywhere(message.id, true);
            }
            if (typeof window.syncCheckmarksEverywhere === 'function') {
                window.syncCheckmarksEverywhere(message.id, true);
            }

            if (window.activeMonitors && window.activeMonitors.has(message.id)) {
                console.log('Clearing active monitor for message:', message.id);
                clearInterval(window.activeMonitors.get(message.id));
                window.activeMonitors.delete(message.id);
            }
        } else {
            console.log('Message read status unchanged');
        }
    }

    function setupRealtimeCheckmarkUpdates() {
        if (!currentUser || typeof supabase === 'undefined') {
            console.log('Cannot setup realtime checkmark updates: no user or supabase');
            return;
        }

        const channel = supabase
            .channel('checkmark-updates')
            .on('postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'messages',
                    filter: `sender_id=eq.${currentUser.id}`
                },
                handleRealtimeReadStatusUpdate)
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    console.log('Checkmark realtime updates subscribed');
                } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                    console.log('Checkmark channel error or timeout:', status);
                }
            });

        window.checkmarkRealtimeChannel = channel;
    }

    async function batchUpdateCheckmarks(messageIds) {
        if (!messageIds || messageIds.length === 0 || !currentUser) return;
        
        try {
            const { data: messages } = await supabase
                .from('messages')
                .select('id, is_read')
                .in('id', messageIds);

            if (messages) {
                messages.forEach(message => {
                    updateAllCheckmarksForMessage(message.id, message.is_read);
                });
            }
        } catch (error) {
            console.log('Error batch updating checkmarks:', error);
        }
    }

    async function refreshAllCheckmarks() {
        if (!currentUser) return;
        
        const messageElements = document.querySelectorAll('[data-message-id]');
        const messageIds = Array.from(messageElements)
            .map(el => el.dataset.messageId)
            .filter(id => id && id !== 'unknown');

        if (messageIds.length > 0) {
            await batchUpdateCheckmarks(messageIds);
        }
    }

    function startPeriodicStatusCheck() {
        console.log('Starting periodic checkmark status check');
        setInterval(async () => {
            if (currentActiveContact && currentUser) {
                try {
                    const { data: contactProfile } = await supabase
                        .from('profiles')
                        .select('id')
                        .eq('username', currentActiveContact)
                        .single();

                    if (contactProfile) {
                        const { data: recentMessages } = await supabase
                            .from('messages')
                            .select('id, is_read')
                            .eq('sender_id', currentUser.id)
                            .eq('receiver_id', contactProfile.id)
                            .order('created_at', { ascending: false })
                            .limit(20);

                        if (recentMessages) {
                            recentMessages.forEach(message => {
                                const currentState = checkmarkStates.get(message.id);
                                if (currentState !== message.is_read) {
                                    updateAllCheckmarksForMessage(message.id, message.is_read);

                                    // Force call all update functions
                                    if (typeof window.updateCheckmarksEverywhere === 'function') {
                                        window.updateCheckmarksEverywhere(message.id, message.is_read);
                                    }
                                    if (typeof window.syncCheckmarksEverywhere === 'function') {
                                        window.syncCheckmarksEverywhere(message.id, message.is_read);
                                    }
                                }
                            });
                        }
                    }
                } catch (error) {
                    console.log('Error in periodic status check:', error);
                }
            }
        }, 5000); // Check every 5 seconds instead of 30
    }

    function cleanupCheckmarkMonitoring() {
        if (window.activeMonitors) {
            window.activeMonitors.forEach((monitor, messageId) => {
                clearInterval(monitor);
            });
            window.activeMonitors.clear();
        }
    }

    function getCheckmarkState(messageId) {
        return checkmarkStates.get(messageId) || false;
    }

    function updateCheckmarksForContact(contactName) {
        if (!contactName) return;
        
        cleanupCheckmarkMonitoring();
        
        setTimeout(() => {
            refreshAllCheckmarks();
        }, 500);
    }

    window.checkmarkSystem = {
        initialize: initializeCheckmarkSystem,
        updateState: updateCheckmarkState,
        addToMessage: addCheckmarkToMessage,
        addToContact: addCheckmarkToContactMessage,
        startMonitoring: startMessageMonitoring,
        updateAll: updateAllCheckmarksForMessage,
        refreshAll: refreshAllCheckmarks,
        cleanup: cleanupCheckmarkMonitoring,
        getState: getCheckmarkState,
        updateForContact: updateCheckmarksForContact,
        createCheckmark: createCheckmarkElement,
        createContactCheckmark: createContactCheckmarkElement
    };

    window.updateCheckmarks = updateAllCheckmarksForMessage;
    window.updateAllCheckmarksForMessage = updateAllCheckmarksForMessage;
    window.startLiveReadStatusMonitoring = startMessageMonitoring;
    window.persistCheckmarkState = updateCheckmarkState;
    window.checkReadStatus = refreshAllCheckmarks;

    function addCheckmarkStyles() {
        if (document.getElementById('checkmark-system-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'checkmark-system-styles';
        style.textContent = `
            .checkmark-icon, .contact-checkmark {
                transition: transform 0.2s ease, opacity 0.2s ease !important;
            }
            
            .checkmark-icon:hover, .contact-checkmark:hover {
                transform: scale(1.1) !important;
            }
            
            .message.sent .text-with-checkmark {
                display: flex !important;
                align-items: center !important;
                gap: 6px !important;
            }
            
            .message.sent .checkmark-icon {
                display: inline-block !important;
                opacity: 1 !important;
                visibility: visible !important;
            }
            
            .contact-last-message .contact-checkmark {
                display: inline-block !important;
                opacity: 1 !important;
                visibility: visible !important;
            }
        `;
        
        document.head.appendChild(style);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            addCheckmarkStyles();
            // Delay initialization to ensure currentUser is set
            setTimeout(() => {
                if (typeof currentUser !== 'undefined' && currentUser) {
                    console.log('Initializing checkmark system with user');
                    initializeCheckmarkSystem();
                } else {
                    console.log('Waiting for user to be set');
                    const checkUser = setInterval(() => {
                        if (typeof currentUser !== 'undefined' && currentUser) {
                            console.log('User now available, initializing');
                            initializeCheckmarkSystem();
                            clearInterval(checkUser);
                        }
                    }, 500);
                }
            }, 1000);
        });
    } else {
        addCheckmarkStyles();
        // Delay initialization to ensure currentUser is set
        setTimeout(() => {
            if (typeof currentUser !== 'undefined' && currentUser) {
                console.log('Initializing checkmark system with user (ready state complete)');
                initializeCheckmarkSystem();
            } else {
                console.log('Waiting for user (ready state complete)');
                const checkUser = setInterval(() => {
                    if (typeof currentUser !== 'undefined' && currentUser) {
                        console.log('User now available, initializing (ready state complete)');
                        initializeCheckmarkSystem();
                        clearInterval(checkUser);
                    }
                }, 500);
            }
        }, 1000);
    }
}