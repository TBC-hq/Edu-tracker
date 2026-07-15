// ============================================
// GLOBAL APP UTILITIES
// ============================================

const App = {
    getUser() {
        return JSON.parse(localStorage.getItem('current_user') || 'null');
    },
    
    setUser(user) {
        localStorage.setItem('current_user', JSON.stringify(user));
    },
    
    logout() {
        localStorage.removeItem('current_user');
        // Check if we're in a subfolder
        if (window.location.pathname.includes('/student-pages/') || 
            window.location.pathname.includes('/instructor-pages/') || 
            window.location.pathname.includes('/institution-pages/')) {
            window.location.href = '../login.html';
        } else {
            window.location.href = 'login.html';
        }
    },
    
    showToast(message) {
        // Remove existing toast
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();
        
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('hidden');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    formatDate(date) {
        return new Date(date).toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
    }
};

// ============================================
// SESSION MANAGER
// ============================================

const sessionManager = {
    sessions: JSON.parse(localStorage.getItem('edutrack_sessions') || '{}'),
    
    addSession(date, subtopics) {
        if (!this.sessions[date]) {
            this.sessions[date] = { date, subtopics: [], studentProgress: {} };
        }
        this.sessions[date].subtopics = subtopics;
        this.saveSessions();
    },
    
    getSession(date) {
        return this.sessions[date] || null;
    },
    
    getAllSessions() {
        return Object.values(this.sessions);
    },
    
    updateStudentProgress(email, date, progress) {
        if (!this.sessions[date]) {
            this.sessions[date] = { date, subtopics: [], studentProgress: {} };
        }
        if (!this.sessions[date].studentProgress) {
            this.sessions[date].studentProgress = {};
        }
        this.sessions[date].studentProgress[email] = progress;
        this.saveSessions();
    },
    
    getStudentProgress(email, date) {
        const session = this.getSession(date);
        if (!session || !session.studentProgress) return null;
        return session.studentProgress[email] || null;
    },
    
    saveSessions() {
        localStorage.setItem('edutrack_sessions', JSON.stringify(this.sessions));
    }
};

// ============================================
// NAVIGATION FUNCTIONS
// ============================================

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    if (sidebar) sidebar.classList.toggle('collapsed');
    if (mainContent) mainContent.classList.toggle('expanded');
}

function showSection(section) {
    document.querySelectorAll('.content-section').forEach(el => el.classList.remove('active'));
    const target = document.getElementById('section-' + section);
    if (target) target.classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => {
        if (el.textContent.trim().toLowerCase().includes(section)) {
            el.classList.add('active');
        }
    });
}

// ============================================
// INITIALIZE ON PAGE LOAD
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const user = App.getUser();
    
    // If on login or signup page, don't redirect
    if (window.location.pathname.includes('login.html') || 
        window.location.pathname.includes('sign-up.html')) {
        return;
    }
    
    // If not logged in, redirect to login
    if (!user) {
        window.location.href = '../login.html';
        return;
    }
    
    // Set user info if elements exist
    const userNameEl = document.getElementById('userName');
    const userAvatarEl = document.getElementById('userAvatar');
    
    if (userNameEl) userNameEl.textContent = user.name || 'User';
    if (userAvatarEl) userAvatarEl.textContent = (user.name || 'U')[0].toUpperCase();
});