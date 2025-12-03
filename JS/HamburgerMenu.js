// ==========================================
// HAMBURGER MENU - ALL MENU ITEMS IN ONE FILE
// Handles: View Profile, Contacts, Settings, Make Channel, Join Channel
// ==========================================

console.log('Installing Hamburger Menu handlers...');

// ==========================================
// SETUP MENU ITEM HANDLERS
// ==========================================
function setupMenuHandlers() {
    const menuOverlay = document.getElementById('menu-overlay');
    if (!menuOverlay) {
        console.log('⚠️ Menu overlay not found, retrying...');
        setTimeout(setupMenuHandlers, 100);
        return;
    }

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

            // Handle action based on menu item
            if (itemText === 'View Profile') {
                console.log('→ Opening View Profile modal in EDIT MODE');
                if (typeof window.showProfileModal === 'function') {
                    window.showProfileModal(true); // true = EDIT MODE
                } else {
                    showProfileModal(true); // true = EDIT MODE
                }
            } else if (itemText === 'Contacts') {
                console.log('→ Opening Contacts popup');
                showContactsPopup(); // Re-enabled per user request
            } else if (itemText === 'Settings') {
                console.log('→ Opening Settings popup');
                showSettingsPopup();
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
        }, true);
    });

    console.log('✅ Menu handlers set up on', menuItems.length, 'items');
}

// Also handle View Profile button in menu header (the status button)
function setupViewProfileButton() {
    const viewProfileBtn = document.getElementById('view-profile-btn');
    console.log('🔍 Looking for view-profile-btn:', viewProfileBtn);

    if (viewProfileBtn) {
        // Remove existing listeners
        const newBtn = viewProfileBtn.cloneNode(true);
        viewProfileBtn.parentNode.replaceChild(newBtn, viewProfileBtn);

        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('👤 View profile button clicked from HamburgerMenu.js');

            // Close menu
            const menuOverlay = document.getElementById('menu-overlay');
            if (menuOverlay) {
                menuOverlay.classList.remove('active');
            }

            // Show profile modal in EDIT MODE
            console.log('→ Calling showProfileModal(true) for EDIT MODE');
            setTimeout(() => {
                if (typeof window.showProfileModal === 'function') {
                    window.showProfileModal(true); // true = EDIT MODE
                } else {
                    showProfileModal(true); // true = EDIT MODE
                }
            }, 100);
        });
        console.log('✅ View profile button handler set up');
    } else {
        console.warn('⚠️ view-profile-btn not found, will retry...');
        setTimeout(setupViewProfileButton, 100);
    }
}

// ==========================================
// VIEW PROFILE MODAL
// ==========================================
// NOTE: Both showProfileModal and hideProfileModal are defined in app.html
// We just call window.showProfileModal(true) for EDIT MODE from hamburger menu

// ==========================================
// CONTACTS POPUP
// ==========================================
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

function hideContactsPopup() {
    const contactsOverlay = document.getElementById('contacts-popup-overlay');
    if (contactsOverlay) {
        contactsOverlay.classList.remove('show');
        contactsOverlay.style.display = '';
        contactsOverlay.style.visibility = '';
        contactsOverlay.style.opacity = '';
    }
}

// ==========================================
// SETTINGS POPUP
// ==========================================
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

function hideSettingsPopup() {
    const settingsOverlay = document.getElementById('settings-popup-overlay');
    if (settingsOverlay) {
        settingsOverlay.classList.remove('show');
        settingsOverlay.style.display = '';
        settingsOverlay.style.visibility = '';
        settingsOverlay.style.opacity = '';
    }
}

// ==========================================
// POPUP CLOSERS - Click outside to close
// ==========================================
function setupPopupClosers() {
    // Profile modal closer - handled in app.html

    // Contacts popup closer
    const contactsOverlay = document.getElementById('contacts-popup-overlay');
    if (contactsOverlay) {
        contactsOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                hideContactsPopup();
            }
        });
    }

    // Settings popup closer
    const settingsOverlay = document.getElementById('settings-popup-overlay');
    if (settingsOverlay) {
        settingsOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                hideSettingsPopup();
            }
        });
    }
}

// ==========================================
// ESC KEY HANDLER
// ==========================================
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        if (typeof window.hideProfileModal === 'function') {
            window.hideProfileModal();
        }
        hideContactsPopup();
        hideSettingsPopup();
    }
});

// ==========================================
// BOTTOM CONTACTS BUTTON - DISABLED
// ==========================================
// document.getElementById('bottom-contacts-btn')?.addEventListener('click', function() {
//     showContactsPopup();
// }); // DISABLED - User requested to remove popup

// ==========================================
// IFRAME MESSAGE LISTENERS
// ==========================================
window.addEventListener('message', function(e) {
    if (e.data === 'closeSettings' || e.data.type === 'closeSettings') {
        hideSettingsPopup();
    } else if (e.data === 'closeContacts' || e.data.type === 'closeContacts') {
        hideContactsPopup();
    }
});

// ==========================================
// MAKE FUNCTIONS GLOBALLY AVAILABLE
// ==========================================
// NOTE: window.showProfileModal and window.hideProfileModal are defined in app.html
window.showContactsPopup = showContactsPopup;
window.hideContactsPopup = hideContactsPopup;
window.showSettingsPopup = showSettingsPopup;
window.hideSettingsPopup = hideSettingsPopup;

// ==========================================
// INITIALIZE
// ==========================================
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        setupMenuHandlers();
        setupViewProfileButton();
        setupPopupClosers();
    });
} else {
    setupMenuHandlers();
    setupViewProfileButton();
    setupPopupClosers();
}

// Also set up after a delay to catch dynamically added elements
setTimeout(() => {
    setupMenuHandlers();
    setupViewProfileButton();
    setupPopupClosers();
}, 1000);

console.log('✅ Hamburger Menu handlers installed!');
