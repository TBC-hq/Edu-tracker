// Institution Dashboard Logic
//
// CHANGE FROM THE ORIGINAL: every list here (departments, courses,
// levels, types) used to be a plain JavaScript array that reset the
// moment you refreshed the page. Now each one is loaded from, and
// saved to, the Django backend, so it is there next time you log in.
//
// All 4 lists share ONE backend model (InstitutionListItem) that is
// told apart by a "category" field ("DEPARTMENT", "COURSE", "LEVEL",
// "TYPE") - see tracker/models.py for why that design was chosen.

const institutionApp = {
    // These start empty and get FILLED from the API in init() below -
    // they are no longer hard-coded starting values.
    departments: [],
    courses: [],
    levels: [],
    types: [],
    students: [],
    instructors: [],

    async init() {
        const user = App.getUser();
        if (!user) {
            window.location.href = '../login.html';
            return;
        }

        document.getElementById('userName').textContent = user.name || 'Admin';
        document.getElementById('userAvatar').textContent = (user.name || 'A')[0].toUpperCase();

        try {
            await Promise.all([
                this.loadListItems('DEPARTMENT', 'departments'),
                this.loadListItems('COURSE', 'courses'),
                this.loadListItems('LEVEL', 'levels'),
                this.loadListItems('TYPE', 'types'),
                this.loadDirectories(),
                this.loadStats(),
            ]);
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
        }
    },

    // ---- generic helpers used by all 4 chip lists ------------------------

    async loadListItems(category, arrayName) {
        // GET /api/institution/list-items/?category=DEPARTMENT
        const items = await App.api(`/institution/list-items/?category=${category}`);
        this[arrayName] = items; // each item looks like {id, category, value}
        this.renderListItems(arrayName);
    },

    renderListItems(arrayName) {
        const containerIds = {
            departments: 'deptList',
            courses: 'courseList',
            levels: 'levelList',
            types: 'typeList',
        };
        const container = document.getElementById(containerIds[arrayName]);
        if (!container) return;

        container.innerHTML = this[arrayName].map(item => `
            <span class="item-chip">${item.value}
                <span class="remove-chip" onclick="institutionApp.removeItem('${arrayName}', ${item.id})">
                    <i class="fas fa-times-circle"></i>
                </span>
            </span>
        `).join('');

        if (arrayName === 'departments') {
            const totalEl = document.getElementById('totalDepartments');
            if (totalEl) totalEl.textContent = this.departments.length;
        }
    },

    async addListItem(category, arrayName, inputId) {
        const input = document.getElementById(inputId);
        const value = input.value.trim();
        if (!value) {
            App.showToast(`⚠️ Enter a ${category.toLowerCase()} name`);
            return;
        }
        try {
            // POST /api/institution/list-items/  body: {category, value}
            const newItem = await App.api('/institution/list-items/', {
                method: 'POST',
                body: { category, value },
            });
            this[arrayName].push(newItem);
            input.value = '';
            this.renderListItems(arrayName);
            App.showToast(`✅ "${value}" added`);
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
        }
    },

    async removeItem(arrayName, id) {
        try {
            // DELETE /api/institution/list-items/<id>/
            await App.api(`/institution/list-items/${id}/`, { method: 'DELETE' });
            this[arrayName] = this[arrayName].filter(item => item.id !== id);
            this.renderListItems(arrayName);
        } catch (err) {
            App.showToast('⚠️ ' + err.message);
        }
    },

    // ---- the 4 public functions the HTML buttons call ---------------------
    addDepartment() { this.addListItem('DEPARTMENT', 'departments', 'deptInput'); },
    addCourse() { this.addListItem('COURSE', 'courses', 'courseInput'); },
    addLevel() { this.addListItem('LEVEL', 'levels', 'levelInput'); },
    addType() { this.addListItem('TYPE', 'types', 'typeInput'); },

    // ---- student / instructor directories ----------------------------------

    async loadDirectories() {
        // GET /api/institution/directory/ -> { students: [...], instructors: [...] }
        const data = await App.api('/institution/directory/');
        this.students = data.students;
        this.instructors = data.instructors;
        this.renderDirectories();
    },

    renderDirectories() {
        const totalStudentsEl = document.getElementById('totalStudents');
        const totalInstructorsEl = document.getElementById('totalInstructors');
        if (totalStudentsEl) totalStudentsEl.textContent = this.students.length;
        if (totalInstructorsEl) totalInstructorsEl.textContent = this.instructors.length;

        const studentContainer = document.getElementById('studentDirectory');
        if (studentContainer) {
            studentContainer.innerHTML = this.students.map(s => `
                <div class="roster-item">
                    <span class="clickable" onclick="App.showToast('👤 ${s.name}\\n📧 ${s.email}')">${s.name}</span>
                    <span style="font-size:0.75rem;color:var(--text-muted); font-weight:500;">${s.email}</span>
                </div>
            `).join('') || '<p style="color:var(--text-muted);">No students yet.</p>';
        }

        const instructorContainer = document.getElementById('instructorDirectory');
        if (instructorContainer) {
            instructorContainer.innerHTML = this.instructors.map(i => `
                <div class="roster-item">
                    <span class="clickable" onclick="App.showToast('👨‍🏫 ${i.name}\\n📧 ${i.email}')">${i.name}</span>
                    <span style="font-size:0.75rem;color:var(--text-muted); font-weight:500;">${i.email}</span>
                </div>
            `).join('') || '<p style="color:var(--text-muted);">No instructors yet.</p>';
        }
    },

    // ---- top-of-page stat cards ---------------------------------------------

    async loadStats() {
        // GET /api/institution/stats/
        const stats = await App.api('/institution/stats/');
        const sessionsEl = document.getElementById('totalSessions');
        const activeEl = document.getElementById('activeToday');
        if (sessionsEl) sessionsEl.textContent = stats.total_sessions;
        if (activeEl) activeEl.textContent = stats.active_today;
    },
};

// Initialize
document.addEventListener('DOMContentLoaded', () => institutionApp.init());
