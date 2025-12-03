// Settings & Contact pop Up //

// IMPROVED: Use event delegation on menu-overlay for better reliability
function setupMenuHandlers() {
    const menuOverlay = document.getElementById('menu-overlay');
    if (!menuOverlay) {
        console.log('⚠️ Menu overlay not found, retrying...');
        setTimeout(setupMenuHandlers, 100);
        return;
    }

    // AGGRESSIVE: Direct listeners on each menu item
    const menuItems = menuOverlay.querySelectorAll('.menu-item');
    console.log('🔧 Found menu items:', menuItems.length);

    menuItems.forEach((item, index) => {
        const span = item.querySelector('span');
        const itemText = span?.textContent.trim();
        console.log(`  ${index + 1}. "${itemText}"`);

        item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🍔 CLICKED:', itemText);

            // Close menu
            menuOverlay.classList.remove('active');

            // Handle action
            if (itemText === 'Contacts') {
                console.log('→ Contacts menu item disabled');
                // showContactsPopup(); // DISABLED - User requested to remove popup
            } else if (itemText === 'Settings') {
                console.log('→ Opening Settings popup');
                showSettingsPopup();
            } else if (itemText === 'View Profile') {
                console.log('→ Opening View Profile modal');
                if (typeof showProfileModal === 'function') {
                    showProfileModal();
                }
            } else if (itemText === 'Make Channel') {
                console.log('→ Opening Make Channel modal');
                if (typeof showCreateServerModal === 'function') {
                    showCreateServerModal();
                }
            } else if (itemText === 'Join Channel') {
                console.log('→ Opening Join Channel modal');
                if (typeof showJoinServerModal === 'function') {
                    showJoinServerModal();
                }
            }
        }, true); // Use capture phase!
    });

    console.log('✅ Direct menu handlers set up on', menuItems.length, 'items');
}

// Run setup when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupMenuHandlers);
} else {
    setupMenuHandlers();
}

// ALSO set up after a delay to catch any dynamically added elements
setTimeout(setupMenuHandlers, 1000);

// DEBUG: Find what's blocking clicks
document.addEventListener('click', function(e) {
    const menuOverlay = document.getElementById('menu-overlay');
    if (!menuOverlay || !menuOverlay.classList.contains('active')) return;

    // Check if click is within menu bounds
    const rect = menuOverlay.getBoundingClientRect();
    if (e.clientX >= rect.left && e.clientX <= rect.right &&
        e.clientY >= rect.top && e.clientY <= rect.bottom) {

        console.log('🎯 CLICK DETECTED ON MENU AREA:');
        console.log('  Click position:', e.clientX, e.clientY);
        console.log('  Target element:', e.target);
        console.log('  Target class:', e.target.className);
        console.log('  Target id:', e.target.id);
        console.log('  Closest menu-item:', e.target.closest('.menu-item'));

        // Check what element is ACTUALLY at this position
        const elementAtPoint = document.elementFromPoint(e.clientX, e.clientY);
        console.log('  Element at click point:', elementAtPoint);
        console.log('  Element z-index:', window.getComputedStyle(elementAtPoint).zIndex);
    }
}, true);

// Function to show contacts popup
function showContactsPopup() {
    console.log('📞 showContactsPopup called');
    const contactsOverlay = document.getElementById('contacts-popup-overlay');
    console.log('📞 Contacts overlay element:', contactsOverlay);
    if (contactsOverlay) {
        contactsOverlay.classList.add('show');
        contactsOverlay.style.display = 'flex';
        contactsOverlay.style.visibility = 'visible';
        contactsOverlay.style.opacity = '1';
        console.log('✅ Contacts popup shown');
    } else {
        console.error('❌ contacts-popup-overlay not found!');
    }
}

// Function to hide contacts popup
function hideContactsPopup() {
    const contactsOverlay = document.getElementById('contacts-popup-overlay');
    if (contactsOverlay) {
        contactsOverlay.classList.remove('show');
        contactsOverlay.style.display = '';
        contactsOverlay.style.visibility = '';
        contactsOverlay.style.opacity = '';
    }
}

// Function to show settings popup
function showSettingsPopup() {
    console.log('⚙️ showSettingsPopup called');
    const settingsOverlay = document.getElementById('settings-popup-overlay');
    console.log('⚙️ Settings overlay element:', settingsOverlay);
    if (settingsOverlay) {
        settingsOverlay.classList.add('show');
        settingsOverlay.style.display = 'flex';
        settingsOverlay.style.visibility = 'visible';
        settingsOverlay.style.opacity = '1';
        console.log('✅ Settings popup shown');
    } else {
        console.error('❌ settings-popup-overlay not found!');
    }
}

// Function to hide settings popup
function hideSettingsPopup() {
    const settingsOverlay = document.getElementById('settings-popup-overlay');
    if (settingsOverlay) {
        settingsOverlay.classList.remove('show');
        settingsOverlay.style.display = '';
        settingsOverlay.style.visibility = '';
        settingsOverlay.style.opacity = '';
    }
}

// Close popups when clicking overlay - USE DELEGATION
function setupPopupClosers() {
    const contactsOverlay = document.getElementById('contacts-popup-overlay');
    const settingsOverlay = document.getElementById('settings-popup-overlay');

    if (contactsOverlay) {
        contactsOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                hideContactsPopup();
            }
        });
    }

    if (settingsOverlay) {
        settingsOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                hideSettingsPopup();
            }
        });
    }
}

// Set up closers immediately and after delay
setupPopupClosers();
setTimeout(setupPopupClosers, 1000);

// Also handle the bottom contacts button - DISABLED
// document.getElementById('bottom-contacts-btn')?.addEventListener('click', function() {
//     showContactsPopup();
// }); // DISABLED - User requested to remove popup

// ESC key to close popups
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        hideContactsPopup();
        hideSettingsPopup();
    }
});

// Listen for messages from iframes to close popups
window.addEventListener('message', function(e) {
    if (e.data.type === 'closeSettings') {
        hideSettingsPopup();
    } else if (e.data.type === 'closeContacts') {
        hideContactsPopup();
    }
});

// Export functions to window for global access
window.showContactsPopup = showContactsPopup;
window.hideContactsPopup = hideContactsPopup;
window.showSettingsPopup = showSettingsPopup;
window.hideSettingsPopup = hideSettingsPopup;