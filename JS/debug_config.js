// =====================================================
// DEBUG CONFIGURATION
// Set DEBUG_MODE to false before publishing to production
// =====================================================

// IMPORTANT: Set this to FALSE before publishing!
window.DEBUG_MODE = true;

// Override console.log to respect DEBUG_MODE
const originalConsoleLog = console.log;
const originalConsoleWarn = console.warn;
const originalConsoleError = console.error;

console.log = function(...args) {
    if (window.DEBUG_MODE) {
        originalConsoleLog.apply(console, args);
    }
};

console.warn = function(...args) {
    if (window.DEBUG_MODE) {
        originalConsoleWarn.apply(console, args);
    }
};

// Always keep console.error active (important for debugging)
console.error = function(...args) {
    originalConsoleError.apply(console, args);
};

// Utility function to check if in production
window.isProduction = () => !window.DEBUG_MODE;

// Utility function to log only in development
window.devLog = function(...args) {
    if (window.DEBUG_MODE) {
        originalConsoleLog.apply(console, args);
    }
};

