// Student Dashboard Logic
const studentApp = {
    currentSessionDate: null,
    
    init() {
        const user = App.getUser();
        if (!user) {
            window.location.href = '../login.html';
            return;
        }
        
        document.getElementById('userName').textContent = user.name || 'Student';
        document.getElementById('userAvatar').textContent = (user.name || 'S')[0].toUpperCase();
        
        this.renderSessions();
        this.updateStats();
        this.renderHistory();
        this.checkTodaySession();
        this.updateProgressSummary();
    },
    
    renderSessions() {
        const sessions = sessionManager.getAllSessions();
        const timeline = document.getElementById('sessionTimeline');
        timeline.innerHTML = '';

        if (sessions.length === 0) {
            timeline.innerHTML = '<p style="color:var(--text-muted);">No sessions available yet.</p>';
            return;
        }

        const sortedSessions = [...sessions].reverse();
        sortedSessions.forEach((session, idx) => {
            const day = document.createElement('div');
            day.className = 'session-day' + (idx === 0 ? ' active' : '');
            day.innerHTML = `
                <div class="date">${App.formatDate(session.date)}</div>
                <div class="meta">${session.subtopics ? session.subtopics.length : 0} topics</div>
            `;
            day.onclick = () => this.loadSession(session.date);
            timeline.appendChild(day);
        });

        if (sortedSessions.length > 0) {
            this.loadSession(sortedSessions[0].date);
        }
    },
    
    loadSession(date) {
        this.currentSessionDate = date;
        document.querySelectorAll('.session-day').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.session-day').forEach(el => {
            if (el.textContent.includes(App.formatDate(date))) el.classList.add('active');
        });

        const session = sessionManager.getSession(date);
        const container = document.getElementById('sessionContent');

        if (!session || !session.subtopics || session.subtopics.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No subtopics for this session.</p>';
            return;
        }

        const progress = sessionManager.getStudentProgress(App.getUser().email, date) || {};

        let html = `<p style="color:var(--text-muted);margin-bottom:1rem;">${App.formatDate(date)} · ${session.subtopics.length} topics</p>`;
        session.subtopics.forEach((topic, idx) => {
            const rating = progress[topic.id] || '';
            html += `
                <div class="subtopic-row">
                    <div class="subtopic-name">${idx+1}. ${topic.name}</div>
                    <div class="subtopic-resource">
                        ${topic.resource ? `<a href="${topic.resource}" target="_blank"><i class="fas fa-link"></i> Resource</a>` : 'No resource'}
                    </div>
                    <div>
                        <select class="performance-select" data-topic="${topic.id}" data-date="${date}">
                            <option value="">Rate yourself</option>
                            <option value="high" ${rating === 'high' ? 'selected' : ''}>🟢 High Assurance</option>
                            <option value="moderate" ${rating === 'moderate' ? 'selected' : ''}>🟡 Moderate</option>
                            <option value="weak" ${rating === 'weak' ? 'selected' : ''}>🔴 Needs Work</option>
                        </select>
                    </div>
                </div>
            `;
        });

        html += `<button class="btn-submit" onclick="studentApp.saveProgress('${date}')"><i class="fas fa-save"></i> Save Progress</button>`;
        container.innerHTML = html;
    },
    
    saveProgress(date) {
        const selects = document.querySelectorAll('.performance-select');
        const progress = {};
        selects.forEach(sel => {
            if (sel.value) {
                progress[sel.dataset.topic] = sel.value;
            }
        });

        if (Object.keys(progress).length === 0) {
            App.showToast('⚠️ Please rate at least one topic before saving');
            return;
        }

        sessionManager.updateStudentProgress(App.getUser().email, date, progress);
        App.showToast('✅ Progress saved successfully!');
        this.updateStats();
        this.renderHistory();
        this.updateProgressSummary();
    },
    
    updateStats() {
        const sessions = sessionManager.getAllSessions();
        document.getElementById('totalSessions').textContent = sessions.length;

        let totalScore = 0, count = 0, strengths = 0, weaknesses = 0;
        sessions.forEach(session => {
            const progress = sessionManager.getStudentProgress(App.getUser().email, session.date);
            if (progress) {
                Object.values(progress).forEach(rating => {
                    if (rating === 'high') { 
                        totalScore += 100; 
                        strengths++; 
                    } else if (rating === 'moderate') { 
                        totalScore += 60; 
                    } else if (rating === 'weak') { 
                        totalScore += 30; 
                        weaknesses++; 
                    }
                    count++;
                });
            }
        });

        document.getElementById('avgScore').textContent = count > 0 ? Math.round(totalScore / count) + '%' : '0%';
        document.getElementById('strengthCount').textContent = strengths;
        document.getElementById('weaknessCount').textContent = weaknesses;
    },
    
    renderHistory() {
        const sessions = sessionManager.getAllSessions();
        const container = document.getElementById('historyList');

        if (sessions.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">No history yet. Start by attending sessions!</p>';
            return;
        }

        const sortedSessions = [...sessions].reverse();
        let html = '';
        sortedSessions.forEach(session => {
            const progress = sessionManager.getStudentProgress(App.getUser().email, session.date);
            const mastered = progress ? Object.values(progress).filter(r => r === 'high').length : 0;
            const total = session.subtopics ? session.subtopics.length : 0;
            const topics = session.subtopics ? session.subtopics.map(t => t.name).join(', ') : 'No topics';
            
            html += `
                <div class="history-item">
                    <span class="date">${App.formatDate(session.date)}</span>
                    <span class="topics">${topics}</span>
                    <span class="score">${mastered}/${total} mastered</span>
                </div>
            `;
        });

        container.innerHTML = html;
    },
    
    checkTodaySession() {
        const today = new Date().toISOString().split('T')[0];
        const todaySession = sessionManager.getSession(today);
        const container = document.getElementById('todaySession');
        
        if (todaySession && todaySession.subtopics && todaySession.subtopics.length > 0) {
            container.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
                    <div>
                        <p><strong>${todaySession.subtopics.length}</strong> topics available for today.</p>
                        <p style="color:var(--text-muted);font-size:0.85rem;">${todaySession.subtopics.map(t => t.name).join(' • ')}</p>
                    </div>
                    <button class="btn-submit" onclick="document.getElementById('sessions-tab').click();setTimeout(() => studentApp.loadSession('${today}'), 100);">
                        <i class="fas fa-arrow-right"></i> View Session
                    </button>
                </div>
            `;
        } else {
            container.innerHTML = '<p style="color:var(--text-muted);">No session scheduled for today. Check back later or view past sessions.</p>';
        }
    },
    
    updateProgressSummary() {
        const container = document.getElementById('progressSummary');
        const sessions = sessionManager.getAllSessions();
        const completedSessions = sessions.filter(s => {
            const progress = sessionManager.getStudentProgress(App.getUser().email, s.date);
            return progress && Object.keys(progress).length > 0;
        });

        if (completedSessions.length === 0) {
            container.innerHTML = '<p style="color:var(--text-muted);">Complete a session to see your progress here.</p>';
            return;
        }

        const totalMastered = completedSessions.reduce((sum, s) => {
            const progress = sessionManager.getStudentProgress(App.getUser().email, s.date);
            return sum + Object.values(progress).filter(r => r === 'high').length;
        }, 0);

        container.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px,1fr)); gap:1rem;">
                <div style="background:var(--bg-input);padding:1rem;border-radius:0.75rem;text-align:center;">
                    <div style="font-size:2rem;font-weight:700;color:var(--coastal-sky);">${completedSessions.length}</div>
                    <div style="color:var(--text-muted);font-size:0.8rem;">Sessions Completed</div>
                </div>
                <div style="background:var(--bg-input);padding:1rem;border-radius:0.75rem;text-align:center;">
                    <div style="font-size:2rem;font-weight:700;color:#2ecc71;">${totalMastered}</div>
                    <div style="color:var(--text-muted);font-size:0.8rem;">Topics Mastered</div>
                </div>
            </div>
        `;
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => studentApp.init());