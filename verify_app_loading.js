// Comprehensive app loading verification script
console.log('🔍 Starting comprehensive app verification...\n');

// Track errors during load
let loadErrors = [];
let criticalSystems = {
    'Supabase': false,
    'User Authentication': false,
    'Tab Switching': false,
    'Server System': false,
    'Contact Loading': false,
    'Channel Loading': false
};

// Override console.error temporarily to catch errors
const originalError = console.error;
console.error = function(...args) {
    loadErrors.push(args.join(' '));
    originalError.apply(console, args);
};

async function verifyAppLoading() {
    console.log('⏰ Waiting for initial load...');

    // Wait a bit for everything to initialize
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n📋 VERIFICATION REPORT:\n');
    console.log('=' .repeat(50));

    // 1. Check Supabase
    console.log('\n1. Supabase Connection:');
    if (typeof supabase !== 'undefined') {
        criticalSystems['Supabase'] = true;
        console.log('   ✅ Supabase client loaded');
    } else {
        console.log('   ❌ Supabase not found!');
    }

    // 2. Check User Authentication
    console.log('\n2. User Authentication:');
    if (window.currentUser && window.currentUser.id) {
        criticalSystems['User Authentication'] = true;
        console.log('   ✅ User authenticated:', window.currentUser.email);
    } else {
        console.log('   ⚠️ No user authenticated yet');
    }

    // 3. Check Tab System
    console.log('\n3. Tab System:');
    const tabFunctions = [
        'switchToAllTab',
        'switchToContactsTab',
        'switchToChannelsTab',
        'switchToFriendsTab'
    ];

    let allTabFunctionsExist = true;
    for (const fn of tabFunctions) {
        if (typeof window[fn] === 'function') {
            console.log(`   ✅ ${fn} exists`);
        } else {
            console.log(`   ❌ ${fn} missing!`);
            allTabFunctionsExist = false;
        }
    }
    criticalSystems['Tab Switching'] = allTabFunctionsExist;

    // 4. Check Server System
    console.log('\n4. Server/Channel System:');
    if (window.serverSystemReady) {
        criticalSystems['Server System'] = true;
        console.log('   ✅ Server system ready');
    } else {
        console.log('   ⚠️ Server system not ready yet');
    }

    if (window.userServers && Array.isArray(window.userServers)) {
        criticalSystems['Channel Loading'] = window.userServers.length > 0;
        console.log(`   ✅ User servers loaded: ${window.userServers.length} server(s)`);
    } else {
        console.log('   ⚠️ No servers loaded');
    }

    // 5. Check Contacts
    console.log('\n5. Contact System:');
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        const contactItems = contactsList.querySelectorAll('.conversation-item:not(.server-item)');
        if (contactItems.length > 0) {
            criticalSystems['Contact Loading'] = true;
            console.log(`   ✅ Contacts loaded: ${contactItems.length} contact(s)`);
        } else {
            console.log('   ⚠️ No contacts in DOM');
        }
    } else {
        console.log('   ❌ Contacts list element not found!');
    }

    // 6. Check for JavaScript Errors
    console.log('\n6. JavaScript Errors:');
    if (loadErrors.length === 0) {
        console.log('   ✅ No errors detected during load');
    } else {
        console.log(`   ❌ ${loadErrors.length} error(s) found:`);
        loadErrors.forEach((err, i) => {
            console.log(`      ${i + 1}. ${err.substring(0, 100)}...`);
        });
    }

    // 7. Check Parallel Loading
    console.log('\n7. Parallel Loading Check:');
    if (window.lastLoadTimings) {
        const { contactsStart, contactsEnd, serversStart, serversEnd } = window.lastLoadTimings;

        if (contactsStart && serversStart) {
            const overlap = Math.min(contactsEnd, serversEnd) - Math.max(contactsStart, serversStart);
            const totalTime = Math.max(contactsEnd, serversEnd) - Math.min(contactsStart, serversStart);

            if (overlap > 0) {
                const parallelPercent = (overlap / totalTime * 100).toFixed(1);
                console.log(`   ✅ Parallel loading detected: ${parallelPercent}% overlap`);
                console.log(`   📊 Contacts: ${contactsEnd - contactsStart}ms`);
                console.log(`   📊 Servers: ${serversEnd - serversStart}ms`);
            } else {
                console.log('   ⚠️ Sequential loading detected');
            }
        } else {
            console.log('   ℹ️ Load timing data not available');
        }
    }

    // Final Summary
    console.log('\n' + '=' .repeat(50));
    console.log('\n🎯 FINAL STATUS:');

    const passedSystems = Object.values(criticalSystems).filter(v => v).length;
    const totalSystems = Object.keys(criticalSystems).length;
    const allPassed = passedSystems === totalSystems;

    console.log(`\n   Systems Passed: ${passedSystems}/${totalSystems}`);

    Object.entries(criticalSystems).forEach(([name, status]) => {
        console.log(`   ${status ? '✅' : '❌'} ${name}`);
    });

    if (allPassed && loadErrors.length === 0) {
        console.log('\n🎉 APP LOADING SUCCESSFUL - All systems operational!');
    } else {
        console.log('\n⚠️ APP LOADING ISSUES DETECTED - Review errors above');
    }

    // Restore original console.error
    console.error = originalError;

    console.log('\n💡 Run verifyAppLoading() again to re-check');
}

// Make it available globally
window.verifyAppLoading = verifyAppLoading;

// Auto-run after a delay
setTimeout(() => {
    console.log('🚀 Auto-running verification in 3 seconds...');
    setTimeout(verifyAppLoading, 3000);
}, 100);

console.log('✅ Verification script loaded. Use verifyAppLoading() to check app status.');