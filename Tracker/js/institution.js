// Institution Dashboard Logic
const institutionApp = {
    departments: ['Computer Science', 'Software Engineering'],
    courses: ['Database Systems', 'Algorithms'],
    levels: ['Year 1', 'Year 2', 'Year 3'],
    types: ['Undergraduate'],
    
    sampleStudents: [
        { name: 'Adebayo Oluwafemi', email: 'adebayo.o@university.edu' },
        { name: 'Chioma Eze', email: 'chioma.e@university.edu' },
        { name: 'Tunde Balogun', email: 'tunde.b@university.edu' }
    ],
    
    sampleInstructors: [
        { name: 'Dr. Adebayo O.', email: 'adebayo@university.edu' },
        { name: 'Prof. Chioma E.', email: 'chioma@university.edu' }
    ],
    
    init() {
        const user = App.getUser();
        if (!user) {
            window.location.href = '../login.html';
            return;
        }
        
        document.getElementById('userName').textContent = user.name || 'Admin';
        document.getElementById('userAvatar').textContent = (user.name || 'A')[0].toUpperCase();
        
        this.renderDepartments();
        this.renderCourses();
        this.renderLevels();
        this.renderTypes();
        this.renderDirectories();
        this.updateStats();
    },
    
    renderDepartments() {
        const container = document.getElementById('deptList');
        container.innerHTML = this.departments.map((d, i) =>
            `<span class="item-chip">${d} <span class="remove-chip" onclick="institutionApp.removeDept(${i})"><i class="fas fa-times-circle"></i></span></span>`
        ).join('');
        document.getElementById('totalDepartments').textContent = this.departments.length;
    },
    
    addDepartment() {
        const input = document.getElementById('deptInput');
        const val = input.value.trim();
        if (!val) { 
            App.showToast('⚠️ Enter a department name'); 
            return; 
        }
        this.departments.push(val);
        input.value = '';
        this.renderDepartments();
        App.showToast(`✅ Department "${val}" added`);
    },
    
    removeDept(i) {
        this.departments.splice(i, 1);
        this.renderDepartments();
    },
    
    renderCourses() {
        const container = document.getElementById('courseList');
        container.innerHTML = this.courses.map((c, i) =>
            `<span class="item-chip">${c} <span class="remove-chip" onclick="institutionApp.removeCourse(${i})"><i class="fas fa-times-circle"></i></span></span>`
        ).join('');
    },
    
    addCourse() {
        const input = document.getElementById('courseInput');
        const val = input.value.trim();
        if (!val) { 
            App.showToast('⚠️ Enter a course name'); 
            return; 
        }
        this.courses.push(val);
        input.value = '';
        this.renderCourses();
        App.showToast(`✅ Course "${val}" added`);
    },
    
    removeCourse(i) {
        this.courses.splice(i, 1);
        this.renderCourses();
    },
    
    renderLevels() {
        const container = document.getElementById('levelList');
        container.innerHTML = this.levels.map((l, i) =>
            `<span class="item-chip">${l} <span class="remove-chip" onclick="institutionApp.removeLevel(${i})"><i class="fas fa-times-circle"></i></span></span>`
        ).join('');
    },
    
    addLevel() {
        const input = document.getElementById('levelInput');
        const val = input.value.trim();
        if (!val) { 
            App.showToast('⚠️ Enter a level'); 
            return; 
        }
        this.levels.push(val);
        input.value = '';
        this.renderLevels();
        App.showToast(`✅ Level "${val}" added`);
    },
    
    removeLevel(i) {
        this.levels.splice(i, 1);
        this.renderLevels();
    },
    
    renderTypes() {
        const container = document.getElementById('typeList');
        container.innerHTML = this.types.map((t, i) =>
            `<span class="item-chip">${t} <span class="remove-chip" onclick="institutionApp.removeType(${i})"><i class="fas fa-times-circle"></i></span></span>`
        ).join('');
    },
    
    addType() {
        const input = document.getElementById('typeInput');
        const val = input.value.trim();
        if (!val) { 
            App.showToast('⚠️ Enter a type'); 
            return; 
        }
        this.types.push(val);
        input.value = '';
        this.renderTypes();
        App.showToast(`✅ Type "${val}" added`);
    },
    
    removeType(i) {
        this.types.splice(i, 1);
        this.renderTypes();
    },
    
    renderDirectories() {
        document.getElementById('totalStudents').textContent = this.sampleStudents.length;
        document.getElementById('totalInstructors').textContent = this.sampleInstructors.length;

        const studentContainer = document.getElementById('studentDirectory');
        studentContainer.innerHTML = this.sampleStudents.map(s =>
            `<div class="roster-item">
                <span class="clickable" onclick="App.showToast('👤 ${s.name}\n📧 ${s.email}')">${s.name}</span>
                <span style="font-size:0.75rem;color:var(--text-muted); font-weight:500;">${s.email}</span>
            </div>`
        ).join('');

        const instructorContainer = document.getElementById('instructorDirectory');
        instructorContainer.innerHTML = this.sampleInstructors.map(i =>
            `<div class="roster-item">
                <span class="clickable" onclick="App.showToast('👨‍🏫 ${i.name}\n📧 ${i.email}')">${i.name}</span>
                <span style="font-size:0.75rem;color:var(--text-muted); font-weight:500;">${i.email}</span>
            </div>`
        ).join('');
    },
    
    updateStats() {
        const sessions = sessionManager.getAllSessions();
        document.getElementById('totalSessions').textContent = sessions.length;

        // Active today
        const today = new Date().toISOString().split('T')[0];
        const todaySession = sessionManager.getSession(today);
        document.getElementById('activeToday').textContent = todaySession ? Object.keys(todaySession.studentProgress || {}).length : 0;
    }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => institutionApp.init());