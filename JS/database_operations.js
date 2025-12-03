// DATABASE OPERATIONS - COMPLETE PROFESSIONAL VERSION

async function loadContactsFromSupabase() {
    if (!currentUser) {
        console.log('No current user, cannot load contacts');
        return;
    }

    if (!supabase) {
        console.log('Supabase not initialized');
        return;
    }

    if (window.isLoadingContacts) {
        console.log('Already loading contacts');
        return;
    }

    window.isLoadingContacts = true;

    // CRITICAL: Force unlock after 8 seconds to prevent infinite hang
    const forceUnlock = setTimeout(() => {
        if (window.isLoadingContacts) {
            console.log('Force unlocking loading contacts');
            window.isLoadingContacts = false;
        }
    }, 8000);

    try {
        console.log('Loading contacts from Supabase');

        const contactsList = document.getElementById('contacts-list');
        const emptyContactsState = document.getElementById('empty-contacts-state');

        if (contactsList) {
            contactsList.style.visibility = 'hidden';
            contactsList.style.opacity = '0';
        }

        const { data: rawUserContacts, error } = await Promise.race([
            supabase
                .from('user_contacts')
                .select('*')
                .eq('user_id', currentUser.id)
                .order('last_interaction', { ascending: false }),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Database query timeout')), 5000)
            )
        ]).catch(err => {
            console.log('Error in database query:', err);
            return { data: [], error: err };
        });

        if (error) throw error;
        
        let userContacts = rawUserContacts || [];
        if (userContacts.length > 0) {
            userContacts = userContacts.filter(contact => {
                if (contact.is_active === false) {
                    return false;
                }

                if (window.closedDMsList && window.closedDMsList.has(contact.contact_username)) {
                    return false;
                }

                return true;
            });
        }

        if (!userContacts || userContacts.length === 0) {
            console.log('No contacts found in user_contacts table');
            // CRITICAL: DON'T clear loading message - let switchToAllTab handle it
            // DON'T show empty state here - contact_management.js will check messages table as fallback
            return;
        }
        
        const usernames = userContacts.map(c => c.contact_username).filter(Boolean);

        const { data: profiles } = await supabase
            .from('profiles')
            .select('*')
            .in('username', usernames);

        if (!window.userProfiles) window.userProfiles = {};

        const profileMap = {};
        if (profiles) {
            profiles.forEach(profile => {
                profileMap[profile.username] = profile;

                window.userProfiles[profile.username] = {
                    name: profile.username,
                    displayName: profile.display_name || profile.username,
                    profilePicture: profile.profile_picture || null,
                    bio: profile.bio || '',
                    email: profile.email || '',
                    id: profile.id
                };

                if (profile.profile_picture &&
                    !profile.profile_picture.includes('Click to add')) {
                    const img = new Image();
                    img.src = profile.profile_picture;
                }
            });
        }

        const profileIds = profiles ? profiles.map(p => p.id) : [];

        let lastMessages = [];
        if (profileIds.length > 0) {
            const { data: messages } = await supabase
                .from('messages')
                .select('*')
                .or(profileIds.map(id =>
                    `and(sender_id.eq.${currentUser.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${currentUser.id})`
                ).join(','))
                .order('created_at', { ascending: false });

            lastMessages = messages || [];
        }
        
        const messagesByConvo = {};
        lastMessages.forEach(msg => {
            const key = msg.sender_id === currentUser.id ?
                msg.receiver_id : msg.sender_id;
            if (!messagesByConvo[key]) {
                messagesByConvo[key] = msg;
            }
        });

        if (contactsList) {
            // CRITICAL: DON'T remove loading messages here - let switchToAllTab handle the atomic swap
            // Only clear if we're NOT in switchToAllTab flow
            if (!window._switchToAllTabRunning) {
                // Remove ALL loading message divs (in case there are multiples)
                contactsList.querySelectorAll('div').forEach(div => {
                    if (div.textContent && (div.textContent.includes('Loading contacts') || div.textContent.includes('Loading'))) {
                        div.remove();
                    }
                });
                // Then clear everything to be safe
                contactsList.innerHTML = '';
            }
        }

        if (emptyContactsState) {
            emptyContactsState.style.display = 'none';
        }

        const fragment = document.createDocumentFragment();
        
        for (const contact of userContacts) {
            const contactName = contact.contact_username;
            if (!contactName) continue;
            
            if (window.closedDMsList && window.closedDMsList.has(contactName)) {
                continue;
            }
            
            const contactElement = document.createElement('div');
            contactElement.className = 'conversation-item';
            contactElement.setAttribute('data-name', contactName);
            
            if (contact.friend_status) {
                contactElement.setAttribute('data-friend-status', contact.friend_status);
            }
            
            const profile = profileMap[contactName];
            if (!profile) continue;
            
            contactElement.setAttribute('data-id', profile.id);
            
            const hasRealPicture = profile?.profile_picture &&
                                  !profile.profile_picture.includes('Click to add');
            
            const initials = extractInitials(contactName);
            
            let avatarHtml;
            const currentUserName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'User';
            const isCurrentUser = (contactName === currentUserName || 
                                   contactName === 'veiyontop@gmail' ||
                                   contactName === window.currentUser?.email?.split('@')[0]);

            if (isCurrentUser && window.userProfile?.profilePicture) {
                avatarHtml = `
                    <div class="user-avatar" style="
                        width: 48px !important;
                        height: 48px !important;
                        min-width: 48px !important;
                        min-height: 48px !important;
                        border-radius: 50%;
                        background-image: url('${window.userProfile.profilePicture}');
                        background-size: cover;
                        background-position: center;
                        background-color: transparent;
                        flex-shrink: 0;
                    "></div>`;
            } else if (hasRealPicture) {
                avatarHtml = `
                    <div class="user-avatar" style="
                        width: 48px !important;
                        height: 48px !important;
                        min-width: 48px !important;
                        min-height: 48px !important;
                        border-radius: 50%;
                        background-image: url('${profile.profile_picture}');
                        background-size: cover;
                        background-position: center;
                        background-color: transparent;
                        flex-shrink: 0;
                    "></div>`;
            } else {
                avatarHtml = `
                    <div class="user-avatar" style="
                        width: 48px !important;
                        height: 48px !important;
                        min-width: 48px !important;
                        min-height: 48px !important;
                        border-radius: 50%;
                        background-color: #6B7280;
                        color: white;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-weight: 600;
                        font-size: 18px;
                        flex-shrink: 0;
                    ">${initials}</div>`;
            }
            
            const lastMsg = messagesByConvo[profile.id];
            let lastMessageHTML = '';
            let timeText = '';
            
            if (lastMsg && lastMsg.content && lastMsg.content.trim() !== '') {
                let msgContent = lastMsg.content || '';
                if (msgContent.length > 30) {
                    msgContent = msgContent.substring(0, 30) + '...';
                }
                
                msgContent = msgContent
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');


                const msgDate = new Date(lastMsg.created_at);
                if (isToday(msgDate)) {
                    timeText = msgDate.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                    });
                } else if (isYesterday(msgDate)) {
                    timeText = 'Yesterday';
                } else {
                    timeText = msgDate.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                    });
                }
                
                if (lastMsg.sender_id === currentUser.id) {
                    const checkmarkUrl = lastMsg.is_read === true
                        ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                        : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';
                    
                    // Let CSS handle the checkmark styling - don't use inline styles
                    lastMessageHTML = `<span style="font-weight: 400;">${msgContent}</span>`;
                    // Checkmark will be added to the time container separately
                } else {
                    lastMessageHTML = `<span style="font-weight: 400; color: #888;">${msgContent}</span>`;
                }
            } else {
                lastMessageHTML = '<span style="color: #888; font-weight: 400; font-style: italic;">Click to start chatting</span>';
            }
            
            let unfriendedStyle = '';
            if (contact.friend_status === 'unfriended') {
                unfriendedStyle = 'border-left: 2px solid #666; padding-left: 10px;';
            }
            
            contactElement.style.cssText = unfriendedStyle;
            contactElement.innerHTML = avatarHtml + `
                <div class="contact-info" style="flex: 1; margin-left: 12px;">
                    <div class="contact-header" style="display: flex; justify-content: space-between; align-items: center;">
                        <div class="contact-name" style="font-weight: 600; font-size: 15px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${contactName}</div>
                        <div class="contact-time" style="font-size: 11px; color: #888; font-weight: 400;">${timeText}</div>
                    </div>
                    <div class="contact-last-message" style="font-size: 13px; color: #888; margin-top: 2px; font-weight: 400;">
                        ${lastMessageHTML}
                    </div>
                </div>
            `;
            
            if (lastMsg) {
                contactElement.dataset.lastMessageTime = lastMsg.created_at;
            }
            
            contactElement.addEventListener('click', () => {
                console.log('👆 Contact clicked in database_operations.js:', contactName);
                if (typeof selectContact === 'function') {
                    console.log('✅ Calling selectContact');
                    selectContact(contactName);
                } else if (typeof window.selectContact === 'function') {
                    console.log('✅ Calling window.selectContact');
                    window.selectContact(contactName);
                } else {
                    console.error('❌ selectContact function not found!');
                }
            });

            fragment.appendChild(contactElement);
        }

        if (contactsList) {
            contactsList.appendChild(fragment);

            requestAnimationFrame(() => {
                contactsList.style.visibility = 'visible';
                contactsList.style.opacity = '1';
                contactsList.style.transition = 'opacity 0.2s ease';
            });
        }
        
        if (typeof loadFriendStatusFromDatabase === 'function') {
            setTimeout(() => {
                loadFriendStatusFromDatabase();
            }, 100);
        }
        
        setTimeout(async () => {
            await loadConversationStates();
        }, 300);
        
        setTimeout(() => {
            if (typeof NotificationSystem !== 'undefined') {
                NotificationSystem.loadAllBadges();
            }
        }, 500);

        console.log('Contacts loaded successfully');

    } catch (error) {
        console.log('Error loading contacts:', error);
        // DON'T show empty state here - let contact_management.js handle it after checking messages table
    } finally {
        window.isLoadingContacts = false;
    }
}

async function ensureProfileCached(username) {
    if (!username || !supabase) return null;
    
    if (window.userProfiles?.[username]) {
                return window.userProfiles[username];
    }
    
    try {
        const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', username)
            .single();

        if (profile) {
            if (!window.userProfiles) window.userProfiles = {};
            window.userProfiles[username] = {
                name: profile.username,
                displayName: profile.display_name || profile.username,
                profilePicture: profile.profile_picture || null,
                bio: profile.bio || '',
                email: profile.email || '',
                id: profile.id
            };

            console.log('User profile loaded for:', username);
            return window.userProfiles[username];
        }
    } catch (error) {
        console.log('Error loading user profile:', error);
    }

    return null;
}

async function saveContactPermanently(contactName) {
    if (!currentUser || !contactName) return;

    try {
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (contactProfile) {
            const { error } = await supabase
                .from('user_contacts')
                .upsert({
                    user_id: currentUser.id,
                    contact_username: contactName,
                    contact_id: contactProfile.id,
                    is_active: true,
                    last_interaction: new Date().toISOString()
                }, {
                    onConflict: 'user_id,contact_username'
                });

            if (error) throw error;
            console.log('Contact saved permanently:', contactName);
        }
    } catch (error) {
        console.log('Error saving contact permanently:', error);
    }
}

async function closeContactDM(contactName) {
    if (!currentUser || !contactName) return;
    
    try {
        const { error } = await supabase
            .from('user_contacts')
            .update({
                is_active: false,
                closed_at: new Date().toISOString()
            })
            .eq('user_id', currentUser.id)
            .eq('contact_username', contactName);

        if (error) throw error;
        
        if (!window.closedDMsList) {
            window.closedDMsList = new Set();
        }
        window.closedDMsList.add(contactName);
        
        let closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
        if (!closedDMs.includes(contactName)) {
            closedDMs.push(contactName);
            localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
        }
        
        const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
        if (contactElement) {
            contactElement.style.transition = 'opacity 0.2s, transform 0.2s';
            contactElement.style.opacity = '0';
            contactElement.style.transform = 'translateX(-100%)';
            
            setTimeout(() => {
                if (contactElement.parentNode) {
                    contactElement.remove();
                }
                
                const remainingContacts = document.querySelectorAll('.conversation-item');
                if (remainingContacts.length === 0) {
                    showEmptyContactsState();
                }
            }, 200);
        }

        console.log('Contact DM closed successfully');

    } catch (error) {
        console.log('Error closing contact DM:', error);
    }
}

async function reopenContactDM(contactName) {
    if (!currentUser || !contactName) return;
    
    try {
        if (window.closedDMsList) {
            window.closedDMsList.delete(contactName);
        }
        
        let closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
        closedDMs = closedDMs.filter(dm => dm !== contactName);
        localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
        
        const { error } = await supabase
            .from('user_contacts')
            .update({
                is_active: true,
                last_interaction: new Date().toISOString()
            })
            .eq('user_id', currentUser.id)
            .eq('contact_username', contactName);

        if (error) throw error;


        await loadContactsFromSupabase();

        console.log('Contact DM reopened successfully');

    } catch (error) {
        console.log('Error reopening contact DM:', error);
    }
}

async function markMessagesAsRead(contactName) {
    if (!currentUser || !contactName || !supabase) {
        console.log('Cannot mark messages as read: missing data');
        return 0;
    }

    try {
        const { data: contactProfile, error: profileError } = await Promise.race([
            supabase
                .from('profiles')
                .select('*')
                .eq('username', contactName)
                .single(),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Profile query timeout')), 5000)
            )
        ]);

        if (profileError || !contactProfile) {
            console.log('Contact profile not found');
            return 0;
        }
        
        const { data: unreadMessages, error: messagesError } = await Promise.race([
            supabase
                .from('messages')
                .select('*')
                .eq('receiver_id', currentUser.id)
                .eq('sender_id', contactProfile.id)
                .eq('is_read', false),
            new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Messages query timeout')), 5000)
            )
        ]);

        if (messagesError) {
            throw messagesError;
        }

        if (unreadMessages && unreadMessages.length > 0) {
            const messageIds = unreadMessages.map(m => m.id);

            const { error: updateError } = await Promise.race([
                supabase
                    .from('messages')
                    .update({
                        is_read: true,
                        read_at: new Date().toISOString()
                    })
                    .in('id', messageIds),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Update query timeout')), 5000)
                )
            ]);
            
            if (updateError) {
                throw updateError;
            }
            
                        return unreadMessages.length;
        }
        
        return 0;
    } catch (error) {
                return 0;
    }
}

async function updateContactLastMessage(contactName, messageContent, timestamp, hasAttachments, isSentByMe, isRead, messageId) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) {
                return;
    }

    contactElement.dataset.lastMessageTime = timestamp || new Date().toISOString();

    const lastMessageElement = contactElement.querySelector('.contact-last-message');
    const timeElement = contactElement.querySelector('.contact-time');

    if (!lastMessageElement) {
                return;
    }

    let timeDisplay = '';
    if (timestamp && messageContent && messageContent.trim() !== 'Click to start chatting') {
        const messageDate = new Date(timestamp);
        if (isToday(messageDate)) {
            timeDisplay = messageDate.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
            });
        } else if (isYesterday(messageDate)) {
            timeDisplay = 'Yesterday';
        } else {
            timeDisplay = messageDate.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
            });
        }
    }

    if (timeElement) {
        timeElement.textContent = timeDisplay;
        timeElement.style.color = '#888';
        timeElement.style.fontWeight = '400';
        timeElement.style.opacity = '1';
    }

    let displayContent = '';
    if (hasAttachments) {
        displayContent = 'Media';
    } else if (messageContent && messageContent.trim() && messageContent.trim() !== 'Click to start chatting') {
        displayContent = messageContent.length > 30 ?
            messageContent.substring(0, 30) + '...' :
            messageContent;

        displayContent = displayContent



    } else {
        displayContent = '<span style="color: #888; font-style: italic;">Click to start chatting</span>';
    }

    if (isSentByMe && messageContent && messageContent.trim() !== 'Click to start chatting') {
        const checkmarkUrl = isRead === true
            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

        // Update message content without inline checkmark
        lastMessageElement.innerHTML = `<span style="font-weight: 400;">${displayContent}</span>`;

        // Add checkmark to time container
        const timeElement = contactElement.querySelector('.contact-time');
        if (timeElement && timeElement.parentElement) {
            const timeContainer = timeElement.parentElement;
            let checkmark = timeContainer.querySelector('.contact-checkmark');
            if (!checkmark) {
                checkmark = document.createElement('img');
                checkmark.className = 'contact-checkmark';
                timeContainer.appendChild(checkmark);
            }
            checkmark.src = checkmarkUrl;
            checkmark.dataset.messageId = messageId;
            checkmark.dataset.isRead = isRead;
        }
    } else {
        lastMessageElement.innerHTML = displayContent;
    }

    if (messageContent && messageContent.trim() !== 'Click to start chatting' && timestamp) {
        const msgTime = new Date(timestamp);
        const now = new Date();
        const timeDiff = now - msgTime;
        if (timeDiff < 60000) {
            moveContactToTopInstant(contactName);
        }
    }
}

async function saveConversationState(contactName, messageId, messageContent, timestamp, isSentByMe, isRead) {
    if (!currentUser) return;
    
    try {
        const { error } = await supabase
            .from('conversation_states')
            .upsert({
                user_id: currentUser.id,
                contact_username: contactName,
                last_message_id: messageId,
                last_message_content: messageContent,
                last_message_time: timestamp,
                is_sent_by_me: isSentByMe,
                is_read: isRead,
                updated_at: new Date().toISOString()
            }, {
                onConflict: 'user_id,contact_username'
            });

        if (error) {
            console.log('Error updating conversation state:', error);
        } else {
            console.log('Conversation state updated');
        }
    } catch (error) {
        console.log('Exception updating conversation state:', error);
    }
}

async function loadConversationStates() {
    if (!currentUser) return;

    try {
        const { data: states, error } = await supabase
            .from('conversation_states')
            .select('*')
            .eq('user_id', currentUser.id);

        if (error) throw error;

        if (states && states.length > 0) {
            states.forEach(state => {
                const contactElement = document.querySelector(`.conversation-item[data-name="${state.contact_username}"]`);
                if (contactElement && state.is_sent_by_me) {
                    const lastMessageElement = contactElement.querySelector('.contact-last-message');
                    if (lastMessageElement) {
                        const checkmarkUrl = state.is_read
                            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
                            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

                        const checkmark = lastMessageElement.querySelector('.contact-checkmark');
                        if (checkmark) {
                            checkmark.src = checkmarkUrl;
                            checkmark.setAttribute('data-message-id', state.last_message_id);
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.log('Error loading conversation states:', error);
    }
}

function moveContactToTopInstant(contactName) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;
    
    const contactsList = document.getElementById('contacts-list');
    if (contactsList && contactElement.parentNode === contactsList) {
        contactElement.style.transition = 'none';
        contactElement.style.transform = 'none';
        
        contactsList.removeChild(contactElement);
        contactsList.insertBefore(contactElement, contactsList.firstChild);
    }
}

function moveContactToTop(contactName) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;
    
    const contactsList = document.getElementById('contacts-list');
    if (contactsList && contactElement.parentNode === contactsList) {
        contactElement.style.transition = 'none';
        contactElement.style.transform = 'none';
        contactElement.style.animation = 'none';
        
        contactsList.removeChild(contactElement);
        contactsList.insertBefore(contactElement, contactsList.firstChild);
        
            }
}

function isToday(date) {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}

function isYesterday(date) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return date.getDate() === yesterday.getDate() &&
           date.getMonth() === yesterday.getMonth() &&
           date.getFullYear() === yesterday.getFullYear();
}

function extractInitials(name) {
    if (!name || name === '' || name === null || name === undefined) return 'U';
    
    if (name.includes('@')) {
        name = name.split('@')[0];
    }
    
    name = name.replace(/^[0-9]+/, '');
    
    if (!name || name.length === 0) return 'U';
    
    const firstChar = name.charAt(0);
    if (firstChar && firstChar.match(/[a-zA-Z]/)) {
        return firstChar.toUpperCase();
    }
    
    return 'U';
}

function showEmptyContactsState() {
    const emptyContactsState = document.getElementById('empty-contacts-state');
    const contactsList = document.getElementById('contacts-list');
    
    setTimeout(() => {
        // CRITICAL: Only check for contact items, NOT server items
        const hasContacts = contactsList && contactsList.querySelectorAll('.conversation-item:not(.server-item)').length > 0;

        if (!hasContacts) {
            // Only show empty state if we're on contacts or all tab
            const currentTab = localStorage.getItem('activeTab') || 'contacts';
            if ((currentTab === 'contacts' || currentTab === 'all') && emptyContactsState) {
                emptyContactsState.style.display = 'block';
            }
            if (contactsList) {
                contactsList.style.display = 'none';
            }
        } else {
            if (emptyContactsState) {
                emptyContactsState.style.display = 'none';
            }
            if (contactsList) {
                contactsList.style.display = 'block';
            }
        }
    }, 100);
}

window.loadContactsFromSupabase = loadContactsFromSupabase;
window.saveContactPermanently = saveContactPermanently;
window.closeContactDM = closeContactDM;
window.reopenContactDM = reopenContactDM;
window.markMessagesAsRead = markMessagesAsRead;
window.updateContactLastMessage = updateContactLastMessage;
window.moveContactToTop = moveContactToTop;
window.moveContactToTopInstant = moveContactToTopInstant;
window.showEmptyContactsState = showEmptyContactsState;
window.extractInitials = extractInitials;
window.isToday = isToday;
window.isYesterday = isYesterday;
window.saveConversationState = saveConversationState;
window.loadConversationStates = loadConversationStates;
window.ensureProfileCached = ensureProfileCached;

