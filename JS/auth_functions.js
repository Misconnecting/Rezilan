// ==========================================
// AUTHENTICATION FUNCTIONS
// ==========================================

// Authentication Modal Functions
function showAuthModal() {
    document.getElementById('auth-modal-overlay').style.display = 'flex';
}

function hideAuthModal() {
    document.getElementById('auth-modal-overlay').style.display = 'none';
}

async function signUp(email, password, username) {
    // Input validation
    if (!email || !email.includes('@')) {
        return { success: false, error: 'Invalid email address' };
    }

    // SECURITY FIX: Stronger password validation (8+ chars with complexity)
    if (!password) {
        return { success: false, error: 'Password is required' };
    }
    if (password.length < 8) {
        return { success: false, error: 'Password must be at least 8 characters long' };
    }
    // Require at least one number OR one special character
    const hasNumber = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    if (!hasNumber && !hasSpecialChar) {
        return { success: false, error: 'Password must contain at least one number or special character' };
    }

    if (!username || username.length < 2) {
        return { success: false, error: 'Username must be at least 2 characters' };
    }
    
    try {
        // Check if username is already taken
        const { data: existingUser } = await supabase
            .from('profiles')
            .select('username')
            .eq('username', username)
            .single();

        if (existingUser) {
            console.log('Username already taken:', username);
            return { success: false, error: 'Username is already taken' };
        }
        
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,
        });

        if (error) {
            console.log('Sign up error:', error);
            throw error;
        }

// Create profile with ACTUAL CURRENT DATE
if (data.user) {
    const colorIndex = Math.floor(Math.random() * 10);
    const actualSignupDate = new Date().toISOString(); // Capture exact signup moment
    
    const { error: profileError } = await supabase
        .from('profiles')
        .insert([
            {
                id: data.user.id,
                username: username,
                email: email, // Store email in profile
                bio: null,
                avatar_color_index: colorIndex,
                created_at: actualSignupDate // Use the captured timestamp
            }
        ]);

            if (profileError) {
                console.log('Profile creation error:', profileError);
                throw new Error('Failed to create user profile: ' + profileError.message);
            }
        }

        return { success: true, user: data.user };
    } catch (error) {
        console.log('Sign up error:', error);
        return { success: false, error: error.message };
    }
}

async function signIn(email, password) {
    // Input validation
    if (!email || !email.includes('@')) {
        return { success: false, error: 'Invalid email address' };
    }
    
    if (!password) {
        return { success: false, error: 'Password is required' };
    }
    
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password,
        });

        if (error) {
            console.log('Sign in error:', error);
            throw error;
        }

        if (!data.user) {
            throw new Error('No user data returned from authentication');
        }

        currentUser = data.user;
        isAuthenticated = true;
        
        // Load user profile with error handling
        try {
            await loadUserProfile();
        } catch (profileError) {
            console.log('Profile loading error:', profileError);
            // Don't fail login if profile loading fails
        }
        
        return { success: true, user: data.user };
    } catch (error) {
        console.log('Sign in error:', error);

        // Provide user-friendly error messages
        let userMessage = error.message;
        if (error.message.includes('Invalid login credentials')) {
            userMessage = 'Invalid email or password';
        } else if (error.message.includes('Email not confirmed')) {
            userMessage = 'Please check your email and confirm your account';
        }
        
        return { success: false, error: userMessage };
    }
}

// Sign out function
async function signOut() {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;

        currentUser = null;
        isAuthenticated = false;
        showAuthModal();
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function loadUserProfile() {
    if (!currentUser) return;

    try {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', currentUser.id)
            .single();

        if (error) {
            console.log('Profile load error:', error);
            throw error;
        }

        // Format the join date properly from the actual created_at timestamp
        let formattedJoinDate = 'Unknown';
        if (data.created_at) {
            const joinDate = new Date(data.created_at);
            // Check if the date is valid
            if (!isNaN(joinDate.getTime())) {
                formattedJoinDate = joinDate.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                });
            }
        }

userProfile = {
    name: data.username,
    profilePicture: processAvatarUrl(data.profile_picture),
    bannerImage: processAvatarUrl(data.banner_image),
    bio: data.bio || '',
    avatarColorIndex: data.avatar_color_index,
    joinDate: formattedJoinDate,
    actualJoinDate: data.created_at
};

        // Save userProfile to localStorage for immediate availability
        localStorage.setItem('userProfile', JSON.stringify(userProfile));

        // Also save username separately for menu avatar reliability
        if (userProfile.name) {
            localStorage.setItem('currentUsername', userProfile.name);
        }

        // Update menu name
        const menuName = document.getElementById('menu-name');
        if (menuName) {
            menuName.textContent = userProfile.name;
        }
        
        // Update View Profile menu item to show username
        const viewProfileMenuItem = document.querySelector('#view-profile-btn span');
        if (viewProfileMenuItem) {
            viewProfileMenuItem.innerHTML = `View Profile <span style="font-size: 12px; opacity: 0.7;">(@${userProfile.name})</span>`;
        }

        // Force update menu avatar - only update content, not style
        const forceUpdateMenuAvatar = () => {
            const menuAvatar = document.getElementById('menu-avatar');
            if (menuAvatar) {
                if (userProfile.profilePicture && userProfile.profilePicture !== null) {
                    // Has profile picture
                    menuAvatar.style.setProperty('background-image', `url("${userProfile.profilePicture}")`, 'important');
                    menuAvatar.style.setProperty('background-size', 'cover', 'important');
                    menuAvatar.style.setProperty('background-position', 'center', 'important');
                    menuAvatar.textContent = '';
                } else {
                    // No profile picture - just update the initial
                    const initial = (userProfile.name && userProfile.name.length > 0) ? userProfile.name.charAt(0).toUpperCase() : '';
                    menuAvatar.style.setProperty('background-image', 'none', 'important');
                    menuAvatar.textContent = initial;
                }
            }
        };

        forceUpdateMenuAvatar();
        setTimeout(forceUpdateMenuAvatar, 100);
        setTimeout(forceUpdateMenuAvatar, 500);
        
        if (typeof updateAllAvatars === 'function') {
            setTimeout(updateAllAvatars, 200);
        }
        
    } catch (error) {
        console.log('Error in loadUserProfile:', error);
        // Set a fallback date if there's an error - use actual current date as fallback
        userProfile.joinDate = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    }
}