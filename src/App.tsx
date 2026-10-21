import React from "react";
import { 
  listenToStudents, 
  listenToClasses, 
  listenToAttendance, 
  listenToSettings, 
  listenToNotifications,
  listenToJustifications,
  dbSaveClass,
  dbDeleteClass,
  dbSaveStudent,
  dbDeleteStudent,
  dbSaveAttendance,
  dbSaveAttendanceBatch,
  dbSaveSettings,
  dbAddNotification,
  dbSaveJustification,
  getLocalData,
  setLocalData
} from "./dbStore";
import { 
  Student, 
  Class, 
  Attendance, 
  Setting, 
  Notification, 
  Justification, 
  Role, 
  AttendanceStatus,
  normalizeLevel,
  isLevelAllowed
} from "./types";

// Import custom views
import LoginView from "./components/LoginView";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import StudentsView from "./components/StudentsView";
import ClassesView from "./components/ClassesView";
import AttendanceView from "./components/AttendanceView";
import HistoryView from "./components/HistoryView";
import JustificationsView from "./components/JustificationsView";
import ReportsView from "./components/ReportsView";
import CommunicationView from "./components/CommunicationView";
import CalendarView from "./components/CalendarView";
import SettingsView from "./components/SettingsView";
import DirectorView from "./components/DirectorView";
import UsersManagementView from "./components/UsersManagementView";

export default function App() {
  
  // Realtime States
  const [students, setStudents] = React.useState<Student[]>([]);
  const [classes, setClasses] = React.useState<Class[]>([]);
  const [attendance, setAttendance] = React.useState<Attendance[]>([]);
  const [settings, setSettings] = React.useState<Setting>({
    schoolName: "Groupe Scolaire Générations Futures (GSGF)",
    phone: "+212 537 123 456",
    email: "contact@gsgenerationsfutures.ma",
    address: "Hay Riad, Rabat, Maroc",
    academicYear: "2026 / 2027",
    darkMode: true
  });
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [justifications, setJustifications] = React.useState<Justification[]>([]);

  // Navigation states with persistence to prevent unexpected resets
  const [activeTab, setActiveTabState] = React.useState<string>(() => {
    const saved = localStorage.getItem("gsgf_active_tab");
    if (saved) return saved;
    const r = localStorage.getItem("gsgf_current_user_role");
    return r === "Directeur" ? "directeur" : "dashboard";
  });

  const setActiveTab = React.useCallback((tab: string) => {
    localStorage.setItem("gsgf_active_tab", tab);
    setActiveTabState(tab);
  }, []);

  // User States (Initialized from local cache to sustain sessions)
  const [userEmail, setUserEmail] = React.useState<string>(() => localStorage.getItem("gsgf_current_user_email") || "");
  const [userName, setUserName] = React.useState<string>(() => localStorage.getItem("gsgf_current_user_name") || "");
  const [userRole, setUserRole] = React.useState<Role | null>(() => {
    const r = localStorage.getItem("gsgf_current_user_role");
    return r ? (r as Role) : null;
  });
  const [userLevel, setUserLevel] = React.useState<string>(() => localStorage.getItem("gsgf_current_user_level") || "ALL");
  const [userSubject, setUserSubject] = React.useState<string>(() => {
    try {
      const raw = localStorage.getItem("gsgf_user_data");
      if (raw) {
        const u = JSON.parse(raw);
        if (u.subject) return u.subject;
      }
    } catch {}
    return localStorage.getItem("gsgf_current_user_subject") || "";
  });
  const [userAssignedClasses, setUserAssignedClasses] = React.useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("gsgf_user_data");
      if (raw) {
        const u = JSON.parse(raw);
        if (Array.isArray(u.assignedClasses)) return u.assignedClasses;
      }
      const rawCl = localStorage.getItem("gsgf_current_user_classes");
      if (rawCl) return JSON.parse(rawCl);
    } catch {}
    return [];
  });

  // Real-time Firestore Subscriptions
  React.useEffect(() => {
    if (!userRole) return; // Wait until authenticated

    const unsubStudents = listenToStudents(setStudents);
    const unsubClasses = listenToClasses(setClasses);
    const unsubAttendance = listenToAttendance(setAttendance);
    const unsubSettings = listenToSettings(setSettings);
    const unsubNotifications = listenToNotifications(setNotifications);
    const unsubJustifications = listenToJustifications(setJustifications);

    return () => {
      unsubStudents();
      unsubClasses();
      unsubAttendance();
      unsubSettings();
      unsubNotifications();
      unsubJustifications();
    };
  }, [userRole]);

  // Auth actions
  const handleLoginSuccess = (
    email: string, 
    name: string, 
    role: Role, 
    schoolLevel?: string,
    token?: string,
    subject?: string,
    assignedClasses?: string[]
  ) => {
    const assignedLevel = schoolLevel || (role === Role.DIRECTEUR ? "ALL" : "PRIMAIRE");
    localStorage.setItem("gsgf_current_user_email", email);
    localStorage.setItem("gsgf_current_user_name", name);
    localStorage.setItem("gsgf_current_user_role", role);
    localStorage.setItem("gsgf_current_user_level", assignedLevel);
    if (subject) {
      localStorage.setItem("gsgf_current_user_subject", subject);
    } else {
      localStorage.removeItem("gsgf_current_user_subject");
    }
    if (assignedClasses && assignedClasses.length > 0) {
      localStorage.setItem("gsgf_current_user_classes", JSON.stringify(assignedClasses));
    } else {
      localStorage.removeItem("gsgf_current_user_classes");
    }
    
    setUserEmail(email);
    setUserName(name);
    setUserRole(role);
    setUserLevel(assignedLevel);
    setUserSubject(subject || "");
    setUserAssignedClasses(assignedClasses || []);
    
    setActiveTab("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("gsgf_auth_token");
    localStorage.removeItem("gsgf_user_data");
    localStorage.removeItem("gsgf_current_user_email");
    localStorage.removeItem("gsgf_current_user_name");
    localStorage.removeItem("gsgf_current_user_role");
    localStorage.removeItem("gsgf_current_user_level");
    localStorage.removeItem("gsgf_current_user_subject");
    localStorage.removeItem("gsgf_current_user_classes");
    localStorage.removeItem("gsgf_active_tab");
    
    setUserEmail("");
    setUserName("");
    setUserRole(null);
    setUserLevel("ALL");
    setUserSubject("");
    setUserAssignedClasses([]);
  };

  // State mutation wrappers linking to database
  const handleSaveClass = async (cl: Class) => {
    await dbSaveClass(cl);
    // Reload lists to synchronize views
    setClasses(getLocalData<Class[]>("gsgf_classes", []));
  };

  const handleDeleteClass = async (classId: string) => {
    await dbDeleteClass(classId);
    setClasses(getLocalData<Class[]>("gsgf_classes", []));
  };

  const handleSaveStudent = async (student: Student) => {
    await dbSaveStudent(student);
    setStudents(getLocalData<Student[]>("gsgf_students", []));
    setClasses(getLocalData<Class[]>("gsgf_classes", [])); // Count changed
  };

  const handleDeleteStudent = async (studentId: string) => {
    await dbDeleteStudent(studentId);
    setStudents(getLocalData<Student[]>("gsgf_students", []));
    setClasses(getLocalData<Class[]>("gsgf_classes", [])); // Count changed
  };

  const handleSaveAttendanceBatch = async (batch: Attendance[]) => {
    // Save batch at once using dbSaveAttendanceBatch to prevent duplicates and network congestion
    await dbSaveAttendanceBatch(batch);
    
    // Real data from storage
    const updatedAttendance = getLocalData<Attendance[]>("gsgf_attendance", []);
    const existingNotifs = getLocalData<Notification[]>("gsgf_notifications", []);
    const threshold = settings.absenceAlertThreshold || 3;

    // 1. Alert for incomplete roll call (appels non terminés)
    const unrecordedInBatch = batch.filter(item => item.status === AttendanceStatus.NOT_RECORDED);
    if (unrecordedInBatch.length > 0 && batch[0]) {
      const incompleteTitle = `Appel incomplet - ${batch[0].className} (Séance ${batch[0].session || 1})`;
      const alreadyAlerted = existingNotifs.some(n => n.title === incompleteTitle && n.date.startsWith(batch[0].date));
      if (!alreadyAlerted) {
        const notif: Notification = {
          notificationId: `notif_incomp_${Date.now()}_${batch[0].className}_s${batch[0].session || 1}`,
          title: incompleteTitle,
          message: `L'appel du ${batch[0].date} pour la séance ${batch[0].session || 1} (${batch[0].className}) compte ${unrecordedInBatch.length} élève(s) non saisi(s). L'appel demeure incomplet.`,
          date: new Date().toISOString(),
          type: "system"
        };
        await dbAddNotification(notif);
      }
    }

    // 2. Alert for absent students based on real absence events
    for (const item of batch) {
      if (item.status === AttendanceStatus.ABSENT || item.status === AttendanceStatus.UNJUSTIFIED) {
        const sessionNum = item.session || 1;
        const alertSessionTitle = `Alerte Absence - ${item.studentName} (Séance ${sessionNum})`;
        
        // Prevent duplicate alerts for the same student + date + session
        const alreadySentForSession = existingNotifs.some(
          n => n.sentToEmail === item.studentId && n.title === alertSessionTitle && n.date.startsWith(item.date)
        );

        if (!alreadySentForSession && settings.automaticAlerts !== false) {
          const autoSms: Notification = {
            notificationId: `sms_auto_${Date.now()}_${item.studentId}_s${sessionNum}`,
            title: alertSessionTitle,
            message: `Cher tuteur,\n\nNous vous informons de l'absence de votre enfant ${item.studentName} en séance ${sessionNum} le ${item.date}. Merci de contacter la vie scolaire.\n\nLa Direction GSGF.`,
            date: new Date().toISOString(),
            sentToEmail: item.studentId,
            type: "sms"
          };
          await dbAddNotification(autoSms);
        }

        // 3. Alert for exceeding threshold (plusieurs absences non justifiées)
        const studentAbsences = updatedAttendance.filter(
          a => a.studentId === item.studentId && 
               (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && 
               !a.isJustified
        );
        const totalUnjustifiedCount = studentAbsences.length;

        if (totalUnjustifiedCount >= threshold) {
          const thresholdTitle = `Seuil d'absences dépassé (${totalUnjustifiedCount} abs.) : ${item.studentName}`;
          const alreadyAlertedThreshold = existingNotifs.some(
            n => n.sentToEmail === item.studentId && n.title.startsWith("Seuil d'absences dépassé") && n.date.startsWith(item.date)
          );
          if (!alreadyAlertedThreshold) {
            const thresholdNotif: Notification = {
              notificationId: `notif_thresh_${Date.now()}_${item.studentId}`,
              title: thresholdTitle,
              message: `L'élève ${item.studentName} (${item.className}) totalise ${totalUnjustifiedCount} absences non justifiées (seuil d'alerte : ${threshold}). Entretien de régularisation requis.`,
              date: new Date().toISOString(),
              sentToEmail: item.studentId,
              type: "system"
            };
            await dbAddNotification(thresholdNotif);
          }
        }
      }
    }

    // Refresh state
    setAttendance(getLocalData<Attendance[]>("gsgf_attendance", []));
    setNotifications(getLocalData<Notification[]>("gsgf_notifications", []));
  };

  const handleUploadJustification = async (just: Justification) => {
    await dbSaveJustification(just);
    
    // Refresh local lists
    setJustifications(getLocalData<Justification[]>("gsgf_justifications", []));
    setAttendance(getLocalData<Attendance[]>("gsgf_attendance", []));
  };

  const handleAddNotification = async (notif: Notification) => {
    await dbAddNotification(notif);
    setNotifications(getLocalData<Notification[]>("gsgf_notifications", []));
  };

  const handleSaveSettings = async (setts: Setting) => {
    await dbSaveSettings(setts);
    setSettings(setts);
  };

  // If user is not authenticated: display Login layout
  if (!userRole) {
    return <LoginView onLoginSuccess={handleLoginSuccess} />;
  }

  // Define screens router mapper
  const renderActiveScreen = () => {
    const normRole = (userRole || "").toUpperCase();
    const isDirecteur = normRole === "DIRECTEUR" || userRole === "Directeur";
    const isResponsable = normRole === "RESPONSABLE";

    // Enforce Level Isolation for non-director accounts (College teacher only sees College, Primary only Primary)
    const normUserLevel = normalizeLevel(userLevel);
    const isAllLevels = isDirecteur || normUserLevel === "ALL" || normUserLevel === "TOUS";

    // Strictly scoped data based on user level and teacher assignments:
    let scopedClasses = isAllLevels 
      ? classes 
      : classes.filter(c => normalizeLevel(c.schoolLevel) === normUserLevel);

    if (!isDirecteur && normRole === "ENSEIGNANT" && userAssignedClasses && userAssignedClasses.length > 0) {
      scopedClasses = scopedClasses.filter(c => 
        userAssignedClasses.includes(c.className) || 
        userAssignedClasses.includes(c.classId)
      );
    }

    const scopedClassNames = new Set(scopedClasses.map(c => c.className));
    const scopedStudents = (isAllLevels && (!userAssignedClasses || userAssignedClasses.length === 0))
      ? students 
      : students.filter(s => scopedClassNames.has(s.className));

    const scopedStudentIds = new Set(scopedStudents.map(s => s.studentId));

    const scopedAttendance = isAllLevels
      ? attendance
      : attendance.filter(a => {
          if (a.schoolLevel && normalizeLevel(a.schoolLevel) === normUserLevel && (!userAssignedClasses || userAssignedClasses.length === 0)) return true;
          if (a.studentId && scopedStudentIds.has(a.studentId)) return true;
          if (a.className && scopedClassNames.has(a.className)) return true;
          return false;
        });

    const scopedJustifications = isAllLevels
      ? justifications
      : justifications.filter(j => scopedStudentIds.has(j.studentId));

    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView 
            students={scopedStudents} 
            classes={scopedClasses} 
            attendance={scopedAttendance} 
            notifications={notifications}
            userRole={userRole}
            userName={userName}
            schoolLevel={userLevel}
            userSubject={userSubject}
            setActiveTab={setActiveTab}
          />
        );
      case "directeur":
        if (!isDirecteur) {
          return <div className="p-6 text-slate-500 dark:text-slate-400 font-medium">Cette section est réservée exclusivement au Directeur de l'établissement.</div>;
        }
        return (
          <DirectorView 
            students={students}
            classes={classes}
            attendance={attendance}
            notifications={notifications}
            onUploadJustification={handleUploadJustification}
            userRole={userRole}
          />
        );
      case "users":
        if (!isDirecteur) {
          return <div className="p-6 text-slate-500 dark:text-slate-400 font-medium">Cette section est réservée exclusivement au Directeur de l'établissement.</div>;
        }
        return (
          <UsersManagementView classes={classes} />
        );
      case "students":
        return (
          <StudentsView 
            students={scopedStudents} 
            classes={scopedClasses} 
            onSaveStudent={handleSaveStudent}
            onDeleteStudent={handleDeleteStudent}
            userRole={userRole}
            schoolLevel={userLevel}
          />
        );
      case "classes":
        return (
          <ClassesView 
            classes={scopedClasses} 
            students={scopedStudents} 
            onSaveClass={handleSaveClass}
            onDeleteClass={handleDeleteClass}
            userRole={userRole}
            schoolLevel={userLevel}
          />
        );
      case "appel":
        if (normRole === "SURVEILLANT" || userRole === "Surveillant") {
          return <div className="p-6 text-slate-500 dark:text-slate-400 font-medium">Cette section n'est pas autorisée pour votre rôle.</div>;
        }
        return (
          <AttendanceView 
            students={scopedStudents} 
            classes={scopedClasses} 
            attendance={scopedAttendance}
            onSaveAttendanceBatch={handleSaveAttendanceBatch}
            userName={userName}
            userRole={userRole}
            schoolLevel={userLevel}
            userSubject={userSubject}
          />
        );
      case "history":
        return (
          <HistoryView 
            attendance={scopedAttendance} 
            students={scopedStudents} 
            classes={scopedClasses} 
            userRole={userRole}
            schoolLevel={userLevel}
          />
        );
      case "justifications":
        return (
          <JustificationsView 
            justifications={scopedJustifications} 
            students={scopedStudents} 
            attendance={scopedAttendance}
            onUploadJustification={handleUploadJustification}
            userRole={userRole}
          />
        );
      case "reports":
        return (
          <ReportsView 
            students={scopedStudents} 
            classes={scopedClasses} 
            attendance={scopedAttendance} 
            userRole={userRole}
            schoolLevel={userLevel}
          />
        );
      case "communication":
        return (
          <CommunicationView 
            students={scopedStudents} 
            classes={scopedClasses} 
            notifications={notifications} 
            onAddNotification={handleAddNotification}
            userRole={userRole}
            schoolLevel={userLevel}
            onSaveStudent={handleSaveStudent}
          />
        );
      case "calendar":
        if (normRole === "ENSEIGNANT" || userRole === "Enseignant") {
          return <div className="p-6 text-slate-500 dark:text-slate-400 font-medium">Cette section n'est pas disponible pour les enseignants.</div>;
        }
        return <CalendarView />;
      case "settings":
        if (!isDirecteur) {
          return <div className="p-6 text-slate-500 dark:text-slate-400 font-medium">Cette section est réservée exclusivement au Directeur de l'établissement.</div>;
        }
        return (
          <SettingsView 
            settings={settings} 
            onSaveSettings={handleSaveSettings} 
            userRole={userRole}
          />
        );
      default:
        return <div className="text-slate-450 dark:text-slate-400">Cette page n'existe pas ou est indisponible pour votre rôle.</div>;
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 font-sans transition-colors antialiased">
      
      {/* Sidebar navigation panel */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={userRole} 
        userName={userName} 
        userEmail={userEmail} 
        schoolLevel={userLevel}
        userSubject={userSubject}
        onLogout={handleLogout}
        darkMode={true}
      />

      {/* Main app panel wrapper */}
      <main className="flex-1 min-w-0 w-full max-w-full flex flex-col min-h-screen md:h-screen md:overflow-hidden relative overflow-x-hidden">
        
        {/* Responsive top bar with quick user settings */}
        <header className="md:sticky md:top-0 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-900 px-3.5 sm:px-6 md:px-8 py-2 sm:py-3.5 flex items-center justify-between z-30 shadow-2xs shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider truncate">
              {settings.schoolName}
            </span>
            <span className="hidden sm:inline px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 shrink-0">
              {settings.academicYear}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            <span className="hidden md:inline">
              Connecté en tant que: <span className="font-extrabold text-slate-800 dark:text-white capitalize">{userName}</span>
              {userSubject && <span className="ml-1 text-teal-600 dark:text-teal-400 font-bold">({userSubject})</span>}
            </span>
            <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase text-teal-700 bg-teal-50 dark:bg-teal-950 dark:text-teal-400 border border-teal-200/50 dark:border-teal-800/50 tracking-wider">
              {userRole}
            </span>
          </div>
        </header>

        {/* Routed dynamic body with enhanced mobile vertical scrolling */}
        <div className="flex-1 p-3 sm:p-5 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto pb-32 sm:pb-20 overscroll-y-contain">
          {renderActiveScreen()}
        </div>

      </main>

    </div>
  );
}
