// ================================================
// REMOVE HEADER AVATAR - COMPLETELY ELIMINATE IT
// ================================================
// This file ensures the chat header avatar is completely removed

(function() {
    'use strict';

    console.log('🗑️ Removing header avatar completely...');

    // Function to remove the avatar element
    function removeHeaderAvatar() {
        const avatar = document.getElementById('chat-header-avatar');
        if (avatar) {
            avatar.remove();
            console.log('✅ Header avatar element removed');
        }
    }

    // Remove immediately
    removeHeaderAvatar();

    // Remove on DOM changes (in case something tries to recreate it)
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList') {
                mutation.addedNodes.forEach(function(node) {
                    if (node.id === 'chat-header-avatar' ||
                        (node.querySelector && node.querySelector('#chat-header-avatar'))) {
                        removeHeaderAvatar();
                        console.log('⚠️ Avatar was recreated and removed again');
                    }
                });
            }
        });
    });

    // Start observing the entire document
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    // Also check periodically (every 100ms for first second, then every 500ms)
    let checkCount = 0;
    const fastInterval = setInterval(() => {
        removeHeaderAvatar();
        checkCount++;
        if (checkCount > 10) {
            clearInterval(fastInterval);
            // Continue checking every 500ms
            setInterval(removeHeaderAvatar, 500);
        }
    }, 100);

    // Override any functions that might create the avatar
    const originalCreateElement = document.createElement;
    document.createElement = function(tagName) {
        const element = originalCreateElement.call(document, tagName);
        // If someone tries to create an element with this ID, prevent it
        const originalSetAttribute = element.setAttribute;
        element.setAttribute = function(name, value) {
            if (name === 'id' && value === 'chat-header-avatar') {
                console.warn('❌ Blocked attempt to create chat-header-avatar');
                return;
            }
            return originalSetAttribute.call(element, name, value);
        };
        return element;
    };

    // Also override getElementById to return null for chat-header-avatar
    const originalGetElementById = document.getElementById;
    document.getElementById = function(id) {
        if (id === 'chat-header-avatar') {
            return null; // Always return null for this ID
        }
        return originalGetElementById.call(document, id);
    };

    console.log('✅ Header avatar removal system active');

})();