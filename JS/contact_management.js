// ==========================================
// CONTACT MANAGEMENT SYSTEM - PROFESSIONAL VERSION
// ==========================================

/**
 * Escape HTML to prevent XSS attacks
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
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

function styleClickToStartChatting() {
    document.querySelectorAll('.conversation-item').forEach(contactElement => {
        const lastMessageElement = contactElement.querySelector('.contact-last-message');
        if (lastMessageElement) {
            const textContent = lastMessageElement.textContent || '';

            if (textContent.includes('Click to start chatting')) {
                lastMessageElement.innerHTML = '<span style="color: #888; font-weight: 400; font-style: normal;">Click to start chatting</span>';

                const timeElement = contactElement.querySelector('.contact-time');
                if (timeElement) {
                    timeElement.textContent = '';
                }
            }
        }
    });
}

function initializeFriendStatusLoader() {
    setTimeout(async () => {
        if (typeof window.loadFriendStatusFromDatabase === 'function') {
            await window.loadFriendStatusFromDatabase();
        }
    }, 1000);
    
    if (typeof supabase !== 'undefined') {
        supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session?.user) {
                setTimeout(async () => {
                    if (typeof window.loadFriendStatusFromDatabase === 'function') {
                        await window.loadFriendStatusFromDatabase();
                    }
                }, 2000);
            }
        });
    }
}

if (typeof currentUser !== 'undefined' && currentUser) {
    initializeFriendStatusLoader();
}

async function sortContactsByLastMessage() {
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) return;
    
    const contacts = Array.from(contactsList.querySelectorAll('.conversation-item'));
    
    contacts.sort((a, b) => {
        const timeA = a.dataset.lastMessageTime || '0';
        const timeB = b.dataset.lastMessageTime || '0';
        return new Date(timeB) - new Date(timeA);
    });

    contacts.forEach(contact => {
        contactsList.appendChild(contact);
    });
}

function updateContactLastMessage(contactName, messageContent, timestamp, hasAttachments, isSentByMe, isRead, messageId) {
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
    if (timestamp) {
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
    }
    
    let displayContent = '';
    if (hasAttachments) {
        displayContent = 'Media';
    } else if (messageContent) {
        displayContent = messageContent.length > 30 ? 
            messageContent.substring(0, 30) + '...' : 
            messageContent;
    } else {
        displayContent = 'Click to start chatting';
    }
    
    // Update message text
    lastMessageElement.textContent = '';
    const span = document.createElement('span');
    span.textContent = displayContent;
    lastMessageElement.appendChild(span);

    // Add or update status icon in contact-header (below timestamp)
    if (isSentByMe && messageContent) {
        const checkmarkUrl = isRead
            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

        const contactHeader = contactElement.querySelector('.contact-header');
        if (contactHeader) {
            // Check if icon already exists in header
            let existingIcon = contactHeader.querySelector('.contact-status-icon');

            if (existingIcon) {
                // Update existing icon instead of removing and recreating
                existingIcon.src = checkmarkUrl;
                existingIcon.dataset.messageId = messageId || '';
                existingIcon.dataset.isRead = isRead ? 'true' : 'false';
            } else {
                // Remove any icon from wrong location first
                const contactInfo = contactElement.querySelector('.contact-info');
                const iconInInfo = contactInfo ? contactInfo.querySelector('.contact-status-icon') : null;
                if (iconInInfo) {
                    iconInInfo.remove();
                }

                // Create new icon only if it doesn't exist
                const img = document.createElement('img');
                img.src = checkmarkUrl;
                img.className = 'contact-status-icon contact-checkmark';
                img.dataset.messageId = messageId || '';
                // Set exact position via style to ensure no movement
                img.style.cssText = 'position: absolute !important; top: 22px !important; right: 12px !important;';

                contactHeader.appendChild(img);
            }
        }
    } else {
        // Remove status icon if not sent by me
        const contactHeader = contactElement.querySelector('.contact-header');
        if (contactHeader) {
            const existingIconInHeader = contactHeader.querySelector('.contact-status-icon');
            if (existingIconInHeader) {
                existingIconInHeader.remove();
            }
        }
        const contactInfo = contactElement.querySelector('.contact-info');
        const existingIconInInfo = contactInfo ? contactInfo.querySelector('.contact-status-icon') : null;
        if (existingIconInInfo) {
            existingIconInInfo.remove();
        }
    }
    
    moveContactToTop(contactName);
}

function checkClosedDMs() {
    const closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
    closedDMs.forEach(contactName => {
        const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
        if (contactElement) {
            contactElement.remove();
        }
    });
}

function removeDuplicateContacts() {
    const contactNames = new Set();
    const contactsToRemove = [];
    
    document.querySelectorAll('.conversation-item').forEach(contact => {
        const name = contact.dataset.name;
        if (contactNames.has(name)) {
            contactsToRemove.push(contact);
        } else {
            contactNames.add(name);
        }
    });

    contactsToRemove.forEach(contact => contact.remove());
}

async function addContactToSidebar(contactName, avatarUrl = null) {
    if (!contactName || contactName.trim() === '') {
                return null;
    }
    
    const existingContact = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (existingContact) {
                return existingContact;
    }
    
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) {
                return null;
    }
    
    const emptyContactsState = document.getElementById('empty-contacts-state');
    if (emptyContactsState) {
        emptyContactsState.style.display = 'none';
    }
    
    contactsList.style.display = 'block';
    
    try {
        const contactElement = createContactElement(contactName, avatarUrl);
        if (!contactElement) {
            throw new Error('Failed to create contact element');
        }
        
        await saveContactPermanently(contactName);
        
        return contactElement;
    } catch (error) {
                return null;
    }
}

function createContactElement(contactName, avatarUrl = null) {
    if (!contactName || contactName.trim() === '') {
                return null;
    }
    
    if (window.closedDMsList && window.closedDMsList.has(contactName)) {
        return null;
    }
    
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) {
                return null;
    }
    
    // Check if contact already exists
    const existingContact = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (existingContact) {
                return existingContact;
    }
    
    const contactElement = document.createElement('div');
    contactElement.className = 'conversation-item';
    contactElement.setAttribute('data-name', contactName);
    
    const initials = extractInitials(contactName);
    const bgColor = generateAvatarColor(contactName);
    
    const currentUserName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'User';
    const isCurrentUser = contactName === currentUserName;
    
    let avatarHtml;
    if (isCurrentUser) {
        avatarHtml = `
            <div class="user-avatar" style="
                background-image: none !important; 
                background-color: ${bgColor} !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                color: #ffffff !important;
                font-weight: 600 !important;
                font-size: 18px !important;
                width: 48px !important;
                height: 48px !important;
                border-radius: 50% !important;
                flex-shrink: 0 !important;
            ">${initials}</div>`;
    } else {
        const contactProfile = window.userProfiles?.[contactName];
        const realPicture = contactProfile?.profilePicture;

        if (realPicture &&
            (realPicture.startsWith('http') || realPicture.startsWith('data:') || realPicture.includes('supabase'))) {
            // SECURITY FIX: Escape URL to prevent XSS in CSS
            const safePicture = realPicture.replace(/['"\\]/g, '\\$&');
            avatarHtml = `
                <div class="user-avatar" style="
                    background-image: url('${safePicture}') !important;
                    background-size: cover !important;
                    background-position: center !important;
                    background-repeat: no-repeat !important;
                    width: 48px !important;
                    height: 48px !important;
                    border-radius: 50% !important;
                    flex-shrink: 0 !important;
                "></div>`;
        } else {
            avatarHtml = `
                <div class="user-avatar" style="
                    background-image: none !important; 
                    background-color: ${bgColor} !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    color: #ffffff !important;
                    font-weight: 600 !important;
                    font-size: 18px !important;
                    width: 48px !important;
                    height: 48px !important;
                    border-radius: 50% !important;
                    flex-shrink: 0 !important;
                ">${initials}</div>`;
        }
    }
    
    // SECURITY FIX: Escape contact name to prevent XSS
    const safeContactName = escapeHtml(contactName);

    contactElement.innerHTML = avatarHtml + `
        <div class="contact-info" style="flex: 1; margin-left: 12px;">
            <div class="contact-header" style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div class="contact-name" style="font-weight: 600; font-size: 15px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${safeContactName}</div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; min-width: 50px;">
                    <div class="contact-time" style="font-size: 11px; color: #888; opacity: 0.7; white-space: nowrap;"></div>
                </div>
            </div>
            <div class="contact-last-message" style="
                font-size: 13px;
                color: #666;
                opacity: 0.8;
                margin-top: 2px;
                font-weight: 400;
                font-style: normal;
                padding-right: 20px;
            "><span style="color: #888; font-weight: 400; font-style: normal;">Click to start chatting</span></div>
        </div>
    `;
    
    contactElement.addEventListener('click', function(e) {
        console.log('👆 Contact clicked:', contactName);
        if (typeof window.selectContact === 'function') {
            console.log('✅ Calling window.selectContact');
            window.selectContact(contactName);
        } else if (typeof selectContact === 'function') {
            console.log('✅ Calling selectContact (no window)');
            selectContact(contactName);
        } else {
            console.error('❌ selectContact function not found!');
        }
    });

    contactElement.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        return false;
    });

    contactsList.appendChild(contactElement);
    return contactElement;
}

function createContactElementInstant(contactName) {
    if (window.closedDMsList && window.closedDMsList.has(contactName)) {
        return null;
    }
    
    const closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
    if (closedDMs.includes(contactName)) {
        return null;
    }
    
    const contactElement = document.createElement('div');
    contactElement.className = 'conversation-item';
    contactElement.setAttribute('data-name', contactName);
    
    // SECURITY FIX: Escape contact name to prevent XSS
    const safeContactName = escapeHtml(contactName);

    contactElement.innerHTML = `
        <div class="user-avatar" data-username="${safeContactName}"></div>
        <div class="contact-info" style="
            flex: 1;
            margin-left: 12px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-width: 0;
        ">
            <div class="contact-header" style="
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 4px;
            ">
                <div class="contact-name" style="
                    font-weight: 600;
                    font-size: 15px;
                    color: #ffffff;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    max-width: 180px;
                ">${safeContactName}</div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; min-width: 50px;">
                    <div class="contact-time" style="
                        font-size: 11px;
                        color: var(--text-secondary);
                        opacity: 0.7;
                        white-space: nowrap;
                    "></div>
                </div>
            </div>
            <div class="contact-last-message" style="
                font-size: 13px;
                color: var(--text-secondary);
                opacity: 0.7;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                display: flex;
                align-items: center;
                padding-right: 20px;
            ">Click to start chatting</div>
        </div>
    `;
    
    contactElement.addEventListener('click', function(e) {
        if (!e.target.closest('.remove-btn')) {
            selectContact(contactName);
        }
    });

    const avatar = contactElement.querySelector('.user-avatar');
    if (avatar && window.setAvatar) {
        window.setAvatar(avatar, contactName);
    }

    return contactElement;
}

function showEmptyContactsState() {
    const emptyContactsState = document.getElementById('empty-contacts-state');
    const contactsList = document.getElementById('contacts-list');
    
    setTimeout(() => {
        const hasContacts = contactsList && contactsList.querySelectorAll('.conversation-item').length > 0;
        
        if (!hasContacts) {
            if (emptyContactsState) {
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

function hideEmptyContactsState() {
    const contactsList = document.getElementById('contacts-list');
    const hasContacts = contactsList && contactsList.querySelectorAll('.conversation-item').length > 0;
    
    if (hasContacts) {
        const emptyContactsState = document.getElementById('empty-contacts-state');
        if (emptyContactsState) {
            emptyContactsState.style.display = 'none';
        }
    }
}

function lockContactsVisible() {
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';

        const contacts = contactsList.querySelectorAll('.conversation-item');
        contacts.forEach(contact => {
            contact.style.display = 'flex';
            contact.style.visibility = 'visible';
        });
    }
}

window.forceCreateContact = function(contactName) {
    let closedDMs = JSON.parse(localStorage.getItem('closedDMs') || '[]');
    closedDMs = closedDMs.filter(name => name !== contactName);
    localStorage.setItem('closedDMs', JSON.stringify(closedDMs));
    
    if (window.closedDMsList) {
        window.closedDMsList.delete(contactName);
    }
    
    const existing = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (existing) existing.remove();
    
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        const contact = createContactElement(contactName);
        if (contact) {
            contactsList.insertBefore(contact, contactsList.firstChild);
            contact.style.display = 'flex';
            contact.style.visibility = 'visible';
            return contact;
        }
    }
    return null;
};

// AUTO-CREATE CONTACT IN SUPABASE
async function autoCreateContact(contactUsername, contactId) {
    if (!window.currentUser || !contactUsername || !contactId) return;

    try {
        await supabase
            .from('user_contacts')
            .upsert({
                user_id: window.currentUser.id,
                contact_id: contactId,
                contact_username: contactUsername,
                is_active: true,
                last_interaction: new Date().toISOString()
            }, { onConflict: 'user_id,contact_id' });

        console.log('✅ Auto-created contact:', contactUsername);
    } catch (error) {
        console.log('Could not auto-create contact:', error);
    }
}

window.autoCreateContact = autoCreateContact;

// Prevent multiple simultaneous loads
let isLoadingContacts = false;

// FALLBACK: Load contacts from messages if user_contacts is empty
async function loadContactsFromMessages() {
    console.log('📨 Loading contacts from messages table...');

    if (!currentUser) {
        console.log('No current user');
        return false;
    }

    try {
        // Get all unique people user has messaged with
        const { data: messages, error } = await supabase
            .from('messages')
            .select('sender_id, receiver_id, created_at')
            .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
            .order('created_at', { ascending: false })
            .limit(1000);

        if (error) {
            console.error('Error loading messages:', error);
            return false;
        }

        if (!messages || messages.length === 0) {
            console.log('No messages found - no contacts to display');
            return false;
        }

        // Find unique contacts
        const contactMap = new Map();

        for (const msg of messages) {
            // Determine who the contact is (not the current user)
            const contactId = msg.sender_id === currentUser.id ? msg.receiver_id : msg.sender_id;

            if (!contactMap.has(contactId)) {
                // Get contact profile
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', contactId)
                    .single();

                if (profile) {
                    contactMap.set(contactId, {
                        contact_id: contactId,
                        contact_username: profile.username,
                        last_interaction: msg.created_at
                    });

                    // AUTO-CREATE contact in database
                    if (window.autoCreateContact) {
                        window.autoCreateContact(profile.username, contactId);
                    }
                }
            }
        }

        const contacts = Array.from(contactMap.values());

        if (contacts.length === 0) {
            console.log('No valid contacts found from messages');
            return false;
        }

        console.log(`✅ Found ${contacts.length} contacts from messages`);

        // Load last messages for these contacts
        const contactsList = document.getElementById('contacts-list');
        if (!contactsList) return false;

        // Keep loading message visible while building contacts
        const fragment = document.createDocumentFragment();

        for (const contact of contacts) {
            // Get last message
            const { data: lastMsgs } = await supabase
                .from('messages')
                .select('*')
                .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${contact.contact_id}),and(sender_id.eq.${contact.contact_id},receiver_id.eq.${currentUser.id})`)
                .order('created_at', { ascending: false })
                .limit(1);

            const lastMsg = lastMsgs && lastMsgs.length > 0 ? lastMsgs[0] : null;

            const contactElement = createContactElementWithMessage(contact.contact_username, lastMsg);
            if (contactElement) {
                fragment.appendChild(contactElement);
            }
        }

        // Add contacts to DOM
        // CRITICAL: Don't clear if switchToAllTab is running
        if (!window._switchToAllTabRunning) {
            contactsList.innerHTML = '';
            contactsList.appendChild(fragment);
        } else {
            // switchToAllTab will handle the atomic swap
            console.log('⚠️ Skipping DOM update - switchToAllTab is running');
        }
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';
        console.log('✅ Successfully added', contacts.length, 'contacts from messages');

        // Hide empty state
        const emptyContactsState = document.getElementById('empty-contacts-state');
        if (emptyContactsState) {
            emptyContactsState.style.display = 'none';
            emptyContactsState.innerHTML = '';
        }

        console.log('✅ Contacts loaded from messages successfully');
        return true; // Successfully loaded contacts

    } catch (error) {
        console.error('Error in loadContactsFromMessages:', error);
        return false;
    }
}

async function loadFriendsToSidebar() {
    console.log('📞 loadFriendsToSidebar called');

    // Prevent duplicate calls
    if (isLoadingContacts) {
        console.log('Already loading contacts, skipping');
        return;
    }

    isLoadingContacts = true;

    if (!currentUser) {
        console.log('No current user, cannot load contacts');
        isLoadingContacts = false;
        return;
    }

    console.log('Loading contacts for user:', currentUser.id);

    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) {
        console.log('Contacts list element not found');
        isLoadingContacts = false;
        return;
    }

    // Just make sure container is ready
    const emptyContactsState = document.getElementById('empty-contacts-state');

    contactsList.style.display = 'block';
    contactsList.style.visibility = 'visible';
    contactsList.style.opacity = '1';

    if (emptyContactsState) {
        emptyContactsState.style.display = 'none';
    }

    // Directly load all contacts (skip pre-checks for speed)
    try {
        // Get all active contacts from Supabase
        console.log('Fetching contacts from database...');
        const { data: contacts, error } = await supabase
            .from('user_contacts')
            .select('*')
            .eq('user_id', currentUser.id)
            .eq('is_active', true);

        console.log('Database query complete. Contacts found:', contacts ? contacts.length : 0);

        if (error) {
            console.error('Error loading contacts:', error);
            // Show error state in sidebar
            contactsList.innerHTML = '<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 400px; width: 100%; text-align: center;"><i class="fas fa-exclamation-triangle" style="font-size: 48px; color: #f44336; margin-bottom: 16px;"></i><p style="color: #888; font-size: 16px;">Error loading contacts</p></div>';
            contactsList.style.display = 'block';
            // Hide empty state
            const emptyContactsState = document.getElementById('empty-contacts-state');
            if (emptyContactsState) emptyContactsState.style.display = 'none';
            isLoadingContacts = false;
            return;
        }

        if (!contacts || contacts.length === 0) {
            console.log('❌ No contacts found in user_contacts table');
            console.log('📋 To add contacts, run the SQL file: check_and_create_contacts.sql');
            console.log('💡 Or go to Supabase Dashboard → SQL Editor and check your user_contacts table');
            console.log('Your user ID:', currentUser.id);

            // Try to load from messages as fallback
            console.log('🔄 Attempting to load contacts from messages table as fallback...');
            const foundFromMessages = await loadContactsFromMessages();

            // ONLY show empty state if truly no contacts after fallback
            if (!foundFromMessages) {
                // 0 FRIENDS: Hide contacts list (empty state is now handled by tab_switching.js)
                // CRITICAL: Don't clear if switchToAllTab is running
                if (!window._switchToAllTabRunning) {
                    contactsList.innerHTML = '';
                    contactsList.style.display = 'none';
                } else {
                    console.log('⚠️ Skipping empty state - switchToAllTab is running');
                }
                // Note: empty state is now handled by tab_switching.js, not here
            }

            isLoadingContacts = false;
            return;
        }

        // Get all contact IDs
        const contactIds = contacts.map(c => c.contact_id).filter(Boolean);
        
        // Load LAST MESSAGES for all contacts (optimized - only select needed fields)
        let lastMessages = [];
        if (contactIds.length > 0) {
            const { data: messages } = await supabase
                .from('messages')
                .select('id, sender_id, receiver_id, message, created_at, is_read')
                .or(contactIds.map(id =>
                    `and(sender_id.eq.${currentUser.id},receiver_id.eq.${id}),and(sender_id.eq.${id},receiver_id.eq.${currentUser.id})`
                ).join(','))
                .order('created_at', { ascending: false })
                .limit(100);

            lastMessages = messages || [];
        }
        
        // Group messages by conversation
        const messagesByConvo = {};
        lastMessages.forEach(msg => {
            const key = msg.sender_id === currentUser.id ?
                msg.receiver_id : msg.sender_id;
            if (!messagesByConvo[key]) {
                messagesByConvo[key] = msg;
            }
        });

        // Add each contact with LAST MESSAGE
        const fragment = document.createDocumentFragment();

        for (const contact of contacts) {
            const contactName = contact.contact_username;
            if (!contactName) continue;

            // Get last message for this contact
            const lastMsg = messagesByConvo[contact.contact_id];

            // Create contact element WITH last message
            const contactElement = createContactElementWithMessage(contactName, lastMsg);
            if (contactElement) {
                fragment.appendChild(contactElement);
            }
        }

        // Add contacts to DOM
        // CRITICAL: Don't clear if switchToAllTab is running
        if (!window._switchToAllTabRunning) {
            contactsList.innerHTML = '';
            contactsList.appendChild(fragment);
        } else {
            // switchToAllTab will handle the atomic swap
            console.log('⚠️ Skipping DOM update - switchToAllTab is running');
        }
        contactsList.style.display = 'block';
        contactsList.style.visibility = 'visible';
        contactsList.style.opacity = '1';
        console.log('✅ Successfully added', contacts.length, 'contacts to sidebar');

        // CRITICAL: Hide empty state when contacts exist (emptyContactsState already declared at line 666)
        const emptyState = document.getElementById('empty-contacts-state');
        if (emptyState) {
            emptyState.style.display = 'none';
            emptyState.innerHTML = ''; // Clear any content
            console.log('✅ Empty state hidden - user has contacts');
        }

        // Force contacts to be visible
        const addedContacts = contactsList.querySelectorAll('.conversation-item:not(.server-item)');
        console.log('Contacts in DOM:', addedContacts.length);
        addedContacts.forEach(contact => {
            contact.style.display = 'flex';
            contact.style.visibility = 'visible';
        });

    } catch (error) {
        console.error('Error loading friends to sidebar:', error);
    } finally {
        isLoadingContacts = false;
        console.log('loadFriendsToSidebar complete');
    }
}

// NEW HELPER FUNCTION - Add this to contact_management.js
function createContactElementWithMessage(contactName, lastMessage) {
    if (!contactName || contactName.trim() === '') {
        return null;
    }
    
    if (window.closedDMsList && window.closedDMsList.has(contactName)) {
        return null;
    }
    
    const contactsList = document.getElementById('contacts-list');
    if (!contactsList) {
        return null;
    }
    
    const contactElement = document.createElement('div');
    contactElement.className = 'conversation-item';
    contactElement.setAttribute('data-name', contactName);
    
    const initials = extractInitials(contactName);
    const bgColor = generateAvatarColor(contactName);
    
    const currentUserName = window.userProfile?.name || window.currentUser?.email?.split('@')[0] || 'User';
    const isCurrentUser = contactName === currentUserName;
    
    let avatarHtml;
    if (isCurrentUser) {
        avatarHtml = `
            <div class="user-avatar" style="
                background-image: none !important; 
                background-color: ${bgColor} !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                color: #ffffff !important;
                font-weight: 600 !important;
                font-size: 18px !important;
                width: 48px !important;
                height: 48px !important;
                border-radius: 50% !important;
                flex-shrink: 0 !important;
            ">${initials}</div>`;
    } else {
        const contactProfile = window.userProfiles?.[contactName];
        const realPicture = contactProfile?.profilePicture;

        if (realPicture &&
            (realPicture.startsWith('http') || realPicture.startsWith('data:') || realPicture.includes('supabase'))) {
            // SECURITY FIX: Escape URL to prevent XSS in CSS
            const safePicture = realPicture.replace(/['"\\]/g, '\\$&');
            avatarHtml = `
                <div class="user-avatar" style="
                    background-image: url('${safePicture}') !important;
                    background-size: cover !important;
                    background-position: center !important;
                    background-repeat: no-repeat !important;
                    width: 48px !important;
                    height: 48px !important;
                    border-radius: 50% !important;
                    flex-shrink: 0 !important;
                "></div>`;
        } else {
            avatarHtml = `
                <div class="user-avatar" style="
                    background-image: none !important; 
                    background-color: ${bgColor} !important;
                    display: flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    color: #ffffff !important;
                    font-weight: 600 !important;
                    font-size: 18px !important;
                    width: 48px !important;
                    height: 48px !important;
                    border-radius: 50% !important;
                    flex-shrink: 0 !important;
                ">${initials}</div>`;
        }
    }
    
    // *** BUILD LAST MESSAGE WITH CHECKMARK ***
    let lastMessageHTML = '';
    let timeText = '';

    if (lastMessage && lastMessage.content && lastMessage.content.trim() !== '') {
        // Format message content
        let msgContent = lastMessage.content || '';
        if (msgContent.length > 30) {
            msgContent = msgContent.substring(0, 30) + '...';
        }
        
        // Escape HTML
        msgContent = msgContent
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // Format time
        const msgDate = new Date(lastMessage.created_at);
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
        
        // Build last message HTML
        if (lastMessage.sender_id === currentUser.id) {
            lastMessageHTML = `<span style="font-weight: 400;">${msgContent}</span>`;
        } else {
            lastMessageHTML = `<span style="font-weight: 400;">${msgContent}</span>`;
        }

        // Store timestamp for sorting
        contactElement.dataset.lastMessageTime = lastMessage.created_at;
    } else {
        lastMessageHTML = '<span style="color: #888; font-weight: 400; font-style: italic;">Click to start chatting</span>';
    }
    
    // SECURITY FIX: Escape contact name and time text to prevent XSS
    const safeContactName = escapeHtml(contactName);
    const safeTimeText = escapeHtml(timeText);

    // Build checkmark HTML if this is a sent message
    let checkmarkHTML = '';
    if (lastMessage && lastMessage.sender_id === currentUser.id && lastMessage.content && lastMessage.content.trim() !== '') {
        const checkmarkUrl = lastMessage.is_read === true
            ? 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done_all/materialicons/24px.svg'
            : 'https://raw.githubusercontent.com/google/material-design-icons/master/src/action/done/materialicons/24px.svg';

        checkmarkHTML = `<img src="${checkmarkUrl}" class="contact-checkmark" data-message-id="${lastMessage.id}" data-is-read="${lastMessage.is_read}">`;
    }

    // Get display name and username from profile
    const contactProfile = window.userProfiles?.[contactName];
    const displayName = contactProfile?.displayName || contactName;
    const username = contactProfile?.name || contactName;
    const safeDisplayName = escapeHtml(displayName);
    const safeUsername = escapeHtml(username);

    // Show username below display name if they're different
    const nameHTML = (displayName !== username)
        ? `<div style="display: flex; flex-direction: column;">
            <div class="contact-name" style="font-weight: 600; font-size: 15px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${safeDisplayName}</div>
            <div class="contact-username" style="font-size: 12px; color: #888; opacity: 0.8; margin-top: 1px;">@${safeUsername}</div>
          </div>`
        : `<div class="contact-name" style="font-weight: 600; font-size: 15px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px;">${safeContactName}</div>`;

    contactElement.innerHTML = avatarHtml + `
        <div class="contact-info" style="flex: 1; margin-left: 12px;">
            <div class="contact-header" style="display: flex; justify-content: space-between; align-items: flex-start;">
                ${nameHTML}
                <div style="display: flex; flex-direction: column; align-items: flex-end; min-width: 50px;">
                    <div class="contact-time" style="font-size: 11px; color: #888; opacity: 0.7; white-space: nowrap;">${safeTimeText}</div>
                    ${checkmarkHTML}
                </div>
            </div>
            <div class="contact-last-message" style="
                font-size: 13px;
                color: #666;
                opacity: 0.8;
                margin-top: 2px;
                font-weight: 400;
                font-style: normal;
                padding-right: 20px;
            ">${lastMessageHTML}</div>
        </div>
    `;
    
    contactElement.addEventListener('click', function(e) {
        console.log('👆 Contact clicked:', contactName);
        if (typeof window.selectContact === 'function') {
            console.log('✅ Calling window.selectContact');
            window.selectContact(contactName);
        } else if (typeof selectContact === 'function') {
            console.log('✅ Calling selectContact (no window)');
            selectContact(contactName);
        } else {
            console.error('❌ selectContact function not found!');
        }
    });

    contactElement.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        return false;
    });

    return contactElement;
}

// Make it globally accessible
window.loadFriendsToSidebar = loadFriendsToSidebar;
window.createContactElementWithMessage = createContactElementWithMessage;

