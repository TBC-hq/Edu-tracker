// Student Dashboard Logic
//
// CHANGE FROM THE ORIGINAL: sessions and self-ratings used to live in
// localStorage's "sessionManager" object. They now come from the
// Django backend - see tracker/models.py (Session, Subtopic, Progress)
// and tracker/views.py (StudentSessionListView, ProgressViewSet,
// StudentStatsView, StudentHistoryView).

const RATING_VALUE_TO_BACKEND = { high: 'HIGH', moderate: 'MODERATE', weak: 'WEAK' };
const RATING_BACKEND_TO_VALUE = { HIGH: 'high', MODERATE: 'moderate', WEAK: 'weak' };

const studentApp = {
    sessions: [],          // every published session for this student's class
    progressBySubtopic: {},// { subtopicId: 'high' | 'moderate' | 'weak' }
    currentSessionDate: null,

    async init() {
        const user = App.getUser();
        if (!user) {
            window.location.href = '../login.html';
            return;
        }

        document.getElementById('userName').textContent = user.name || 'Student';
        document.getElementById('userAvatar').textContent = (user.name || 'S')[0].toUpperCase();

        try {
            await this.loadSessionsAndProgress();
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
            return;
        }

        this.renderSessions();
        this.updateStats();
        this.renderHistory();
        this.checkTodaySession();
        this.updateProgressSummary();
    },

    async loadSessionsAndProgress() {
        // Both calls can run at the same time - neither depends on the other.
        const [sessions, progressList] = await Promise.all([
            App.api('/student/sessions/'),          // GET -> [{id, date, subtopics:[...]}]
            App.api('/student/progress/'),            // GET -> [{subtopic, rating}, ...]
        ]);
        this.sessions = sessions;
        this.progressBySubtopic = {};
        progressList.forEach(p => {
            this.progressBySubtopic[p.subtopic] = RATING_BACKEND_TO_VALUE[p.rating];
        });
    },

    renderSessions() {
        const timeline = document.getElementById('sessionTimeline');
        timeline.innerHTML = '';

        if (this.sessions.length === 0) {
            timeline.innerHTML = '<p style="color:var(--text-muted);">No sessions available yet.</p>';
            return;
        }

        // Sessions come back newest-first already (see Session.Meta.ordering
        // in tracker/models.py), so no extra sorting is needed here.
        this.sessions.forEach((session, idx) => {
            const day = document.createElement('div');
            day.className = 'session-day' + (idx === 0 ? ' active' : '');
            day.innerHTML = `
                <div class="date">${App.formatDate(session.date)}</div>
                <div class="meta">${session.subtopic_count} topics</div>
            `;
            day.onclick = () => this.loadSession(session.date);
            timeline.appendChild(day);
        });

        this.loadSession(this.sessions[0].date);
    },

    loadSession(date) {
        this.currentSessionDate = date;
        document.querySelectorAll('.session-day').forEach(el => {
            el.classList.toggle('active', el.textContent.includes(App.formatDate(date)));
        });

        const session = this.sessions.find(s => s.date === date);
        const container = document.getElementById('sessionContent');

        if (!session || session.subtopics.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No subtopics for this session.</p>';
            return;
        }

        let html = `<p style="color:var(--text-muted);margin-bottom:1rem;">${App.formatDate(date)} · ${session.subtopics.length} topics</p>`;
        session.subtopics.forEach((topic, idx) => {
            const rating = this.progressBySubtopic[topic.id] || '';
            html += `
                <div class="subtopic-row">
                    <div class="subtopic-name">${idx + 1}. ${topic.name}</div>
                    <div class="subtopic-resource">
                        ${topic.resource_link ? `<a href="${topic.resource_link}" target="_blank"><i class="fas fa-link"></i> Resource</a>` : 'No resource'}
                    </div>
                    <div>
                        <select class="performance-select" data-subtopic="${topic.id}">
                            <option value="">Rate yourself</option>
                            <option value="high" ${rating === 'high' ? 'selected' : ''}>🟢 High Assurance</option>
                            <option value="moderate" ${rating === 'moderate' ? 'selected' : ''}>🟡 Moderate</option>
                            <option value="weak" ${rating === 'weak' ? 'selected' : ''}>🔴 Needs Work</option>
                        </select>
                    </div>
                </div>
            `;
        });

        html += `<button class="btn-submit" onclick="studentApp.saveProgress()"><i class="fas fa-save"></i> Save Progress</button>`;
        container.innerHTML = html;
    },

    async saveProgress() {
        const selects = document.querySelectorAll('.performance-select');
        const toSave = [];
        selects.forEach(sel => {
            if (sel.value) {
                toSave.push({ subtopic: Number(sel.dataset.subtopic), rating: RATING_VALUE_TO_BACKEND[sel.value] });
            }
        });

        if (toSave.length === 0) {
            App.showToast('⚠️ Please rate at least one topic before saving');
            return;
        }

        try {
            // One POST per rated subtopic. The backend "upserts" each one
            // (updates it if you already rated this subtopic before,
            // otherwise creates a fresh row) - see ProgressViewSet.perform_create.
            await Promise.all(
                toSave.map(entry => App.api('/student/progress/', { method: 'POST', body: entry }))
            );

            toSave.forEach(entry => {
                this.progressBySubtopic[entry.subtopic] = RATING_BACKEND_TO_VALUE[entry.rating];
            });

            App.showToast('✅ Progress saved successfully!');
            this.updateStats();
            this.renderHistory();
            this.updateProgressSummary();
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
        }
    },

    async updateStats() {
        // GET /api/student/stats/ -> { total_sessions, average_score, strength_count, weakness_count }
        const stats = await App.api('/student/stats/');
        document.getElementById('totalSessions').textContent = stats.total_sessions;
        document.getElementById('avgScore').textContent = stats.average_score + '%';
        document.getElementById('strengthCount').textContent = stats.strength_count;
        document.getElementById('weaknessCount').textContent = stats.weakness_count;
    },

    async renderHistory() {
        // GET /api/student/history/ -> [{date, topics, mastered, total}, ...]
        const history = await App.api('/student/history/');
        const container = document.getElementById('historyList');

        if (history.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No history yet. Start by attending sessions!</p>';
            return;
        }

        container.innerHTML = history.map(item => `
            <div class="history-item">
                <span class="date">${App.formatDate(item.date)}</span>
                <span class="topics">${item.topics.join(', ') || 'No topics'}</span>
                <span class="score">${item.mastered}/${item.total} mastered</span>
            </div>
        `).join('');
    },

    checkTodaySession() {
        const today = new Date().toISOString().split('T')[0];
        const todaySession = this.sessions.find(s => s.date === today);
        const container = document.getElementById('todaySession');

        if (todaySession && todaySession.subtopics.length > 0) {
            container.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
                    <div>
                        <p><strong>${todaySession.subtopics.length}</strong> topics available for today.</p>
                        <p style="color:var(--text-muted);font-size:0.85rem;">${todaySession.subtopics.map(t => t.name).join(' • ')}</p>
                    </div>
                    <button class="btn-submit" onclick="showSection('sessions'); studentApp.loadSession('${today}');">
                        <i class="fas fa-arrow-right"></i> View Session
                    </button>
                </div>
            `;
        } else {
            container.innerHTML = '<p style="color:var(--text-muted);">No session scheduled for today. Check back later or view past sessions.</p>';
        }
    },

    async updateProgressSummary() {
        const container = document.getElementById('progressSummary');
        const history = await App.api('/student/history/');
        const completed = history.filter(item => item.mastered > 0 || item.total > 0);

        if (completed.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">Complete a session to see your progress here.</p>';
            return;
        }

        const totalMastered = completed.reduce((sum, item) => sum + item.mastered, 0);

        container.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px,1fr)); gap:1rem;">
                <div style="background:var(--bg-input);padding:1rem;border-radius:0.75rem;text-align:center;">
                    <div style="font-size:2rem;font-weight:700;color:var(--coastal-sky);">${completed.length}</div>
                    <div style="color:var(--text-muted);font-size:0.8rem;">Sessions Completed</div>
                </div>
                <div style="background:var(--bg-input);padding:1rem;border-radius:0.75rem;text-align:center;">
                    <div style="font-size:2rem;font-weight:700;color:#2ecc71;">${totalMastered}</div>
                    <div style="color:var(--text-muted);font-size:0.8rem;">Topics Mastered</div>
                </div>
            </div>
        `;
    },
};

// Initialize
document.addEventListener('DOMContentLoaded', () => studentApp.init());
