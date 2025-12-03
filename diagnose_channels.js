// Diagnostic tool to check why channels aren't persisting

async function diagnoseChannels() {
    console.log('🔍 CHANNEL DIAGNOSTICS STARTING...\n');

    // 1. Check user authentication
    console.log('1️⃣ User Authentication:');
    if (window.currentUser) {
        console.log('✅ User is authenticated:', window.currentUser.id);
    } else {
        console.log('❌ No authenticated user!');
        return;
    }

    // 2. Check server system status
    console.log('\n2️⃣ Server System Status:');
    console.log('serverSystemReady:', window.serverSystemReady ? '✅ Yes' : '❌ No');
    console.log('needsServerInit:', window.needsServerInit ? '⚠️ Yes' : '✅ No');
    console.log('userServers array:', window.userServers ? `✅ ${window.userServers.length} servers` : '❌ Not loaded');

    // 3. Check functions availability
    console.log('\n3️⃣ Functions Available:');
    console.log('initializeServerSystem:', typeof window.initializeServerSystem === 'function' ? '✅' : '❌');
    console.log('loadUserServers:', typeof window.loadUserServers === 'function' ? '✅' : '❌');
    console.log('showServersList:', typeof window.showServersList === 'function' ? '✅' : '❌');

    // 4. Try to manually load servers
    console.log('\n4️⃣ Attempting to load servers from database...');
    try {
        const { data: memberships, error } = await supabase
            .from('server_members')
            .select(`
                server_id,
                role,
                servers (
                    id,
                    name,
                    description,
                    owner_id,
                    member_count,
                    invite_code,
                    icon_url,
                    created_at
                )
            `)
            .eq('user_id', window.currentUser.id);

        if (error) {
            console.error('❌ Database error:', error);
        } else if (memberships && memberships.length > 0) {
            console.log(`✅ Found ${memberships.length} server(s) in database:`);
            memberships.forEach(m => {
                console.log(`   • ${m.servers.name} (ID: ${m.servers.id})`);
            });
        } else {
            console.log('⚠️ No servers found for this user');
        }
    } catch (err) {
        console.error('❌ Failed to query database:', err);
    }

    // 5. Check current tab
    console.log('\n5️⃣ Current Tab:');
    const activeTab = localStorage.getItem('activeTab');
    console.log('Active tab:', activeTab || 'all');

    // 6. Check DOM elements
    console.log('\n6️⃣ DOM Elements:');
    const contactsList = document.getElementById('contacts-list');
    console.log('contacts-list element:', contactsList ? '✅ Found' : '❌ Missing');
    if (contactsList) {
        const serverItems = contactsList.querySelectorAll('.server-item');
        console.log(`Server items in DOM: ${serverItems.length}`);
    }

    console.log('\n🔍 DIAGNOSTICS COMPLETE');
    console.log('💡 To fix: Run fixChannels() to force reload channels');
}

// Function to force reload channels
async function fixChannels() {
    console.log('🔧 Forcing channel reload...');

    // Force initialize if needed
    if (!window.serverSystemReady) {
        console.log('Initializing server system...');
        await window.initializeServerSystem();
    }

    // Switch to All tab to show everything
    if (typeof window.switchToAllTab === 'function') {
        console.log('Switching to All tab...');
        await window.switchToAllTab();
    }

    console.log('✅ Channels should now be visible');
}

// Export functions
window.diagnoseChannels = diagnoseChannels;
window.fixChannels = fixChannels;

// Auto-diagnose on load
setTimeout(() => {
    console.log('Running automatic channel diagnosis...');
    diagnoseChannels();
}, 3000);

console.log('💡 Channel diagnostic tools loaded. Use diagnoseChannels() or fixChannels() in console.');