// =====================================================
// SAFE LOCALSTORAGE WRAPPER
// Prevents app crashes when localStorage is full or unavailable
// =====================================================

/**
 * Safe wrapper for localStorage operations
 * Handles quota exceeded errors and unavailable storage
 */
window.safeStorage = {
    /**
     * Safely get item from localStorage
     * @param {string} key - The key to retrieve
     * @param {*} defaultValue - Value to return if retrieval fails
     * @returns {*} The stored value or defaultValue
     */
    getItem: function(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value !== null ? value : defaultValue;
        } catch (error) {
                        return defaultValue;
        }
    },

    /**
     * Safely get and parse JSON from localStorage
     * @param {string} key - The key to retrieve
     * @param {*} defaultValue - Value to return if retrieval fails
     * @returns {*} The parsed object or defaultValue
     */
    getJSON: function(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value !== null ? JSON.parse(value) : defaultValue;
        } catch (error) {
                        return defaultValue;
        }
    },

    /**
     * Safely set item in localStorage
     * @param {string} key - The key to set
     * @param {*} value - The value to store
     * @returns {boolean} True if successful, false otherwise
     */
    setItem: function(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                                this.showStorageFullWarning();
            } else {
                            }
            return false;
        }
    },

    /**
     * Safely set JSON object in localStorage
     * @param {string} key - The key to set
     * @param {*} value - The object to store
     * @returns {boolean} True if successful, false otherwise
     */
    setJSON: function(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                                this.showStorageFullWarning();
            } else {
                            }
            return false;
        }
    },

    /**
     * Safely remove item from localStorage
     * @param {string} key - The key to remove
     * @returns {boolean} True if successful, false otherwise
     */
    removeItem: function(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
                        return false;
        }
    },

    /**
     * Safely clear all localStorage
     * @returns {boolean} True if successful, false otherwise
     */
    clear: function() {
        try {
            localStorage.clear();
            return true;
        } catch (error) {
                        return false;
        }
    },

    /**
     * Check if localStorage is available
     * @returns {boolean} True if available, false otherwise
     */
    isAvailable: function() {
        try {
            const test = '__localStorage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            return false;
        }
    },

    /**
     * Get estimated storage usage
     * @returns {number} Approximate bytes used
     */
    getUsage: function() {
        try {
            let total = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    total += localStorage[key].length + key.length;
                }
            }
            return total;
        } catch (error) {
                        return -1;
        }
    },

    /**
     * Show warning when storage is full
     */
    showStorageFullWarning: function() {
        // Only show warning once per session
        if (!this._warningShown) {
            this._warningShown = true;

            // Create warning notification
            const warning = document.createElement('div');
            warning.style.cssText = `
                position: fixed;
                top: 20px;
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
            `;
            warning.innerHTML = `
                <strong>⚠️ Storage Full!</strong><br>
                Your browser storage is full. Some features may not work correctly.<br>
                Try clearing your browser cache or closing some tabs.
            `;
            document.body.appendChild(warning);

            // Auto-remove after 10 seconds
            setTimeout(() => {
                warning.style.opacity = '0';
                warning.style.transition = 'opacity 0.5s';
                setTimeout(() => warning.remove(), 500);
            }, 10000);
        }
    }
};

// Expose globally for backward compatibility
window.safeLocalStorage = window.safeStorage;
