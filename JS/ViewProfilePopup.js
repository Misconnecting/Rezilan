// ==========================================
// VIEW PROFILE POPUP - SIMPLE VERSION
// Works the same way as Contacts and Settings
// ==========================================

console.log('Installing View Profile popup handler...');

// Function to show profile modal
// @param {boolean} editable - Whether to show in edit mode (true) or view mode (false)
function showProfileModal(editable = true) {
    console.log('👤 showProfileModal called - editable:', editable);

    // Call showOwnProfileForEditing with the editable parameter
    if (typeof window.showOwnProfileForEditing === 'function') {
        console.log('✅ Calling showOwnProfileForEditing(' + editable + ')');
        window.showOwnProfileForEditing(editable);
    } else if (typeof showOwnProfileForEditing === 'function') {
        console.log('✅ Calling showOwnProfileForEditing(' + editable + ')');
        showOwnProfileForEditing(editable);
    } else {
        console.error('❌ showOwnProfileForEditing not found!');
    }
}

// Function to hide profile modal
function hideProfileModal() {
    const profileOverlay = document.getElementById('profile-modal-overlay');
    if (profileOverlay) {
        profileOverlay.classList.remove('show');
        profileOverlay.style.display = '';
        profileOverlay.style.visibility = '';
        profileOverlay.style.opacity = '';
    }
}

// Set up profile modal closer
function setupProfileModalCloser() {
    const profileOverlay = document.getElementById('profile-modal-overlay');

    if (profileOverlay) {
        profileOverlay.addEventListener('click', function(e) {
            if (e.target === this) {
                hideProfileModal();
            }
        });
    }
}

// Set up closers immediately and after delay
setupProfileModalCloser();
setTimeout(setupProfileModalCloser, 1000);

// ESC key to close profile modal
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        hideProfileModal();
    }
});

// Make functions globally available
window.showProfileModal = showProfileModal;
window.hideProfileModal = hideProfileModal;

console.log('✅ View Profile popup handler installed!');
