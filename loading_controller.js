// ==========================================
// LOADING CONTROLLER - AGGRESSIVE VERSION
// ==========================================



// Disable tabs IMMEDIATELY
(function() {
    const style = document.createElement('style');
    style.id = 'loading-controller-styles';
    style.textContent = `
        .telegram-tab {
            pointer-events: none !important;
            opacity: 0.3 !important;
            cursor: not-allowed !important;
        }
        
        .telegram-tab.ready {
            pointer-events: auto !important;
            opacity: 1 !important;
            cursor: pointer !important;
        }
    `;
    document.head.appendChild(style);
    
})();

let contactsReady = false;
let serversReady = false;
let timeout = false;

function checkReady() {
    if ((contactsReady && serversReady) || timeout) {
        
        
        const tabs = document.querySelectorAll('.telegram-tab');
        tabs.forEach(tab => {
            tab.classList.add('ready');
        });
        
        // Remove the blocking style
        const blockStyle = document.getElementById('loading-controller-styles');
        if (blockStyle) {
            blockStyle.remove();
        }
    } else {
        
    }
}

// Watch for contacts loading
const checkContacts = setInterval(() => {
    const contactsList = document.getElementById('contacts-list');
    if (contactsList && contactsList.children.length > 0) {
        contactsReady = true;
        
        checkReady();
        clearInterval(checkContacts);
    }
}, 100);

// Watch for servers loading
const checkServers = setInterval(() => {
    if (window.userServers !== undefined) {
        serversReady = true;
        
        checkReady();
        clearInterval(checkServers);
    }
}, 100);

// Timeout after 3 seconds
setTimeout(() => {
    timeout = true;
    
    checkReady();
}, 3000);

