// Instructor Dashboard Logic
//
// CHANGE FROM THE ORIGINAL: sessions, subtopics, and the student roster
// used to live in localStorage's "sessionManager" object and a
// hard-coded sample array. They now come from the Django backend -
// see tracker/models.py (Session, Subtopic) and tracker/views.py
// (InstructorSessionViewSet, InstructorStudentRosterView, InstructorStatsView).

const instructorApp = {
    currentSubtopics: [],   // subtopics typed in but NOT yet published
    pastSessions: [],       // sessions already published, loaded from the API

    async init() {
        const user = App.getUser();
        if (!user) {
            window.location.href = '../login.html';
            return;
        }

        document.getElementById('userName').textContent = user.name || 'Instructor';
        document.getElementById('userAvatar').textContent = (user.name || 'I')[0].toUpperCase();

        const dateInput = document.getElementById('sessionDate');
        if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

        try {
            await Promise.all([
                this.loadPastSessions(),
                this.loadStudents(),
                this.loadStats(),
            ]);
            this.renderRecentActivity();
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
        }

        this.renderSubtopics();
    },

    // ---- building up a NEW session's subtopic list (kept in the browser
    //      only until "Publish Session" is clicked) --------------------------

    addSubtopic() {
        const name = document.getElementById('subtopicName').value.trim();
        const resource = document.getElementById('subtopicResource').value.trim();
        if (!name) {
            App.showToast('⚠️ Please enter a subtopic name');
            return;
        }

        this.currentSubtopics.push({ id: App.generateId(), name, resource_link: resource });
        document.getElementById('subtopicName').value = '';
        document.getElementById('subtopicResource').value = '';
        this.renderSubtopics();
        App.showToast(`✅ Subtopic "${name}" added`);
    },

    renderSubtopics() {
        const container = document.getElementById('currentSubtopics');
        if (!container) return;
        if (this.currentSubtopics.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No subtopics added yet.</p>';
            return;
        }
        container.innerHTML = this.currentSubtopics.map(t => `
            <span class="subtopic-chip">
                ${t.name} ${t.resource_link ? `<a href="${t.resource_link}" target="_blank" style="color:var(--coastal-sky);font-size:0.7rem;"><i class="fas fa-link"></i></a>` : ''}
                <span class="remove-chip" onclick="instructorApp.removeSubtopic('${t.id}')"><i class="fas fa-times-circle"></i></span>
            </span>
        `).join('');
    },

    removeSubtopic(id) {
        this.currentSubtopics = this.currentSubtopics.filter(t => t.id !== id);
        this.renderSubtopics();
    },

    createSession() {
        // This just resets the on-screen builder - nothing is saved to
        // the backend until publishSession() runs.
        const date = document.getElementById('sessionDate').value;
        if (!date) {
            App.showToast('⚠️ Please select a date');
            return;
        }
        this.currentSubtopics = [];
        this.renderSubtopics();
        App.showToast(`📅 New session created for ${App.formatDate(date)}`);
    },

    async publishSession() {
        if (this.currentSubtopics.length === 0) {
            App.showToast('⚠️ Add at least one subtopic before publishing');
            return;
        }
        const date = document.getElementById('sessionDate').value;

        try {
            // POST /api/instructor/sessions/
            // body: { date, subtopics: [{name, resource_link}, ...] }
            await App.api('/instructor/sessions/', {
                method: 'POST',
                body: {
                    date,
                    subtopics: this.currentSubtopics.map(t => ({
                        name: t.name,
                        resource_link: t.resource_link || '',
                    })),
                },
            });

            App.showToast(`✅ Session published for ${App.formatDate(date)} with ${this.currentSubtopics.length} topics`);
            this.currentSubtopics = [];
            this.renderSubtopics();
            await this.loadPastSessions();
            await this.loadStats();
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
        }
    },

    // ---- past (already published) sessions ---------------------------------

    async loadPastSessions() {
        // GET /api/instructor/sessions/  -> plain array of past sessions
        this.pastSessions = await App.api('/instructor/sessions/');
        this.renderPastSessions();
    },

    renderPastSessions() {
        const container = document.getElementById('pastSessions');
        if (!container) return;

        if (this.pastSessions.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No past sessions.</p>';
            return;
        }

        container.innerHTML = this.pastSessions.map(s => `
            <div class="student-row" onclick="instructorApp.viewSession(${s.id})">
                <span class="student-name">${App.formatDate(s.date)}</span>
                <span style="color:var(--text-muted);">${s.subtopic_count} topics</span>
            </div>
        `).join('');
    },

    viewSession(sessionId) {
        const session = this.pastSessions.find(s => s.id === sessionId);
        if (!session) return;
        App.showToast(`📊 ${App.formatDate(session.date)}: ${session.subtopics.map(t => t.name).join(', ')}`);
    },

    // ---- student roster -----------------------------------------------------

    async loadStudents() {
        // GET /api/instructor/students/
        const students = await App.api('/instructor/students/');
        const container = document.getElementById('studentRoster');
        if (!container) return;

        if (students.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No students enrolled yet.</p>';
            return;
        }

        container.innerHTML = students.map(s => `
            <div class="student-row" onclick="App.showToast('👤 ${s.name}\\n📧 ${s.email}')">
                <div>
                    <div class="student-name">${s.name}</div>
                    <div class="student-email">${s.email}</div>
                </div>
                <span style="color:var(--text-muted);">View progress →</span>
            </div>
        `).join('');

        const totalEl = document.getElementById('totalStudents');
        if (totalEl) totalEl.textContent = students.length;
    },

    // ---- "Recent Student Activity" card on instructor-dashboard.html --------

    renderRecentActivity() {
        const container = document.getElementById('recentActivity');
        if (!container) return;

        if (this.pastSessions.length === 0) {
            container.innerHTML = '<p class="text-muted" style="color:var(--text-muted);">Student activity will appear here as they complete sessions.</p>';
            return;
        }

        const latest = this.pastSessions[0]; // newest first, see Session.Meta.ordering
        container.innerHTML = `
            <div class="student-row">
                <span class="student-name">Latest session: ${App.formatDate(latest.date)}</span>
                <span style="color:var(--text-muted);">${latest.subtopic_count} topics</span>
            </div>
        `;
    },

    // ---- top-of-page stat cards ----------------------------------------------

    async loadStats() {
        // GET /api/instructor/stats/ -> { total_students, total_sessions, avg_engagement }
        const stats = await App.api('/instructor/stats/');
        const sessionsEl = document.getElementById('totalSessions');
        const engagementEl = document.getElementById('avgEngagement');
        if (sessionsEl) sessionsEl.textContent = stats.total_sessions;
        if (engagementEl) engagementEl.textContent = stats.avg_engagement + '%';
    },
};

// Initialize
document.addEventListener('DOMContentLoaded', () => instructorApp.init());
