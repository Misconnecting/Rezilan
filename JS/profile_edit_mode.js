// ==========================================
// PROFILE EDIT MODE MANAGEMENT - COMPLETE FIXED VERSION
// ==========================================

/**
 * Toggle edit mode for profile
 * @param {boolean} editing - Whether to enable edit mode
 */
function toggleEditMode(editing) {
        
    const editBtn = document.getElementById('editBtn');
    if (editBtn && editBtn.style.display === 'none') {
                return;
    }
    
    isEditing = editing;
    const profileContainer = document.querySelector('.profile-container');
    const nameEditIcon = document.getElementById('nameEditIcon');
    const aboutEditIcon = document.getElementById('aboutEditIcon');
    const profilePic = document.getElementById('profilePic');
    const bannerEditIcon = document.getElementById('bannerEditIcon');
    const profilePenIcon = document.getElementById('profilePenIcon');
    
        
    if (isEditing) {
        enterEditMode(profileContainer, profilePic, nameEditIcon, aboutEditIcon, bannerEditIcon, profilePenIcon);
    } else {
        exitEditMode(profileContainer, profilePic, nameEditIcon, aboutEditIcon, bannerEditIcon, profilePenIcon);
    }
}

/**
 * Enter edit mode - enable all editing features
 */
function enterEditMode(profileContainer, profilePic, nameEditIcon, aboutEditIcon, bannerEditIcon, profilePenIcon) {
        
    // Add edit mode class
    if (profileContainer) {
        profileContainer.classList.add('edit-mode');
            }
    
    // Create save/cancel buttons
    createEditButtons(profileContainer);
    
    // Setup profile picture editing WITH CAMERA ICON
    if (profilePic) {
                
        // Add editing class
        profilePic.classList.add('editing');
        
        // Remove any existing camera icon first
        const existingCamera = profilePic.querySelector('.profile-camera-icon');
        if (existingCamera) {
            existingCamera.remove();
        }
        
        // Create and add camera icon
        const cameraIcon = document.createElement('div');
        cameraIcon.className = 'profile-camera-icon';
        cameraIcon.style.cssText = `
            position: absolute !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            background: rgba(0, 0, 0, 0.7) !important;
            color: white !important;
            border-radius: 50% !important;
            width: 30px !important;
            height: 30px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-size: 14px !important;
            cursor: pointer !important;
            z-index: 10000 !important;
            visibility: visible !important;
            opacity: 1 !important;
            pointer-events: auto !important;
        `;
        cameraIcon.innerHTML = '<i class="fas fa-camera"></i>';
        cameraIcon.onclick = function(e) {
            e.stopPropagation();
            e.preventDefault();
                        if (typeof createFileInput === 'function') {
                createFileInput('image/png,image/jpeg,image/jpg', handleImageSelect);
            }
        };
        
        profilePic.appendChild(cameraIcon);
            }
    
    // Setup name editing
    if (nameEditIcon) {
        nameEditIcon.style.display = 'inline-block';
        nameEditIcon.style.visibility = 'visible';
        nameEditIcon.style.opacity = '1';
        setupNameEditing(nameEditIcon);
    }
    
    // Setup bio editing - MAKE BIO CLICKABLE WITH 150 CHAR LIMIT
const aboutText = document.getElementById('aboutText');
if (aboutText) {
    aboutText.style.cursor = 'text';
    aboutText.style.border = '1px solid rgba(255, 255, 255, 0.3)';
    aboutText.style.padding = '10px';
    aboutText.style.borderRadius = '6px';
    aboutText.style.minHeight = '60px';
    aboutText.style.position = 'relative';
    
    // Set placeholder text for empty bio when editing your own profile
    if (!userProfile.bio || userProfile.bio.trim() === '') {
        aboutText.textContent = '';
        aboutText.style.color = '#888';
        aboutText.style.fontStyle = 'italic';
    } else {
        aboutText.textContent = userProfile.bio;
        aboutText.style.color = '#e0e0e0';
        aboutText.style.fontStyle = 'normal';
    }
    
    // Remove old onclick
    aboutText.onclick = null;
        
        // Add new click handler for editing
        aboutText.addEventListener('click', function editBioHandler() {
            if (!isEditing) return;
            
                        
            // Make it contentEditable
            aboutText.contentEditable = true;
            aboutText.focus();
            
            // Add character counter
            let charCounter = aboutText.parentElement.querySelector('.bio-char-counter');
            if (!charCounter) {
                charCounter = document.createElement('div');
                charCounter.className = 'bio-char-counter';
                charCounter.style.cssText = `
                    position: absolute;
                    bottom: -20px;
                    right: 10px;
                    font-size: 11px;
                    color: #888;
                `;
                aboutText.parentElement.style.position = 'relative';
                aboutText.parentElement.appendChild(charCounter);
            }
            
            // Update character counter
            function updateCharCounter() {
                const length = aboutText.textContent.length;
                charCounter.textContent = `${length}/150`;
                charCounter.style.color = length > 150 ? '#ef4444' : '#888';
            }
            
            updateCharCounter();
            
            // Move cursor to end
            const range = document.createRange();
            const selection = window.getSelection();
            range.selectNodeContents(aboutText);
            range.collapse(false);
            selection.removeAllRanges();
            selection.addRange(range);
            
            // Handle input with 150 char limit
            aboutText.oninput = function() {
                if (aboutText.textContent.length > 150) {
                    aboutText.textContent = aboutText.textContent.substring(0, 150);
                    // Move cursor to end after truncation
                    const range = document.createRange();
                    const selection = window.getSelection();
                    range.selectNodeContents(aboutText);
                    range.collapse(false);
                    selection.removeAllRanges();
                    selection.addRange(range);
                }
                updateCharCounter();
            };
            
            // Save on blur
            aboutText.onblur = function() {
                const newBio = aboutText.textContent.trim().substring(0, 150);
                userProfile.bio = newBio;
                aboutText.contentEditable = false;
                
                // Remove character counter
                if (charCounter) {
                    charCounter.remove();
                }
                
                            };
            
            // Save on Enter
            aboutText.onkeydown = function(e) {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    const newBio = aboutText.textContent.trim().substring(0, 150);
                    userProfile.bio = newBio;
                    aboutText.contentEditable = false;
                    aboutText.blur();
                    
                    // Remove character counter
                    if (charCounter) {
                        charCounter.remove();
                    }
                }
            };
        });
    }

    if (aboutEditIcon) {
        aboutEditIcon.style.display = 'inline-block !important';
        aboutEditIcon.style.visibility = 'visible !important';
        aboutEditIcon.style.opacity = '1 !important';
        setupBioEditing(aboutEditIcon);
    }
    
    // No banner editing - hide banner
    const banner = document.getElementById('banner');
    if (banner) {
        banner.style.display = 'none';
    }
    
    }

/**
 * Exit edit mode - disable all editing features
 */
function exitEditMode(profileContainer, profilePic, nameEditIcon, aboutEditIcon, bannerEditIcon, profilePenIcon) {
        
    // Remove edit mode class
    if (profileContainer) {
        profileContainer.classList.remove('edit-mode');
    }
    
    // Remove edit buttons
    removeEditButtons();
    
    // Cleanup profile picture editing
    cleanupProfilePictureEditing(profilePic);
    
    // Cleanup other editing features
    cleanupEditingFeatures(nameEditIcon, aboutEditIcon, bannerEditIcon);
    
    // Remove bio event listeners and styling
    const aboutText = document.getElementById('aboutText');
    if (aboutText) {
        aboutText.contentEditable = false;
        aboutText.style.cursor = 'default';
        aboutText.style.border = '1px solid rgba(255, 255, 255, 0.2)';
        aboutText.onclick = null;
        aboutText.oninput = null;
        aboutText.onblur = null;
        aboutText.onkeydown = null;
        
        // Remove character counter if exists
        const charCounter = aboutText.parentElement.querySelector('.bio-char-counter');
        if (charCounter) {
            charCounter.remove();
        }
    }
    
    // Save any changes
    saveProfileToSupabase();
    
    isEditing = false;
    }

/**
 * Create save/cancel buttons for edit mode
 */
function createEditButtons(profileContainer) {
    const existingControls = document.querySelector('.profile-edit-buttons');
    if (existingControls) existingControls.remove();
    
    const editButtons = document.createElement('div');
    editButtons.className = 'profile-edit-buttons';
    editButtons.style.cssText = `
        position: absolute;
        bottom: 20px;
        left: 0;
        right: 0;
        display: flex;
        gap: 12px;
        justify-content: center;
        padding: 0 30px;
        z-index: 1000;
    `;
    
    editButtons.innerHTML = `
        <button id="saveProfileBtn" style="
            background: #22c55e;
            color: white;
            border: none;
            padding: 10px 24px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 15px;
            font-weight: 600;
            min-width: 100px;
            transition: all 0.2s;
        " onmouseover="this.style.background='#16a34a'" onmouseout="this.style.background='#22c55e'">Save</button>
        <button id="cancelProfileBtn" style="
            background: #6b7280;
            color: white;
            border: none;
            padding: 10px 24px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 15px;
            font-weight: 600;
            min-width: 100px;
            transition: all 0.2s;
        " onmouseover="this.style.background='#4b5563'" onmouseout="this.style.background='#6b7280'">Cancel</button>
    `;
    
    profileContainer.appendChild(editButtons);
    
    // Setup button event listeners
    setupEditButtonListeners();
}

/**
 * Setup event listeners for save/cancel buttons
 */
function setupEditButtonListeners() {
    document.getElementById('saveProfileBtn').onclick = async function() {
                
        // Save banner if there's a temp one
        if (window.tempBannerImage) {
            userProfile.bannerImage = window.tempBannerImage;
            window.tempBannerImage = null;
        }
        
        const saved = await saveProfileToSupabase();
        if (saved) {
                        
            // Show success message
            const successMsg = document.createElement('div');
            successMsg.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #22c55e;
                color: white;
                padding: 12px 20px;
                border-radius: 8px;
                z-index: 100000;
                animation: slideInRight 0.3s ease;
            `;
            successMsg.textContent = 'Profile saved successfully!';
            document.body.appendChild(successMsg);
            setTimeout(() => successMsg.remove(), 3000);
        } else {
                    }
        
        toggleEditMode(false);
    };
    
    document.getElementById('cancelProfileBtn').onclick = function() {
                
        // Revert banner if changed
        if (window.tempBannerImage) {
            const banner = document.getElementById('banner');
            if (userProfile.bannerImage) {
                banner.style.backgroundImage = `url(${userProfile.bannerImage})`;
            } else {
                banner.style.background = 'transparent';
                banner.style.backgroundImage = 'none';
                banner.style.opacity = '0';
            }
            window.tempBannerImage = null;
        }
        
        toggleEditMode(false);
        loadProfileData();
    };
}

/**
 * Remove edit buttons
 */
function removeEditButtons() {
    const editButtons = document.querySelector('.profile-edit-buttons');
    if (editButtons) {
        editButtons.remove();
    }
}

/**
 * Setup name editing functionality
 */
function setupNameEditing(nameEditIcon) {
    if (nameEditIcon) {
        nameEditIcon.style.display = 'inline-block';
        nameEditIcon.style.cursor = 'pointer';
        
        // Add click handler to edit display name
        nameEditIcon.onclick = function() {
            startDisplayNameEditing();
        };
    }

    // Make profile name clickable in edit mode
    const profileNameText = document.getElementById('profileNameText');
    if (profileNameText && isEditing) {
        profileNameText.style.cursor = 'pointer';
        profileNameText.onclick = function() {
            startDisplayNameEditing();
        };
    }
}

/**
 * Start editing display name
 */
function startDisplayNameEditing() {
    const profileNameText = document.getElementById('profileNameText');
    if (!profileNameText) return;
    
    const currentDisplayName = userProfile.displayName || userProfile.name;
    
    // Create input field
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentDisplayName;
    input.maxLength = 30;
    input.style.cssText = `
        background: #2a2a2a;
        border: 1px solid var(--primary);
        border-radius: 6px;
        padding: 8px 12px;
        color: white;
        font-size: 24px;
        font-weight: 700;
        width: 100%;
        outline: none;
    `;
    
    // Replace text with input
    profileNameText.style.display = 'none';
    profileNameText.parentElement.insertBefore(input, profileNameText);
    input.focus();
    input.select();
    
    // Save on Enter or blur
    function saveDisplayName() {
        const newDisplayName = input.value.trim();
        if (newDisplayName && newDisplayName.length > 0) {
            userProfile.displayName = newDisplayName;
            profileNameText.textContent = newDisplayName;
        }
        
        input.remove();
        profileNameText.style.display = 'block';
    }
    
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveDisplayName();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            input.remove();
            profileNameText.style.display = 'block';
        }
    });

    input.addEventListener('blur', saveDisplayName);
}

/**
 * Setup bio editing functionality
 */
function setupBioEditing(aboutEditIcon) {
    if (aboutEditIcon) {
        aboutEditIcon.style.display = 'inline-block !important';
        aboutEditIcon.style.visibility = 'visible !important';
        aboutEditIcon.style.opacity = '1 !important';
        aboutEditIcon.style.marginLeft = '8px';
        aboutEditIcon.style.cursor = 'pointer';
    }
}

/**
 * Cleanup profile picture editing
 */
function cleanupProfilePictureEditing(profilePic) {
    if (!profilePic) return;
    
    profilePic.classList.remove('editing');
    
    // Remove camera icon
    const cameraIcon = profilePic.querySelector('.profile-camera-icon');
    if (cameraIcon) {
        cameraIcon.remove();
    }
    
    // Restore the profile picture
    if (userProfile.profilePicture) {
        profilePic.style.setProperty('background-image', `url("${userProfile.profilePicture}")`, 'important');
    } else {
        profilePic.style.setProperty('background-image', `url("${DEFAULT_PROFILE_PICTURE}")`, 'important');
    }
    profilePic.style.setProperty('background-size', 'cover', 'important');
    profilePic.style.setProperty('background-position', 'center', 'important');
    profilePic.style.setProperty('background-repeat', 'no-repeat', 'important');
    profilePic.style.setProperty('background-color', 'transparent', 'important');
    profilePic.innerHTML = '';
    profilePic.textContent = '';
    
    }

/**
 * Cleanup editing features when exiting edit mode
 */
function cleanupEditingFeatures(nameEditIcon, aboutEditIcon, bannerEditIcon) {
    if (nameEditIcon) {
        nameEditIcon.style.display = 'none';
    }
    
    if (aboutEditIcon) {
        aboutEditIcon.style.display = 'none !important';
        aboutEditIcon.style.visibility = 'hidden !important';
        aboutEditIcon.style.opacity = '0 !important';
    }
    
    if (bannerEditIcon) {
        bannerEditIcon.style.display = 'none';
    }
}

function openFilePickerForProfile() {
        
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/png,image/jpeg,image/jpg';
    fileInput.onchange = function(event) {
        const file = event.target.files[0];
        if (file) {
                        
            const reader = new FileReader();
            reader.onload = function(e) {
                const newImageUrl = e.target.result;
                
                const profilePic = document.getElementById('profilePic');
                if (profilePic) {
                    profilePic.style.backgroundImage = `url(${newImageUrl})`;
                    profilePic.style.backgroundSize = 'cover';
                    profilePic.style.backgroundPosition = 'center';
                    profilePic.style.backgroundRepeat = 'no-repeat';
                    profilePic.textContent = '';
                }
                
                if (typeof userProfile !== 'undefined') {
                    userProfile.profilePicture = newImageUrl;
                }
                
// Update menu avatar properly
                const menuAvatar = document.getElementById('menu-avatar');
                if (menuAvatar) {
                    // Clear old content
                    menuAvatar.innerHTML = '';
                    menuAvatar.textContent = '';
                    
                    // Set new profile picture
                    menuAvatar.style.cssText = `
                        width: 48px !important;
                        height: 48px !important;
                        border-radius: 50% !important;
                        background-image: url("${newImageUrl}") !important;
                        background-size: cover !important;
                        background-position: center !important;
                        background-repeat: no-repeat !important;
                        background-color: transparent !important;
                        flex-shrink: 0 !important;
                    `;
                }
                
                // Update ALL cached references for current user
                const currentUserName = userProfile?.name || currentUser?.email?.split('@')[0];
                const currentUserEmail = currentUser?.email;
                
                if (!window.userProfiles) window.userProfiles = {};
                
                // Update all variations of current user
                [currentUserName, currentUserEmail, currentUserEmail?.split('@')[0], 'veiyontop@gmail'].forEach(name => {
                    if (name) {
                        window.userProfiles[name] = {
                            name: currentUserName,
                            profilePicture: newImageUrl
                        };
                    }
                });

                console.log('Profile cache updated for current user');

                // Refresh all avatars to ensure proper display
                setTimeout(() => {
                    if (typeof window.refreshAllAvatarsAfterProfileUpdate === 'function') {
                        window.refreshAllAvatarsAfterProfileUpdate();
                    }
                }, 300);
               
            };
            reader.readAsDataURL(file);
        }
    };
    fileInput.click();
}

// Make bio editable
document.addEventListener('DOMContentLoaded', function() {
    const aboutText = document.getElementById('aboutText');
    if (aboutText) {
        aboutText.onclick = function() {
            aboutText.contentEditable = true;
            aboutText.focus();
        };
        
        aboutText.onblur = function() {
            aboutText.contentEditable = false;
        };
    }
});

// Force refresh all avatars after profile update
function refreshAllAvatarsAfterProfileUpdate() {
    // Clear the profile cache to force reload
    if (window.profileCache) {
        window.profileCache.clear();
    }
    
    // Update all avatars
    setTimeout(() => {
        if (typeof window.updateAllAvatars === 'function') {
            window.updateAllAvatars();
        }
    }, 200);
}

// Call this after profile picture updates
window.refreshAllAvatarsAfterProfileUpdate = refreshAllAvatarsAfterProfileUpdate;

