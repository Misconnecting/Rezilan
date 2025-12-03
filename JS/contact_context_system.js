// ==========================================
// CONTACT CONTEXT MENU SYSTEM - COMPLETE FIXED VERSION
// ==========================================

(function() {
    'use strict';
    
    // Remove all existing context menu listeners first
    try {
        if (typeof handleContextMenu !== 'undefined') {
            document.removeEventListener('contextmenu', handleContextMenu, true);
        }
    } catch (e) {
        // Ignore if handleContextMenu doesn't exist
    }
    
    // Clear any existing handlers
    const existingMenus = document.querySelectorAll('.custom-context-menu, .working-context-menu');
    existingMenus.forEach(menu => menu.remove());
    
        
    // ==========================================
    // MAIN CONTEXT MENU HANDLER
    // ==========================================
    function handleRightClick(e) {
        // Only handle right-clicks on contact items
        const contactItem = e.target.closest('.conversation-item');
        if (!contactItem) return;
        
        e.preventDefault();
        e.stopPropagation();
        
        // Close hamburger menu if open
        const menuOverlay = document.getElementById('menu-overlay');
        if (menuOverlay && menuOverlay.classList.contains('active')) {
            menuOverlay.classList.remove('active');
        }
        
        // Remove any existing context menus
        document.querySelectorAll('.working-context-menu').forEach(m => m.remove());
        
        const contactName = contactItem.dataset.name;
        if (!contactName) return;
        
                
        showWorkingContextMenu(e, contactName);
        return false;
    }
    
async function showWorkingContextMenu(e, contactName) {
    // Remove any existing context menus
    document.querySelectorAll('.working-context-menu').forEach(m => m.remove());
    
    const menu = document.createElement('div');
    menu.className = 'working-context-menu';
    
    // Position menu with better viewport handling
    let x = e.clientX;
    let y = e.clientY;
    
    const menuWidth = 160;
    const menuHeight = 200;
    
    if (x + menuWidth > window.innerWidth) x = window.innerWidth - menuWidth - 10;
    if (y + menuHeight > window.innerHeight) y = window.innerHeight - menuHeight - 10;
    if (x < 10) x = 10;
    if (y < 10) y = 10;
    
    menu.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        background: #0a0a0a;
        border: 1px solid #2a2a2a;
        border-radius: 6px;
        padding: 4px 0;
        min-width: 140px;
        z-index: 999999;
        box-shadow: 0 2px 8px rgba(0,0,0,0.5);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    `;
    
// CHECK ACTUAL FRIEND STATUS FROM DATABASE with better error handling
let actualFriendStatus = false;

try {
    if (!currentUser || !supabase) {
        actualFriendStatus = window.userFriendStatus?.[contactName] || false;
    } else {
        // Get contact's ID with timeout
        const profileQuery = supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        const { data: contactProfile, error: profileError } = await Promise.race([
            profileQuery,
            new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
        ]);
        
        if (profileError || !contactProfile) {
            throw new Error('Contact profile not found');
        }
        
        // Check user_contacts table (this is where actual contacts are stored) in parallel with friend_requests
        const [userContactsResult, contactsResult, requestsResult] = await Promise.allSettled([
            supabase
                .from('user_contacts')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('contact_username', contactName)
                .eq('is_active', true)
                .single(),
            supabase
                .from('contacts')
                .select('*')
                .eq('user_id', currentUser.id)
                .eq('contact_id', contactProfile.id)
                .single(),
            supabase
                .from('friend_requests')
                .select('*')
                .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
                .or(`sender_id.eq.${contactProfile.id},receiver_id.eq.${contactProfile.id}`)
                .eq('status', 'pending')
                .single()
        ]);

        // Check if they are friends/contacts (in user_contacts or contacts table)
        if ((userContactsResult.status === 'fulfilled' && userContactsResult.value.data) ||
            (contactsResult.status === 'fulfilled' && contactsResult.value.data)) {
            actualFriendStatus = true;
        } else if (requestsResult.status === 'fulfilled' && requestsResult.value.data) {
            const request = requestsResult.value.data;
            actualFriendStatus = request.sender_id === currentUser.id ? 'pending' : 'pending_received';
        } else {
            actualFriendStatus = false;
        }
    }
} catch (error) {
        actualFriendStatus = window.userFriendStatus?.[contactName] || false;
}
    
    // Update memory with actual status
    if (!window.userFriendStatus) window.userFriendStatus = {};
    window.userFriendStatus[contactName] = actualFriendStatus;
    
        
    // Build menu items based on ACTUAL status
    const menuItems = [
        {
            text: 'View Profile',
            color: '#e0e0e0',
            action: () => {
                                if (typeof showContactProfile === 'function') {
                    showContactProfile(contactName);
                }
                menu.remove();
            }
        },
        { divider: true }
    ];
    
    // Add appropriate friend action based on actual status
    if (actualFriendStatus === true) {
        // They ARE friends - show Unfriend
        menuItems.push({
            text: 'Unfriend',
            color: '#ef4444',
            action: () => {
                console.log('Unfriending contact:', contactName);
                showUnfriendConfirmation(contactName);
                menu.remove();
            }
        });
    } else if (actualFriendStatus === 'pending') {
        // Request pending - show Cancel
        menuItems.push({
            text: 'Cancel Request',
            color: '#fbbf24',
            action: async () => {
                console.log('Canceling friend request for:', contactName);
                if (typeof cancelFriendRequestInDatabase === 'function') {
                    await cancelFriendRequestInDatabase(contactName);
                    window.userFriendStatus[contactName] = false;
                }
                menu.remove();
            }
        });
    } else if (actualFriendStatus === 'pending_received') {
        // They sent a request - show Accept/Reject
        menuItems.push({
            text: 'Accept Request',
            color: '#10b981',
            action: async () => {
                console.log('Accepting friend request from:', contactName);
                menu.remove();
            }
        });
        menuItems.push({
            text: 'Reject Request',
            color: '#ef4444',
            action: async () => {
                console.log('Rejecting friend request from:', contactName);
                menu.remove();
            }
        });
    } else {
        // NOT friends - show Add Friend
        menuItems.push({
            text: 'Add Friend',
            color: '#10b981',
            action: async () => {
                console.log('Sending friend request to:', contactName);
                if (typeof sendFriendRequestToDatabase === 'function') {
                    const success = await sendFriendRequestToDatabase(contactName);
                    if (success) {
                        window.userFriendStatus[contactName] = 'pending';
                    }
                }
                menu.remove();
            }
        });
    }
    
    // Always add Close DM option
    menuItems.push({ divider: true });
    menuItems.push({
        text: 'Close DM',
        color: '#9ca3af',
        action: () => {
            console.log('Closing DM with:', contactName);
            handleCloseDMAction(contactName);
            menu.remove();
        }
    });

    // Create menu items
    menuItems.forEach(item => {
        if (item.divider) {
            const divider = document.createElement('div');
            divider.style.cssText = `
                height: 1px;
                background: #2a2a2a;
                margin: 2px 0;
            `;
            menu.appendChild(divider);
        } else {
            const menuItem = document.createElement('div');
            menuItem.style.cssText = `
                padding: 8px 12px;
                color: ${item.color};
                cursor: pointer;
                font-size: 13px;
                font-weight: 500;
                transition: background-color 0.1s ease;
            `;
            menuItem.textContent = item.text;
            
            menuItem.addEventListener('mouseenter', () => {
                menuItem.style.backgroundColor = '#1a1a1a';
            });

            menuItem.addEventListener('mouseleave', () => {
                menuItem.style.backgroundColor = 'transparent';
            });

            menuItem.addEventListener('click', (e) => {
                e.stopPropagation();
                item.action();
            });

            menu.appendChild(menuItem);
        }
    });

    // Add menu to page
    document.body.appendChild(menu);
    
    // Close handlers
    setTimeout(() => {
        const closeHandler = (e) => {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeHandler, true);
            }
        };
        document.addEventListener('click', closeHandler, true);
    }, 10);
    
    const scrollHandler = () => {
        menu.remove();
        window.removeEventListener('scroll', scrollHandler, true);
    };
    window.addEventListener('scroll', scrollHandler, true);
    
    const keyHandler = (e) => {
        if (e.key === 'Escape') {
            menu.remove();
            document.removeEventListener('keydown', keyHandler);
        }
    };
    document.addEventListener('keydown', keyHandler);
    
    }
    
// UNFRIEND CONFIRMATION POPUP - CLEANED UP
function showUnfriendConfirmation(contactName) {
    // Remove existing popup
    const existingPopup = document.getElementById('unfriend-confirmation');
    if (existingPopup) existingPopup.remove();
    
    const overlay = document.createElement('div');
    overlay.id = 'unfriend-confirmation';
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.75);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000000;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    `;
    
    const popup = document.createElement('div');
    popup.style.cssText = `
        background: #1a1a1a;
        border: 1px solid #2a2a2a;
        border-radius: 12px;
        padding: 20px;
        min-width: 320px;
        max-width: 380px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.5);
    `;
    
    popup.innerHTML = `
        <div style="color: #ffffff; font-size: 16px; font-weight: 600; margin-bottom: 10px;">
            Unfriend Contact
        </div>
        <div style="color: #b0b0b0; font-size: 14px; margin-bottom: 20px; line-height: 1.4;">
            Are you sure you want to unfriend ${contactName}
        </div>
        <div style="display: flex; gap: 10px; justify-content: flex-end;">
            <button id="unfriend-cancel" style="
                background: transparent;
                border: 1px solid #3a3a3a;
                color: #b0b0b0;
                padding: 8px 16px;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
            ">Cancel</button>
            <button id="unfriend-confirm" style="
                background: #ef4444;
                border: none;
                color: white;
                padding: 8px 16px;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
            ">Unfriend</button>
        </div>
    `;
    
    overlay.appendChild(popup);
    document.body.appendChild(overlay);
    
    // Button handlers
    document.getElementById('unfriend-cancel').onclick = () => {
        overlay.remove();
    };
    
    document.getElementById('unfriend-confirm').onclick = () => {
        overlay.remove();
        executeUnfriend(contactName);
    };
    
    // Close on outside click
    overlay.onclick = (e) => {
        if (e.target === overlay) {
            overlay.remove();
        }
    };
    
    // Hover effects
    const cancelBtn = document.getElementById('unfriend-cancel');
    const confirmBtn = document.getElementById('unfriend-confirm');
    
    cancelBtn.onmouseenter = () => cancelBtn.style.background = '#2a2a2a';
    cancelBtn.onmouseleave = () => cancelBtn.style.background = 'transparent';
    
    confirmBtn.onmouseenter = () => confirmBtn.style.background = '#dc2626';
    confirmBtn.onmouseleave = () => confirmBtn.style.background = '#ef4444';
}
    
// EXECUTE UNFRIEND ACTION - REMOVES FROM BOTH USERS' CONTACTS
async function executeUnfriend(contactName) {
        
    try {
        if (!currentUser) {
            console.log('No current user, cannot unfriend');
            return;
        }

        // Get contact profile
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (!contactProfile) {
            console.log('Contact profile not found');
            return;
        }
        
        // DELETE from contacts table - BOTH directions
        // This is the critical part - must delete BOTH records
        
        // Delete where you are the user and they are the contact
        const { error: delete1, count: count1 } = await supabase
            .from('contacts')
            .delete()
            .eq('user_id', currentUser.id)
            .eq('contact_id', contactProfile.id);

        // Delete where they are the user and you are the contact
        const { error: delete2, count: count2 } = await supabase
            .from('contacts')
            .delete()
            .eq('user_id', contactProfile.id)
            .eq('contact_id', currentUser.id);




        // Also clean up any friend requests between you two
        await supabase
            .from('friend_requests')
            .delete()
            .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${contactProfile.id}),and(sender_id.eq.${contactProfile.id},receiver_id.eq.${currentUser.id})`);

        // Update user_contacts table for tracking (optional)
        await supabase
            .from('user_contacts')
            .update({
                friend_status: 'unfriended',
                unfriended_at: new Date().toISOString()
            })
            .eq('user_id', currentUser.id)
            .eq('contact_id', contactProfile.id);


        // Get your username for updating their records
        const { data: yourProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', currentUser.id)
            .single();

        if (yourProfile) {
            await supabase
                .from('user_contacts')
                .update({
                    friend_status: 'unfriended',
                    unfriended_at: new Date().toISOString()
                })
                .eq('user_id', contactProfile.id)
                .eq('contact_id', currentUser.id);


        }
        
        // Update local memory
        if (!window.userFriendStatus) window.userFriendStatus = {};
        window.userFriendStatus[contactName] = false;
        
        // Force refresh the contacts panel if it's open
        const contactsIframe = document.querySelector('iframe[src*="Contacts.html"]');
        if (contactsIframe && contactsIframe.contentWindow) {
            // Send refresh message to the iframe
            contactsIframe.contentWindow.postMessage({
                type: 'FORCE_CONTACTS_REFRESH'
            }, '*');
        }
        
        // Broadcast unfriend event for real-time update
        if (window.supabase) {
            const channel = supabase.channel('unfriend-notification');
            channel.send({
                type: 'broadcast',
                event: 'contact-unfriended',
                payload: {
                    unfriendedBy: currentUser.id,
                    unfriendedUser: contactProfile.id
                }
            });
        }

        console.log('Successfully unfriended:', contactName);

    } catch (error) {
        console.log('Error unfriending:', error);
    }
}
    
    // ==========================================
    // HANDLE CLOSE DM ACTION
    // ==========================================
    async function handleCloseDMAction(contactName) {
                
        try {
            // Clear chat if viewing this contact
            if (currentActiveContact === contactName) {
                currentActiveContact = null;
                window.currentActiveContact = null;
                
                // Hide the chat UI completely
                const messagesArea = document.getElementById('messages-area');
                if (messagesArea) {
                    messagesArea.innerHTML = '';
                    messagesArea.style.display = 'none';
                }
                
                const elementsToHide = [
                    'messages-container', 
                    'chat-header', 
                    'input-container',
                    'pins-btn', 
                    'search-btn'
                ];
                
                elementsToHide.forEach(id => {
                    const el = document.getElementById(id);
                    if (el) {
                        el.style.display = 'none';
                        el.style.visibility = 'hidden';
                        el.classList.remove('active');
                    }
                });

                // Show the empty chat state
                const emptyChatState = document.getElementById('empty-chat-state');
                if (emptyChatState) {
                    emptyChatState.style.display = 'flex';
                    emptyChatState.style.visibility = 'visible';
                }
                
                // Clear the header
                const chatHeaderName = document.getElementById('chat-header-name');
                if (chatHeaderName) {
                    chatHeaderName.textContent = '';
                }
            }
            
            // Remove from UI with animation
            const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
            if (contactElement) {
                contactElement.style.transition = 'all 0.3s ease';
                contactElement.style.opacity = '0';
                contactElement.style.transform = 'translateX(-100%)';
                
                setTimeout(() => {
                    contactElement.remove();

                    // Check if we need to show empty state - ONLY count contact items, not servers
                    const remainingContacts = document.querySelectorAll('.conversation-item:not(.server-item)');
                    if (remainingContacts.length === 0) {
                        const emptyContactsState = document.getElementById('empty-contacts-state');
                        if (emptyContactsState) {
                            // Check if we're on contacts tab before showing empty state
                            const currentTab = localStorage.getItem('activeTab') || 'contacts';
                            if (currentTab === 'contacts' || currentTab === 'all') {
                                emptyContactsState.style.display = 'flex';
                            }
                        }
                    }
                }, 300);
            }
            
            // Update localStorage
            let closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
            if (!closedDMs.includes(contactName)) {
                closedDMs.push(contactName);
                localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
            }
            
            // Update memory
            if (!window.closedDMsList) {
                window.closedDMsList = new Set();
            }
            window.closedDMsList.add(contactName);
            
            // Update database
            if (currentUser && supabase) {
                const { error } = await supabase
                    .from('user_contacts')
                    .update({
                        is_active: false
                    })
                    .eq('user_id', currentUser.id)
                    .eq('contact_username', contactName);

                if (error) {
                    console.log('Error updating contact status:', error);
                }
            }

            console.log('Successfully closed DM with:', contactName);

        } catch (error) {
            console.log('Error closing DM:', error);
        }
    }
    
    // ==========================================
    // ADD REQUIRED CSS ANIMATIONS
    // ==========================================
    function addRequiredStyles() {
        if (document.getElementById('working-context-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'working-context-styles';
        style.textContent = `
            .working-context-menu {
                user-select: none;
            }
        `;
        
        document.head.appendChild(style);
    }
    
    // ==========================================
    // INITIALIZE SYSTEM
    // ==========================================
    function initialize() {
        console.log('Initializing contact context menu system');

        // Add styles
        addRequiredStyles();

        // Remove ALL existing context menu handlers
        try {
            if (typeof handleContextMenu !== 'undefined') {
                document.removeEventListener('contextmenu', handleContextMenu, true);
            }
        } catch (e) {
            // Ignore if handleContextMenu doesn't exist
        }

        // Add handler directly to document
        document.addEventListener('contextmenu', (e) => {
            // Only handle if target is within contacts area
            const contactItem = e.target.closest('.conversation-item');
            const sidebar = e.target.closest('.conversation-sidebar');
            const contactsList = e.target.closest('#contacts-list');

            // Must be on a contact item AND within the contacts area
            if (contactItem && (sidebar || contactsList)) {
                handleRightClick(e);
            }
        }, true);

        console.log('Contact context menu system initialized');

        // Initialize global variables
        if (!window.userFriendStatus) window.userFriendStatus = {};
        if (!window.closedDMsList) window.closedDMsList = new Set();

    }
    
    // Start the system
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }
    
    // Backup initialization
    setTimeout(initialize, 500);
    
    // Make functions globally available for debugging
    window.fixedContextMenu = {
        reinit: initialize
    };
    
        
})();