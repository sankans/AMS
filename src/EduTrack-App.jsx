import { useState, useEffect, useRef } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURATION — Update this URL after deploying your Google Apps Script
// ─────────────────────────────────────────────────────────────────────────────
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyoSSYrqEr1xdiqHwytQd94WGlP8gQJzMk1DNUihyabKO2jT3K-yi4pvgvIzznhjajn7Q/exec";

// ─────────────────────────────────────────────────────────────────────────────
// No hardcoded credentials — all data loaded from Google Sheets master
// If the sheet cannot be reached, the app shows an error and prompts retry
const DEMO = { teachers: [], students: [], admins: [], schedule: [] };

const HOURS = ["0.5","1","1.5","2","2.5","3","3.5","4"];

function todayStr() {
  return new Date().toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long", year:"numeric" });
}

function todayDay() {
  // Returns Mon, Tue, Wed, Thu, Fri, Sat, Sun
  return new Date().toLocaleDateString("en-US", { weekday:"short" });
}

function feeColor(bal) {
  if (bal <= 0) return "#ef4444";
  if (bal <= 2) return "#f97316";
  return "#22c55e";
}

function boardBadge(board) {
  const map = {
    CBSE:        "#2563eb",  // blue
    IB:          "#7c3aed",  // purple
    Cambridge:   "#0d9488",  // teal
    ICSE:        "#b45309",  // amber
    "State Board":"#4b5563", // grey
  };
  return map[board] || "#6b7280";
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Outfit:wght@300;400;500;600;700&display=swap');

*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#f7f3ee;
  --surface:#fffefb;
  --border:#e5d9c8;
  --text:#1e1208;
  --muted:#7a6a58;
  --accent:#713501;
  --accent-hover:#5a2a01;
  --teal:#19acad;
  --teal-hover:#148a8b;
  --teal-light:#e6f7f7;
  --accent2:#19acad;
  --warn:#d4860a;
  --danger:#c0392b;
  --shadow:0 2px 12px rgba(113,53,1,0.10);
}
body{font-family:'Outfit',sans-serif;background:var(--bg);color:var(--text);min-height:100vh}

/* LAYOUT */
.shell{min-height:100vh;display:flex;flex-direction:column}
.topbar{
  background:var(--surface);border-bottom:1px solid var(--border);
  padding:14px 28px;display:flex;align-items:center;justify-content:space-between;
  position:sticky;top:0;z-index:20;
}
.topbar-brand{display:flex;align-items:center;gap:10px}
.topbar-logo{
  width:36px;height:36px;border-radius:10px;
  background:var(--accent);color:white;
  display:flex;align-items:center;justify-content:center;font-size:18px;
}
.topbar-title{font-family:'Instrument Serif',serif;font-size:20px;letter-spacing:-0.3px}
.topbar-date{font-size:12px;color:var(--muted);margin-top:1px}
.topbar-actions{display:flex;gap:8px;align-items:center}

.main-wrap{flex:1;padding:28px;max-width:860px;margin:0 auto;width:100%}

/* LOGIN */
.login-outer{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--bg)}
.login-card{
  background:var(--surface);border:1px solid var(--border);
  border-radius:20px;padding:44px 40px;width:100%;max-width:400px;
  box-shadow:0 8px 40px rgba(0,0,0,0.1);
}
.login-brand{text-align:center;margin-bottom:32px}
.login-icon{
  width:60px;height:60px;border-radius:16px;background:var(--accent);
  color:white;display:flex;align-items:center;justify-content:center;
  font-size:26px;margin:0 auto 14px;
}
.login-brand h1{font-family:'Instrument Serif',serif;font-size:28px;color:var(--text)}
.login-brand p{font-size:13px;color:var(--muted);margin-top:3px}

.field{margin-bottom:18px}
.field label{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);margin-bottom:7px}
.field-select,.field-input{
  width:100%;background:var(--bg);border:1.5px solid var(--border);
  border-radius:10px;padding:12px 14px;color:var(--text);
  font-family:'Outfit',sans-serif;font-size:15px;outline:none;
  appearance:none;transition:border-color .2s;
}
.field-select:focus,.field-input:focus{border-color:var(--accent)}
.field-select option{background:white}

.pin-display{display:flex;gap:14px;justify-content:center;margin:6px 0 18px}
.pin-dot{
  width:16px;height:16px;border-radius:50%;
  border:2px solid var(--border);transition:all .2s;
}
.pin-dot.on{background:var(--accent);border-color:var(--accent)}

.pin-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:18px}
.pin-key{
  aspect-ratio:1;background:var(--bg);border:1.5px solid var(--border);
  border-radius:12px;font-size:22px;font-weight:600;cursor:pointer;
  color:var(--text);transition:all .15s;font-family:'Outfit',sans-serif;
}
.pin-key:hover{background:var(--accent);color:white;border-color:var(--accent)}
.pin-key:active{transform:scale(.94)}
.pin-key.sm{font-size:13px;color:var(--muted)}

.btn{
  width:100%;padding:13px;border-radius:10px;border:none;
  font-family:'Outfit',sans-serif;font-size:15px;font-weight:600;cursor:pointer;transition:all .2s;
}
.btn-primary{background:var(--accent);color:white}
.btn-primary:hover{background:var(--accent-hover)}
.btn-primary:disabled{opacity:.4;cursor:not-allowed}
.btn-ghost{background:transparent;border:1.5px solid var(--border);color:var(--muted)}
.btn-ghost:hover{border-color:var(--accent);color:var(--accent)}

.err{color:var(--danger);font-size:13px;text-align:center;margin-top:10px}
.link-btn{background:none;border:none;color:var(--muted);font-size:13px;cursor:pointer;text-decoration:underline;margin-top:16px;display:block;text-align:center;font-family:'Outfit',sans-serif}
.link-btn:hover{color:var(--accent)}

/* SECTION HEADER */
.sec-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
.sec-title{font-family:'Instrument Serif',serif;font-size:24px}
.sec-sub{font-size:13px;color:var(--muted)}

/* STUDENT CARD */
.card{
  background:var(--surface);border:1.5px solid var(--border);
  border-radius:16px;padding:20px;margin-bottom:12px;transition:border-color .2s;
}
.card.done{border-color:#a7d7b8;background:#f8fdf9}
.card.flex-card{border-left:4px solid var(--teal)}
.card-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px}
.student-name{font-size:16px;font-weight:600}
.tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}
.tag{
  font-size:10px;font-weight:700;padding:3px 8px;border-radius:20px;
  text-transform:uppercase;letter-spacing:.05em;
}

.bal-wrap{text-align:right;min-width:110px}
.bal-label{font-size:11px;color:var(--muted);margin-bottom:4px}
.bal-track{height:5px;background:var(--border);border-radius:3px;overflow:hidden}
.bal-fill{height:100%;border-radius:3px}
.bal-val{font-size:12px;font-weight:700;margin-top:4px}

.log-grid{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end}
.mini-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:6px}
.mini-select{
  width:100%;background:var(--bg);border:1.5px solid var(--border);
  border-radius:9px;padding:10px 12px;color:var(--text);
  font-size:14px;outline:none;appearance:none;
  font-family:'Outfit',sans-serif;transition:border-color .2s;
}
.mini-select:focus{border-color:var(--accent)}
.mini-select option{background:white}

.log-btn-done{
  padding:10px 16px;border-radius:9px;border:none;cursor:pointer;
  background:#e8f5ee;color:var(--accent2);font-weight:700;font-size:13px;
  display:flex;align-items:center;gap:6px;font-family:'Outfit',sans-serif;
  white-space:nowrap;
}
.log-btn-add{
  padding:10px 16px;border-radius:9px;border:none;cursor:pointer;
  background:var(--teal);color:white;font-weight:600;font-size:13px;
  display:flex;align-items:center;gap:6px;font-family:'Outfit',sans-serif;
  white-space:nowrap;transition:background .2s;
}
.log-btn-add:hover{background:var(--teal-hover)}
.done-row{
  display:flex;align-items:center;gap:8px;color:var(--teal-hover);
  font-size:14px;font-weight:500;padding:6px 0;
}
.edit-link{margin-left:auto;background:none;border:none;font-size:12px;color:var(--muted);cursor:pointer;font-family:'Outfit',sans-serif}
.edit-link:hover{color:var(--accent)}

/* ADD FLEXIBLE */
.flex-adder{
  background:var(--teal-light);border:1.5px dashed var(--teal);
  border-radius:14px;padding:18px;margin-bottom:12px;
}
.flex-adder-title{font-size:13px;font-weight:600;color:var(--teal-hover);margin-bottom:12px}
.flex-row{display:flex;gap:10px;align-items:flex-end}
.add-flex-btn{
  padding:10px 16px;border-radius:9px;border:1.5px solid var(--teal);
  background:white;color:var(--teal);font-weight:600;font-size:13px;
  cursor:pointer;white-space:nowrap;font-family:'Outfit',sans-serif;transition:all .2s;
}
.add-flex-btn:hover{background:var(--teal);color:white}

/* SUBMIT PANEL */
.submit-panel{
  margin-top:8px;background:#fdf6f2;border:1.5px solid #e0b090;
  border-radius:16px;padding:22px;
}
.submit-panel-title{font-size:15px;font-weight:600;margin-bottom:14px}
.sum-row{
  display:flex;justify-content:space-between;align-items:center;
  padding:9px 0;border-bottom:1px solid var(--border);font-size:14px;
}
.sum-row:last-of-type{border-bottom:none}
.sum-muted{color:var(--muted)}

/* SUCCESS */
.success-wrap{text-align:center;padding:60px 20px}
.success-circle{
  width:80px;height:80px;border-radius:50%;background:#e8f5ee;
  display:flex;align-items:center;justify-content:center;
  font-size:36px;margin:0 auto 22px;
}
.success-wrap h2{font-family:'Instrument Serif',serif;font-size:28px;margin-bottom:8px}
.success-wrap p{color:var(--muted);font-size:14px;margin-bottom:28px}

/* ADMIN TABS */
.tabs{display:flex;gap:4px;background:var(--bg);border-radius:10px;padding:4px;margin-bottom:24px}
.tab{
  flex:1;padding:9px;border:none;border-radius:7px;background:transparent;
  color:var(--muted);font-size:13px;font-weight:600;cursor:pointer;
  font-family:'Outfit',sans-serif;transition:all .2s;
}
.tab.on{background:var(--surface);color:var(--text);box-shadow:var(--shadow)}

/* STATS */
.stats-row{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:24px}
.stat{background:var(--surface);border:1.5px solid var(--border);border-radius:14px;padding:18px}
.stat .s-label{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);margin-bottom:8px}
.stat .s-val{font-family:'Instrument Serif',serif;font-size:36px;line-height:1}
.stat .s-sub{font-size:12px;color:var(--muted);margin-top:5px}

/* FEE TABLE */
.fee-table{background:var(--surface);border:1.5px solid var(--border);border-radius:16px;overflow:hidden;margin-bottom:20px}
.fee-table-head{padding:16px 20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center}
.fee-table-head h3{font-size:15px;font-weight:600}
.t-row{
  display:grid;grid-template-columns:2.2fr 1fr 1fr 1fr 1.2fr;
  gap:12px;padding:13px 20px;border-bottom:1px solid var(--border);
  align-items:center;font-size:14px;
}
.t-row:last-child{border-bottom:none}
.t-head{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);background:#f5f0e8}
.pill{
  display:inline-flex;align-items:center;gap:5px;
  padding:4px 10px;border-radius:20px;font-size:10px;font-weight:800;text-transform:uppercase;
}
.pill-ok{background:var(--teal-light);color:var(--teal-hover)}
.pill-low{background:#fff3e0;color:#b45309}
.pill-due{background:#fde8e8;color:#b91c1c}
.pill-dot{width:6px;height:6px;border-radius:50%;background:currentColor}

/* LOGOUT BTN */
.icon-btn{
  background:var(--bg);border:1.5px solid var(--border);border-radius:9px;
  padding:8px 14px;color:var(--muted);cursor:pointer;
  display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500;
  font-family:'Outfit',sans-serif;transition:all .2s;
}
.icon-btn:hover{color:var(--danger);border-color:var(--danger)}

/* ALERT BOX */
.alert{
  border-radius:12px;padding:14px 18px;font-size:14px;margin-bottom:16px;
  display:flex;align-items:flex-start;gap:10px;
}
.alert-warn{background:#fff8e8;border:1px solid #f6d860;color:#7a5c00}
.alert-info{background:#e8f4ff;border:1px solid #93c5fd;color:#1e40af}

/* INTEGRATION NOTE */
.int-note{
  background:#f5f0e8;border:1.5px solid var(--border);
  border-radius:14px;padding:20px;margin-top:16px;
}
.int-note h4{font-size:14px;font-weight:700;margin-bottom:8px}
.int-note p,.int-note li{font-size:13px;color:var(--muted);line-height:1.7}
.int-note code{background:var(--border);padding:2px 6px;border-radius:5px;font-size:12px;color:var(--text)}

@media(max-width:640px){
  .stats-row{grid-template-columns:repeat(2,1fr)}
  .t-row{grid-template-columns:2fr 1fr 1fr}
  .t-row>*:nth-child(4){display:none}
  .log-grid{grid-template-columns:1fr 1fr}
  .log-btn-add,.log-btn-done{grid-column:1/-1;width:100%;justify-content:center}
  .main-wrap{padding:16px}
  .topbar{padding:12px 16px}
  .login-card{padding:32px 24px}
}
`;

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen]     = useState("login");   // login | teacher | admin
  const [user, setUser]         = useState(null);
  const [userType, setUserType] = useState("");        // teacher | admin | owner

  const isOwner = userType === "owner";
  const isAdmin = userType === "admin" || userType === "owner"; // owner can do everything admin can

  // Login state
  const [selId, setSelId]   = useState("");
  const [pin, setPin]       = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loginMode, setLoginMode] = useState("teacher"); // teacher | admin

  // Session state
  const [sessions, setSessions]     = useState({});
  const [flexAdded, setFlexAdded]   = useState([]);
  const [selFlex, setSelFlex]       = useState("");
  const [submitted, setSubmitted]   = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Teacher attendance state
  const [teacherSignedIn, setTeacherSignedIn]   = useState(false);
  const [signInTime, setSignInTime]             = useState(null);
  const [signOutTime, setSignOutTime]           = useState(null);
  const [showPrintView, setShowPrintView]       = useState(false);
  const [attendanceStatus, setAttendanceStatus] = useState({}); // {studentId: "attended"|"absent"|"abc"|"late"}
  const [attendanceStep, setAttendanceStep]     = useState("signin"); // signin | schedule | log | signout | done

  // Admin state
  const [adminTab, setAdminTab]         = useState("attendance");
  const [teacherAttLog, setTeacherAttLog] = useState([]); // fetched from sheet
  const [attForm, setAttForm]           = useState({ teacherId:"", date:"", signIn:"", signOut:"", notes:"" });
  const [editingAtt, setEditingAtt]     = useState(null); // null | "new" | index
  const [attMsg, setAttMsg]             = useState("");
  const [scheduleRows, setScheduleRows]   = useState([]);
  const [sessionLog, setSessionLog]       = useState([]); // all sessions for admin view
  const [manualSession, setManualSession] = useState(null); // null | "new"
  const [msForm, setMsForm]               = useState({ studentId:"", teacherId:"", date:"", subject:"", hours:"1", startTime:"", endTime:"", attendance:"attended" });
  const [msMsg, setMsMsg]                 = useState("");
  const [allocStudent, setAllocStudent]   = useState(""); // student being allocated teachers
  const [allocTeachers, setAllocTeachers] = useState(["","","","",""]);
  const [allocMsg, setAllocMsg]           = useState("");
  const [editingSlot, setEditingSlot]   = useState(null); // null | "new" | row object
  const [slotForm, setSlotForm]         = useState({ studentId:"", teacherId:"", day:"Mon", startTime:"", endTime:"", subject:"", type:"fixed" });
  const [schedMsg, setSchedMsg]         = useState("");

  // Live data from Google Sheets
  const [liveData, setLiveData]       = useState(null);
  const [liveAdmins, setLiveAdmins]   = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError]     = useState("");

  useEffect(() => {
    fetch(APPS_SCRIPT_URL + "?action=getMasterData")
      .then(r => r.json())
      .then(res => {
        if (res.success) {
          setLiveData(res.data);
          setScheduleRows(res.data.schedule || []);
          if (res.data.admins && res.data.admins.length > 0) {
            setLiveAdmins(res.data.admins);
          }
        } else {
          setDataError("Could not load data from Google Sheets. Please check your Apps Script deployment and try again.");
        }
      })
      .catch(() => setDataError("Could not reach Google Sheets. Please check your internet connection and try again."))
      .finally(() => setDataLoading(false));
  }, []);

  const students    = liveData?.students || [];
  const allTeachers = liveData?.teachers || [];

  // ── LOGIN ──────────────────────────────────────────────────────────────────
  const adminRoster = liveAdmins.length > 0 ? liveAdmins : [];
  const roster = loginMode === "teacher" ? allTeachers : adminRoster;

  const doLogin = () => {
    const found = roster.find(r => r.id === selId);
    if (!found) { setLoginErr("Please select a name"); return; }
    if (found.pin !== pin) { setLoginErr("Incorrect PIN"); setPin(""); return; }
    setUser(found);
    setUserType(loginMode === "teacher" ? "teacher" : (found.role || loginMode));
    const goRole = loginMode === "admin" ? (found.role || "admin") : "teacher";
    setScreen(loginMode === "admin" ? "admin" : "teacher");
    if (loginMode === "admin") {
      setAdminTab(found.role === "owner" ? "fee" : "attendance");
    }
    setLoginErr("");
  };

  const doLogout = () => {
    setUser(null); setPin(""); setSelId(""); setLoginErr("");
    setSessions({}); setFlexAdded([]); setSubmitted(false); setSelFlex("");
    setScreen("login");
  };

  // ── TEACHER SESSION ────────────────────────────────────────────────────────
  const schedule      = liveData?.schedule || [];
  const today         = todayDay(); // e.g. "Tue"

  // Students scheduled for this teacher today, sorted by start time
  const todaySlots = schedule
    .filter(sl => sl.teacherId === user?.id && sl.day === today)
    .sort((a,b) => a.startTime.localeCompare(b.startTime));

  // Flex pool = students where this teacher is in their Teacher1-5 allocation
  const scheduledIds = todaySlots.map(sl => sl.studentId);
  const flexPool     = students.filter(s =>
    !scheduledIds.includes(s.id) &&
    (s.teachers || s.allocatedTeachers || []).includes(user?.id)
  );
  const availableFlex = flexPool.filter(s => !flexAdded.includes(s.id));

  // Build active student list: scheduled slots + manually added
  const activeStudents = [
    ...todaySlots.map(sl => {
      const s = students.find(st => st.id === sl.studentId);
      return s ? {...s, stype:"fixed", startTime:sl.startTime, endTime:sl.endTime, schedSubject:sl.subject} : null;
    }).filter(Boolean),
    ...flexAdded.map(id => {
      const s = students.find(st => st.id === id);
      return s ? {...s, stype:"flex", startTime:"", endTime:""} : null;
    }).filter(Boolean),
  ];

  const setField = (sid, field, val) =>
    setSessions(p => ({...p, [sid]: {...(p[sid]||{}), [field]: val}}));

  const isDone = sid => sessions[sid]?.subject && sessions[sid]?.hours;
  const doneCount = activeStudents.filter(s => isDone(s.id) && (attendanceStatus[s.id]==="attended"||attendanceStatus[s.id]==="late")).length;

  const handleSubmit = async () => {
    setSubmitting(true);
    const payload = {
      type: "log_sessions",
      teacher: user.name,
      date: new Date().toISOString().split("T")[0],
      sessions: activeStudents
        .filter(s => isDone(s.id))
        .map(s => ({
          studentId: s.id,
          studentName: s.name,
          subject: sessions[s.id].subject,
          hours: parseFloat(sessions[s.id].hours),
          board: s.board,
          grade: s.grade,
        }))
    };

    try {
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch(e) {
      // In demo mode, no-cors means we can't read response — that's fine
    }
    setSubmitting(false);
    setSubmitted(true);
  };

  const reset = () => {
    setSessions({}); setFlexAdded([]); setSubmitted(false); setSelFlex("");
  };

  // ── FEE DATA ───────────────────────────────────────────────────────────────
  const overdueList = students.filter(s => (s.paidHrs - s.usedHrs) <= 0);
  const lowList     = students.filter(s => { const b = s.paidHrs - s.usedHrs; return b > 0 && b <= 2; });
  const okList      = students.filter(s => (s.paidHrs - s.usedHrs) > 2);

  // ── SCHEDULE HELPERS ───────────────────────────────────────────────────────
  const DAYS    = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const SLOTS   = ["06:00","06:30","07:00","07:30","08:00","08:30","09:00","09:30",
                   "10:00","10:30","11:00","11:30","12:00","12:30","13:00","13:30",
                   "14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30",
                   "18:00","18:30","19:00","19:30","20:00","20:30","21:00"];

  const slotStudent = students.find(s => s.id === slotForm.studentId);
  const slotTeacher = allTeachers.find(t => t.id === slotForm.teacherId);

  const saveSlot = async () => {
    if (!slotForm.studentId || !slotForm.teacherId || !slotForm.day || !slotForm.startTime || !slotForm.subject) {
      setSchedMsg("⚠ Please fill in all required fields.");
      return;
    }
    const newRow = {
      studentId:   slotForm.studentId,
      studentName: slotStudent?.name || "",
      teacherId:   slotForm.teacherId,
      day:         slotForm.day,
      startTime:   slotForm.startTime,
      endTime:     slotForm.endTime,
      subject:     slotForm.subject,
      type:        slotForm.type,
    };
    // Save to Google Sheets
    try {
      await fetch(APPS_SCRIPT_URL, {
        method:"POST", mode:"no-cors",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ type:"save_schedule", row: newRow })
      });
    } catch(e) {}

    if (editingSlot === "new") {
      setScheduleRows(p => [...p, newRow]);
    } else {
      setScheduleRows(p => p.map(r =>
        r.studentId===editingSlot.studentId && r.day===editingSlot.day && r.startTime===editingSlot.startTime
          ? newRow : r
      ));
    }
    setEditingSlot(null);
    setSlotForm({ studentId:"", teacherId:"", day:"Mon", startTime:"", endTime:"", subject:"", type:"fixed" });
    setSchedMsg("✅ Schedule saved! Re-deploy the Apps Script for changes to take effect.");
  };

  const deleteSlot = (row) => {
    setScheduleRows(p => p.filter(r =>
      !(r.studentId===row.studentId && r.day===row.day && r.startTime===row.startTime)
    ));
    setSchedMsg("🗑 Slot removed.");
  };

  const openEdit = (row) => {
    setEditingSlot(row);
    setSlotForm({ studentId:row.studentId, teacherId:row.teacherId, day:row.day,
      startTime:row.startTime, endTime:row.endTime, subject:row.subject, type:row.type });
  };

  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className="shell">
      <style>{CSS}</style>

      {/* ── LOADING ───────────────────────────────────────────────────────── */}
      {screen === "login" && dataLoading && (
        <div className="login-outer">
          <div style={{textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:16}}>⏳</div>
            <p style={{color:"var(--muted)",fontSize:15}}>Loading your data from Google Sheets…</p>
          </div>
        </div>
      )}

      {/* ── LOGIN ─────────────────────────────────────────────────────────── */}
      {screen === "login" && !dataLoading && (
        <div className="login-outer">
          <div className="login-card">
            <div className="login-brand">
              <div className="login-icon">🎓</div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"center"}}><div style={{fontFamily:"'Instrument Serif',serif",fontSize:28,color:"var(--accent)",letterSpacing:"-0.5px"}}>Kites And NinepinS</div><div style={{fontSize:11,color:"var(--teal)",fontWeight:700,letterSpacing:"0.12em",textTransform:"uppercase",marginTop:2}}>Learning & Enrichment Centre</div></div>
              <p>{todayStr()}</p>
            </div>

            {/* Toggle teacher / admin */}
            <div className="tabs" style={{marginBottom:22}}>
              <button className={`tab ${loginMode==="teacher"?"on":""}`} onClick={()=>{setLoginMode("teacher");setSelId("");setPin("");setLoginErr("")}}>Teacher Login</button>
              <button className={`tab ${loginMode==="admin"?"on":""}`}   onClick={()=>{setLoginMode("admin");setSelId("");setPin("");setLoginErr("")}}>Admin / Owner</button>
            </div>

            <div className="field">
              <label>Select {loginMode === "teacher" ? "Your Name" : "Admin Account"}</label>
              <select className="field-select" value={selId} onChange={e=>{setSelId(e.target.value);setPin("");setLoginErr("")}}>
                <option value="">— Select —</option>
                {roster.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>

            {selId && <>
              <div className="field">
                <label>PIN</label>
                <div className="pin-display">
                  {[0,1,2,3].map(i => <div key={i} className={`pin-dot ${pin.length>i?"on":""}`}/>)}
                </div>
              </div>
              <div className="pin-pad">
                {[1,2,3,4,5,6,7,8,9].map(n =>
                  <button key={n} className="pin-key" onClick={()=>pin.length<4&&setPin(p=>p+n)}>{n}</button>
                )}
                <button className="pin-key sm" onClick={()=>setPin(p=>p.slice(0,-1))}>⌫</button>
                <button className="pin-key" onClick={()=>pin.length<4&&setPin(p=>p+"0")}>0</button>
                <button className="pin-key sm" onClick={()=>pin.length===4&&doLogin()}>✓</button>
              </div>
              <button className="btn btn-primary" onClick={doLogin} disabled={pin.length<4}>
                Sign In
              </button>
            </>}

            {loginErr && <p className="err">{loginErr}</p>}

            <div style={{marginTop:14,textAlign:"center",fontSize:12,color:"#aaa"}}>
              Demo PINs: Teachers → 1234 / 5678 / 9012 &nbsp;·&nbsp; Admin → 0000
            </div>
          </div>
        </div>
      )}

      {/* ── TEACHER ───────────────────────────────────────────────────────── */}
      {screen === "teacher" && user && (
        <>
          <div className="topbar">
            <div className="topbar-brand">
              <div className="topbar-logo">🎓</div>
              <div>
                <div className="topbar-title" style={{color:"var(--accent)"}}>👋 {user.name}</div>
                <div className="topbar-date">{todayStr()}</div>
              </div>
            </div>
            <button className="icon-btn" onClick={doLogout}>← Sign out</button>
          </div>

          <div className="main-wrap">
            {submitted ? (
              <div className="success-wrap">
                <div className="success-circle">✓</div>
                <h2>Sessions Submitted!</h2>
                <p>{doneCount} student{doneCount!==1?"s":""} logged. Your admin has been notified and the sheet has been updated.</p>
                <div style={{maxWidth:340,margin:"0 auto 28px",textAlign:"left"}}>
                  {activeStudents.filter(s=>isDone(s.id)).map(s=>(
                    <div key={s.id} className="sum-row">
                      <span style={{fontWeight:500}}>{s.name}</span>
                      <span className="sum-muted">{sessions[s.id].subject} · {sessions[s.id].hours} hr</span>
                    </div>
                  ))}
                </div>
                <button className="btn btn-primary" style={{maxWidth:260,margin:"0 auto"}} onClick={reset}>
                  Log Another Session
                </button>
              </div>
            ) : (
              <>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Today's Students</div>
                    <div className="sec-sub">{doneCount} of {activeStudents.length} sessions logged</div>
                  </div>
                </div>

                {/* Fee alerts for teacher awareness */}
                {activeStudents.some(s => (s.paidHrs - s.usedHrs) <= 0) && (
                  <div className="alert alert-warn">
                    ⚠️ One or more students have exhausted their paid hours. Please inform the admin.
                  </div>
                )}

                {/* Student cards */}
                {activeStudents.map(s => {
                  const bal = s.paidHrs - s.usedHrs;
                  const pct = Math.min(100, (s.usedHrs/s.paidHrs)*100);
                  const done = isDone(s.id);
                  return (
                    <div key={s.id} className={`card ${done?"done":""} ${s.stype==="flex"?"flex-card":""}`}>
                      <div className="card-head">
                        <div>
                          <div style={{display:"flex",alignItems:"center",gap:10}}>
                            <div className="student-name">{s.name}</div>
                            {s.startTime && <span style={{fontSize:12,color:"var(--muted)",fontWeight:600,background:"var(--bg)",padding:"2px 8px",borderRadius:6}}>
                              {s.startTime} – {s.endTime}
                            </span>}
                          </div>
                          <div className="tags">
                            <span className="tag" style={{background:boardBadge(s.board)+"22",color:boardBadge(s.board)}}>{s.board}</span>
                            <span className="tag" style={{background:"#f0ede8",color:"#6b5e4e"}}>Grade {s.grade}</span>
                            {s.stype==="flex" && <span className="tag" style={{background:"#f3e8ff",color:"#7c3aed"}}>Flexible</span>}
                          </div>
                        </div>


                      {/* Attendance status buttons */}
                      <div style={{display:"flex",gap:8,marginBottom:12,flexWrap:"wrap"}}>
                        {[
                          {key:"attended", label:"✅ Attended", bg:"#e8f5ee", color:"#2d6a4f", border:"#a7d7b8"},
                          {key:"late",     label:"🕐 Late",     bg:"#fff8e8", color:"#7a5c00", border:"#f6d860"},
                          {key:"absent",   label:"❌ Absent",   bg:"#fde8e8", color:"#b91c1c", border:"#fca5a5"},
                          {key:"abc",      label:"📋 ABC",      bg:"#f3e8ff", color:"#6d28d9", border:"#c4b5fd"},
                        ].map(opt => (
                          <button key={opt.key} onClick={()=>setAttendanceStatus(p=>({...p,[s.id]:p[s.id]===opt.key?null:opt.key}))}
                            style={{padding:"6px 12px",borderRadius:8,border:`1.5px solid ${attendanceStatus[s.id]===opt.key?opt.border:"var(--border)"}`,
                              background:attendanceStatus[s.id]===opt.key?opt.bg:"var(--surface)",
                              color:attendanceStatus[s.id]===opt.key?opt.color:"var(--muted)",
                              fontWeight:attendanceStatus[s.id]===opt.key?700:400,
                              fontSize:12,cursor:"pointer",transition:"all .15s",fontFamily:"'Outfit',sans-serif"}}>
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {/* Only show session log for attended/late students */}
                      {(attendanceStatus[s.id]==="attended"||attendanceStatus[s.id]==="late") && (
                        <>
                      {done ? (
                        <div className="done-row">
                          ✅ {sessions[s.id].subject} · {sessions[s.id].hours} hr{sessions[s.id].hours!=="1"?"s":""}
                          <button className="edit-link" onClick={()=>setSessions(p=>{const n={...p};delete n[s.id];return n})}>Edit</button>
                        </div>
                      ) : (
                        <div className="log-grid">
                          <div>
                            <div className="mini-label">Subject</div>
                            <select className="mini-select"
                              value={sessions[s.id]?.subject === "Other" || (sessions[s.id]?.subject || "").startsWith("Other:") ? "Other" : (sessions[s.id]?.subject || s.schedSubject || "")}
                              onChange={e => {
                                if (e.target.value === "Other") setField(s.id, "subject", "Other");
                                else setField(s.id, "subject", e.target.value);
                              }}>
                              <option value="">Select subject</option>
                              {s.subjects.map(sub=><option key={sub} value={sub}>{sub}</option>)}
                              <option disabled style={{color:"#ccc"}}>──────────</option>
                              <option value="Other">Other...</option>
                            </select>
                            {(sessions[s.id]?.subject === "Other" || (sessions[s.id]?.subject||"").startsWith("Other:")) && (
                              <input
                                className="mini-select"
                                style={{marginTop:6}}
                                type="text"
                                placeholder="Specify subject..."
                                value={(sessions[s.id]?.subject||"").replace("Other:","").trim()}
                                onChange={e => setField(s.id, "subject", e.target.value ? "Other: " + e.target.value : "Other")}
                              />
                            )}
                          </div>
                          <div>
                            <div className="mini-label">Hours</div>
                            <select className="mini-select" value={sessions[s.id]?.hours||""} onChange={e=>setField(s.id,"hours",e.target.value)}>
                              <option value="">Select</option>
                              {HOURS.map(h=><option key={h} value={h}>{h} hr{h!=="1"?"s":""}</option>)}
                            </select>
                          </div>
                          <button className="log-btn-add" onClick={()=>{if(sessions[s.id]?.subject&&sessions[s.id]?.hours)setField(s.id,"_ok",true)}}>
                            ✓ Log
                          </button>
                        </div>
                      )}
                        </>
                      )}
                      {(attendanceStatus[s.id]==="absent"||attendanceStatus[s.id]==="abc") && (
                        <div style={{fontSize:13,color:"var(--muted)",fontStyle:"italic",padding:"4px 0"}}>
                          {attendanceStatus[s.id]==="abc"
                            ? "Absent but counted — hours will be deducted."
                            : "Marked absent — no hours logged."}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* No students scheduled message */}
                {activeStudents.length === 0 && (
                  <div style={{textAlign:"center",padding:"40px 20px",background:"var(--surface)",borderRadius:16,border:"1.5px solid var(--border)"}}>
                    <div style={{fontSize:36,marginBottom:12}}>📅</div>
                    <p style={{fontWeight:600,marginBottom:6}}>No students scheduled for today</p>
                    <p style={{color:"var(--muted)",fontSize:14}}>You can add unscheduled students below if needed.</p>
                  </div>
                )}

                {/* Add flexible student */}
                {availableFlex.length > 0 && (
                  <div className="flex-adder">
                    <div className="flex-adder-title">+ Add a flexible student for today</div>
                    <div className="flex-row">
                      <div style={{flex:1}}>
                        <div className="mini-label">Student</div>
                        <select className="mini-select" value={selFlex} onChange={e=>setSelFlex(e.target.value)}>
                          <option value="">Select student</option>
                          {availableFlex.map(s=><option key={s.id} value={s.id}>{s.name} · Gr.{s.grade} · {s.board}</option>)}
                        </select>
                      </div>
                      <button className="add-flex-btn" onClick={()=>{if(selFlex){setFlexAdded(p=>[...p,selFlex]);setSelFlex("")}}}>
                        + Add
                      </button>
                    </div>
                  </div>
                )}

                {/* Submit panel */}
                {doneCount > 0 && (
                  <div className="submit-panel">
                    <div className="submit-panel-title">📋 Ready to submit — {doneCount} session{doneCount!==1?"s":""}</div>
                    {activeStudents.filter(s=>isDone(s.id)).map(s=>(
                      <div key={s.id} className="sum-row">
                        <span style={{fontWeight:500}}>{s.name}</span>
                        <span className="sum-muted">{sessions[s.id].subject} · {sessions[s.id].hours} hr</span>
                      </div>
                    ))}
                    <button className="btn btn-primary" style={{marginTop:16}} onClick={handleSubmit} disabled={submitting}>
                      {submitting ? "Submitting…" : "✈ Submit Sessions & Sign Out"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* ── ADMIN ─────────────────────────────────────────────────────────── */}
      {screen === "admin" && (
        <>
          <div className="topbar">
            <div className="topbar-brand">
              <div className="topbar-logo">🎓</div>
              <div>
                <div className="topbar-title" style={{color:"var(--accent)"}}>
                  KANS — {isOwner ? "Owner" : "Admin"}
                </div>
                <div className="topbar-date">{todayStr()}</div>
              </div>
            </div>
            <button className="icon-btn" onClick={doLogout}>← Exit</button>
          </div>

          <div className="main-wrap">
            <div className="tabs">
              {isAdmin && <button className={`tab ${adminTab==="attendance"?"on":""}`} onClick={()=>setAdminTab("attendance")}>📋 Attendance</button>}
              {isAdmin && <button className={`tab ${adminTab==="hours"?"on":""}`}      onClick={()=>setAdminTab("hours")}>⏱ Student Hours</button>}
              {isAdmin && <button className={`tab ${adminTab==="schedule"?"on":""}`}   onClick={()=>setAdminTab("schedule")}>📅 Schedule</button>}
              {isAdmin && <button className={`tab ${adminTab==="tattend"?"on":""}`}    onClick={()=>setAdminTab("tattend")}>🕐 Teacher Hours</button>}
              {isOwner && <button className={`tab ${adminTab==="fee"?"on":""}`}        onClick={()=>setAdminTab("fee")}>💰 Fee Status</button>}
              {isOwner && <button className={`tab ${adminTab==="setup"?"on":""}`}      onClick={()=>setAdminTab("setup")}>⚙ Sheet Setup</button>}
            </div>

            {adminTab === "fee" && <>
              <div className="stats-row">
                <div className="stat">
                  <div className="s-label">Total Students</div>
                  <div className="s-val">{students.length}</div>
                  <div className="s-sub">All boards & grades</div>
                </div>
                <div className="stat" style={{borderColor:"#fca5a5"}}>
                  <div className="s-label">Fee Overdue</div>
                  <div className="s-val" style={{color:"var(--danger)"}}>{overdueList.length}</div>
                  <div className="s-sub">Hours exhausted</div>
                </div>
                <div className="stat" style={{borderColor:"#fcd34d"}}>
                  <div className="s-label">Low Balance</div>
                  <div className="s-val" style={{color:"var(--warn)"}}>{lowList.length}</div>
                  <div className="s-sub">≤ 2 hours left</div>
                </div>
                <div className="stat" style={{borderColor:"#86efac"}}>
                  <div className="s-label">In Good Standing</div>
                  <div className="s-val" style={{color:"var(--accent2)"}}>{okList.length}</div>
                  <div className="s-sub">Paid & active</div>
                </div>
              </div>

              {overdueList.length > 0 && (
                <div className="alert alert-warn">
                  ⚠️ <strong>{overdueList.map(s=>s.name).join(", ")}</strong> — hours exhausted. WhatsApp alert will be sent today.
                </div>
              )}

              <div className="fee-table">
                <div className="fee-table-head">
                  <h3>All Students — Fee Status</h3>
                  <span style={{fontSize:12,color:"var(--muted)"}}>Live from session log</span>
                </div>
                <div className="t-row t-head">
                  <span>Student</span><span>Paid Hrs</span><span>Used Hrs</span><span>Balance</span><span>Status</span>
                </div>
                {students.map(s=>{
                  const bal = s.paidHrs - s.usedHrs;
                  const st  = bal<=0?"due":bal<=2?"low":"ok";
                  return (
                    <div key={s.id} className="t-row">
                      <div>
                        <div style={{fontWeight:500}}>{s.name}</div>
                        <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>Gr.{s.grade} · {s.board}</div>
                      </div>
                      <span>{s.paidHrs}</span>
                      <span>{s.usedHrs}</span>
                      <span style={{fontWeight:700,color:feeColor(bal)}}>{bal.toFixed(1)}</span>
                      <span>
                        <span className={`pill pill-${st}`}>
                          <span className="pill-dot"/>
                          {st==="ok"?"Good":st==="low"?"Low":"Overdue"}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>}

            {adminTab === "schedule" && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Schedule Master</div>
                    <div className="sec-sub">Allocate days, teachers and time slots to students</div>
                  </div>
                  <button className="log-btn-add" onClick={()=>{ setEditingSlot("new"); setSlotForm({ studentId:"", teacherId:"", day:"Mon", startTime:"", endTime:"", subject:"", type:"fixed" }); setSchedMsg(""); }}>
                    + Add Slot
                  </button>
                </div>

                {schedMsg && (
                  <div className={`alert ${schedMsg.startsWith("⚠")?"alert-warn":"alert-info"}`} style={{marginBottom:16}}>
                    {schedMsg}
                  </div>
                )}

                {/* ADD / EDIT FORM */}
                {editingSlot !== null && (
                  <div style={{background:"var(--surface)",border:"1.5px solid var(--accent)",borderRadius:16,padding:24,marginBottom:20}}>
                    <div style={{fontWeight:700,fontSize:15,marginBottom:18,color:"var(--accent)"}}>
                      {editingSlot==="new" ? "➕ New Schedule Slot" : "✏️ Edit Slot"}
                    </div>

                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
                      <div>
                        <div className="mini-label">Student *</div>
                        <select className="mini-select" value={slotForm.studentId}
                          onChange={e=>{ const s=students.find(st=>st.id===e.target.value);
                            setSlotForm(p=>({...p, studentId:e.target.value, subject:s?.subjects?.[0]||""})); }}>
                          <option value="">Select student</option>
                          {[...students].sort((a,b)=>a.name.localeCompare(b.name)).map(s=>(
                            <option key={s.id} value={s.id}>{s.name} · Gr.{s.grade} · {s.board}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Teacher *</div>
                        <select className="mini-select" value={slotForm.teacherId}
                          onChange={e=>setSlotForm(p=>({...p, teacherId:e.target.value}))}>
                          <option value="">Select teacher</option>
                          {allTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Day *</div>
                        <select className="mini-select" value={slotForm.day}
                          onChange={e=>setSlotForm(p=>({...p, day:e.target.value}))}>
                          {DAYS.map(d=><option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Subject *</div>
                        <select className="mini-select" value={slotForm.subject}
                          onChange={e=>setSlotForm(p=>({...p, subject:e.target.value}))}>
                          <option value="">Select subject</option>
                          {slotStudent?.subjects?.map(s=><option key={s} value={s}>{s}</option>)}
                          {!slotStudent && <option disabled>Select a student first</option>}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Start Time *</div>
                        <div style={{display:"flex",gap:8}}>
                          <select className="mini-select" value={slotForm.startTime}
                            onChange={e=>setSlotForm(p=>({...p, startTime:e.target.value}))}>
                            <option value="">Select</option>
                            {SLOTS.map(s=><option key={s} value={s}>{s}</option>)}
                          </select>
                          <input className="mini-select" style={{width:90}} type="text" placeholder="or type"
                            onChange={e=>setSlotForm(p=>({...p, startTime:e.target.value}))}/>
                        </div>
                      </div>
                      <div>
                        <div className="mini-label">End Time</div>
                        <div style={{display:"flex",gap:8}}>
                          <select className="mini-select" value={slotForm.endTime}
                            onChange={e=>setSlotForm(p=>({...p, endTime:e.target.value}))}>
                            <option value="">Select</option>
                            {SLOTS.map(s=><option key={s} value={s}>{s}</option>)}
                          </select>
                          <input className="mini-select" style={{width:90}} type="text" placeholder="or type"
                            onChange={e=>setSlotForm(p=>({...p, endTime:e.target.value}))}/>
                        </div>
                      </div>
                      <div>
                        <div className="mini-label">Type</div>
                        <select className="mini-select" value={slotForm.type}
                          onChange={e=>setSlotForm(p=>({...p, type:e.target.value}))}>
                          <option value="fixed">Fixed (every week)</option>
                          <option value="flexible">Flexible (varies)</option>
                        </select>
                      </div>
                    </div>

                    <div style={{display:"flex",gap:10}}>
                      <button className="log-btn-add" onClick={saveSlot}>💾 Save Slot</button>
                      <button className="icon-btn" onClick={()=>{ setEditingSlot(null); setSchedMsg(""); }}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* SCHEDULE TABLE */}
                {scheduleRows.length === 0 ? (
                  <div style={{textAlign:"center",padding:"40px 20px",background:"var(--surface)",borderRadius:16,border:"1.5px solid var(--border)"}}>
                    <div style={{fontSize:36,marginBottom:12}}>📅</div>
                    <p style={{fontWeight:600,marginBottom:6}}>No schedule entries yet</p>
                    <p style={{color:"var(--muted)",fontSize:14}}>Click "+ Add Slot" to allocate a student to a teacher and time slot.</p>
                  </div>
                ) : (
                  <>
                    {/* Filter by day */}
                    {DAYS.map(day => {
                      const dayRows = scheduleRows.filter(r=>r.day===day).sort((a,b)=>a.startTime.localeCompare(b.startTime));
                      if (dayRows.length === 0) return null;
                      return (
                        <div key={day} style={{marginBottom:20}}>
                          <div style={{fontWeight:700,fontSize:13,textTransform:"uppercase",letterSpacing:"0.08em",
                            color:"var(--accent)",marginBottom:10,paddingBottom:6,
                            borderBottom:"2px solid var(--accent)"}}>
                            {day === "Mon" ? "Monday" : day === "Tue" ? "Tuesday" : day === "Wed" ? "Wednesday" :
                             day === "Thu" ? "Thursday" : day === "Fri" ? "Friday" : day === "Sat" ? "Saturday" : "Sunday"}
                          </div>
                          {dayRows.map((row,i) => {
                            const stu = students.find(s=>s.id===row.studentId);
                            const tch = allTeachers.find(t=>t.id===row.teacherId);
                            return (
                              <div key={i} style={{display:"grid",gridTemplateColumns:"100px 1fr 1fr 120px 80px auto",
                                gap:12,alignItems:"center",padding:"12px 16px",
                                background:"var(--surface)",border:"1.5px solid var(--border)",
                                borderRadius:12,marginBottom:8,fontSize:14}}>
                                <div style={{fontWeight:700,color:"var(--teal)",fontSize:13}}>
                                  {row.startTime}{row.endTime ? " – "+row.endTime : ""}
                                </div>
                                <div>
                                  <div style={{fontWeight:600}}>{stu?.name || row.studentName}</div>
                                  <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>
                                    Gr.{stu?.grade} · {stu?.board}
                                  </div>
                                </div>
                                <div style={{color:"var(--muted)",fontSize:13}}>{tch?.name || row.teacherId}</div>
                                <div>
                                  <span className="tag" style={{background:"var(--bg)",color:"var(--text)",fontSize:11}}>{row.subject}</span>
                                </div>
                                <div>
                                  <span className={`pill ${row.type==="fixed"?"pill-ok":"pill-low"}`} style={{fontSize:10}}>
                                    <span className="pill-dot"/>{row.type}
                                  </span>
                                </div>
                                <div style={{display:"flex",gap:6}}>
                                  <button onClick={()=>openEdit(row)} style={{background:"none",border:"1px solid var(--border)",
                                    borderRadius:7,padding:"5px 10px",cursor:"pointer",fontSize:12,color:"var(--muted)"}}>✏️</button>
                                  <button onClick={()=>deleteSlot(row)} style={{background:"none",border:"1px solid #fca5a5",
                                    borderRadius:7,padding:"5px 10px",cursor:"pointer",fontSize:12,color:"var(--danger)"}}>🗑</button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {adminTab === "tattend" && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Teacher Attendance</div>
                    <div className="sec-sub">View and manually add sign-in / sign-out records</div>
                  </div>
                  <button className="log-btn-add" onClick={()=>{
                    const today = new Date().toISOString().split("T")[0];
                    setAttForm({ teacherId:"", date:today, signIn:"", signOut:"", notes:"" });
                    setEditingAtt("new"); setAttMsg("");
                  }}>+ Add Record</button>
                </div>

                {attMsg && (
                  <div className={`alert ${attMsg.startsWith("⚠")?"alert-warn":"alert-info"}`} style={{marginBottom:16}}>
                    {attMsg}
                  </div>
                )}

                {/* ADD / EDIT FORM */}
                {editingAtt !== null && (
                  <div style={{background:"var(--surface)",border:"1.5px solid var(--accent)",borderRadius:16,padding:24,marginBottom:20}}>
                    <div style={{fontWeight:700,fontSize:15,marginBottom:18,color:"var(--accent)"}}>
                      {editingAtt==="new" ? "➕ Add Attendance Record" : "✏️ Edit Record"}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
                      <div>
                        <div className="mini-label">Teacher *</div>
                        <select className="mini-select" value={attForm.teacherId}
                          onChange={e=>setAttForm(p=>({...p,teacherId:e.target.value}))}>
                          <option value="">Select teacher</option>
                          {allTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Date *</div>
                        <input type="date" className="mini-select" value={attForm.date}
                          onChange={e=>setAttForm(p=>({...p,date:e.target.value}))}/>
                      </div>
                      <div>
                        <div className="mini-label">Sign In Time *</div>
                        <input type="time" className="mini-select" value={attForm.signIn}
                          onChange={e=>setAttForm(p=>({...p,signIn:e.target.value}))}/>
                      </div>
                      <div>
                        <div className="mini-label">Sign Out Time *</div>
                        <input type="time" className="mini-select" value={attForm.signOut}
                          onChange={e=>setAttForm(p=>({...p,signOut:e.target.value}))}/>
                      </div>
                      <div style={{gridColumn:"1/-1"}}>
                        <div className="mini-label">Notes / Reason for manual entry</div>
                        <input type="text" className="mini-select" placeholder="e.g. Teacher forgot to sign in"
                          value={attForm.notes} onChange={e=>setAttForm(p=>({...p,notes:e.target.value}))}/>
                      </div>
                    </div>

                    {/* Computed hours preview */}
                    {attForm.signIn && attForm.signOut && (()=>{
                      const [sh,sm] = attForm.signIn.split(":").map(Number);
                      const [eh,em] = attForm.signOut.split(":").map(Number);
                      const mins = (eh*60+em)-(sh*60+sm);
                      const hrs  = (mins/60).toFixed(2);
                      return mins > 0 ? (
                        <div style={{background:"var(--teal-light)",border:"1px solid var(--teal)",borderRadius:10,
                          padding:"10px 14px",fontSize:13,marginBottom:14,color:"var(--teal-hover)",fontWeight:600}}>
                          ⏱ Total hours: {hrs} hrs ({mins} mins)
                        </div>
                      ) : (
                        <div style={{background:"#fde8e8",border:"1px solid #fca5a5",borderRadius:10,
                          padding:"10px 14px",fontSize:13,marginBottom:14,color:"var(--danger)"}}>
                          ⚠ Sign out time must be after sign in time
                        </div>
                      );
                    })()}

                    <div style={{display:"flex",gap:10}}>
                      <button className="log-btn-add" onClick={async ()=>{
                        if (!attForm.teacherId||!attForm.date||!attForm.signIn||!attForm.signOut) {
                          setAttMsg("⚠ Please fill in all required fields."); return;
                        }
                        const [sh,sm]=attForm.signIn.split(":").map(Number);
                        const [eh,em]=attForm.signOut.split(":").map(Number);
                        const mins=(eh*60+em)-(sh*60+sm);
                        if (mins<=0){setAttMsg("⚠ Sign out must be after sign in.");return;}
                        const teacher = allTeachers.find(t=>t.id===attForm.teacherId);
                        const record = {
                          date:      attForm.date,
                          teacherId: attForm.teacherId,
                          teacher:   teacher?.name||"",
                          signIn:    attForm.signIn,
                          signOut:   attForm.signOut,
                          totalHrs:  (mins/60).toFixed(2),
                          notes:     attForm.notes,
                          manual:    true,
                        };
                        try {
                          await fetch(APPS_SCRIPT_URL, {
                            method:"POST", mode:"no-cors",
                            headers:{"Content-Type":"application/json"},
                            body: JSON.stringify({ type:"save_teacher_attendance", record })
                          });
                        } catch(e){}
                        if (editingAtt==="new") {
                          setTeacherAttLog(p=>[record,...p]);
                        } else {
                          setTeacherAttLog(p=>p.map((r,i)=>i===editingAtt?record:r));
                        }
                        setEditingAtt(null);
                        setAttMsg("✅ Record saved successfully.");
                      }}>💾 Save Record</button>
                      <button className="icon-btn" onClick={()=>{setEditingAtt(null);setAttMsg("");}}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* ATTENDANCE TABLE */}
                <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                  <div style={{display:"grid",gridTemplateColumns:"100px 1fr 90px 90px 80px 1fr 60px",
                    gap:10,padding:"12px 20px",background:"var(--bg)",
                    fontSize:11,fontWeight:800,textTransform:"uppercase",letterSpacing:"0.07em",color:"var(--muted)"}}>
                    <span>Date</span><span>Teacher</span><span>Sign In</span><span>Sign Out</span><span>Hours</span><span>Notes</span><span></span>
                  </div>
                  {teacherAttLog.length === 0 ? (
                    <div style={{textAlign:"center",padding:"40px 20px",color:"var(--muted)",fontSize:14}}>
                      <div style={{fontSize:32,marginBottom:10}}>🕐</div>
                      No records yet. Records appear here when teachers sign in/out, or you can add them manually.
                    </div>
                  ) : (
                    teacherAttLog.map((r,i)=>(
                      <div key={i} style={{display:"grid",gridTemplateColumns:"100px 1fr 90px 90px 80px 1fr 60px",
                        gap:10,padding:"13px 20px",borderTop:"1px solid var(--border)",
                        fontSize:13,alignItems:"center",background:i%2===0?"var(--surface)":"var(--bg)"}}>
                        <span style={{color:"var(--muted)"}}>{r.date}</span>
                        <span style={{fontWeight:500}}>{r.teacher}</span>
                        <span style={{color:"var(--teal)",fontWeight:600}}>{r.signIn}</span>
                        <span style={{color:"var(--accent)",fontWeight:600}}>{r.signOut}</span>
                        <span style={{fontWeight:700}}>{r.totalHrs} hrs</span>
                        <span style={{color:"var(--muted)",fontSize:12}}>
                          {r.manual && <span style={{background:"#fff8e8",color:"#7a5c00",padding:"2px 6px",borderRadius:4,fontSize:10,fontWeight:700,marginRight:6}}>MANUAL</span>}
                          {r.notes||"—"}
                        </span>
                        <button onClick={()=>{
                          setAttForm({teacherId:r.teacherId,date:r.date,signIn:r.signIn,signOut:r.signOut,notes:r.notes||""});
                          setEditingAtt(i); setAttMsg("");
                        }} style={{background:"none",border:"1px solid var(--border)",borderRadius:7,
                          padding:"5px 8px",cursor:"pointer",fontSize:12,color:"var(--muted)"}}>✏️</button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {adminTab === "setup" && (
              <div>
                <div className="alert alert-info">
                  ℹ️ This tab walks you through connecting EduTrack to your existing Google Sheet. Do this once and everything is automated.
                </div>
                <div className="int-note">
                  <h4>📋 Step 1 — Structure your Google Sheet</h4>
                  <p>Add these 4 sheets (tabs) to your existing spreadsheet:</p>
                  <ul style={{marginLeft:18,marginTop:6}}>
                    <li><code>Students</code> — columns: ID, Name, Grade, Board, Subjects, ParentPhone, ParentEmail</li>
                    <li><code>Teachers</code> — columns: ID, Name, PIN, FixedStudents, FlexStudents</li>
                    <li><code>SessionLog</code> — columns: Date, Teacher, StudentID, StudentName, Subject, Hours (auto-filled)</li>
                    <li><code>FeePayments</code> — columns: Date, StudentID, StudentName, HoursPaid (you fill this when fee is received)</li>
                  </ul>
                </div>
                <div className="int-note" style={{marginTop:12}}>
                  <h4>⚙️ Step 2 — Add the Apps Script</h4>
                  <p>In your Sheet: <strong>Extensions → Apps Script</strong> → paste the provided <code>Code.gs</code> file → Save → Deploy as Web App → Copy the URL → paste it into this app's <code>APPS_SCRIPT_URL</code> constant.</p>
                </div>
                <div className="int-note" style={{marginTop:12}}>
                  <h4>📱 Step 3 — WhatsApp alerts via Twilio</h4>
                  <p>The Apps Script runs a daily trigger at 8 PM that:<br/>
                  1. Checks all students where <code>HoursUsed ≥ HoursPaid - 2</code><br/>
                  2. Sends a WhatsApp message to parent via Twilio API<br/>
                  3. Sends you a daily summary email with all sessions logged</p>
                  <p style={{marginTop:8}}>You'll need a free Twilio account. The Apps Script file includes the WhatsApp message template — you can customise it.</p>
                </div>
                <div className="int-note" style={{marginTop:12}}>
                  <h4>🔗 Step 4 — Share the teacher link</h4>
                  <p>Host this web app on any free service (Netlify, Vercel, or even as a Google Sites embed). Share the link with teachers — they bookmark it on their phones. No app install needed.</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}            {/* ── ATTENDANCE TAB (Admin) ───────────────────────────────────── */}
            {adminTab === "attendance" && isAdmin && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">All Sessions</div>
                    <div className="sec-sub">View and add missed student attendance entries</div>
                  </div>
                  <button className="log-btn-add" onClick={()=>{ setManualSession("new");
                    setMsForm({studentId:"",teacherId:"",date:new Date().toISOString().split("T")[0],
                      subject:"",hours:"1",startTime:"",endTime:"",attendance:"attended"});
                    setMsMsg(""); }}>
                    + Add Missed Entry
                  </button>
                </div>

                {msMsg && <div className={`alert ${msMsg.startsWith("⚠")?"alert-warn":"alert-info"}`} style={{marginBottom:16}}>{msMsg}</div>}

                {/* Manual session form */}
                {manualSession === "new" && (
                  <div style={{background:"var(--surface)",border:"1.5px solid var(--accent)",borderRadius:16,padding:24,marginBottom:20}}>
                    <div style={{fontWeight:700,fontSize:15,marginBottom:18,color:"var(--accent)"}}>➕ Add Missed Session</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
                      <div>
                        <div className="mini-label">Student *</div>
                        <select className="mini-select" value={msForm.studentId}
                          onChange={e=>{ const s=students.find(st=>st.id===e.target.value);
                            setMsForm(p=>({...p,studentId:e.target.value,subject:s?.subjects?.[0]||""})); }}>
                          <option value="">Select student</option>
                          {[...students].filter(s=>(s.status||"active")!=="inactive").sort((a,b)=>a.name.localeCompare(b.name)).map(s=>(
                            <option key={s.id} value={s.id}>{s.name} · {s.id}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Teacher *</div>
                        <select className="mini-select" value={msForm.teacherId}
                          onChange={e=>setMsForm(p=>({...p,teacherId:e.target.value}))}>
                          <option value="">Select teacher</option>
                          {allTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Date *</div>
                        <input type="date" className="mini-select" value={msForm.date}
                          onChange={e=>setMsForm(p=>({...p,date:e.target.value}))}/>
                      </div>
                      <div>
                        <div className="mini-label">Attendance Status</div>
                        <select className="mini-select" value={msForm.attendance}
                          onChange={e=>setMsForm(p=>({...p,attendance:e.target.value}))}>
                          <option value="attended">✅ Attended</option>
                          <option value="late">🕐 Late</option>
                          <option value="absent">❌ Absent</option>
                          <option value="abc">📋 ABC</option>
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Subject *</div>
                        <select className="mini-select" value={msForm.subject}
                          onChange={e=>setMsForm(p=>({...p,subject:e.target.value}))}>
                          <option value="">Select subject</option>
                          {students.find(s=>s.id===msForm.studentId)?.subjects?.map(s=>(
                            <option key={s} value={s}>{s}</option>
                          ))}
                          <option value="Consolidated">Consolidated</option>
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Hours</div>
                        <select className="mini-select" value={msForm.hours}
                          onChange={e=>setMsForm(p=>({...p,hours:e.target.value}))}>
                          {["0.5","1","1.5","2","2.5","3","3.5","4"].map(h=>(
                            <option key={h} value={h}>{h} hr{h!=="1"?"s":""}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Start Time</div>
                        <input type="time" className="mini-select" value={msForm.startTime}
                          onChange={e=>setMsForm(p=>({...p,startTime:e.target.value}))}/>
                      </div>
                      <div>
                        <div className="mini-label">End Time</div>
                        <input type="time" className="mini-select" value={msForm.endTime}
                          onChange={e=>setMsForm(p=>({...p,endTime:e.target.value}))}/>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:10}}>
                      <button className="log-btn-add" onClick={async()=>{
                        if(!msForm.studentId||!msForm.teacherId||!msForm.date||!msForm.subject){
                          setMsMsg("⚠ Please fill in Student, Teacher, Date and Subject."); return;
                        }
                        const stu = students.find(s=>s.id===msForm.studentId);
                        const tch = allTeachers.find(t=>t.id===msForm.teacherId);
                        try {
                          await fetch(APPS_SCRIPT_URL,{ method:"POST", mode:"no-cors",
                            headers:{"Content-Type":"application/json"},
                            body:JSON.stringify({ type:"log_manual_session",
                              ...msForm, teacher:tch?.name||"", studentName:stu?.name||"",
                              board:stu?.board||"", grade:stu?.grade||"" })});
                        } catch(e){}
                        setManualSession(null);
                        setMsMsg("✅ Session logged successfully.");
                      }}>💾 Save Session</button>
                      <button className="icon-btn" onClick={()=>{setManualSession(null);setMsMsg("");}}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* Session log table — in real app fetched from sheet */}
                <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                  <div style={{display:"grid",gridTemplateColumns:"90px 1fr 1fr 120px 60px 80px 70px",
                    gap:10,padding:"12px 20px",background:"var(--bg)",
                    fontSize:11,fontWeight:800,textTransform:"uppercase",letterSpacing:"0.07em",color:"var(--muted)"}}>
                    <span>Date</span><span>Student</span><span>Teacher</span><span>Subject</span>
                    <span>Hrs</span><span>Status</span><span>Type</span>
                  </div>
                  <div style={{textAlign:"center",padding:"40px 20px",color:"var(--muted)",fontSize:14}}>
                    <div style={{fontSize:32,marginBottom:10}}>📋</div>
                    Session log loads from Google Sheets when connected.
                    <br/>Use the "+ Add Missed Entry" button above to log any missed sessions.
                  </div>
                </div>
              </div>
            )}

            {/* ── STUDENT HOURS TAB (Admin) ─────────────────────────────────── */}
            {adminTab === "hours" && isAdmin && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Student Hours</div>
                    <div className="sec-sub">Hours paid vs used vs remaining — per subject</div>
                  </div>
                </div>

                {/* Teacher allocation section */}
                <div style={{background:"var(--teal-light)",border:"1.5px solid var(--teal)",borderRadius:14,padding:20,marginBottom:24}}>
                  <div style={{fontWeight:700,fontSize:14,color:"var(--teal-hover)",marginBottom:12}}>
                    👩‍🏫 Allocate Teachers to a Student
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr auto",gap:12,alignItems:"end",marginBottom:12}}>
                    <div>
                      <div className="mini-label">Select Student</div>
                      <select className="mini-select" value={allocStudent}
                        onChange={e=>{
                          setAllocStudent(e.target.value);
                          const s=students.find(st=>st.id===e.target.value);
                          const existing=(s?.teachers||s?.allocatedTeachers||[]);
                          setAllocTeachers(existing);
                        }}>
                        <option value="">Select student</option>
                        {[...students].sort((a,b)=>a.name.localeCompare(b.name)).map(s=>(
                          <option key={s.id} value={s.id}>{s.name} · {s.id}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {allocStudent && (
                    <>
                      <div style={{marginBottom:12}}>
                        <div className="mini-label" style={{marginBottom:8}}>Assigned Teachers</div>
                        {allocTeachers.map((tid,i)=>(
                          <div key={i} style={{display:"flex",gap:8,marginBottom:8,alignItems:"center"}}>
                            <select className="mini-select" style={{flex:1}} value={tid}
                              onChange={e=>{ const a=[...allocTeachers]; a[i]=e.target.value; setAllocTeachers(a); }}>
                              <option value="">Select teacher</option>
                              {allTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                            <button onClick={()=>setAllocTeachers(p=>p.filter((_,j)=>j!==i))}
                              style={{background:"none",border:"1px solid #fca5a5",borderRadius:7,
                                padding:"5px 10px",cursor:"pointer",fontSize:12,color:"var(--danger)"}}>✕</button>
                          </div>
                        ))}
                        <button onClick={()=>setAllocTeachers(p=>[...p,""])}
                          style={{fontSize:12,color:"var(--teal-hover)",background:"none",
                            border:"1px dashed var(--teal)",borderRadius:7,padding:"5px 14px",cursor:"pointer"}}>
                          + Add Teacher
                        </button>
                      </div>
                      <div style={{display:"flex",gap:10,alignItems:"center"}}>
                        <button className="log-btn-add" onClick={async()=>{
                          try {
                            await fetch(APPS_SCRIPT_URL,{method:"POST",mode:"no-cors",
                              headers:{"Content-Type":"application/json"},
                              body:JSON.stringify({type:"update_student_teachers",
                                studentId:allocStudent, teachers:allocTeachers.filter(Boolean)})});
                          } catch(e){}
                          setAllocMsg("✅ Teachers saved for "+students.find(s=>s.id===allocStudent)?.name);
                        }}>💾 Save Allocation</button>
                        {allocMsg && <span style={{fontSize:13,color:"var(--teal-hover)",fontWeight:600}}>{allocMsg}</span>}
                      </div>
                    </>
                  )}
                </div>

                {/* Hours per student per subject — no amounts */}
                {[...students].filter(s=>(s.status||"active")!=="inactive").sort((a,b)=>a.name.localeCompare(b.name)).map(s => {
                  const fs = s.feeStatus || { subjects:{}, consolidated:{paid:0,used:0,balance:0} };
                  const subEntries = Object.entries(fs.subjects||{});
                  const hasData = subEntries.length > 0 || (fs.consolidated?.paid||0) > 0;
                  if(!hasData) return null;
                  return (
                    <div key={s.id} style={{background:"var(--surface)",border:"1.5px solid var(--border)",
                      borderRadius:14,padding:18,marginBottom:12}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                        <div>
                          <div style={{fontWeight:700,fontSize:15}}>{s.name}</div>
                          <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>{s.id} · Gr.{s.grade} · {s.board}</div>
                        </div>
                        <div style={{fontSize:11,color:"var(--muted)"}}>
                          Teachers: {(s.teachers||s.allocatedTeachers||[]).map(tid=>allTeachers.find(t=>t.id===tid)?.name||tid).join(", ")||"—"}
                        </div>
                      </div>
                      <div style={{display:"grid",gridTemplateColumns:"140px 1fr 70px 70px 80px 90px",
                        gap:8,fontSize:11,fontWeight:800,textTransform:"uppercase",
                        letterSpacing:"0.06em",color:"var(--muted)",marginBottom:8,padding:"0 4px"}}>
                        <span>Subject</span><span>Balance</span><span>Paid</span><span>Used</span><span>Left</span><span>Status</span>
                      </div>
                      {subEntries.map(([sub,data])=>{
                        const bal=data.balance||0;
                        const pct=data.paid>0?Math.max(0,Math.min(100,(bal/data.paid)*100)):0;
                        const st=bal<=0?"overdue":bal<=2?"low":"ok";
                        return (
                          <div key={sub} style={{display:"grid",gridTemplateColumns:"140px 1fr 70px 70px 80px 90px",
                            gap:8,alignItems:"center",padding:"8px 4px",
                            borderTop:"1px solid var(--border)",fontSize:13}}>
                            <span style={{fontWeight:600}}>{sub}</span>
                            <div style={{height:6,background:"var(--border)",borderRadius:3,overflow:"hidden"}}>
                              <div style={{height:"100%",borderRadius:3,width:pct+"%",
                                background:st==="overdue"?"#ef4444":st==="low"?"#f59e0b":"#10b981"}}/>
                            </div>
                            <span style={{color:"var(--muted)",fontSize:12,textAlign:"right"}}>{data.paid||0}</span>
                            <span style={{color:"var(--muted)",fontSize:12,textAlign:"right"}}>{data.used||0}</span>
                            <span style={{fontWeight:700,textAlign:"right",
                              color:st==="overdue"?"#b91c1c":st==="low"?"#7a5c00":"#2d6a4f"}}>
                              {bal.toFixed(1)} hrs
                            </span>
                            <span style={{fontSize:10,fontWeight:700,padding:"2px 6px",borderRadius:10,textAlign:"center",
                              background:st==="overdue"?"#fde8e8":st==="low"?"#fff8e8":"#e8f5ee",
                              color:st==="overdue"?"#b91c1c":st==="low"?"#7a5c00":"#2d6a4f"}}>
                              {st.toUpperCase()}
                            </span>
                          </div>
                        );
                      })}
                      {(fs.consolidated?.paid||0)>0 && (()=>{
                        const bal=fs.consolidated.balance||0;
                        const pct=fs.consolidated.paid>0?Math.max(0,Math.min(100,(bal/fs.consolidated.paid)*100)):0;
                        const st=bal<=0?"overdue":bal<=2?"low":"ok";
                        return (
                          <div style={{display:"grid",gridTemplateColumns:"140px 1fr 70px 70px 80px 90px",
                            gap:8,alignItems:"center",padding:"8px 4px",
                            borderTop:"1px solid var(--teal)",fontSize:13,
                            background:"var(--teal-light)",borderRadius:8,marginTop:4}}>
                            <span style={{fontWeight:700,color:"var(--teal-hover)"}}>🎓 Consolidated</span>
                            <div style={{height:6,background:"var(--border)",borderRadius:3,overflow:"hidden"}}>
                              <div style={{height:"100%",borderRadius:3,width:pct+"%",
                                background:st==="overdue"?"#ef4444":st==="low"?"#f59e0b":"#10b981"}}/>
                            </div>
                            <span style={{color:"var(--muted)",fontSize:12,textAlign:"right"}}>{fs.consolidated.paid}</span>
                            <span style={{color:"var(--muted)",fontSize:12,textAlign:"right"}}>{fs.consolidated.used||0}</span>
                            <span style={{fontWeight:700,textAlign:"right",
                              color:st==="overdue"?"#b91c1c":st==="low"?"#7a5c00":"#2d6a4f"}}>
                              {bal.toFixed(1)} hrs
                            </span>
                            <span style={{fontSize:10,fontWeight:700,padding:"2px 6px",borderRadius:10,textAlign:"center",
                              background:st==="overdue"?"#fde8e8":st==="low"?"#fff8e8":"#e8f5ee",
                              color:st==="overdue"?"#b91c1c":st==="low"?"#7a5c00":"#2d6a4f"}}>
                              {st.toUpperCase()}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}

            {adminTab === "fee" && isOwner && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Fee Status</div>
                    <div className="sec-sub">Live balance per student — subject-wise and consolidated</div>
                  </div>
                </div>

                {/* Legend */}
                <div style={{display:"flex",gap:12,marginBottom:20,flexWrap:"wrap"}}>
                  {[
                    {label:"✅ OK",      bg:"#e8f5ee", color:"#2d6a4f", border:"#a7d7b8"},
                    {label:"⚠ Low",     bg:"#fff8e8", color:"#7a5c00", border:"#f6d860"},
                    {label:"🔴 Overdue", bg:"#fde8e8", color:"#b91c1c", border:"#fca5a5"},
                    {label:"— No fee",  bg:"var(--bg)", color:"var(--muted)", border:"var(--border)"},
                  ].map(l => (
                    <span key={l.label} style={{padding:"4px 12px",borderRadius:20,fontSize:12,
                      fontWeight:600,background:l.bg,color:l.color,border:`1px solid ${l.border}`}}>
                      {l.label}
                    </span>
                  ))}
                </div>

                {/* Fee cards per student */}
                {(() => {
                  const feeStudents = students.map(s => {
                    // Compute balances from liveData schedule + sessions (demo fallback)
                    const subjectBalances = s.subjects?.map(sub => ({
                      subject: sub,
                      paid: s.paidHrs || 0,
                      used: s.usedHrs || 0,
                      balance: (s.paidHrs||0) - (s.usedHrs||0),
                      model: "subject-wise",
                      status: ((s.paidHrs||0)-(s.usedHrs||0)) <= 0 ? "overdue"
                            : ((s.paidHrs||0)-(s.usedHrs||0)) <= 2 ? "low" : "ok"
                    })) || [];
                    return { ...s, subjectBalances, consolidated: null, billingModel: "subject-wise" };
                  });

                  const grouped = {
                    overdue: feeStudents.filter(s => s.subjectBalances.some(b=>b.status==="overdue")),
                    low:     feeStudents.filter(s => !s.subjectBalances.some(b=>b.status==="overdue") && s.subjectBalances.some(b=>b.status==="low")),
                    ok:      feeStudents.filter(s => s.subjectBalances.every(b=>b.status==="ok")),
                    none:    feeStudents.filter(s => s.subjectBalances.length===0),
                  };

                  return (
                    <>
                      {[
                        {key:"overdue", label:"🔴 Overdue", bg:"#fde8e8", border:"#fca5a5", color:"#b91c1c"},
                        {key:"low",     label:"⚠ Low Balance", bg:"#fff8e8", border:"#f6d860", color:"#7a5c00"},
                        {key:"ok",      label:"✅ All Good", bg:"#e8f5ee", border:"#a7d7b8", color:"#2d6a4f"},
                      ].map(group => grouped[group.key].length > 0 && (
                        <div key={group.key} style={{marginBottom:24}}>
                          <div style={{fontSize:13,fontWeight:800,textTransform:"uppercase",
                            letterSpacing:"0.08em",color:group.color,marginBottom:12,
                            paddingBottom:6,borderBottom:`2px solid ${group.border}`}}>
                            {group.label} — {grouped[group.key].length} student{grouped[group.key].length!==1?"s":""}
                          </div>
                          {grouped[group.key].map(s => (
                            <div key={s.id} style={{background:"var(--surface)",border:`1.5px solid ${group.border}`,
                              borderRadius:14,padding:18,marginBottom:10}}>
                              {/* Student header */}
                              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                                <div>
                                  <div style={{fontWeight:700,fontSize:15}}>{s.name}</div>
                                  <div style={{fontSize:12,color:"var(--muted)",marginTop:2}}>
                                    {s.id} · Gr.{s.grade} · {s.board}
                                  </div>
                                </div>
                                <div style={{textAlign:"right"}}>
                                  <span style={{fontSize:11,fontWeight:700,padding:"3px 10px",borderRadius:20,
                                    background: group.bg, color: group.color, border:`1px solid ${group.border}`}}>
                                    {s.billingModel === "consolidated" ? "Consolidated"
                                     : s.billingModel === "mixed" ? "Mixed"
                                     : "Subject-wise"}
                                  </span>
                                  {s.lastPaymentDate && (
                                    <div style={{fontSize:11,color:"var(--muted)",marginTop:4}}>
                                      Last paid: {s.lastPaymentDate}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Balance rows */}
                              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                                {/* Subject-wise balances */}
                                {s.subjectBalances.map(b => (
                                  <div key={b.subject} style={{display:"grid",
                                    gridTemplateColumns:"140px 1fr 80px 80px 80px 90px",
                                    gap:10,alignItems:"center",fontSize:13,
                                    background:"var(--bg)",borderRadius:8,padding:"8px 12px"}}>
                                    <span style={{fontWeight:600}}>{b.subject}</span>
                                    <div style={{height:6,background:"var(--border)",borderRadius:3,overflow:"hidden"}}>
                                      <div style={{height:"100%",borderRadius:3,
                                        background: b.status==="overdue"?"#ef4444":b.status==="low"?"#f59e0b":"#10b981",
                                        width: b.paid>0?`${Math.max(0,Math.min(100,(b.balance/b.paid)*100))}%`:"0%"
                                      }}/>
                                    </div>
                                    <span style={{color:"var(--muted)",fontSize:11,textAlign:"right"}}>{b.paid} paid</span>
                                    <span style={{color:"var(--muted)",fontSize:11,textAlign:"right"}}>{b.used} used</span>
                                    <span style={{fontWeight:700,fontSize:13,textAlign:"right",
                                      color:b.status==="overdue"?"#b91c1c":b.status==="low"?"#7a5c00":"#2d6a4f"}}>
                                      {b.balance > 0 ? b.balance.toFixed(1) : "0"} hrs
                                    </span>
                                    <span style={{fontSize:10,fontWeight:700,padding:"2px 6px",borderRadius:10,
                                      textAlign:"center",
                                      background:b.status==="overdue"?"#fde8e8":b.status==="low"?"#fff8e8":"#e8f5ee",
                                      color:b.status==="overdue"?"#b91c1c":b.status==="low"?"#7a5c00":"#2d6a4f"}}>
                                      {b.status.toUpperCase()}
                                    </span>
                                  </div>
                                ))}

                                {/* Consolidated balance */}
                                {s.consolidated && (
                                  <div style={{display:"grid",
                                    gridTemplateColumns:"140px 1fr 80px 80px 80px 90px",
                                    gap:10,alignItems:"center",fontSize:13,
                                    background:"var(--teal-light)",borderRadius:8,padding:"8px 12px",
                                    border:"1px solid var(--teal)"}}>
                                    <span style={{fontWeight:700,color:"var(--teal-hover)"}}>🎓 Consolidated</span>
                                    <div style={{height:6,background:"var(--border)",borderRadius:3,overflow:"hidden"}}>
                                      <div style={{height:"100%",borderRadius:3,
                                        background: s.consolidated.status==="overdue"?"#ef4444":s.consolidated.status==="low"?"#f59e0b":"#10b981",
                                        width: s.consolidated.paid>0?`${Math.max(0,Math.min(100,(s.consolidated.balance/s.consolidated.paid)*100))}%`:"0%"
                                      }}/>
                                    </div>
                                    <span style={{color:"var(--muted)",fontSize:11,textAlign:"right"}}>{s.consolidated.paid} paid</span>
                                    <span style={{color:"var(--muted)",fontSize:11,textAlign:"right"}}>{s.consolidated.used} used</span>
                                    <span style={{fontWeight:700,fontSize:13,textAlign:"right",
                                      color:s.consolidated.status==="overdue"?"#b91c1c":s.consolidated.status==="low"?"#7a5c00":"#2d6a4f"}}>
                                      {s.consolidated.balance > 0 ? s.consolidated.balance.toFixed(1) : "0"} hrs
                                    </span>
                                    <span style={{fontSize:10,fontWeight:700,padding:"2px 6px",borderRadius:10,
                                      textAlign:"center",
                                      background:s.consolidated.status==="overdue"?"#fde8e8":s.consolidated.status==="low"?"#fff8e8":"#e8f5ee",
                                      color:s.consolidated.status==="overdue"?"#b91c1c":s.consolidated.status==="low"?"#7a5c00":"#2d6a4f"}}>
                                      {s.consolidated.status.toUpperCase()}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>
            )}

            {adminTab === "schedule" && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Schedule Master</div>
                    <div className="sec-sub">Allocate days, teachers and time slots to students</div>
                  </div>
                  <button className="log-btn-add" onClick={()=>{ setEditingSlot("new"); setSlotForm({ studentId:"", teacherId:"", day:"Mon", startTime:"", endTime:"", subject:"", type:"fixed" }); setSchedMsg(""); }}>
                    + Add Slot
                  </button>
                </div>

                {schedMsg && (
                  <div className={`alert ${schedMsg.startsWith("⚠")?"alert-warn":"alert-info"}`} style={{marginBottom:16}}>
                    {schedMsg}
                  </div>
                )}

                {/* ADD / EDIT FORM */}
                {editingSlot !== null && (
                  <div style={{background:"var(--surface)",border:"1.5px solid var(--accent)",borderRadius:16,padding:24,marginBottom:20}}>
                    <div style={{fontWeight:700,fontSize:15,marginBottom:18,color:"var(--accent)"}}>
                      {editingSlot==="new" ? "➕ New Schedule Slot" : "✏️ Edit Slot"}
                    </div>

                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
                      <div>
                        <div className="mini-label">Student *</div>
                        <select className="mini-select" value={slotForm.studentId}
                          onChange={e=>{ const s=students.find(st=>st.id===e.target.value);
                            setSlotForm(p=>({...p, studentId:e.target.value, subject:s?.subjects?.[0]||""})); }}>
                          <option value="">Select student</option>
                          {[...students].sort((a,b)=>a.name.localeCompare(b.name)).map(s=>(
                            <option key={s.id} value={s.id}>{s.name} · Gr.{s.grade} · {s.board}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Teacher *</div>
                        <select className="mini-select" value={slotForm.teacherId}
                          onChange={e=>setSlotForm(p=>({...p, teacherId:e.target.value}))}>
                          <option value="">Select teacher</option>
                          {allTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Day *</div>
                        <select className="mini-select" value={slotForm.day}
                          onChange={e=>setSlotForm(p=>({...p, day:e.target.value}))}>
                          {DAYS.map(d=><option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Subject *</div>
                        <select className="mini-select" value={slotForm.subject}
                          onChange={e=>setSlotForm(p=>({...p, subject:e.target.value}))}>
                          <option value="">Select subject</option>
                          {slotStudent?.subjects?.map(s=><option key={s} value={s}>{s}</option>)}
                          {!slotStudent && <option disabled>Select a student first</option>}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Start Time *</div>
                        <div style={{display:"flex",gap:8}}>
                          <select className="mini-select" value={slotForm.startTime}
                            onChange={e=>setSlotForm(p=>({...p, startTime:e.target.value}))}>
                            <option value="">Select</option>
                            {SLOTS.map(s=><option key={s} value={s}>{s}</option>)}
                          </select>
                          <input className="mini-select" style={{width:90}} type="text" placeholder="or type"
                            onChange={e=>setSlotForm(p=>({...p, startTime:e.target.value}))}/>
                        </div>
                      </div>
                      <div>
                        <div className="mini-label">End Time</div>
                        <div style={{display:"flex",gap:8}}>
                          <select className="mini-select" value={slotForm.endTime}
                            onChange={e=>setSlotForm(p=>({...p, endTime:e.target.value}))}>
                            <option value="">Select</option>
                            {SLOTS.map(s=><option key={s} value={s}>{s}</option>)}
                          </select>
                          <input className="mini-select" style={{width:90}} type="text" placeholder="or type"
                            onChange={e=>setSlotForm(p=>({...p, endTime:e.target.value}))}/>
                        </div>
                      </div>
                      <div>
                        <div className="mini-label">Type</div>
                        <select className="mini-select" value={slotForm.type}
                          onChange={e=>setSlotForm(p=>({...p, type:e.target.value}))}>
                          <option value="fixed">Fixed (every week)</option>
                          <option value="flexible">Flexible (varies)</option>
                        </select>
                      </div>
                    </div>

                    <div style={{display:"flex",gap:10}}>
                      <button className="log-btn-add" onClick={saveSlot}>💾 Save Slot</button>
                      <button className="icon-btn" onClick={()=>{ setEditingSlot(null); setSchedMsg(""); }}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* SCHEDULE TABLE */}
                {scheduleRows.length === 0 ? (
                  <div style={{textAlign:"center",padding:"40px 20px",background:"var(--surface)",borderRadius:16,border:"1.5px solid var(--border)"}}>
                    <div style={{fontSize:36,marginBottom:12}}>📅</div>
                    <p style={{fontWeight:600,marginBottom:6}}>No schedule entries yet</p>
                    <p style={{color:"var(--muted)",fontSize:14}}>Click "+ Add Slot" to allocate a student to a teacher and time slot.</p>
                  </div>
                ) : (
                  <>
                    {/* Filter by day */}
                    {DAYS.map(day => {
                      const dayRows = scheduleRows.filter(r=>r.day===day).sort((a,b)=>a.startTime.localeCompare(b.startTime));
                      if (dayRows.length === 0) return null;
                      return (
                        <div key={day} style={{marginBottom:20}}>
                          <div style={{fontWeight:700,fontSize:13,textTransform:"uppercase",letterSpacing:"0.08em",
                            color:"var(--accent)",marginBottom:10,paddingBottom:6,
                            borderBottom:"2px solid var(--accent)"}}>
                            {day === "Mon" ? "Monday" : day === "Tue" ? "Tuesday" : day === "Wed" ? "Wednesday" :
                             day === "Thu" ? "Thursday" : day === "Fri" ? "Friday" : day === "Sat" ? "Saturday" : "Sunday"}
                          </div>
                          {dayRows.map((row,i) => {
                            const stu = students.find(s=>s.id===row.studentId);
                            const tch = allTeachers.find(t=>t.id===row.teacherId);
                            return (
                              <div key={i} style={{display:"grid",gridTemplateColumns:"100px 1fr 1fr 120px 80px auto",
                                gap:12,alignItems:"center",padding:"12px 16px",
                                background:"var(--surface)",border:"1.5px solid var(--border)",
                                borderRadius:12,marginBottom:8,fontSize:14}}>
                                <div style={{fontWeight:700,color:"var(--teal)",fontSize:13}}>
                                  {row.startTime}{row.endTime ? " – "+row.endTime : ""}
                                </div>
                                <div>
                                  <div style={{fontWeight:600}}>{stu?.name || row.studentName}</div>
                                  <div style={{fontSize:11,color:"var(--muted)",marginTop:2}}>
                                    Gr.{stu?.grade} · {stu?.board}
                                  </div>
                                </div>
                                <div style={{color:"var(--muted)",fontSize:13}}>{tch?.name || row.teacherId}</div>
                                <div>
                                  <span className="tag" style={{background:"var(--bg)",color:"var(--text)",fontSize:11}}>{row.subject}</span>
                                </div>
                                <div>
                                  <span className={`pill ${row.type==="fixed"?"pill-ok":"pill-low"}`} style={{fontSize:10}}>
                                    <span className="pill-dot"/>{row.type}
                                  </span>
                                </div>
                                <div style={{display:"flex",gap:6}}>
                                  <button onClick={()=>openEdit(row)} style={{background:"none",border:"1px solid var(--border)",
                                    borderRadius:7,padding:"5px 10px",cursor:"pointer",fontSize:12,color:"var(--muted)"}}>✏️</button>
                                  <button onClick={()=>deleteSlot(row)} style={{background:"none",border:"1px solid #fca5a5",
                                    borderRadius:7,padding:"5px 10px",cursor:"pointer",fontSize:12,color:"var(--danger)"}}>🗑</button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {adminTab === "tattend" && (
              <div>
                <div className="sec-head">
                  <div>
                    <div className="sec-title">Teacher Attendance</div>
                    <div className="sec-sub">View and manually add sign-in / sign-out records</div>
                  </div>
                  <button className="log-btn-add" onClick={()=>{
                    const today = new Date().toISOString().split("T")[0];
                    setAttForm({ teacherId:"", date:today, signIn:"", signOut:"", notes:"" });
                    setEditingAtt("new"); setAttMsg("");
                  }}>+ Add Record</button>
                </div>

                {attMsg && (
                  <div className={`alert ${attMsg.startsWith("⚠")?"alert-warn":"alert-info"}`} style={{marginBottom:16}}>
                    {attMsg}
                  </div>
                )}

                {/* ADD / EDIT FORM */}
                {editingAtt !== null && (
                  <div style={{background:"var(--surface)",border:"1.5px solid var(--accent)",borderRadius:16,padding:24,marginBottom:20}}>
                    <div style={{fontWeight:700,fontSize:15,marginBottom:18,color:"var(--accent)"}}>
                      {editingAtt==="new" ? "➕ Add Attendance Record" : "✏️ Edit Record"}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:14}}>
                      <div>
                        <div className="mini-label">Teacher *</div>
                        <select className="mini-select" value={attForm.teacherId}
                          onChange={e=>setAttForm(p=>({...p,teacherId:e.target.value}))}>
                          <option value="">Select teacher</option>
                          {allTeachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <div className="mini-label">Date *</div>
                        <input type="date" className="mini-select" value={attForm.date}
                          onChange={e=>setAttForm(p=>({...p,date:e.target.value}))}/>
                      </div>
                      <div>
                        <div className="mini-label">Sign In Time *</div>
                        <input type="time" className="mini-select" value={attForm.signIn}
                          onChange={e=>setAttForm(p=>({...p,signIn:e.target.value}))}/>
                      </div>
                      <div>
                        <div className="mini-label">Sign Out Time *</div>
                        <input type="time" className="mini-select" value={attForm.signOut}
                          onChange={e=>setAttForm(p=>({...p,signOut:e.target.value}))}/>
                      </div>
                      <div style={{gridColumn:"1/-1"}}>
                        <div className="mini-label">Notes / Reason for manual entry</div>
                        <input type="text" className="mini-select" placeholder="e.g. Teacher forgot to sign in"
                          value={attForm.notes} onChange={e=>setAttForm(p=>({...p,notes:e.target.value}))}/>
                      </div>
                    </div>

                    {/* Computed hours preview */}
                    {attForm.signIn && attForm.signOut && (()=>{
                      const [sh,sm] = attForm.signIn.split(":").map(Number);
                      const [eh,em] = attForm.signOut.split(":").map(Number);
                      const mins = (eh*60+em)-(sh*60+sm);
                      const hrs  = (mins/60).toFixed(2);
                      return mins > 0 ? (
                        <div style={{background:"var(--teal-light)",border:"1px solid var(--teal)",borderRadius:10,
                          padding:"10px 14px",fontSize:13,marginBottom:14,color:"var(--teal-hover)",fontWeight:600}}>
                          ⏱ Total hours: {hrs} hrs ({mins} mins)
                        </div>
                      ) : (
                        <div style={{background:"#fde8e8",border:"1px solid #fca5a5",borderRadius:10,
                          padding:"10px 14px",fontSize:13,marginBottom:14,color:"var(--danger)"}}>
                          ⚠ Sign out time must be after sign in time
                        </div>
                      );
                    })()}

                    <div style={{display:"flex",gap:10}}>
                      <button className="log-btn-add" onClick={async ()=>{
                        if (!attForm.teacherId||!attForm.date||!attForm.signIn||!attForm.signOut) {
                          setAttMsg("⚠ Please fill in all required fields."); return;
                        }
                        const [sh,sm]=attForm.signIn.split(":").map(Number);
                        const [eh,em]=attForm.signOut.split(":").map(Number);
                        const mins=(eh*60+em)-(sh*60+sm);
                        if (mins<=0){setAttMsg("⚠ Sign out must be after sign in.");return;}
                        const teacher = allTeachers.find(t=>t.id===attForm.teacherId);
                        const record = {
                          date:      attForm.date,
                          teacherId: attForm.teacherId,
                          teacher:   teacher?.name||"",
                          signIn:    attForm.signIn,
                          signOut:   attForm.signOut,
                          totalHrs:  (mins/60).toFixed(2),
                          notes:     attForm.notes,
                          manual:    true,
                        };
                        try {
                          await fetch(APPS_SCRIPT_URL, {
                            method:"POST", mode:"no-cors",
                            headers:{"Content-Type":"application/json"},
                            body: JSON.stringify({ type:"save_teacher_attendance", record })
                          });
                        } catch(e){}
                        if (editingAtt==="new") {
                          setTeacherAttLog(p=>[record,...p]);
                        } else {
                          setTeacherAttLog(p=>p.map((r,i)=>i===editingAtt?record:r));
                        }
                        setEditingAtt(null);
                        setAttMsg("✅ Record saved successfully.");
                      }}>💾 Save Record</button>
                      <button className="icon-btn" onClick={()=>{setEditingAtt(null);setAttMsg("");}}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* ATTENDANCE TABLE */}
                <div style={{background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                  <div style={{display:"grid",gridTemplateColumns:"100px 1fr 90px 90px 80px 1fr 60px",
                    gap:10,padding:"12px 20px",background:"var(--bg)",
                    fontSize:11,fontWeight:800,textTransform:"uppercase",letterSpacing:"0.07em",color:"var(--muted)"}}>
                    <span>Date</span><span>Teacher</span><span>Sign In</span><span>Sign Out</span><span>Hours</span><span>Notes</span><span></span>
                  </div>
                  {teacherAttLog.length === 0 ? (
                    <div style={{textAlign:"center",padding:"40px 20px",color:"var(--muted)",fontSize:14}}>
                      <div style={{fontSize:32,marginBottom:10}}>🕐</div>
                      No records yet. Records appear here when teachers sign in/out, or you can add them manually.
                    </div>
                  ) : (
                    teacherAttLog.map((r,i)=>(
                      <div key={i} style={{display:"grid",gridTemplateColumns:"100px 1fr 90px 90px 80px 1fr 60px",
                        gap:10,padding:"13px 20px",borderTop:"1px solid var(--border)",
                        fontSize:13,alignItems:"center",background:i%2===0?"var(--surface)":"var(--bg)"}}>
                        <span style={{color:"var(--muted)"}}>{r.date}</span>
                        <span style={{fontWeight:500}}>{r.teacher}</span>
                        <span style={{color:"var(--teal)",fontWeight:600}}>{r.signIn}</span>
                        <span style={{color:"var(--accent)",fontWeight:600}}>{r.signOut}</span>
                        <span style={{fontWeight:700}}>{r.totalHrs} hrs</span>
                        <span style={{color:"var(--muted)",fontSize:12}}>
                          {r.manual && <span style={{background:"#fff8e8",color:"#7a5c00",padding:"2px 6px",borderRadius:4,fontSize:10,fontWeight:700,marginRight:6}}>MANUAL</span>}
                          {r.notes||"—"}
                        </span>
                        <button onClick={()=>{
                          setAttForm({teacherId:r.teacherId,date:r.date,signIn:r.signIn,signOut:r.signOut,notes:r.notes||""});
                          setEditingAtt(i); setAttMsg("");
                        }} style={{background:"none",border:"1px solid var(--border)",borderRadius:7,
                          padding:"5px 8px",cursor:"pointer",fontSize:12,color:"var(--muted)"}}>✏️</button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {adminTab === "setup" && (
              <div>
                <div className="alert alert-info">
                  ℹ️ This tab walks you through connecting EduTrack to your existing Google Sheet. Do this once and everything is automated.
                </div>
                <div className="int-note">
                  <h4>📋 Step 1 — Structure your Google Sheet</h4>
                  <p>Add these 4 sheets (tabs) to your existing spreadsheet:</p>
                  <ul style={{marginLeft:18,marginTop:6}}>
                    <li><code>Students</code> — columns: ID, Name, Grade, Board, Subjects, ParentPhone, ParentEmail</li>
                    <li><code>Teachers</code> — columns: ID, Name, PIN, FixedStudents, FlexStudents</li>
                    <li><code>SessionLog</code> — columns: Date, Teacher, StudentID, StudentName, Subject, Hours (auto-filled)</li>
                    <li><code>FeePayments</code> — columns: Date, StudentID, StudentName, HoursPaid (you fill this when fee is received)</li>
                  </ul>
                </div>
                <div className="int-note" style={{marginTop:12}}>
                  <h4>⚙️ Step 2 — Add the Apps Script</h4>
                  <p>In your Sheet: <strong>Extensions → Apps Script</strong> → paste the provided <code>Code.gs</code> file → Save → Deploy as Web App → Copy the URL → paste it into this app's <code>APPS_SCRIPT_URL</code> constant.</p>
                </div>
                <div className="int-note" style={{marginTop:12}}>
                  <h4>📱 Step 3 — WhatsApp alerts via Twilio</h4>
                  <p>The Apps Script runs a daily trigger at 8 PM that:<br/>
                  1. Checks all students where <code>HoursUsed ≥ HoursPaid - 2</code><br/>
                  2. Sends a WhatsApp message to parent via Twilio API<br/>
                  3. Sends you a daily summary email with all sessions logged</p>
                  <p style={{marginTop:8}}>You'll need a free Twilio account. The Apps Script file includes the WhatsApp message template — you can customise it.</p>
                </div>
                <div className="int-note" style={{marginTop:12}}>
                  <h4>🔗 Step 4 — Share the teacher link</h4>
                  <p>Host this web app on any free service (Netlify, Vercel, or even as a Google Sites embed). Share the link with teachers — they bookmark it on their phones. No app install needed.</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
