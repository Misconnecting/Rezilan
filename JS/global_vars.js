// ==========================================
// GLOBAL VARIABLES AND CONSTANTS - FIXED
// ==========================================

// Supabase initialization - UPDATE WITH YOUR ACTUAL CREDENTIALS
const supabaseUrl = 'https://jxxgouhsjbvctdhcsxvf.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4eGdvdWhzamJ2Y3RkaGNzeHZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTIxOTg5MTQsImV4cCI6MjA2Nzc3NDkxNH0.rZIc8RmHFWWsS-G4QiarppE4VoUfXx9TLaZcNoCH4_8'
const supabase = window.supabase.createClient(supabaseUrl, supabaseKey)

// Organize global state into logical groupings
const AppState = {
    // Authentication
    auth: {
        currentUser: null,
        isAuthenticated: false
    },
    
    // Configuration
    config: {
        reservedUsernames: ['admin', 'system', 'support'],
        takenUsernames: [],
        defaultProfilePicture: null, // No more GitHub URL, we'll generate initials
        maxFiles: 10,
        maxVideos: 2
    },
    
    // Chat state
    chat: {
        currentActiveContact: null,
        contacts: [],
        servers: [],
        conversationHistory: {},
        persistentChats: {}
    },
    
    // Message management
    messages: {
        pinnedMessage: null,
        editingMessage: null,
        pinnedMessages: [],
        newPinsCount: 0,
        messageToDelete: null,
        currentReplyTo: null
    },
    
    // User interface
    ui: {
        elements: {},
        pendingFiles: [],
        mutedUsers: new Map(),
        blockedUsers: new Set(),
        messageUpdateTimeout: null,
        contactLastMessages: new Map()
    }
};

// Backward compatibility - expose individual variables
let currentUser = AppState.auth.currentUser;
let isAuthenticated = AppState.auth.isAuthenticated;
const reservedUsernames = AppState.config.reservedUsernames;
const takenUsernames = AppState.config.takenUsernames;
let userProfiles = {};
const DEFAULT_PROFILE_PICTURE = null;
let currentActiveContact = AppState.chat.currentActiveContact;
let contacts = AppState.chat.contacts;
let servers = AppState.chat.servers;
let pinnedMessage = AppState.messages.pinnedMessage;
let editingMessage = AppState.messages.editingMessage;
let pinnedMessages = AppState.messages.pinnedMessages;
let newPinsCount = 0;
let conversationHistory = {};
let persistentChats = {};
let messageToDelete = null;
let elements = {};
let pendingFiles = [];
let maxFiles = 10;
let maxVideos = 2;
let mutedUsers = new Map();
let blockedUsers = new Set();
let messageUpdateTimeout;
let contactLastMessages = new Map();

// FIXED: Only declare once
if (!window.processedMessageIds) {
    window.processedMessageIds = new Set();
}

// User profile and editing variables
let isEditing = false;
let currentImage = null;
let isDraggingCircle = false;
let isResizing = false;
let dragOffset = { x: 0, y: 0 };
let circleSize = 500;
let viewingContactProfile = null;
let userProfile = {
    name: 'User',
    displayName: 'User',
    profilePicture: null,
    bio: '',
    joinDate: null // Will be set from database
};

// Reply system
let currentReplyTo = null;

// Friend status tracking
if (!window.userFriendStatus) {
    window.userFriendStatus = {};
}

// UTILITY FUNCTIONS THAT ALL FILES NEED

// Remove all avatar-related functions - they'll be in master_avatar_system.js
// Keep only the core global variables

// Avatar functions moved to unified_avatar_system.js

// Force scroll to bottom utility
function forceScrollToBottom() {
    // Don't force scroll if we're restoring a saved position
    if (window.isRestoringScrollPosition) {
        return;
    }

    const messagesContainer = document.getElementById('messages-container');
    const messagesArea = document.getElementById('messages-area');

    // Optimized: Single RAF for smooth scrolling
    requestAnimationFrame(() => {
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
        if (messagesArea) {
            messagesArea.scrollTop = messagesArea.scrollHeight;
        }
    });
}

// Auto-resize input utility
function autoResizeInput() {
    const input = elements.messageInput;
    if (input) {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 200) + 'px';
    }

    // REMOVED: Don't auto-scroll when typing - let user maintain their scroll position
    // forceScrollToBottom();
}

// Update send button state
function updateSendButtonState() {
    const sendIcon = document.getElementById('send-icon');
    const inputWrapper = document.querySelector('.input-wrapper');
    const hasText = elements.messageInput && elements.messageInput.value.trim().length > 0;
    
    if (hasText) {
        if (sendIcon) sendIcon.classList.add('show');
        if (inputWrapper) inputWrapper.classList.add('typing');
    } else {
        if (sendIcon) sendIcon.classList.remove('show');
        if (inputWrapper) inputWrapper.classList.remove('typing');
    }
}

// Date utility functions
function isToday(date) {
    const today = new Date();
    return date.toDateString() === today.toDateString();
}

function isYesterday(date) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return date.toDateString() === yesterday.toDateString();
}

