// ==========================================
// CHANNEL READ STATUS MANAGEMENT
// Marks messages as read when users view channels
// ==========================================

async function markChannelMessagesAsRead(channelId) {
    if (!window.currentUser || !channelId || !supabase) {
                return 0;
    }

    try {
        
        // Find all unread messages in this channel that were NOT sent by current user
        const { data: unreadMessages, error: messagesError } = await supabase




            .neq('sender_id', window.currentUser.id); // Don't mark our own messages as read

        if (messagesError) {
            throw messagesError;
        }

        if (unreadMessages && unreadMessages.length > 0) {
            const messageIds = unreadMessages.map(m => m.id);

            
            const { error: updateError } = await supabase

                .update({
                    is_read: true,
                    read_at: new Date().toISOString()
                })

            if (updateError) {
                throw updateError;
            }

                                                return messageIds.length;
        }

                return 0;

    } catch (error) {
                return 0;
    }
}

// Expose to window
window.markChannelMessagesAsRead = markChannelMessagesAsRead;

