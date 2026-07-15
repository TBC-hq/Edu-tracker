// Instructor Dashboard Logic
const instructorApp = {
    currentSubtopics: [],
    
    init() {
        const user = App.getUser();
        if (!user) {
            window.location.href = '../login.html';
            return;
        }
        
        document.getElementById('userName').textContent = user.name || 'Instructor';
        document.getElementById('userAvatar').textContent = (user.name || 'I')[0].toUpperCase();
        
        // Set default date
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('sessionDate').value = today;
        
        this.renderPastSessions();
        this.renderStudents();
        this.renderSubtopics();
        this.updateStats();
        this.updateRecentActivity();
    },
    
    addSubtopic() {
        const name = document.getElementById('subtopicName').value.trim();
        const resource = document.getElementById('subtopicResource').value.trim();
        if (!name) { 
            App.showToast('⚠️ Please enter a subtopic name'); 
            return; 
        }

        this.currentSubtopics.push({ id: App.generateId(), name, resource });
        document.getElementById('subtopicName').value = '';
        document.getElementById('subtopicResource').value = '';
        this.renderSubtopics();
        App.showToast(`✅ Subtopic "${name}" added`);
    },
    
    renderSubtopics() {
        const container = document.getElementById('currentSubtopics');
        if (this.currentSubtopics.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No subtopics added yet.</p>';
            return;
        }
        container.innerHTML = this.currentSubtopics.map(t =>
            `<span class="subtopic-chip">
                ${t.name} ${t.resource ? `<a href="${t.resource}" target="_blank" style="color:var(--coastal-sky);font-size:0.7rem;"><i class="fas fa-link"></i></a>` : ''}
                <span class="remove-chip" onclick="instructorApp.removeSubtopic('${t.id}')"><i class="fas fa-times-circle"></i></span>
            </span>`
        ).join('');
    },
    
    removeSubtopic(id) {
        this.currentSubtopics = this.currentSubtopics.filter(t => t.id !== id);
        this.renderSubtopics();
    },
    
    createSession() {
        const date = document.getElementById('sessionDate').value;
        if (!date) { 
            App.showToast('⚠️ Please select a date'); 
            return; 
        }

        const existing = sessionManager.getSession(date);
        if (existing && existing.subtopics && existing.subtopics.length > 0) {
            if (!confirm(`Session for ${date} already exists. Clear it and start fresh?`)) return;
            sessionManager.sessions[date] = { date, subtopics: [], studentProgress: {} };
            sessionManager.saveSessions();
        }

        this.currentSubtopics = [];
        this.renderSubtopics();
        App.showToast(`📅 New session created for ${App.formatDate(date)}`);
    },
    
    publishSession() {
        if (this.currentSubtopics.length === 0) {
            App.showToast('⚠️ Add at least one subtopic before publishing');
            return;
        }

        const date = document.getElementById('sessionDate').value;
        sessionManager.addSession(date, this.currentSubtopics);
        App.showToast(`✅ Session published for ${App.formatDate(date)} with ${this.currentSubtopics.length} topics`);
        this.currentSubtopics = [];
        this.renderSubtopics();
        this.renderPastSessions();
        this.updateStats();
        this.updateRecentActivity();
    },
    
    renderPastSessions() {
        const sessions = sessionManager.getAllSessions();
        const container = document.getElementById('pastSessions');

        if (sessions.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No past sessions.</p>';
            return;
        }

        const sortedSessions = sessions.slice().reverse();
        container.innerHTML = sortedSessions.map(s =>
            `<div class="student-row" onclick="instructorApp.loadSessionForInstructor('${s.date}')">
                <span class="student-name">${App.formatDate(s.date)}</span>
                <span style="color:var(--text-muted);">${s.subtopics ? s.subtopics.length : 0} topics</span>
                <span style="color:var(--coastal-sky);font-size:0.85rem;">${s.studentProgress ? Object.keys(s.studentProgress).length : 0} students</span>
            </div>`
        ).join('');
    },
    
    loadSessionForInstructor(date) {
        const session = sessionManager.getSession(date);
        if (!session) return;
        App.showToast(`📊 Viewing session: ${App.formatDate(date)}`);
        const students = session.studentProgress ? Object.keys(session.studentProgress) : [];
        if (students.length === 0) {
            App.showToast('No student progress recorded for this session yet.');
        } else {
            App.showToast(`${students.length} students have submitted progress for this session.`);
        }
    },
    
    renderStudents() {
        const container = document.getElementById('studentRoster');
        const sampleStudents = [
            { name: 'Adebayo Oluwafemi', email: 'adebayo.o@university.edu' },
            { name: 'Chioma Eze', email: 'chioma.e@university.edu' },
            { name: 'Tunde Balogun', email: 'tunde.b@university.edu' }
        ];

        if (sampleStudents.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No students enrolled yet.</p>';
            return;
        }

        container.innerHTML = sampleStudents.map(s =>
            `<div class="student-row" onclick="App.showToast('👤 ${s.name}\n📧 ${s.email}')">
                <div>
                    <div class="student-name">${s.name}</div>
                    <div class="student-email">${s.email}</div>
                </div>
                <span style="color:var(--text-muted);">View progress →</span>
            </div>`
        ).join('');

        document.getElementById('totalStudents').textContent = sampleStudents.length;
    },
    
    updateStats() {
        const sessions = sessionManager.getAllSessions();
        document.getElementById('totalSessions').textContent = sessions.length;

        let totalProgress = 0, count = 0;
        sessions.forEach(s => {
            if (s.studentProgress) {
                const students = Object.values(s.studentProgress);
                students.forEach(p => {
                    if (p && Object.keys(p).length > 0) { totalProgress++; }
                    count++;
                });
            }
        });
        const avgEngagement = count > 0 ? Math.round((totalProgress / count) * 100) : 0;
        document.getElementById('avgEngagement').textContent = avgEngagement + '%';
    },
    
    updateRecentActivity() {
        const container = document.getElementById('recentActivity');
        const sessions = sessionManager.getAllSessions();
        
        if (sessions.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">Student activity will appear here as they complete sessions.</p>';
            return;
        }

        const recentSessions = sessions.filter(s => s.studentProgress && Object.keys(s.studentProgress).length > 0);
        if (recentSessions.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No student activity recorded yet.</p>';
            return;
        }

        const latest = recentSessions[recentSessions.length - 1];
        const studentCount = Object.keys(latest.studentProgress).length;
        container.innerHTML = `
            <div class="student-row">
                <span class="student-name">Latest Activity: ${App.formatDate(latest.date)}</span>
                <span style="color:var(--text-muted);">${studentCount} students active</span>
                <span style="color:var(--coastal-sky);font-size:0.85rem;">${latest.subtopics ? latest.subtopics.length : 0} topics</span>
            </div>
        `;
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => instructorApp.init());