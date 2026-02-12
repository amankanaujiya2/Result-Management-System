/* ============================================
   STUDENT RESULT MANAGEMENT SYSTEM — LOGIC
   ============================================ */

// ─────────────────────────────────────────
// STATE
// ─────────────────────────────────────────
let students = [];   // [{ name, id, section }]
let courses  = [];   // [{ name, full }]
let sections = [];   // ["Section A", ...]
let marks    = {};   // { studentId: { courseIndex: mark } }


// ─────────────────────────────────────────
// LOCAL STORAGE
// ─────────────────────────────────────────
const STORAGE_KEYS = {
  students: 'srms_students',
  courses: 'srms_courses',
  sections: 'srms_sections',
  marks: 'srms_marks'
};

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
    localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(courses));
    localStorage.setItem(STORAGE_KEYS.sections, JSON.stringify(sections));
    localStorage.setItem(STORAGE_KEYS.marks, JSON.stringify(marks));
  } catch (e) {
    console.error('Failed to save data:', e);
  }
}

function loadFromStorage() {
  try {
    const savedStudents = localStorage.getItem(STORAGE_KEYS.students);
    const savedCourses = localStorage.getItem(STORAGE_KEYS.courses);
    const savedSections = localStorage.getItem(STORAGE_KEYS.sections);
    const savedMarks = localStorage.getItem(STORAGE_KEYS.marks);
    
    if (savedStudents) students = JSON.parse(savedStudents);
    if (savedCourses) courses = JSON.parse(savedCourses);
    if (savedSections) sections = JSON.parse(savedSections);
    if (savedMarks) marks = JSON.parse(savedMarks);
    
    return !!(savedStudents || savedCourses || savedSections || savedMarks);
  } catch (e) {
    console.error('Failed to load data:', e);
    return false;
  }
}

function clearStorage() {
  localStorage.removeItem(STORAGE_KEYS.students);
  localStorage.removeItem(STORAGE_KEYS.courses);
  localStorage.removeItem(STORAGE_KEYS.sections);
  localStorage.removeItem(STORAGE_KEYS.marks);
}


// ─────────────────────────────────────────
// TOAST NOTIFICATION
// ─────────────────────────────────────────
function toast(msg, type = 'success') {
  const toastEl = document.getElementById('toast');
  toastEl.className = 'toast ' + type;
  document.getElementById('toast-msg').textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2200);
}


// ─────────────────────────────────────────
// PAGE SWITCHING
// ─────────────────────────────────────────
function switchPage(name) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  // Deactivate all tabs
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  // Show selected page
  document.getElementById('page-' + name).classList.add('active');
  // Activate selected tab
  document.querySelector('.nav-tab[data-page="' + name + '"]').classList.add('active');

  // On-switch hooks
  if (name === 'marks')   refreshStudentSelect();
  if (name === 'results') renderResults();
}

// Bind tab clicks
document.querySelectorAll('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => switchPage(tab.dataset.page));
});


// ═══════════════════════════════════════════
// SECTION CRUD
// ═══════════════════════════════════════════

function addSection() {
  const input = document.getElementById('inp-secname');
  const value = input.value.trim();

  if (!value) { toast('Enter section name', 'error'); return; }
  if (sections.some(s => s.toLowerCase() === value.toLowerCase())) {
    toast('Section already exists', 'error'); return;
  }

  sections.push(value);
  input.value = '';
  renderSectionTags();
  refreshSectionSelect();
  saveToStorage();
  toast('Section "' + value + '" added');
}

function removeSection(index) {
  sections.splice(index, 1);
  renderSectionTags();
  refreshSectionSelect();
  saveToStorage();
  toast('Section removed');
}

function renderSectionTags() {
  document.getElementById('section-tags').innerHTML = sections.map((s, i) =>
    `<span class="tag">
       ${s}
       <button class="tag-del" data-type="section" data-index="${i}">×</button>
     </span>`
  ).join('');
}

function refreshSectionSelect() {
  const select = document.getElementById('sel-section');
  select.innerHTML =
    '<option value="">— Select Section —</option>' +
    sections.map(s => `<option value="${s}">${s}</option>`).join('');
}

// Bind button
document.getElementById('btn-add-section').addEventListener('click', addSection);


// ═══════════════════════════════════════════
// COURSE CRUD
// ═══════════════════════════════════════════

function addCourse() {
  const nameInput = document.getElementById('inp-cname');
  const fullInput = document.getElementById('inp-cfull');
  const name = nameInput.value.trim();
  const full = parseInt(fullInput.value);

  if (!name)            { toast('Enter course name', 'error'); return; }
  if (!full || full < 1) { toast('Enter valid full marks', 'error'); return; }
  if (courses.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    toast('Course already exists', 'error'); return;
  }

  courses.push({ name, full });
  nameInput.value = '';
  fullInput.value = '';
  renderCourseTags();
  saveToStorage();
  toast('Course "' + name + '" added');
}

function removeCourse(index) {
  courses.splice(index, 1);

  // Re-index marks for every student after removing a course column
  Object.keys(marks).forEach(sid => {
    const old = marks[sid];
    const updated = {};
    Object.keys(old).forEach(k => {
      const ki = parseInt(k);
      if (ki < index)      updated[ki]      = old[k];
      else if (ki > index) updated[ki - 1] = old[k];
      // ki === index → deleted
    });
    marks[sid] = updated;
  });

  renderCourseTags();
  saveToStorage();
  toast('Course removed');
}

function renderCourseTags() {
  document.getElementById('course-tags').innerHTML = courses.map((c, i) =>
    `<span class="tag">
       ${c.name}
       <span class="tag-full">(/${c.full})</span>
       <button class="tag-del" data-type="course" data-index="${i}">×</button>
     </span>`
  ).join('');
}

// Bind button
document.getElementById('btn-add-course').addEventListener('click', addCourse);


// ═══════════════════════════════════════════
// STUDENT CRUD
// ═══════════════════════════════════════════

function addStudent() {
  const nameInput    = document.getElementById('inp-sname');
  const idInput      = document.getElementById('inp-sid');
  const sectionInput = document.getElementById('sel-section');

  const name    = nameInput.value.trim();
  const id      = idInput.value.trim();
  const section = sectionInput.value;

  if (!name) { toast('Enter student name', 'error'); return; }
  if (!id)   { toast('Enter student ID', 'error'); return; }
  if (students.some(s => s.id === id)) {
    toast('Student ID already exists', 'error'); return;
  }

  students.push({ name, id, section: section || 'General' });
  nameInput.value    = '';
  idInput.value      = '';
  sectionInput.value = '';
  renderStudentTags();
  saveToStorage();
  toast('Student "' + name + '" added');
}

function removeStudent(index) {
  const sid = students[index].id;
  students.splice(index, 1);
  delete marks[sid];
  renderStudentTags();
  saveToStorage();
  toast('Student removed');
}

function renderStudentTags() {
  document.getElementById('student-tags').innerHTML = students.map((s, i) =>
    `<span class="tag">
       ${s.name}
       <span class="tag-id">${s.id}</span>
       <button class="tag-del" data-type="student" data-index="${i}">×</button>
     </span>`
  ).join('');
}

// Bind button
document.getElementById('btn-add-student').addEventListener('click', addStudent);


// ─── Delegated delete handler for ALL tags ───
document.addEventListener('click', function (e) {
  const btn = e.target.closest('.tag-del');
  if (!btn) return;

  const type  = btn.dataset.type;
  const index = parseInt(btn.dataset.index);

  if (type === 'section') removeSection(index);
  if (type === 'course')  removeCourse(index);
  if (type === 'student') removeStudent(index);
});


// ═══════════════════════════════════════════
// MARKS PAGE
// ═══════════════════════════════════════════

/** Populate the student dropdown on the Marks page */
function refreshStudentSelect() {
  const select = document.getElementById('sel-student-marks');
  select.innerHTML =
    '<option value="">— Select Student —</option>' +
    students.map(st =>
      `<option value="${st.id}">${st.name} (${st.id})</option>`
    ).join('');
}

/** Show the marks input grid for the chosen student */
function showMarksTable() {
  const sid       = document.getElementById('sel-student-marks').value;
  const container = document.getElementById('marks-table');
  const actions   = document.getElementById('marks-actions');

  // Guard: nothing to show
  if (!sid || courses.length === 0) {
    container.innerHTML =
      '<div class="empty">' +
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5">' +
          '<rect x="6" y="6" width="36" height="36" rx="4"/>' +
          '<path d="M6 16h36M16 6v40"/>' +
        '</svg>' +
        '<p>' + (sid ? 'No courses added yet.' : 'Select a student') + '</p>' +
      '</div>';
    actions.style.display = 'none';
    return;
  }

  const studentMarks = marks[sid] || {};
  const n            = courses.length;

  // ── Build grid HTML ──
  let html = `<div class="marks-grid" style="--cols:${n}">`;

  // Header row
  html += '<div class="mh" style="text-align:left;">Subject</div>';
  courses.forEach(c => {
    html += `<div class="mh">${c.name}<br><span class="mh-sub">(/${c.full})</span></div>`;
  });
  html += '<div class="mh">Total</div>';
  html += '<div class="mh">%</div>';

  // Data row — label
  html += '<div class="mr marks-label">Marks</div>';

  // Data row — inputs
  courses.forEach((c, i) => {
    const val = studentMarks[i] || '';
    html += `<input type="number" 
                    class="mark-inp mr" 
                    id="mark-${sid}-${i}" 
                    data-sid="${sid}" 
                    data-course="${i}" 
                    value="${val}" 
                    min="0" 
                    max="${c.full}" 
                    placeholder="0"/>`;
  });

  // Live totals cells
  const totals = calcTotals(studentMarks);
  html += `<div class="mr total-cell" id="live-total-${sid}">${totals.total}</div>`;
  html += `<div class="mr pct-cell" id="live-pct-${sid}">${totals.pct.toFixed(1)}%</div>`;

  html += '</div>';  // close marks-grid
  container.innerHTML = html;
  actions.style.display = 'block';
}

// Listen to student dropdown changes
document.getElementById('sel-student-marks').addEventListener('change', showMarksTable);

/** Delegated input handler for mark inputs — live recalc */
document.getElementById('marks-table').addEventListener('input', function (e) {
  const input = e.target;
  if (!input.classList.contains('mark-inp')) return;

  const sid = input.dataset.sid;
  const courseIndex = parseInt(input.dataset.course);
  const maxVal     = courses[courseIndex].full;

  // Clamp value
  let val = parseFloat(input.value) || 0;
  if (val > maxVal) { val = maxVal; input.value = maxVal; }

  // Gather current inputs
  const m = {};
  courses.forEach((c, i) => {
    const el = document.getElementById(`mark-${sid}-${i}`);
    if (el) m[i] = parseFloat(el.value) || 0;
  });

  // Update live displays
  const totals = calcTotals(m);
  const totalEl = document.getElementById(`live-total-${sid}`);
  const pctEl   = document.getElementById(`live-pct-${sid}`);
  if (totalEl) totalEl.textContent = totals.total;
  if (pctEl)   pctEl.textContent   = totals.pct.toFixed(1) + '%';
});

/** Save current marks for the selected student */
function saveMarks() {
  const sid = document.getElementById('sel-student-marks').value;
  if (!sid) return;

  const m = {};
  courses.forEach((c, i) => {
    const el = document.getElementById(`mark-${sid}-${i}`);
    if (el) {
      let val = parseFloat(el.value) || 0;
      if (val > c.full) val = c.full;
      m[i] = val;
    }
  });

  marks[sid] = m;
  saveToStorage();
  toast('Marks saved for ' + students.find(s => s.id === sid).name);
}

// Bind save button
document.getElementById('btn-save-marks').addEventListener('click', saveMarks);


// ═══════════════════════════════════════════
// RESULTS PAGE
// ═══════════════════════════════════════════

/** Calculate totals from a marks object */
function calcTotals(m) {
  let total     = 0;
  let fullTotal = 0;

  courses.forEach((c, i) => {
    total     += parseFloat(m[i]) || 0;
    fullTotal += c.full;
  });

  return {
    total,
    fullTotal,
    pct: fullTotal ? (total / fullTotal) * 100 : 0
  };
}

/** Map percentage → letter grade */
function getGrade(pct) {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

/** Map letter grade → CSS class */
function getGradeClass(grade) {
  if (grade.startsWith('A')) return 'grade-A';
  if (grade === 'B')         return 'grade-B';
  if (grade === 'C')         return 'grade-C';
  if (grade === 'D')         return 'grade-D';
  return 'grade-F';
}

/** Pick bar colour based on score percentage */
function barColor(pct) {
  if (pct >= 70) return 'var(--green)';
  if (pct >= 40) return 'var(--gold)';
  return 'var(--red)';
}

/** Build one result card HTML string */
function buildResultCard(student, rank) {
  const m      = marks[student.id] || {};
  const totals = calcTotals(m);
  const grade  = getGrade(totals.pct);
  const gc     = getGradeClass(grade);

  // Subject rows
  let subjRows = '';
  courses.forEach((c, i) => {
    const val    = m[i] || 0;
    const barPct = (val / c.full) * 100;
    subjRows +=
      `<div class="rc-subj-row">
         <span class="subj-name">${c.name}</span>
         <div class="subj-marks">
           <div class="subj-bar-wrap">
             <div class="subj-bar" style="width:${barPct}%; background:${barColor(barPct)};"></div>
           </div>
           <span class="subj-val">${val}/${c.full}</span>
         </div>
       </div>`;
  });

  return `
  <div class="result-card">
    <!-- Rank -->
    <div class="rc-rank">#${rank} Rank</div>

    <!-- Top row -->
    <div class="result-card-top">
      <!-- Info -->
      <div class="rc-info">
        <h3>${student.name}</h3>
        <p>${student.id}</p>
        <div class="rc-meta">
          <span>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="2" y="2" width="12" height="12" rx="2"/>
              <path d="M5 6h6M5 9h4"/>
            </svg>
            ${student.section}
          </span>
          <span>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="8" cy="8" r="6"/>
              <path d="M8 5v3l2 2"/>
            </svg>
            ${courses.length} Subjects
          </span>
        </div>
      </div>

      <!-- Percentage Badge -->
      <div class="rc-badge">
        <div class="pct-big">${totals.pct.toFixed(1)}%</div>
        <div class="pct-label">Percentage</div>
        <div><span class="grade-badge ${gc}">${grade}</span></div>
      </div>
    </div>

    <!-- Subject Breakdown -->
    ${subjRows
      ? `<div class="rc-subjects">
           <div class="rc-subjects-title">Subject Breakdown</div>
           ${subjRows}
         </div>`
      : ''
    }

    <!-- Totals Row -->
    <div class="rc-totals">
      <div class="rc-total-box">
        <div class="rtb-val">${totals.total}</div>
        <div class="rtb-label">Total Marks</div>
      </div>
      <div class="rc-total-box">
        <div class="rtb-val">${totals.fullTotal}</div>
        <div class="rtb-label">Full Marks</div>
      </div>
      <div class="rc-total-box">
        <div class="rtb-val gold">${grade}</div>
        <div class="rtb-label">Grade</div>
      </div>
    </div>
  </div>`;
}

/** Render all result cards, optionally filtered */
function renderResults(filter = '') {
  const container = document.getElementById('results-container');
  const f         = filter.toLowerCase();

  // Only show students who have marks saved
  const filtered = students.filter(s => {
    if (!marks[s.id] || Object.keys(marks[s.id]).length === 0) return false;
    if (!f) return true;
    return (
      s.name.toLowerCase().includes(f) ||
      s.id.toLowerCase().includes(f)    ||
      s.section.toLowerCase().includes(f)
    );
  });

  // Empty state
  if (filtered.length === 0) {
    container.innerHTML =
      '<div class="empty">' +
        '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5">' +
          '<circle cx="24" cy="24" r="16"/><path d="M24 14v10l7 4"/>' +
        '</svg>' +
        '<p>' + (f ? 'No matching results found.' : 'No results yet. Add students and marks first.') + '</p>' +
      '</div>';
    return;
  }

  // Sort descending by percentage
  const sorted = filtered
    .map(s => ({ ...s, pct: calcTotals(marks[s.id] || {}).pct }))
    .sort((a, b) => b.pct - a.pct);

  // Build all cards
  container.innerHTML = sorted
    .map((s, i) => buildResultCard(s, i + 1))
    .join('');
}

/** Live search handler */
document.getElementById('search-inp').addEventListener('input', function () {
  renderResults(this.value);
});


// ═══════════════════════════════════════════
// CLEAR ALL DATA FUNCTIONALITY
// ═══════════════════════════════════════════
// Note: This requires the "Clear All Data" button in HTML
// If you haven't added it yet, this will just not run
const clearBtn = document.getElementById('btn-clear-all');
if (clearBtn) {
  clearBtn.addEventListener('click', function() {
    if (confirm('⚠️ Are you sure? This will delete ALL students, courses, sections, and marks!\n\nThis action cannot be undone.')) {
      clearStorage();
      students = [];
      courses = [];
      sections = [];
      marks = {};
      
      renderStudentTags();
      renderCourseTags();
      renderSectionTags();
      refreshSectionSelect();
      
      toast('All data cleared successfully', 'error');
      
      // Reload page to reinitialize with sample data
      setTimeout(() => location.reload(), 1500);
    }
  });
}


// ═══════════════════════════════════════════
// INITIALISE WITH SAMPLE DATA OR LOAD FROM STORAGE
// ═══════════════════════════════════════════
(function init() {
  // Try to load from storage first
  const hasData = loadFromStorage();
  
  // Only seed with sample data if storage is empty
  if (!hasData || (students.length === 0 && courses.length === 0 && sections.length === 0)) {
    console.log('No saved data found. Loading sample data...');
    
    // Seed sections
    sections = ['Section A', 'Section B', 'Section C'];

    // Seed courses
    courses = [
      { name: 'Mathematics', full: 100 },
      { name: 'Physics',     full: 100 },
      { name: 'Chemistry',   full: 100 },
      { name: 'English',     full: 80  }
    ];

    // Seed students
    students = [
      { name: 'Arjun Mehta',  id: 'STU-1001', section: 'Section A' },
      { name: 'Priya Sharma', id: 'STU-1002', section: 'Section B' },
      { name: 'Ravi Kumar',   id: 'STU-1003', section: 'Section A' },
      { name: 'Sneha Patel',  id: 'STU-1004', section: 'Section C' }
    ];

    // Seed marks  { courseIndex : score }
    marks = {
      'STU-1001': { 0: 92, 1: 88, 2: 95, 3: 74 },
      'STU-1002': { 0: 78, 1: 82, 2: 70, 3: 68 },
      'STU-1003': { 0: 65, 1: 58, 2: 72, 3: 55 },
      'STU-1004': { 0: 88, 1: 91, 2: 85, 3: 76 }
    };
    
    // Save the sample data
    saveToStorage();
  } else {
    console.log('Loaded existing data from storage.');
  }

  // Render initial UI
  renderStudentTags();
  renderCourseTags();
  renderSectionTags();
  refreshSectionSelect();
})();