// ==========================================
// LOADING CONTROLLER - NO BLUE HIGHLIGHT FIX
// ==========================================



// Disable tabs IMMEDIATELY
(function() {
    const style = document.createElement('style');
    style.id = 'loading-controller-styles';
    style.textContent = `
        /* Disable tabs while loading */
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
        
        /* KILL ALL BLUE HIGHLIGHTS */
        .telegram-tab,
        .telegram-tab *,
        .telegram-tab.ready,
        .telegram-tab.ready * {
            user-select: none !important;
            -webkit-user-select: none !important;
            -moz-user-select: none !important;
            -ms-user-select: none !important;
            -webkit-tap-highlight-color: transparent !important;
            -webkit-tap-highlight-color: rgba(0,0,0,0) !important;
            -webkit-touch-callout: none !important;
            outline: none !important;
        }
        
        .telegram-tab::selection,
        .telegram-tab.ready::selection,
        .telegram-tab *::selection,
        .telegram-tab.ready *::selection {
            background: transparent !important;
            color: inherit !important;
        }
        
        .telegram-tab::-moz-selection,
        .telegram-tab.ready::-moz-selection,
        .telegram-tab *::-moz-selection,
        .telegram-tab.ready *::-moz-selection {
            background: transparent !important;
            color: inherit !important;
        }
        
        .telegram-tab:focus,
        .telegram-tab.ready:focus,
        .telegram-tab:active,
        .telegram-tab.ready:active {
            outline: none !important;
            background: transparent !important;
        }
    `;
    document.head.appendChild(style);
    
})();

let contactsReady = false;
let serversReady = false;
let timeout = false;
let isReady = false;

function checkReady() {
    if (isReady) return;
    
    if ((contactsReady && serversReady) || timeout) {
        
        isReady = true;
        
        const tabs = document.querySelectorAll('.telegram-tab');
        tabs.forEach(tab => {
            tab.classList.add('ready');
            
            // Make unselectable
            tab.setAttribute('unselectable', 'on');
            tab.style.userSelect = 'none';
            tab.style.webkitUserSelect = 'none';
            tab.style.mozUserSelect = 'none';
            tab.style.msUserSelect = 'none';
            
            // Prevent all selection events
            tab.addEventListener('mousedown', function(e) {
                e.preventDefault();
                return false;
            }, true);
            
            tab.addEventListener('selectstart', function(e) {
                e.preventDefault();
                return false;
            }, true);
            
            tab.addEventListener('contextmenu', function(e) {
                e.preventDefault();
                return false;
            }, true);
            
            tab.addEventListener('dblclick', function(e) {
                e.preventDefault();
                e.stopPropagation();
                return false;
            }, true);
            
            // Kill any focus
            tab.addEventListener('focus', function(e) {
                this.blur();
            }, true);
        });

        console.log('Tabs are now ready');
    } else {
        console.log('Waiting for contacts and servers...');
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

// Global kill for any text selection
document.addEventListener('selectstart', function(e) {
    if (e.target.closest('.telegram-tab')) {
        e.preventDefault();
        return false;
    }
}, true);

