// ==========================================
// FRIEND REQUEST SYSTEM - COMPLETE FIXED VERSION
// ==========================================

// Check for friend requests and show notifications
async function checkFriendRequests() {
    if (!currentUser) return;

    try {
        // Get ONLY received pending friend requests (not sent ones)
        const { data: receivedRequests } = await supabase
            .from('friend_requests')
            .select('*')
            .eq('receiver_id', currentUser.id)
            .eq('status', 'pending');

        const receivedCount = (receivedRequests || []).length;

        console.log('Friend requests received:', receivedCount);

        // Update the badge on the Contacts button (show-friends)
        const contactsButton = document.getElementById('show-friends');
        const badge = document.getElementById('friend-request-badge');

        if (contactsButton && badge) {
            if (receivedCount > 0) {
                // SHOW badge instantly
                badge.style.cssText = `
                    position: absolute !important;
                    top: 2px !important;
                    right: 18px !important;
                    background: #FF3B30 !important;
                    color: #FFFFFF !important;
                    border-radius: 10px !important;
                    min-width: 18px !important;
                    height: 18px !important;
                    display: inline-flex !important;
                    align-items: center !important;
                    justify-content: center !important;
                    font-size: 11px !important;
                    font-weight: 600 !important;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                    z-index: 1000 !important;
                    padding: 0 6px !important;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.3) !important;
                    line-height: 18px !important;
                    text-align: center !important;
                `;
                badge.textContent = receivedCount;
                badge.style.display = 'inline-flex';
                console.log('Badge shown for', receivedCount, 'received friend requests');
            } else {
                // HIDE badge instantly
                badge.style.display = 'none';
                badge.textContent = '';
                console.log('Badge hidden, no friend requests');
            }
        }

        // Also update the badge on the left sidebar contacts icon
        const sidebarBadge = document.getElementById('sidebar-contacts-badge');
        if (sidebarBadge) {
            if (receivedCount > 0) {
                sidebarBadge.textContent = receivedCount;
                sidebarBadge.style.display = 'flex';
                console.log('Sidebar badge shown for', receivedCount, 'received friend requests');
            } else {
                sidebarBadge.style.display = 'none';
                sidebarBadge.textContent = '';
            }
        }

        // Also update any other contact buttons (for mobile/responsive layouts)
        const otherButtons = document.querySelectorAll('#bottom-contacts-btn, #contacts-button');
        otherButtons.forEach(button => {
            let altBadge = button.querySelector('.contacts-notification');

            if (receivedCount > 0) {
                if (!altBadge) {
                    altBadge = document.createElement('div');
                    altBadge.className = 'contacts-notification';
                    altBadge.style.cssText = `
                        position: absolute !important;
                        top: -2px !important;
                        right: -2px !important;
                        background: #FF3B30 !important;
                        color: #FFFFFF !important;
                        border-radius: 50% !important;
                        min-width: 16px !important;
                        height: 16px !important;
                        display: flex !important;
                        align-items: center !important;
                        justify-content: center !important;
                        font-size: 10px !important;
                        font-weight: 600 !important;
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
                        z-index: 1000 !important;
                        box-shadow: 0 1px 2px rgba(0,0,0,0.3) !important;
                        line-height: 16px !important;
                        text-align: center !important;
                        padding: 0 4px !important;
                    `;
                    button.style.position = 'relative';
                    button.appendChild(altBadge);
                }
                altBadge.textContent = receivedCount;
                altBadge.style.display = 'flex';
            } else if (altBadge) {
                altBadge.remove();
            }
        });

    } catch (error) {
        console.log('Error checking friend requests:', error);
    }
}

function setupFriendRequestNotifications() {
    console.log('Setting up friend request notifications');

    // Check immediately
    checkFriendRequests();

    // Set up real-time listener for friend requests
    supabase
        .channel('friend-requests-channel')
        .on('postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'friend_requests' },
            async (payload) => {
                console.log('New friend request detected:', payload);

                const request = payload.new;

                // Handle BOTH sent and received requests for instant updates
                if (request.receiver_id === currentUser.id) {
                    // Incoming request - show notification
                    console.log('Incoming friend request from:', request.sender_id);

                    // INSTANTLY update badge
                    await checkFriendRequests();

                    // Get sender info
                    const { data: senderProfile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', request.sender_id)
                        .single();

                    if (senderProfile) {
                        console.log('Friend request from:', senderProfile.username);
                        showFriendRequestNotification(senderProfile.username);
                        // Update friend status immediately
                        window.userFriendStatus[senderProfile.username] = 'pending_received';
                    }
                } else if (request.sender_id === currentUser.id) {
                    // Outgoing request - update sender's UI immediately
                    const { data: receiverProfile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', request.receiver_id)
                        .single();

                    if (receiverProfile) {
                        window.userFriendStatus[receiverProfile.username] = 'pending';
                        console.log('Outgoing friend request to:', receiverProfile.username);

                        // Update UI if viewing this contact
                        updateContactUIStatus(receiverProfile.username, 'pending');

                        // Don't update badge for sender - only receiver sees notification
                    }
                }
            })
        .on('postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'friend_requests' },
            async (payload) => {
                console.log('Friend request updated:', payload);

                const request = payload.new;

                // If request was accepted or rejected, update badge immediately
                if (request.receiver_id === currentUser.id && request.status !== 'pending') {
                    console.log('Friend request status changed to:', request.status);
                    await checkFriendRequests();

                    // If accepted, update friend status
                    if (request.status === 'accepted') {
                        const { data: senderProfile } = await supabase
                            .from('profiles')
                            .select('*')
                            .eq('id', request.sender_id)
                            .single();

                        if (senderProfile) {
                            window.userFriendStatus[senderProfile.username] = true;
                            updateContactUIStatus(senderProfile.username, 'friend');
                        }
                    }
                }
            })
        .on('postgres_changes',
            { event: 'DELETE', schema: 'public', table: 'friend_requests' },
            async (payload) => {
                console.log('Friend request deleted:', payload);

                const request = payload.old;

                // If this was a request for me, update badge immediately
                if (request.receiver_id === currentUser.id) {
                    console.log('Friend request for current user deleted');
                    await checkFriendRequests();
                }
            })
        .subscribe((status) => {
            console.log('Friend request subscription status:', status);
        });
}

async function showFriendRequestNotification(senderName) {
    // DISABLED: Never show friend request notifications
    console.log('Friend request notification disabled for:', senderName);
    return;
}

// Update contact UI status
function updateContactUIStatus(contactName, status) {
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return;
    
    // Remove old status indicators
    contactElement.classList.remove('pending', 'friend', 'unfriended');
    
    // Add new status
    if (status === 'pending') {
        contactElement.classList.add('pending');
        contactElement.title = 'Friend request pending';
    } else if (status === 'friend') {
        contactElement.classList.add('friend');
        contactElement.title = 'Friend';
    } else if (status === 'unfriended') {
        contactElement.classList.add('unfriended');
        contactElement.title = 'Not a friend';
    }
}

// Send friend request to database
async function sendFriendRequestToDatabase(contactName) {
    if (!currentUser) return false;

    try {
        // Get contact's profile
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (!contactProfile) return false;

        // First check if they are already friends
        const { data: existingFriendship } = await supabase
            .from('contacts')
            .select('*')
            .or(`and(user1_id.eq.${currentUser.id},user2_id.eq.${contactProfile.id}),and(user1_id.eq.${contactProfile.id},user2_id.eq.${currentUser.id})`)
            .single();

        if (existingFriendship) {
            console.log('Already friends with', contactName);
            return false;
        }

        // Check if there's already a pending request
        const { data: existingRequest } = await supabase
            .from('friend_requests')
            .select('*')
            .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${contactProfile.id}),and(sender_id.eq.${contactProfile.id},receiver_id.eq.${currentUser.id})`)
            .single();

        if (existingRequest) {
            console.log('Friend request already pending for', contactName);
            return false;
        }

        // Send new friend request
        const { error } = await supabase
            .from('friend_requests')
            .insert({
                sender_id: currentUser.id,
                receiver_id: contactProfile.id,
                status: 'pending'
            });

        // Also reactivate the contact in user_contacts
        await supabase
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

        // Update local status immediately
        window.userFriendStatus[contactName] = 'pending';
        updateContactUIStatus(contactName, 'pending');

        // Don't update badge for sender - only receiver should see notification
        if (!error) {
            console.log('Friend request sent to', contactName);
        }

        return !error;
    } catch (error) {
        console.log('Error sending friend request:', error);
        return false;
    }
}

// Cancel friend request
async function cancelFriendRequestInDatabase(contactName) {
    if (!currentUser) return false;

    try {
        // Get contact's profile
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (!contactProfile) return false;

        // Cancel friend request
        const { error } = await supabase
            .from('friend_requests')
            .delete()
            .eq('sender_id', currentUser.id)
            .eq('receiver_id', contactProfile.id);

        // Update local status immediately
        window.userFriendStatus[contactName] = false;
        updateContactUIStatus(contactName, 'unfriended');

        // Don't update badge for sender - only receiver has notification
        if (!error) {
            console.log('Friend request canceled for', contactName);
        }

        return !error;
    } catch (error) {
        console.log('Error canceling friend request:', error);
        return false;
    }
}

// Unfriend contact in database
async function unfriendContactInDatabase(contactName) {
    if (!currentUser) return false;

    try {
        console.log('Unfriending contact:', contactName);

        // Get contact's profile
        const { data: contactProfile } = await supabase
            .from('profiles')
            .select('*')
            .eq('username', contactName)
            .single();

        if (!contactProfile) {
            console.log('Contact profile not found');
            return false;
        }

        // Remove from contacts table (BOTH DIRECTIONS)
        const { error: error1 } = await supabase
            .from('contacts')
            .delete()
            .eq('user1_id', currentUser.id)
            .eq('user2_id', contactProfile.id);

        const { error: error2 } = await supabase
            .from('contacts')
            .delete()
            .eq('user1_id', contactProfile.id)
            .eq('user2_id', currentUser.id);

        // Mark as inactive in user_contacts for BOTH users
        const { error: error3 } = await supabase
            .from('user_contacts')
            .update({
                is_active: false,
                friend_status: 'unfriended'
            })
            .eq('user_id', currentUser.id)
            .eq('contact_id', contactProfile.id);

        // Also mark as inactive for the OTHER user
        const { error: error4 } = await supabase
            .from('user_contacts')
            .update({
                is_active: false,
                friend_status: 'unfriended'
            })
            .eq('user_id', contactProfile.id)
            .eq('contact_id', currentUser.id);

        // Remove any pending friend requests between both users
        await supabase
            .from('friend_requests')
            .delete()
            .or(`and(sender_id.eq.${currentUser.id},receiver_id.eq.${contactProfile.id}),and(sender_id.eq.${contactProfile.id},receiver_id.eq.${currentUser.id})`);

        if (error1 || error2) {
            console.log('Error removing from contacts table');
            return false;
        }

        // Update local status immediately
        window.userFriendStatus[contactName] = false;
        updateContactUIStatus(contactName, 'unfriended');

        console.log('Successfully unfriended', contactName);
        return true;

    } catch (error) {
        console.log('Error unfriending contact:', error);
        return false;
    }
}

// Export functions globally
window.checkFriendRequests = checkFriendRequests;
window.setupFriendRequestNotifications = setupFriendRequestNotifications;
window.sendFriendRequestToDatabase = sendFriendRequestToDatabase;
window.cancelFriendRequestInDatabase = cancelFriendRequestInDatabase;
window.unfriendContactInDatabase = unfriendContactInDatabase;
window.updateContactUIStatus = updateContactUIStatus;

