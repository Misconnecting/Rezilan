// ==========================================
// SEND BUTTON FIX - ENSURE SEND ICON IS VISIBLE
// ==========================================

console.log('Fixing send button...');

// Function to show/hide send button based on input
function updateSendButton() {
    const messageInput = document.getElementById('message-input');
    const sendIcon = document.getElementById('send-icon');

    if (!messageInput || !sendIcon) return;

    // Show send button if there's text
    if (messageInput.value.trim().length > 0) {
        sendIcon.classList.add('show');
        sendIcon.style.display = 'flex';
        sendIcon.style.opacity = '1';
        sendIcon.style.visibility = 'visible';
        sendIcon.style.pointerEvents = 'auto';
    } else {
        sendIcon.classList.remove('show');
        sendIcon.style.opacity = '0';
        sendIcon.style.pointerEvents = 'none';
    }
}

// Setup send button functionality
function setupSendButton() {
    const sendIcon = document.getElementById('send-icon');
    const messageInput = document.getElementById('message-input');

    if (!sendIcon || !messageInput) {
        console.log('Send button or input not found, retrying...');
        setTimeout(setupSendButton, 500);
        return;
    }

    // Make sure the send icon has the SVG
    if (!sendIcon.querySelector('svg')) {
        sendIcon.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
        `;
    }

    // Check if send button already has a click handler
    if (!sendIcon.dataset.hasClickHandler) {
        sendIcon.dataset.hasClickHandler = 'true';
        sendIcon.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Send button clicked');
            if (window.sendMessage && typeof window.sendMessage === 'function') {
                window.sendMessage();
            }
            updateSendButton();
        };
    }

    // Add input handler to show/hide send button based on text
    if (!messageInput.dataset.hasInputHandlers) {
        messageInput.dataset.hasInputHandlers = 'true';
        messageInput.addEventListener('input', updateSendButton);
        messageInput.addEventListener('keyup', updateSendButton);
        messageInput.addEventListener('change', updateSendButton);
    }

    // DON'T add Enter key handler - event_handlers_setup.js already handles it

    // Initial check
    updateSendButton();

    console.log('Send button setup complete');
}

// Add styles to match ORIGINAL send button appearance
const style = document.createElement('style');
style.textContent = `
    .send-icon {
        position: absolute !important;
        right: 10px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        width: 36px !important;
        height: 36px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        background-color: transparent !important;
        cursor: pointer !important;
        transition: all 0.3s ease !important;
        opacity: 0 !important;
        scale: 0.8 !important;
        pointer-events: none !important;
    }

    .send-icon.show {
        opacity: 1 !important;
        scale: 1 !important;
        pointer-events: auto !important;
    }

    .send-icon:hover {
        transform: translateY(-50%) scale(1.15) !important;
    }

    .send-icon:active {
        transform: translateY(-50%) scale(0.95) !important;
    }

    .send-icon svg {
        width: 24px !important;
        height: 24px !important;
        fill: #1e3a8a !important;
        margin-left: 0px !important;
    }

    .input-box-container {
        position: relative !important;
        flex: 1 !important;
    }

    #message-input {
        padding-right: 50px !important;
    }
`;
document.head.appendChild(style);

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupSendButton);
} else {
    setupSendButton();
}

// Also reinitialize after a delay to catch any late-loading elements
setTimeout(setupSendButton, 1000);
setTimeout(setupSendButton, 2000);

console.log('Send button fix loaded!');