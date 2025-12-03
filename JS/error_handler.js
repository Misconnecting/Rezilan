// =====================================================
// GLOBAL ERROR HANDLER
// Catches unhandled errors and provides user-friendly messages
// =====================================================

/**
 * Wrap async functions with error handling
 * @param {Function} fn - The async function to wrap
 * @param {string} userMessage - User-friendly error message
 * @returns {Function} Wrapped function with error handling
 */
window.withErrorHandling = function(fn, userMessage = 'An error occurred. Please try again.') {
    return async function(...args) {
        try {
            return await fn.apply(this, args);
        } catch (error) {
            
            // Show user-friendly error message
            showErrorNotification(userMessage, error);

            // Return null to indicate failure
            return null;
        }
    };
};

/**
 * Show error notification to user
 * @param {string} message - User-friendly message
 * @param {Error} error - The actual error object
 */
function showErrorNotification(message, error) {
    // Create error notification
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        z-index: 999999;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        max-width: 400px;
        font-size: 14px;
        line-height: 1.5;
        animation: slideIn 0.3s ease-out;
    `;

    notification.innerHTML = `
        <div style="display: flex; align-items: start; gap: 12px;">
            <div style="font-size: 20px;">⚠️</div>
            <div style="flex: 1;">
                <strong>Error</strong><br>
                ${escapeHtml(message)}
                ${window.DEBUG_MODE ? `<br><small style="opacity: 0.8; font-family: monospace; font-size: 11px;">${escapeHtml(error.message)}</small>` : ''}
            </div>
            <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; color: white; cursor: pointer; font-size: 20px; padding: 0; line-height: 1;">×</button>
        </div>
    `;

    // Add animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from {
                transform: translateX(400px);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
    `;
    if (!document.getElementById('error-notification-styles')) {
        style.id = 'error-notification-styles';
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    // Auto-remove after 7 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.5s';
        setTimeout(() => notification.remove(), 500);
    }, 7000);
}

/**
 * Escape HTML for safe display
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Global unhandled error catcher
 */
window.addEventListener('error', function(event) {
    console.log('Unhandled error:', event.error);
    if (!window.DEBUG_MODE) {
        // In production, show generic error
        showErrorNotification('Something went wrong. Please refresh the page.', event.error || new Error('Unknown error'));
        event.preventDefault(); // Prevent default error handling
    }
});

/**
 * Global unhandled promise rejection catcher
 */
window.addEventListener('unhandledrejection', function(event) {
    console.log('Unhandled promise rejection:', event.reason);
    if (!window.DEBUG_MODE) {
        // In production, show generic error
        showErrorNotification('An operation failed. Please try again.', event.reason || new Error('Promise rejected'));
        event.preventDefault(); // Prevent default handling
    }
});

/**
 * Helper: Safe async operation with retry logic
 * @param {Function} fn - Async function to execute
 * @param {number} retries - Number of retry attempts
 * @param {number} delay - Delay between retries in ms
 */
window.retryAsync = async function(fn, retries = 3, delay = 1000) {
    for (let i = 0; i < retries; i++) {
        try {
            return await fn();
        } catch (error) {
            if (i === retries - 1) throw error; // Last attempt, throw error
            console.log('Retry attempt', i + 1, 'of', retries);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
};

// Expose globally
window.showErrorNotification = showErrorNotification;

