/// ==========================================
// PROFILE SYSTEM - COMPLETE FIXED VERSION
// No avatar resets when viewing profiles
// Fixed bio display logic
// ==========================================

// Profile modal state
let profileModalOpen = false;
let currentViewingProfile = null;

async function showContactProfile(contactName) {
    
    
    // SAVE ALL SIDEBAR AVATARS FIRST - BEFORE ANYTHING ELSE
    const savedSidebarStates = new Map();
    document.querySelectorAll('.conversation-item .user-avatar').forEach(avatar => {
        const parent = avatar.closest('.conversation-item');
        if (parent && parent.dataset.name) {
            savedSidebarStates.set(parent.dataset.name, {
                element: avatar,
                style: avatar.style.cssText,
                innerHTML: avatar.innerHTML,
                textContent: avatar.textContent,
                className: avatar.className
            });
        }
    });

    // SET FLAG TO PREVENT AVATAR RESETS
    window.profileModalOpen = true;
    currentViewingProfile = contactName;
    
    // Get or create modal
    let modalOverlay = document.getElementById('profile-modal-overlay');
    if (!modalOverlay) {
        modalOverlay = createProfileModal();
    }
    
    // Show modal
    modalOverlay.style.display = 'flex';
    
    // Load profile data WITHOUT refreshing avatars
    await loadProfileData(contactName);
    
    // IMMEDIATELY RESTORE ALL SIDEBAR AVATARS
    savedSidebarStates.forEach((state, name) => {
        const contactEl = document.querySelector(`.conversation-item[data-name="${name}"]`);
        if (contactEl) {
            const avatar = contactEl.querySelector('.user-avatar');
            if (avatar) {
                avatar.style.cssText = state.style;
                avatar.className = state.className;
                if (state.innerHTML && !state.style.includes('background-image')) {
                    avatar.innerHTML = state.innerHTML;
                } else {
                    avatar.innerHTML = '';
                }
                if (state.textContent && !state.style.includes('background-image')) {
                    avatar.textContent = state.textContent;
                }
            }
        }
    });
}

/**
 * Show own profile for editing
 */
async function showOwnProfileForEditing(editable = true) {
    console.log('🔍 showOwnProfileForEditing called with editable:', editable);
    console.log('🔍 currentUser:', currentUser);
    console.log('🔍 userProfile:', userProfile);

    // SET FLAG TO PREVENT AVATAR RESETS
    window.profileModalOpen = true;

    // STORE EDITABLE FLAG GLOBALLY
    window.profileIsEditable = editable;

    // USE EXISTING MODAL FROM HTML
    let modalOverlay = document.getElementById('profile-modal-overlay');
    if (!modalOverlay) {
        console.error('❌ Profile modal not found in HTML!');
        return;
    }

    console.log('✅ Found existing modal:', modalOverlay);
    console.log('📍 Modal BEFORE showing - display:', window.getComputedStyle(modalOverlay).display);
    console.log('📍 Modal BEFORE showing - opacity:', window.getComputedStyle(modalOverlay).opacity);
    console.log('📍 Modal BEFORE showing - z-index:', window.getComputedStyle(modalOverlay).zIndex);
    console.log('📍 Modal BEFORE showing - position:', window.getComputedStyle(modalOverlay).position);

    // FORCE SHOW - AGGRESSIVE APPROACH
    // Remove all classes first
    modalOverlay.className = 'profile-modal-overlay show';

    // Set EVERY style individually to ensure nothing is overridden
    modalOverlay.style.display = 'flex';
    modalOverlay.style.visibility = 'visible';
    modalOverlay.style.opacity = '1';
    modalOverlay.style.zIndex = '999999';
    modalOverlay.style.position = 'fixed';
    modalOverlay.style.top = '0';
    modalOverlay.style.left = '0';
    modalOverlay.style.right = '0';
    modalOverlay.style.bottom = '0';
    modalOverlay.style.width = '100vw';
    modalOverlay.style.height = '100vh';
    modalOverlay.style.alignItems = 'center';
    modalOverlay.style.justifyContent = 'center';
    modalOverlay.style.background = 'rgba(0, 0, 0, 0.8)';
    modalOverlay.style.pointerEvents = 'auto';

    // Force it to be on top of EVERYTHING
    document.body.appendChild(modalOverlay);

    console.log('✅ Modal display set to:', modalOverlay.style.display);
    console.log('✅ Modal opacity set to:', modalOverlay.style.opacity);
    console.log('✅ Modal z-index set to:', modalOverlay.style.zIndex);
    console.log('📍 Modal AFTER showing - computed display:', window.getComputedStyle(modalOverlay).display);
    console.log('📍 Modal AFTER showing - computed opacity:', window.getComputedStyle(modalOverlay).opacity);
    console.log('📍 Modal AFTER showing - computed z-index:', window.getComputedStyle(modalOverlay).zIndex);

    // Check profile container
    const profileContainer = modalOverlay.querySelector('.profile-container');
    if (profileContainer) {
        console.log('📦 Profile container found');
        console.log('📦 Profile container display:', window.getComputedStyle(profileContainer).display);
        console.log('📦 Profile container width:', window.getComputedStyle(profileContainer).width);
        console.log('📦 Profile container height:', window.getComputedStyle(profileContainer).height);

        // FORCE profile container to be visible with AGGRESSIVE styles
        profileContainer.style.display = 'block';
        profileContainer.style.visibility = 'visible';
        profileContainer.style.opacity = '1';
        profileContainer.style.position = 'relative';
        profileContainer.style.zIndex = '1000000';
        profileContainer.style.backgroundColor = '#121212';
        profileContainer.style.width = '420px';
        profileContainer.style.minHeight = '550px';
        profileContainer.style.borderRadius = '12px';
        profileContainer.style.border = '1px solid rgba(255, 255, 255, 0.1)';

        console.log('📦 Profile container styles FORCED - IT SHOULD BE VISIBLE NOW');
    } else {
        console.error('❌ Profile container NOT found!');
    }

    // FINAL CHECK - Console message
    setTimeout(() => {
        console.log('🚨 MODAL SHOULD BE VISIBLE NOW!');
        console.log('🚨 Modal final display:', window.getComputedStyle(modalOverlay).display);
        console.log('🚨 Modal final visibility:', window.getComputedStyle(modalOverlay).visibility);
        console.log('🚨 Modal final opacity:', window.getComputedStyle(modalOverlay).opacity);
        console.log('🚨 Modal final z-index:', window.getComputedStyle(modalOverlay).zIndex);
        console.log('🚨 Is modal in DOM?', document.body.contains(modalOverlay));
        console.log('🚨 Modal getBoundingClientRect:', modalOverlay.getBoundingClientRect());
    }, 200);

    // Handle Save/Cancel buttons based on editable parameter
    const buttonsContainer = document.querySelector('.profile-edit-buttons-permanent');
    if (buttonsContainer) {
        if (editable) {
            buttonsContainer.style.display = 'flex';
            console.log('✅ Save/Cancel buttons SHOWN (edit mode)');
        } else {
            buttonsContainer.style.display = 'none';
            buttonsContainer.style.visibility = 'hidden';
            buttonsContainer.style.pointerEvents = 'none';
            console.log('✅ Save/Cancel buttons HIDDEN (view mode)');
        }
    }

    // Hide edit instructions when not editable
    const editInstructions = document.querySelector('.profile-edit-instructions');
    if (editInstructions) {
        if (editable) {
            editInstructions.style.display = 'block';
        } else {
            editInstructions.style.display = 'none';
        }
    }

    // AGGRESSIVELY Disable bio editing when not editable
    const bioText = document.getElementById('aboutText');
    if (bioText) {
        if (editable) {
            bioText.style.cursor = 'text';
            bioText.setAttribute('contenteditable', 'false'); // Start as false, will be enabled on click
        } else {
            bioText.style.cursor = 'default';
            bioText.setAttribute('contenteditable', 'false');
            bioText.onclick = null; // Remove click handler
            bioText.removeAttribute('onclick');
            bioText.style.pointerEvents = 'none'; // FORCE no interaction
            console.log('✅ Bio editing DISABLED (view mode)');
        }
    }

    // AGGRESSIVELY Disable profile picture/banner editing when not editable
    const profilePic = document.getElementById('profilePic');
    const profileBanner = document.getElementById('profileBanner');
    const bannerEditIcon = document.getElementById('bannerEditIcon');
    const banner = document.getElementById('banner');

    if (!editable) {
        if (profilePic) {
            profilePic.style.cursor = 'default';
            profilePic.onclick = null;
            profilePic.removeAttribute('onclick');
            profilePic.style.pointerEvents = 'none'; // FORCE no clicks
            console.log('✅ Profile picture editing DISABLED (view mode)');
        }
        if (profileBanner) {
            profileBanner.style.cursor = 'default';
            profileBanner.onclick = null;
            profileBanner.removeAttribute('onclick');
            profileBanner.style.pointerEvents = 'none';
        }
        if (banner) {
            banner.style.cursor = 'default';
            banner.onclick = null;
            banner.removeAttribute('onclick');
            banner.style.pointerEvents = 'none';
            console.log('✅ Banner editing DISABLED (view mode)');
        }
        if (bannerEditIcon) {
            bannerEditIcon.style.display = 'none';
            bannerEditIcon.style.visibility = 'hidden';
            bannerEditIcon.style.pointerEvents = 'none';
        }
    } else {
        if (profilePic) {
            profilePic.style.cursor = 'pointer';
            profilePic.style.pointerEvents = 'auto';
        }
        if (profileBanner) {
            profileBanner.style.cursor = 'pointer';
            profileBanner.style.pointerEvents = 'auto';
        }
        if (banner) {
            banner.style.cursor = 'pointer';
            banner.style.pointerEvents = 'auto';
        }
        if (bannerEditIcon) {
            bannerEditIcon.style.display = 'flex';
        }
    }

    console.log('✅ Modal shown, now loading data...');

    // Ensure currentUser exists
    let user = currentUser;
    if (!user && window.supabase) {
        const { data: { user: authUser } } = await window.supabase.auth.getUser();
        user = authUser;
        window.currentUser = user;
    }

    if (!user) {
        console.error('❌ No user logged in!');
        alert('Please log in to view your profile');
        closeProfileModal();
        return;
    }

    // Load own profile data with editable flag
    console.log('✅ Loading profile data for user:', user.id, 'editable:', editable);
    await loadOwnProfileData(editable);
}

/**
 * Create profile modal structure
 */
function createProfileModal() {
    const modalOverlay = document.createElement('div');
    modalOverlay.id = 'profile-modal-overlay';
    modalOverlay.className = 'profile-modal-overlay';
    modalOverlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 10000;
    `;
    
    modalOverlay.innerHTML = `
        <div class="profile-modal" style="
            background: #1a1a1a;
            border-radius: 12px;
            width: 90%;
            max-width: 500px;
            max-height: 90vh;
            overflow-y: auto;
            position: relative;
        ">
            <button class="profile-modal-close" onclick="closeProfileModal()" style="
                position: absolute;
                top: 20px;
                right: 20px;
                background: transparent;
                border: none;
                color: #888;
                font-size: 24px;
                cursor: pointer;
                z-index: 1;
            ">&times;</button>
            
            <div class="profile-banner" id="profile-banner" style="
                height: 150px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border-radius: 12px 12px 0 0;
                position: relative;
            "></div>
            
            <div class="profile-content" style="
                padding: 0 30px 30px;
                margin-top: -40px;
                position: relative;
            ">
                <div class="profile-avatar-container" style="
                    width: 100px;
                    height: 100px;
                    border-radius: 50%;
                    border: 4px solid #1a1a1a;
                    background: #2a2a2a;
                    margin-bottom: 20px;
                    overflow: hidden;
                ">
                    <div id="profile-modal-avatar" class="profile-modal-avatar" style="
                        width: 100%;
                        height: 100%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        font-size: 32px;
                        font-weight: 600;
                        color: white;
                    "></div>
                </div>
                
                <h2 id="profile-name" style="
                    color: white;
                    margin: 0 0 10px 0;
                    font-size: 24px;
                    font-weight: 600;
                ">Username</h2>
                
                <p id="profile-email" style="
                    color: #888;
                    margin: 0 0 20px 0;
                    font-size: 14px;
                ">email@example.com</p>
                
                <div class="profile-bio-section" id="profile-bio-section" style="margin: 20px 0;">
                    <label style="color: #888; font-size: 12px; display: block; margin-bottom: 8px;">About</label>
                    <p id="profile-bio" style="
                        color: #e0e0e0;
                        background: #0a0a0a;
                        padding: 12px;
                        border-radius: 8px;
                        border: 1px solid #2a2a2a;
                        min-height: 60px;
                    ">No bio set</p>
                </div>
                
                <div class="profile-stats" style="
                    display: flex;
                    gap: 20px;
                    margin: 20px 0;
                    padding: 15px;
                    background: #0a0a0a;
                    border-radius: 8px;
                    border: 1px solid #2a2a2a;
                ">
                    <div style="flex: 1; text-align: center;">
                        <div id="profile-friends-count" style="color: white; font-size: 20px; font-weight: 600;">0</div>
                        <div style="color: #888; font-size: 12px; margin-top: 4px;">Friends</div>
                    </div>
                    <div style="flex: 1; text-align: center;">
                        <div id="profile-joined-date" style="color: white; font-size: 14px; font-weight: 600;">-</div>
                        <div style="color: #888; font-size: 12px; margin-top: 4px;">Joined</div>
                    </div>
                </div>
                
                <div id="profile-actions" style="margin-top: 20px;">
                    <!-- Actions will be added here -->
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modalOverlay);
    
    // Close on overlay click
    modalOverlay.addEventListener('click', function(e) {
        if (e.target === modalOverlay) {
            closeProfileModal();
        }
    });

    return modalOverlay;
}

/**
 * Close profile modal - RESTORE AVATARS PROPERLY
 */
function closeProfileModal() {
    console.log('🔒 Closing profile modal...');

    // Call hideProfileModal from app.html if it exists
    if (typeof window.hideProfileModal === 'function') {
        window.hideProfileModal();
    } else {
        // Fallback if hideProfileModal doesn't exist
        const modalOverlay = document.getElementById('profile-modal-overlay');
        if (modalOverlay) {
            modalOverlay.style.display = 'none';
            modalOverlay.style.visibility = 'hidden';
            modalOverlay.style.opacity = '0';
            modalOverlay.classList.remove('show');
            console.log('✅ Modal closed');
        }
    }

    // RESET FLAGS
    window.profileModalOpen = false;
    currentViewingProfile = null;

    // DO NOT REFRESH AVATARS - They should remain as they were
}

/**
 * Load profile data for a contact
 */
async function loadProfileData(contactName) {
    if (!supabase) return;
    
    try {
        // Get profile from database
        const { data: profile, error } = await supabase
        if (error) throw error;
        
        if (profile) {
            // Update modal content WITHOUT touching avatars in the sidebar
            updateProfileModalContent(profile, false);
        }
        
    } catch (error) {
        
    }
}

/**
 * Load own profile data
 */
async function loadOwnProfileData(editable = true) {
    console.log('Loading own profile data with editable:', editable);
    console.log('currentUser:', currentUser);
    console.log('userProfile:', userProfile);

    if (!currentUser) {
        console.error('No currentUser available');
        return;
    }

    try {
        // Get profile from database
        const { data: profile, error } = await supabase
            .from('profiles')
            .select('id, username, email, bio, profile_picture, banner_image, created_at')
            .eq('id', currentUser.id)
            .single();

        console.log('Profile query result:', { profile, error });

        if (error) throw error;

        if (profile) {
            console.log('Profile loaded successfully:', profile);
            // Update modal content - pass editable flag to control clickability
            updateProfileModalContent(profile, editable);
        } else {
            console.error('No profile data returned');
        }

    } catch (error) {
        console.error('Error loading own profile:', error);
    }
}

/**
 * Update profile modal content - FIXED BIO DISPLAY LOGIC
 * @param {Object} profile - The profile data
 * @param {Boolean} editable - Whether profile should be editable (for own profile in edit mode)
 */
function updateProfileModalContent(profile, editable) {
    // Determine if this is our own profile
    const isOwnProfile = currentUser && profile.id === currentUser.id;
    console.log('Updating profile modal content:', { profile, editable, isOwnProfile });

    // Update name - USE CORRECT ID FROM HTML
    const nameEl = document.getElementById('profileNameText');
    if (nameEl) {
        nameEl.textContent = profile.username || 'Unknown User';
        console.log('Updated name to:', profile.username);
    }

    // Update bio - USE CORRECT ID FROM HTML
    const bioEl = document.getElementById('aboutText');
    const bioSection = document.querySelector('.about-section');
    console.log('Bio element found:', bioEl);
    console.log('Profile bio:', profile.bio);

    if (bioEl) {
        if (isOwnProfile && editable) {
            // Make bio editable for own profile in EDIT MODE
            bioEl.contentEditable = 'true';
            bioEl.style.cursor = 'text';
            if (bioSection) bioSection.style.display = 'block';

            if (!profile.bio || profile.bio.trim() === '') {
                bioEl.textContent = 'Click to add bio...';
                bioEl.style.color = '#888';
                bioEl.style.fontStyle = 'italic';
            } else {
                bioEl.textContent = profile.bio;
                bioEl.style.color = '#e0e0e0';
                bioEl.style.fontStyle = 'normal';
            }

            // Clear previous listeners
            const newBioEl = bioEl.cloneNode(true);
            bioEl.parentNode.replaceChild(newBioEl, bioEl);

            // Add focus handler to clear placeholder
            newBioEl.addEventListener('focus', function() {
                if (this.textContent === 'Click to add bio...') {
                    this.textContent = '';
                    this.style.color = '#e0e0e0';
                    this.style.fontStyle = 'normal';
                }
            });

            // Save bio on blur
            newBioEl.addEventListener('blur', function() {
                const text = this.textContent.trim();
                if (text === '') {
                    this.textContent = 'Click to add bio...';
                    this.style.color = '#888';
                    this.style.fontStyle = 'italic';
                    saveProfileBio('');
                } else {
                    saveProfileBio(text);
                }
            });

            console.log('Bio made editable');
        } else {
            // Read-only mode for: own profile in VIEW MODE or other users' profiles
            bioEl.contentEditable = 'false';
            bioEl.style.cursor = 'default';
            bioEl.onclick = null;
            bioEl.removeAttribute('onclick');
            bioEl.style.pointerEvents = 'none'; // FORCE no interaction

            if (!profile.bio || profile.bio.trim() === '') {
                if (bioSection) bioSection.style.display = 'none';
            } else {
                if (bioSection) bioSection.style.display = 'block';
                bioEl.textContent = profile.bio;
                bioEl.style.color = '#e0e0e0';
                bioEl.style.fontStyle = 'normal';
            }
            console.log('✅ Bio set to read-only (VIEW MODE)');
        }
    }

    // Update avatar - USE CORRECT ID FROM HTML
    const modalAvatar = document.getElementById('profilePic');
    console.log('Avatar element found:', modalAvatar);
    console.log('Profile picture:', profile.profile_picture);

    if (modalAvatar) {
        if (profile.profile_picture &&
            !profile.profile_picture.includes('github') &&
            !profile.profile_picture.includes('placeholder')) {
            modalAvatar.style.backgroundImage = `url('${profile.profile_picture}')`;
            modalAvatar.style.backgroundSize = 'cover';
            modalAvatar.style.backgroundPosition = 'center';
            modalAvatar.style.backgroundRepeat = 'no-repeat';
            modalAvatar.textContent = '';
            console.log('Set profile picture:', profile.profile_picture);
        } else {
            modalAvatar.style.backgroundImage = 'none';
            modalAvatar.style.backgroundColor = generateAvatarColor(profile.username);
            modalAvatar.textContent = extractInitials(profile.username);
            modalAvatar.style.color = 'white';
            modalAvatar.style.fontSize = '36px';
            modalAvatar.style.fontWeight = 'bold';
            modalAvatar.style.display = 'flex';
            modalAvatar.style.alignItems = 'center';
            modalAvatar.style.justifyContent = 'center';
            console.log('Set avatar initials:', extractInitials(profile.username));
        }

        if (isOwnProfile && editable) {
            // EDIT MODE: Make avatar clickable
            modalAvatar.style.cursor = 'pointer';
            modalAvatar.title = 'Click to change avatar';
            modalAvatar.onclick = () => changeProfilePicture();
            console.log('Avatar made clickable for editing');
        } else {
            // VIEW MODE: Make avatar non-clickable
            modalAvatar.style.cursor = 'default';
            modalAvatar.onclick = null;
            modalAvatar.removeAttribute('onclick');
            modalAvatar.style.pointerEvents = 'none'; // FORCE no interaction
            modalAvatar.title = '';
            console.log('✅ Avatar set to non-clickable (VIEW MODE)');
        }
    }

    // Update banner - USE CORRECT ID FROM HTML
    const bannerEl = document.getElementById('banner');
    console.log('Banner element found:', bannerEl);
    console.log('Banner image:', profile.banner_image);

    if (bannerEl) {
        if (profile.banner_image) {
            bannerEl.style.backgroundImage = `url('${profile.banner_image}')`;
            bannerEl.style.backgroundSize = 'cover';
            bannerEl.style.backgroundPosition = 'center';
            bannerEl.style.backgroundRepeat = 'no-repeat';
            console.log('Set banner image:', profile.banner_image);
        } else {
            // Keep default gradient if no banner
            console.log('No banner image, using default');
        }

        if (isOwnProfile && editable) {
            // EDIT MODE: Make banner clickable
            bannerEl.style.cursor = 'pointer';
            bannerEl.title = 'Click to change banner';
            bannerEl.onclick = () => changeBannerImage();
            console.log('Banner made clickable for editing');
        } else {
            // VIEW MODE: Make banner non-clickable
            bannerEl.style.cursor = 'default';
            bannerEl.onclick = null;
            bannerEl.removeAttribute('onclick');
            bannerEl.style.pointerEvents = 'none'; // FORCE no interaction
            bannerEl.title = '';
            console.log('✅ Banner set to non-clickable (VIEW MODE)');
        }
    }

    // Update stats
    updateProfileStats(profile);

    // Update actions (pass both isOwnProfile and editable)
    updateProfileActions(profile, isOwnProfile, editable);
}

/**
 * Update profile stats
 */
async function updateProfileStats(profile) {
    // Update friends count
    if (currentUser && supabase) {
        try {
            const { data: friends, error } = await supabase
                .from('contacts')
                .select('*')
                .eq('user_id', currentUser.id);

            const friendsCountEl = document.getElementById('profile-friends-count');
            if (friendsCountEl) {
                friendsCountEl.textContent = friends ? friends.length : 0;
            }
        } catch (error) {
            console.log('Error loading friends count:', error);
        }
    }
    
    // Update joined date
    const joinedEl = document.getElementById('joined-date');
    if (joinedEl && profile.created_at) {
        const date = new Date(profile.created_at);
        const formattedDate = `Joined ${date.toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric'
        })}`;
        joinedEl.textContent = formattedDate;
        console.log('✅ Joined date set to:', formattedDate);
    }
}

/**
 * Update profile actions
 * @param {Object} profile - The profile data
 * @param {Boolean} isOwnProfile - Whether this is the user's own profile
 * @param {Boolean} editable - Whether the profile is in edit mode
 */
function updateProfileActions(profile, isOwnProfile, editable) {
    const actionsEl = document.getElementById('profile-actions');
    if (!actionsEl) return;

    actionsEl.innerHTML = '';

    if (isOwnProfile && editable) {
        // EDIT MODE: Show edit action buttons for own profile
        actionsEl.innerHTML = `
            <button onclick="changeProfilePicture()" style="
                width: 100%;
                padding: 12px;
                background: #3390ec;
                color: white;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-size: 14px;
                font-weight: 500;
                margin-bottom: 10px;
            ">Change Profile Picture</button>

            <button onclick="changeBannerImage()" style="
                width: 100%;
                padding: 12px;
                background: #2a2a2a;
                color: white;
                border: 1px solid #3a3a3a;
                border-radius: 8px;
                cursor: pointer;
                font-size: 14px;
                font-weight: 500;
            ">Change Banner</button>
        `;
    } else if (isOwnProfile && !editable) {
        // VIEW MODE: Show no action buttons for own profile in view mode
        actionsEl.innerHTML = '';
    } else {
        // OTHER USER'S PROFILE: Show message button
        actionsEl.innerHTML = `
            <button onclick="openChatWithUser('${profile.username}')" style="
                width: 100%;
                padding: 12px;
                background: #3390ec;
                color: white;
                border: none;
                border-radius: 8px;
                cursor: pointer;
                font-size: 14px;
                font-weight: 500;
                margin-bottom: 10px;
            ">Send Message</button>
        `;
    }
}

/**
 * Change profile picture
 */
function changeProfilePicture() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Upload and update profile picture
        await uploadProfilePicture(file);
    });

    input.click();
}

/**
 * Upload profile picture
 */
async function uploadProfilePicture(file) {
    if (!file || !currentUser || !supabase) return;

    try {
        console.log('Uploading profile picture...');

        // Upload to Supabase Storage
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentUser.id}_avatar_${Date.now()}.${fileExt}`;

        const { data, error } = await supabase.storage
            .from('avatars')
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: true
            });

        if (error) throw error;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(fileName);

        console.log('Got public URL:', publicUrl);

        // Update profile in database
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ profile_picture: publicUrl })
            .eq('id', currentUser.id);

        if (updateError) throw updateError;

        // Update local profile AND cached profile data
        if (userProfile) {
            userProfile.profile_picture = publicUrl;
        }
        if (window.cachedProfileData) {
            window.cachedProfileData.profile_picture = publicUrl;
        }

        // Update UI in modal - FORCE THE IMAGE
        const modalAvatar = document.getElementById('profilePic');
        if (modalAvatar) {
            modalAvatar.style.removeProperty('background-image');
            modalAvatar.style.removeProperty('background-color');
            modalAvatar.style.setProperty('background-image', `url('${publicUrl}')`, 'important');
            modalAvatar.style.setProperty('background-size', 'cover', 'important');
            modalAvatar.style.setProperty('background-position', 'center', 'important');
            modalAvatar.style.setProperty('background-repeat', 'no-repeat', 'important');
            modalAvatar.innerHTML = '';
            modalAvatar.textContent = '';
            modalAvatar.style.setProperty('color', 'transparent', 'important');
            modalAvatar.style.setProperty('font-size', '0px', 'important');
        }

        console.log('✅ Profile picture updated successfully!');
        alert('Profile picture updated!');

    } catch (error) {
        console.error('Error uploading profile picture:', error);
        alert('Failed to upload profile picture. Please try again.');
    }
}

/**
 * Change banner image
 */
function changeBannerImage() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';

    input.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Upload and update banner
        await uploadBannerImage(file);
    });

    input.click();
}

/**
 * Upload banner image
 */
async function uploadBannerImage(file) {
    if (!file || !currentUser || !supabase) return;

    try {
        console.log('Uploading banner image...');

        // Upload to Supabase Storage
        const fileExt = file.name.split('.').pop();
        const fileName = `${currentUser.id}_banner_${Date.now()}.${fileExt}`;

        const { data, error } = await supabase.storage
            .from('banners')
            .upload(fileName, file, {
                cacheControl: '3600',
                upsert: true
            });

        if (error) throw error;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('banners')
            .getPublicUrl(fileName);

        console.log('Got public URL for banner:', publicUrl);

        // Update profile in database
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ banner_image: publicUrl })
            .eq('id', currentUser.id);

        if (updateError) throw updateError;

        // Update local profile AND cached profile data
        if (userProfile) {
            userProfile.banner_image = publicUrl;
        }
        if (window.cachedProfileData) {
            window.cachedProfileData.banner_image = publicUrl;
        }

        // Update UI in modal - FORCE THE IMAGE
        const bannerEl = document.getElementById('banner');
        if (bannerEl) {
            bannerEl.style.setProperty('background-image', `url('${publicUrl}')`, 'important');
            bannerEl.style.setProperty('background-size', 'cover', 'important');
            bannerEl.style.setProperty('background-position', 'center', 'important');
            bannerEl.style.setProperty('background-repeat', 'no-repeat', 'important');
        }

        console.log('✅ Banner image updated successfully!');
        alert('Banner image updated!');

    } catch (error) {
        console.error('Error uploading banner image:', error);
        alert('Failed to upload banner image. Please try again.');
    }
}

/**
 * Save profile bio
 */
async function saveProfileBio(bio) {
    if (!currentUser || !supabase) {
        console.error('Cannot save bio: missing currentUser or supabase');
        return;
    }

    try {
        console.log('Saving bio:', bio);

        // Limit to 250 CHARACTERS ONLY
        const trimmedBio = bio.substring(0, 250).trim();

        const { error } = await supabase
            .from('profiles')
            .update({ bio: trimmedBio })
            .eq('id', currentUser.id);

        if (error) throw error;

        // Update local cache
        if (userProfile) {
            userProfile.bio = trimmedBio;
        }
        if (window.cachedProfileData) {
            window.cachedProfileData.bio = trimmedBio;
        }

        console.log('✅ Bio saved successfully! (250 char limit)');

    } catch (error) {
        console.error('❌ Error saving bio:', error);
        alert('Failed to save bio. Please try again.');
    }
}

/**
 * Open chat with user (from profile)
 */
function openChatWithUser(username) {
    // Close modal
    closeProfileModal();

    // Select contact
    if (typeof selectContact === 'function') {
        selectContact(username);
    }
}

/**
 * Generate avatar color
 */
function generateAvatarColor(username) {
    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
        '#FECA57', '#FF9FF3', '#54A0FF', '#48DBFB',
        '#A55EEA', '#FD79A8'
    ];

    let hash = 0;
    for (let i = 0; i < username.length; i++) {
        hash = username.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
}

/**
 * Extract initials
 */
function extractInitials(name) {
    if (!name) return 'U';
    if (name.includes('@')) {
        name = name.split('@')[0];
    }
    return name.charAt(0).toUpperCase();
}

/**
 * Initialize profile system
 */
function initializeProfileSystem() {
    console.log('🚀 Initializing profile system...');

    // Add global close function
    window.closeProfileModal = closeProfileModal;
    window.showContactProfile = showContactProfile;
    window.showOwnProfileForEditing = showOwnProfileForEditing;
    window.changeProfilePicture = changeProfilePicture;
    window.changeBannerImage = changeBannerImage;
    window.openChatWithUser = openChatWithUser;
    window.saveProfileBio = saveProfileBio;
    window.uploadProfilePicture = uploadProfilePicture;
    window.uploadBannerImage = uploadBannerImage;
    // NOTE: window.sendMessage is defined in message_system.js - DO NOT override it!

    // Set up close button
    const cancelBtn = document.getElementById('cancelProfileBtnPermanent');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeProfileModal);
        console.log('✅ Cancel button handler added');
    }

    // Set up click outside to close
    const modalOverlay = document.getElementById('profile-modal-overlay');
    if (modalOverlay) {
        modalOverlay.addEventListener('click', function(e) {
            if (e.target === modalOverlay) {
                closeProfileModal();
            }
        });
        console.log('✅ Click-outside-to-close handler added');
    }

    console.log('✅ Profile system initialized');
}

// Initialize on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeProfileSystem);
} else {
    initializeProfileSystem();
}

// CRITICAL: Override any avatar refresh when profile modal is open
const originalUpdateAllAvatars = window.UltimateAvatarProcessor?.updateAllAvatars;
if (originalUpdateAllAvatars) {
    window.UltimateAvatarProcessor.updateAllAvatars = function() {
        if (!window.profileModalOpen) {
            originalUpdateAllAvatars.call(this);
        }
    };
}

