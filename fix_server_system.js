// EMERGENCY FIX: Replace corrupted server system initialization

// This fixes the server/channel loading issue on page refresh
async function fixedInitializeServerSystem() {
    console.log('🌐🔧 Initializing server system (FIXED)...');

    // Clear any cached server data
    window.serverDataCache = null;
    console.log('🗑️ Cleared server data cache - will fetch fresh from Supabase');

    // Check if user is authenticated
    if (!window.currentUser) {
        console.log('⏳ User not authenticated, waiting...');
        setTimeout(fixedInitializeServerSystem, 50);
        return;
    }

    // Load user servers
    await loadUserServers();

    // Setup event listeners
    if (typeof setupServerEventListeners === 'function') {
        setupServerEventListeners();
    }

    // Setup global channel sidebar updates
    if (typeof setupGlobalChannelSidebarUpdates === 'function') {
        setupGlobalChannelSidebarUpdates();
    }

    // Load channel notification badges
    if (window.ChannelNotificationSystem) {
        setTimeout(() => {
            window.ChannelNotificationSystem.loadAllBadges();
        }, 1000);
    }

    // Mark system as ready
    window.serverSystemReady = true;
    console.log('✅ Server system READY! Channels are now clickable.');
    console.log('Server system initialized successfully');
}

// Override the broken initializeServerSystem
window.initializeServerSystem = fixedInitializeServerSystem;

// Also fix it in the serverSystem object if it exists
if (window.serverSystem) {
    window.serverSystem.init = fixedInitializeServerSystem;
}

console.log('✅ Server system fix loaded. Channels should now persist after refresh.');