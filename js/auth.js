// Check if user is logged in
function isLoggedIn() {
  return localStorage.getItem('token') !== null;
}

// Get current user
function getCurrentUser() {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
}

// Update navigation based on auth status
function updateNavigation() {
  const navAuth = document.querySelector('.nav-auth');
  if (!navAuth) return;

  if (isLoggedIn()) {
    const user = getCurrentUser();
    if (user && user.firstName) {
      navAuth.innerHTML = `
        <div class="user-menu">
          <span>Welcome, ${user.firstName}</span>
          <a href="profile.html" class="btn-profile"><i class="fas fa-user-circle"></i> Profile</a>
          <button id="logoutBtn" class="btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</button>
        </div>
      `;

      // Add logout functionality
      document.getElementById('logoutBtn').addEventListener('click', logout);
    } else {
      // If user data is incomplete, clear storage and show login/signup
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navAuth.innerHTML = `
        <a href="login.html" class="btn-login"><i class="fas fa-sign-in-alt"></i> Login</a>
        <a href="signup.html" class="btn-signup"><i class="fas fa-user-plus"></i> Sign Up</a>
      `;
    }
  } else {
    navAuth.innerHTML = `
      <a href="login.html" class="btn-login"><i class="fas fa-sign-in-alt"></i> Login</a>
      <a href="signup.html" class="btn-signup"><i class="fas fa-user-plus"></i> Sign Up</a>
    `;
  }
}

// Logout function
async function logout() {
  try {
    await fetch('/api/auth/logout', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    // Clear local storage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Redirect to home page
    window.location.href = 'index.html';
  } catch (error) {
    console.error('Logout error:', error);
    // Still clear local storage and redirect even if API call fails
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
  }
}

// Check auth status for protected pages
function checkAuthForProtectedPage() {
  if (!isLoggedIn()) {
    window.location.href = 'login.html';
  }
}

// Initialize auth related functionality
function initAuth() {
  updateNavigation();
  updateNavigationLinks();
}

// Update navigation links based on auth status
function updateNavigationLinks() {
  const navLinks = document.querySelector('.nav-links');
  if (!navLinks) return;
  
  const profileLink = navLinks.querySelector('a[href="profile.html"]');
  const dashboardLink = navLinks.querySelector('a[href="dashboard.html"]');
  
  if (isLoggedIn()) {
    // Show profile and dashboard links for logged in users
    if (profileLink) profileLink.parentElement.style.display = 'block';
    if (dashboardLink) dashboardLink.parentElement.style.display = 'block';
  } else {
    // Hide profile and dashboard links for non-logged in users
    if (profileLink) profileLink.parentElement.style.display = 'none';
    if (dashboardLink) dashboardLink.parentElement.style.display = 'none';
  }
}

// Run on page load
document.addEventListener('DOMContentLoaded', initAuth);