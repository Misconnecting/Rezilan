// EMERGENCY FIX: Force contact names to be visible in sidebar
// This script ensures contact names are always visible

function forceContactNamesVisible() {
    console.log('🎨 Applying consistent color scheme to sidebar...');

    // Fix all contact/channel names to white
    const contactNames = document.querySelectorAll('.contact-name, div[class*="contact-name"]');
    console.log(`Found ${contactNames.length} name elements`);

    contactNames.forEach((nameEl, index) => {
        nameEl.style.setProperty('color', '#ffffff', 'important');
        nameEl.style.setProperty('font-size', '15px', 'important');
        nameEl.style.setProperty('font-weight', '600', 'important');
        nameEl.style.setProperty('visibility', 'visible', 'important');
        nameEl.style.setProperty('opacity', '1', 'important');
        nameEl.style.setProperty('display', 'block', 'important');

        // Check if element has text
        const text = nameEl.textContent || nameEl.innerText || '';
        if (!text || text.trim() === '') {
            console.warn(`⚠️ Contact #${index + 1} has no name text!`);
            nameEl.textContent = 'Unknown Contact';
        }
    });

    // Fix last message colors to light gray
    const lastMessages = document.querySelectorAll('.contact-last-message, div[class*="contact-last-message"]');
    lastMessages.forEach(msgEl => {
        msgEl.style.setProperty('color', '#9ca3af', 'important');
        msgEl.style.setProperty('font-size', '13px', 'important');
        msgEl.style.setProperty('opacity', '0.9', 'important');
    });

    // Fix timestamps to medium gray
    const timestamps = document.querySelectorAll('.contact-time, div[class*="contact-time"]');
    timestamps.forEach(timeEl => {
        timeEl.style.setProperty('color', '#6b7280', 'important');
        timeEl.style.setProperty('font-size', '11px', 'important');
        timeEl.style.setProperty('opacity', '0.8', 'important');
    });

    // Also ensure sidebar has consistent background with main app
    const sidebar = document.querySelector('.conversation-sidebar');
    if (sidebar) {
        sidebar.style.setProperty('background-color', '#0a0a0a', 'important');
    }

    // Check contacts list
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        console.log('Contacts list HTML:', contactsList.innerHTML.substring(0, 500));
    }
}

// Run immediately
forceContactNamesVisible();

// Run after a short delay to catch dynamically loaded content
setTimeout(forceContactNamesVisible, 1000);
setTimeout(forceContactNamesVisible, 3000);

// Run whenever new contacts are added
const observer = new MutationObserver(() => {
    forceContactNamesVisible();
});

const contactsList = document.getElementById('contacts-list');
if (contactsList) {
    observer.observe(contactsList, {
        childList: true,
        subtree: true
    });
}

// Export for global use
window.forceContactNamesVisible = forceContactNamesVisible;

console.log('✅ Contact names visibility fix loaded. Run forceContactNamesVisible() to apply.');