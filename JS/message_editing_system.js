// ==========================================
// MESSAGE EDITING SYSTEM - COMPLETE FINAL VERSION WITH UNIFIED DELETE
// ==========================================

function processMessageText(text) {
    // Simple text processing - you can expand this as needed
    return {
        text: text.replace(/</g, '&lt;').replace(/>/g, '&gt;'),
        embed: null
    };
}

/**
 * Start editing a message - FINAL VERSION WITH NO AUTO-SELECT & PROPER SIZING
 */
function startEditMessage(messageElement, originalText) {
    // Cancel any existing edits
    if (editingMessage) {
        cancelEdit();
    }
    
        
    // NUCLEAR OPTION: Completely disable profile opening during edit
    window.editModeActive = true;
    messageElement.setAttribute('data-editing-mode', 'true');
    
    // Block ALL possible profile triggers
    const originalShowProfile = window.showProfileModal;
    const originalShowContactProfile = window.showContactProfile;
    const originalShowOwnProfile = window.showOwnProfileForEditing;
    
    // Replace profile functions with empty functions
    window.showProfileModal = function() {  };
    window.showContactProfile = function() {  };
    window.showOwnProfileForEditing = function() {  };
    
    // Store original functions to restore later
    messageElement._originalProfileFunctions = {
        showProfileModal: originalShowProfile,
        showContactProfile: originalShowContactProfile,
        showOwnProfileForEditing: originalShowOwnProfile
    };
    
    // Add MAXIMUM event blocking
    const blockAllEvents = function(e) {
        if (!e.target.closest('.message-avatar')) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            return false;
        }
    };
    
    // Block events on the ENTIRE message
    messageElement.addEventListener('click', blockAllEvents, true);
    messageElement.addEventListener('mousedown', blockAllEvents, true);
    messageElement.addEventListener('mouseup', blockAllEvents, true);
    messageElement.addEventListener('dblclick', blockAllEvents, true);
    
    // Store blocker to remove later
    messageElement._eventBlocker = blockAllEvents;
    
    // Prevent text selection/highlighting
    window.getSelection().removeAllRanges();
    messageElement.style.userSelect = 'none';
    
    editingMessage = messageElement;
    const messageTextElement = messageElement.querySelector('.message-text');
    const messageContent = messageElement.querySelector('.message-content');
    
    if (!messageContent || !messageTextElement) return;
    
    // Get the actual text (remove any edited labels from the text)
    let actualMessageText = messageTextElement.textContent.trim();
    
    // COMPLETELY hide the original message text and store it
    if (messageTextElement) {
        // Store the original HTML
        messageElement.dataset.originalHTML = messageTextElement.outerHTML;
        // Remove it completely from DOM
        messageTextElement.remove();
    }
    
    // Create simple edit container with COMPLETE isolation - IMPROVED SIZING
    const editContainer = document.createElement('div');
    editContainer.className = 'edit-container';
    editContainer.setAttribute('data-edit-container', 'true');
    editContainer.style.cssText = `
        background: #2f3136;
        border: 1px solid #40444b;
        border-radius: 8px;
        padding: 12px;
        margin: 8px 0;
        width: calc(100% - 16px);
        max-width: 100%;
        min-width: 300px;
        box-sizing: border-box;
        position: relative;
        z-index: 999999;
        isolation: isolate;
        overflow: visible;
        display: block;
    `;
    
    // COMPLETE event isolation for edit container
    editContainer.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);
    
    editContainer.addEventListener('mousedown', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);
    
    editContainer.addEventListener('mouseup', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);
    
    // Create the edit input with IMPROVED SIZING
    const editInput = document.createElement('textarea');
    editInput.className = 'edit-input';
    editInput.setAttribute('data-edit-input', 'true');
    editInput.value = actualMessageText;
    editInput.maxLength = 2000; // SET TO 2000 CHARACTERS
    editInput.style.cssText = `
        width: 100%;
        min-height: 80px;
        max-height: 200px;
        padding: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 6px;
        outline: none;
        color: #ffffff;
        font-size: 15px;
        line-height: 1.4;
        resize: vertical;
        font-family: inherit;
        position: relative;
        z-index: 1000000;
        box-sizing: border-box;
        overflow-y: auto;
        word-wrap: break-word;
        white-space: pre-wrap;
    `;
    
    // TRIPLE-BLOCK all events on input
    editInput.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        this.focus();
        return false;
    }, true);
    
    editInput.addEventListener('mousedown', function(e) {
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);
    
    editInput.addEventListener('mouseup', function(e) {
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);
    
    editInput.addEventListener('focus', function(e) {
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);
    
    // Create character counter (shows after 1800 characters)
    const editCounter = document.createElement('div');
    editCounter.className = 'edit-character-counter';
    editCounter.style.cssText = `
        position: absolute;
        right: 12px;
        bottom: 8px;
        font-size: 12px;
        font-weight: 600;
        color: #ffffff;
        display: none;
        background: rgba(0, 0, 0, 0.7);
        padding: 2px 6px;
        border-radius: 4px;
        z-index: 1000001;
    `;
    
    // Add hint text
    const hintText = document.createElement('div');
    hintText.style.cssText = `
        margin-top: 8px;
        font-size: 12px;
        color: #72767d;
        pointer-events: none;
        user-select: none;
    `;
    hintText.innerHTML = '<span style="color: #005FA8;">escape</span> to cancel • <span style="color: #005FA8;">enter</span> to save';
    
    // Assemble the edit container
    editContainer.appendChild(editInput);
    editContainer.appendChild(editCounter);
    editContainer.appendChild(hintText);
    
    // Add to message content
    messageContent.appendChild(editContainer);
    
    // Setup input handlers with 2000 character limit
    setupEditInputHandlers(editInput, editCounter, actualMessageText);
    
    // Focus WITHOUT selecting all text - FIXED
    setTimeout(() => {
        editInput.focus();
        // Position cursor at the END of text instead of selecting all
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);
    }, 10);
    
    setTimeout(() => {
        editInput.focus();
        // Just focus, don't click which might select text
    }, 50);
    
    setTimeout(() => {
        editInput.focus();
        // Ensure cursor is at end
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);
    }, 100);
    
    }

/**
 * Setup edit input handlers with 2000 character limit and delete confirmation
 */
function setupEditInputHandlers(editInput, editCounter, actualMessageText) {
    // Auto-resize function with proper height constraints
    function autoResize() {
        editInput.style.height = 'auto';
        const newHeight = Math.min(editInput.scrollHeight, 200); // Max 200px height
        editInput.style.height = newHeight + 'px';
    }

    // Update counter and handle input changes
    editInput.addEventListener('input', function(e) {
        const length = e.target.value.length;
        
        // Prevent typing beyond 2000 characters
        if (length > 2000) {
            e.target.value = e.target.value.substring(0, 2000);
            return;
        }
        
        // Only show counter after 1800 characters
        if (length >= 1800) {
            const remaining = 2000 - length;
            editCounter.textContent = remaining;
            editCounter.style.display = 'block';
            
            // Change color: white normally, red when hits 0
            if (remaining === 0) {
                editCounter.style.color = '#ff0000';
            } else {
                editCounter.style.color = '#ffffff';
            }
        } else {
            editCounter.style.display = 'none';
        }

        // Check if user cleared everything - USE MAIN DELETE MODAL
        if (length === 0 && actualMessageText.trim().length > 0) {
            // Restore the text first
            e.target.value = actualMessageText;
            updateCharacterCounter(e.target, actualMessageText);
            
            // Use the MAIN delete function from message_deletion_system.js
            if (typeof deleteMessage === 'function' && editingMessage) {
                // Store the message to delete
                const messageToDelete = editingMessage;
                
                // Cancel edit mode first
                cancelEdit();
                
                // Now show the main delete modal
                deleteMessage(messageToDelete);
            }
            return;
        }

        // Auto-resize as you type
        autoResize();
    });

    // Keyboard handlers - Discord style (Enter to save, Escape to cancel)
    editInput.addEventListener('keydown', async (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            
            // Check if delete confirmation modal is showing
            const deleteModal = document.getElementById('delete-modal-overlay');
            if (deleteModal && deleteModal.style.display === 'flex') {
                // If delete modal is showing, trigger the confirm button instead
                                const confirmBtn = document.getElementById('delete-confirm-btn'); // FIXED ID
                if (confirmBtn) {
                    confirmBtn.click();
                }
                return;
            }
            
            // Normal save behavior if no modal
            await finishEdit(editInput, actualMessageText);
            // Ensure we're completely out of edit mode
            if (editingMessage) {
                editingMessage = null;
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            
            // Check if delete confirmation modal is showing
            const deleteModal = document.getElementById('delete-modal-overlay');
            if (deleteModal && deleteModal.style.display === 'flex') {
                // If delete modal is showing, trigger the cancel button instead
                                const cancelBtn = document.getElementById('delete-cancel-btn'); // FIXED ID
                if (cancelBtn) {
                    cancelBtn.click();
                }
                return;
            }
            
            // Normal cancel behavior if no modal
            cancelEdit();
        }
    });

    // Set initial height based on content
    editInput.style.height = 'auto';
    const contentHeight = Math.min(editInput.scrollHeight, 200);
    editInput.style.height = contentHeight + 'px';
    
    // Update counter for initial content
    const initialLength = actualMessageText.length;
    if (initialLength >= 1800) {
        const remaining = 2000 - initialLength;
        editCounter.textContent = remaining;
        editCounter.style.display = 'block';
        editCounter.style.color = remaining === 0 ? '#ff0000' : '#ffffff';
    }
}

/**
 * Update character counter helper function
 */
function updateCharacterCounter(inputElement, text) {
    const length = text.length;
    const editCounter = inputElement.closest('.edit-container').querySelector('.edit-character-counter');
    if (length >= 1800 && editCounter) {
        const remaining = 2000 - length;
        editCounter.textContent = remaining;
        editCounter.style.display = 'block';
        editCounter.style.color = remaining === 0 ? '#ff0000' : '#ffffff';
    } else if (editCounter) {
        editCounter.style.display = 'none';
    }
}

/**
 * Check if updating contact list is appropriate for edited message
 */
function shouldUpdateContactForEdit(messageId, contactName) {
    // Get the last actual message in the conversation
    const contactElement = document.querySelector(`.conversation-item[data-name="${contactName}"]`);
    if (!contactElement) return false;
    
    const lastMessageElement = contactElement.querySelector('.contact-last-message');
    if (!lastMessageElement) return false;
    
    // Check if this edited message is actually the last message shown
    const checkmark = lastMessageElement.querySelector('.contact-checkmark');
    if (checkmark && checkmark.dataset.messageId === messageId) {
        return true; // This IS the last message, update it
    }
    
    return false; // This is an old message, don't update contact list
}

/**
 * Finish editing and save changes - UPDATED
 */
async function finishEdit(editInput, actualMessageText) {
    const newText = editInput.value.trim();
    
    // Don't save if text hasn't changed
    if (newText === actualMessageText.trim()) {
        cancelEdit();
        return;
    }
    
        
    // Store reference to message before any async operations
    const messageToUpdate = editingMessage;
    const messageId = editingMessage.dataset.messageId;
    
    // Save to database if we have a message ID
    if (messageId && messageId !== 'unknown') {
        try {
            const { error } = await supabase

                .update({ 
                    content: newText,
                    updated_at: new Date().toISOString(),
                    is_edited: true
                })

            if (error) {
                                alert('Failed to save edit: ' + error.message);
                return;
            }
            
                        
            // Only update contact list if this is actually the last message
            if (!shouldUpdateContactForEdit(messageId, currentActiveContact)) {
                            } else {
                // Update the contact list with edited message but DON'T move to top
                const contactElement = document.querySelector(`.conversation-item[data-name="${currentActiveContact}"]`);
                if (contactElement) {
                    const lastMessageElement = contactElement.querySelector('.contact-last-message');
                    if (lastMessageElement) {
                        let displayContent = newText.length > 30 ? 
                            newText.substring(0, 30) + '...' : 
                            newText;
                        
                        // Preserve checkmark if it exists
                        const existingCheckmark = lastMessageElement.querySelector('.contact-checkmark');
                        if (existingCheckmark) {
                            const checkmarkHtml = existingCheckmark.outerHTML;
                            lastMessageElement.innerHTML = `<span>${displayContent}</span> ${checkmarkHtml}`;
                        } else {
                            lastMessageElement.innerHTML = `<span>${displayContent}</span>`;
                        }
                    }
                }
            }
            
            // UPDATE PINNED MESSAGE IF IT EXISTS
            const pinnedIndex = pinnedMessages.findIndex(pin => pin.messageId === messageId);
            if (pinnedIndex !== -1) {
                // Update local pinned message
                pinnedMessages[pinnedIndex].text = newText;
                pinnedMessages[pinnedIndex].is_edited = true;
                
                // Update in database
                await supabase

                    .update({ 
                        message_text: newText,
                        is_edited: true
                    })


                // Refresh the pins panel if it's open
                const pinsPanel = document.getElementById('pins-panel');
                if (pinsPanel && pinsPanel.classList.contains('show')) {
                    updatePinsPanel();
                }
                
                            }
        } catch (error) {
                        alert('Failed to save edit: ' + error.message);
            return;
        }
    }
    
    // NOW UPDATE THE UI WITH THE NEW TEXT
    const messageContent = messageToUpdate.querySelector('.message-content');
    
    // Remove the edit container
    const editContainer = messageToUpdate.querySelector('.edit-container');
    if (editContainer) {
        editContainer.remove();
    }
    
    // Restore or create the message text element
    let messageTextElement = messageToUpdate.querySelector('.message-text');
    if (!messageTextElement) {
        messageTextElement = document.createElement('div');
        messageTextElement.className = 'message-text';
        messageContent.appendChild(messageTextElement);
    }
    
    // UPDATE THE TEXT WITH THE NEW CONTENT
    messageTextElement.textContent = newText;
    messageTextElement.style.display = 'block';
    
    // Check if message already has edited label or was previously edited
    const existingEditedLabel = messageToUpdate.querySelector('.edited-label');
    const wasAlreadyEdited = messageToUpdate.dataset.isEdited === 'true';
    
    // Only add edited label if not already present
    if (!existingEditedLabel && !wasAlreadyEdited) {
        const editedLabel = document.createElement('div');
        editedLabel.className = 'edited-label';
        editedLabel.style.cssText = `
            font-size: 10px;
            color: #72767d;
            text-align: left;
            margin-bottom: 2px;
            font-style: italic;
            opacity: 0.7;
        `;
        editedLabel.textContent = '(edited)';
        // Insert at the beginning of message content
        messageContent.insertBefore(editedLabel, messageContent.firstChild);
        
        // Mark message as edited to prevent duplicate labels
        messageToUpdate.dataset.isEdited = 'true';
    }
    
    // CRITICAL: Restore ALL profile functions and event handlers
    if (messageToUpdate._originalProfileFunctions) {
        window.showProfileModal = messageToUpdate._originalProfileFunctions.showProfileModal;
        window.showContactProfile = messageToUpdate._originalProfileFunctions.showContactProfile;
        window.showOwnProfileForEditing = messageToUpdate._originalProfileFunctions.showOwnProfileForEditing;
        delete messageToUpdate._originalProfileFunctions;
    }
    
    // Remove ALL event blockers
    if (messageToUpdate._eventBlocker) {
        messageToUpdate.removeEventListener('click', messageToUpdate._eventBlocker, true);
        messageToUpdate.removeEventListener('mousedown', messageToUpdate._eventBlocker, true);
        messageToUpdate.removeEventListener('mouseup', messageToUpdate._eventBlocker, true);
        messageToUpdate.removeEventListener('dblclick', messageToUpdate._eventBlocker, true);
        delete messageToUpdate._eventBlocker;
    }
    
    // Remove editing attributes
    messageToUpdate.removeAttribute('data-editing-mode');
    messageToUpdate.style.pointerEvents = '';
    messageToUpdate.style.userSelect = '';
    
    // Restore global edit mode flag
    window.editModeActive = false;
    
    // Clear editing state
    editingMessage = null;
    
    
    // Focus back to message input after edit completes
    setTimeout(() => {
        if (typeof elements !== 'undefined' && elements.messageInput) {
            elements.messageInput.focus();
        }
    }, 100);
}

/**
 * Cancel editing and restore ALL event handlers - COMPLETE VERSION
 */
function cancelEdit() {
    if (!editingMessage) return;
    
        
    const editContainer = editingMessage.querySelector('.edit-container');
    const messageTextElement = editingMessage.querySelector('.message-text');
    
    // FORCE remove ALL edit containers and blue boxes
    const allEditContainers = editingMessage.querySelectorAll('.edit-container, [data-edit-container="true"]');
    allEditContainers.forEach(container => {
        container.remove();
    });

    // CRITICAL: Restore ALL profile functions
    if (editingMessage._originalProfileFunctions) {
        window.showProfileModal = editingMessage._originalProfileFunctions.showProfileModal;
        window.showContactProfile = editingMessage._originalProfileFunctions.showContactProfile;
        window.showOwnProfileForEditing = editingMessage._originalProfileFunctions.showOwnProfileForEditing;
        delete editingMessage._originalProfileFunctions;
    }
    
    // Remove ALL event blockers
    if (editingMessage._eventBlocker) {
        editingMessage.removeEventListener('click', editingMessage._eventBlocker, true);
        editingMessage.removeEventListener('mousedown', editingMessage._eventBlocker, true);
        editingMessage.removeEventListener('mouseup', editingMessage._eventBlocker, true);
        editingMessage.removeEventListener('dblclick', editingMessage._eventBlocker, true);
        delete editingMessage._eventBlocker;
    }
    
    // Remove editing attributes and reset styles
    editingMessage.removeAttribute('data-editing-mode');
    editingMessage.style.pointerEvents = '';
    editingMessage.style.userSelect = '';
    editingMessage.style.background = '';
    editingMessage.style.border = '';
    
    // Restore global edit mode flag
    window.editModeActive = false;
    
    // Restore original message text if needed
    if (!messageTextElement && editingMessage.dataset.originalHTML) {
        const messageContent = editingMessage.querySelector('.message-content');
        if (messageContent) {
            messageContent.insertAdjacentHTML('afterbegin', editingMessage.dataset.originalHTML);
        }
        delete editingMessage.dataset.originalHTML;
    }
    
    // Show the original message text again
    const restoredMessageText = editingMessage.querySelector('.message-text');
    if (restoredMessageText) {
        restoredMessageText.style.display = 'block';
    }
    
    // FORCE close any open delete modals
    const deleteModal = document.getElementById('delete-modal-overlay');
    if (deleteModal) {
        deleteModal.remove();
    }

    editingMessage = null;
}

// GLOBAL PROFILE BLOCKER - Add this to prevent profile opening during edit
document.addEventListener('click', function(e) {
    // If in edit mode, block ALL profile opens except avatar clicks
    if (window.editModeActive) {
        // Only allow clicks on actual avatar images
        if (!e.target.closest('.message-avatar')) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            return false;
        }
    }
}, true);

