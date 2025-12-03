// ==========================================
// CLEANUP OLD DATE PILLS - REMOVE NOVEMBER 7 AND OTHER FAKE DATES
// ==========================================

console.log('Cleaning up old fake date pills...');

// Function to remove old date_pill system messages from the database
async function cleanupOldDatePills() {
    if (!window.supabase || !window.currentUser) {
        console.log('Waiting for supabase and user...');
        setTimeout(cleanupOldDatePills, 1000);
        return;
    }

    try {
        // Delete ALL old date_pill system messages from channel_messages
        const { data, error } = await supabase
            .from('channel_messages')
            .delete()
            .eq('is_system_message', true)
            .eq('system_message_type', 'date_pill');

        if (error) {
            console.error('Error cleaning up date pills:', error);
        } else {
            console.log('Old date pills cleaned up successfully!', data);
        }
    } catch (error) {
        console.error('Failed to cleanup date pills:', error);
    }
}

// Run cleanup after a delay to ensure supabase is ready
setTimeout(cleanupOldDatePills, 2000);

console.log('Date pill cleanup script loaded!');