// ==========================================
// FRIEND STATUS LOADER - COMPLETE FIXED VERSION
// ==========================================

// Only define if not already defined to avoid duplicate declaration error
if (typeof window.loadFriendStatusFromDatabase === 'undefined') {
    window.loadFriendStatusFromDatabase = async function() {
        if (!currentUser) return;
        
        try {
            // Initialize the global friend status object
            if (!window.userFriendStatus) {
                window.userFriendStatus = {};
            }
            
            // Get all your contacts
            const { data: contacts } = await supabase
                .from('user_contacts')
                .select('*')
                .eq('user_id', currentUser.id);

            if (contacts) {
                for (const contact of contacts) {
                    const contactName = contact.contact_username;
                    if (!contactName || !contact.contact_id) continue;
                    
                    // Check ACTUAL friendship status in contacts table
                    const { data: friendship } = await supabase
                        .from('contacts')
                        .select('*')
                        .eq('user_id', currentUser.id)
                        .eq('contact_id', contact.contact_id)
                        .single();

                    if (friendship) {
                        // They ARE your friend - context menu should show "Unfriend"
                        window.userFriendStatus[contactName] = true;
                        
                        // Remove any visual indicators for unfriended users
                        const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
                        if (contactElement) {
                            contactElement.style.borderLeft = '';
                            contactElement.title = '';
                        }
                    } else {
                        // Check for pending friend request
                        const { data: pendingRequest } = await supabase
                            .from('friend_requests')
                            .select('*')
                            .or(`sender_id.eq.${currentUser.id},receiver_id.eq.${currentUser.id}`)
                            .or(`sender_id.eq.${contact.contact_id},receiver_id.eq.${contact.contact_id}`)
                            .eq('status', 'pending')
                            .single();

                        if (pendingRequest) {
                            if (pendingRequest.sender_id === currentUser.id) {
                                window.userFriendStatus[contactName] = 'pending';
                            } else {
                                window.userFriendStatus[contactName] = 'pending_received';
                            }
                        } else {
                            // Not friends and no pending request
                            window.userFriendStatus[contactName] = false;
                            
                            // Add visual indicator
                            const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
                            if (contactElement) {
                                contactElement.style.borderLeft = '2px solid #666';
                                contactElement.title = '';
                            }
                        }
                    }
                }
            }
            
        } catch (error) {
            console.log('Error loading friend status:', error);
        }
    };
    
    // Initialize on page load
    function initializeFriendStatusLoader() {
        // Load friend status after contacts are loaded
        setTimeout(async () => {
            await loadFriendStatusFromDatabase();
        }, 1500);
        
        // Also reload when user logs in
        if (typeof supabase !== 'undefined') {
            supabase.auth.onAuthStateChange(async (event, session) => {
                if (event === 'SIGNED_IN' && session?.user) {
                    setTimeout(async () => {
                        await loadFriendStatusFromDatabase();
                    }, 2000);
                }
            });
        }
    }
    
    // Start the system if user is already logged in
    if (typeof currentUser !== 'undefined' && currentUser) {
        initializeFriendStatusLoader();
    }
}