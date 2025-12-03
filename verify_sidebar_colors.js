// Script to verify sidebar color consistency
function verifySidebarColors() {
    console.log('🎨 Verifying sidebar color consistency...\n');

    // Check main body background
    const body = document.body;
    if (!body) {
        console.log('⚠️ Body element not found yet');
        return;
    }
    const bodyBg = window.getComputedStyle(body).backgroundColor;
    console.log('Body Background:', bodyBg);

    // Check main content background
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        const mainBg = window.getComputedStyle(mainContent).backgroundColor;
        console.log('Main Content Background:', mainBg);
    }

    // Check sidebar background
    const sidebar = document.querySelector('.conversation-sidebar');
    if (sidebar) {
        const sidebarBg = window.getComputedStyle(sidebar).backgroundColor;
        console.log('Sidebar Background:', sidebarBg);

        // Check if they match
        if (sidebarBg === bodyBg) {
            console.log('✅ Sidebar matches body background!');
        } else {
            console.log('❌ Sidebar does NOT match body background');
        }
    }

    // Check contact list background
    const contactsList = document.getElementById('contacts-list');
    if (contactsList) {
        const listBg = window.getComputedStyle(contactsList).backgroundColor;
        console.log('Contacts List Background:', listBg);
    }

    // Check text colors
    const contactName = document.querySelector('.contact-name');
    if (contactName) {
        const nameColor = window.getComputedStyle(contactName).color;
        console.log('\nContact Name Color:', nameColor);
    }

    const lastMessage = document.querySelector('.contact-last-message');
    if (lastMessage) {
        const msgColor = window.getComputedStyle(lastMessage).color;
        console.log('Last Message Color:', msgColor);
    }

    const timestamp = document.querySelector('.contact-time');
    if (timestamp) {
        const timeColor = window.getComputedStyle(timestamp).color;
        console.log('Timestamp Color:', timeColor);
    }
}

// Export for console use
window.verifySidebarColors = verifySidebarColors;

// Run the verification when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', verifySidebarColors);
} else {
    // DOM already loaded
    setTimeout(verifySidebarColors, 100);
}

console.log('\n💡 Run verifySidebarColors() anytime to check colors.');