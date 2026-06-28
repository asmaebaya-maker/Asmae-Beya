import React from "react";
import { 
  listenToStudents, 
  listenToClasses, 
  listenToAttendance, 
  listenToSettings, 
  listenToNotifications,
  dbSaveClass,
  dbDeleteClass,
  dbSaveStudent,
  dbDeleteStudent,
  dbSaveAttendance,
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
  AttendanceStatus 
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
    academicYear: "2025-2026",
    darkMode: true
  });
  const [notifications, setNotifications] = React.useState<Notification[]>([]);
  const [justifications, setJustifications] = React.useState<Justification[]>([]);

  // Navigation states
  const [activeTab, setActiveTab] = React.useState("dashboard");

  // User States (Initialized from local cache to sustain sessions)
  const [userEmail, setUserEmail] = React.useState<string>(() => localStorage.getItem("gsgf_current_user_email") || "");
  const [userName, setUserName] = React.useState<string>(() => localStorage.getItem("gsgf_current_user_name") || "");
  const [userRole, setUserRole] = React.useState<Role | null>(() => {
    const r = localStorage.getItem("gsgf_current_user_role");
    return r ? (r as Role) : null;
  });

  // Real-time Firestore Subscriptions
  React.useEffect(() => {
    if (!userRole) return; // Wait until authenticated

    const unsubStudents = listenToStudents(setStudents);
    const unsubClasses = listenToClasses(setClasses);
    const unsubAttendance = listenToAttendance(setAttendance);
    const unsubSettings = listenToSettings(setSettings);
    const unsubNotifications = listenToNotifications(setNotifications);

    // Initial load for justifications (Local only bypass rule fallback)
    setJustifications(getLocalData<Justification[]>("gsgf_justifications", []));

    return () => {
      unsubStudents();
      unsubClasses();
      unsubAttendance();
      unsubSettings();
      unsubNotifications();
    };
  }, [userRole]);

  // Auth actions
  const handleLoginSuccess = (email: string, name: string, role: Role) => {
    localStorage.setItem("gsgf_current_user_email", email);
    localStorage.setItem("gsgf_current_user_name", name);
    localStorage.setItem("gsgf_current_user_role", role);
    
    setUserEmail(email);
    setUserName(name);
    setUserRole(role);
    
    if (role === Role.DIRECTEUR) {
      setActiveTab("directeur");
    } else {
      setActiveTab("dashboard");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("gsgf_current_user_email");
    localStorage.removeItem("gsgf_current_user_name");
    localStorage.removeItem("gsgf_current_user_role");
    
    setUserEmail("");
    setUserName("");
    setUserRole(null);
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
    for (const item of batch) {
      await dbSaveAttendance(item);
      
      // Automatic trigger parent alert notification if item is absent and settings allow
      if (item.status === AttendanceStatus.ABSENT && settings.darkMode !== false) {
        // Build automated SMS outline
        const autoSms: Notification = {
          notificationId: `sms_auto_${Date.now()}_${item.studentId}`,
          title: `SMS automatique envoyé au parent d'élève ${item.studentName}`,
          message: `Cher tuteur,\n\nNous vous informons de l'absence injustifiée de votre enfant ${item.studentName} ce jour. Merci de régulariser sa situation auprès de l'école.\n\nLa Direction GSGF.`,
          date: new Date().toISOString(),
          sentToEmail: item.studentId,
          type: "sms"
        };
        await dbAddNotification(autoSms);
      }
    }
    // Update local set state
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
    switch (activeTab) {
      case "dashboard":
        return (
          <DashboardView 
            students={students} 
            classes={classes} 
            attendance={attendance} 
            notifications={notifications}
            userRole={userRole}
            setActiveTab={setActiveTab}
          />
        );
      case "directeur":
        return (
          <DirectorView 
            students={students}
            classes={classes}
            attendance={attendance}
            onUploadJustification={handleUploadJustification}
          />
        );
      case "students":
        return (
          <StudentsView 
            students={students} 
            classes={classes} 
            onSaveStudent={handleSaveStudent}
            onDeleteStudent={handleDeleteStudent}
            userRole={userRole}
          />
        );
      case "classes":
        return (
          <ClassesView 
            classes={classes} 
            students={students} 
            onSaveClass={handleSaveClass}
            onDeleteClass={handleDeleteClass}
            userRole={userRole}
          />
        );
      case "appel":
        return (
          <AttendanceView 
            students={students} 
            classes={classes} 
            onSaveAttendanceBatch={handleSaveAttendanceBatch}
            userName={userName}
            userRole={userRole}
          />
        );
      case "history":
        return (
          <HistoryView 
            attendance={attendance} 
            students={students} 
            classes={classes} 
            userRole={userRole}
          />
        );
      case "justifications":
        return (
          <JustificationsView 
            justifications={justifications} 
            students={students} 
            onUploadJustification={handleUploadJustification}
            userRole={userRole}
          />
        );
      case "reports":
        return (
          <ReportsView 
            students={students} 
            classes={classes} 
            attendance={attendance} 
            userRole={userRole}
          />
        );
      case "communication":
        return (
          <CommunicationView 
            students={students} 
            notifications={notifications} 
            onAddNotification={handleAddNotification}
            userRole={userRole}
          />
        );
      case "calendar":
        return <CalendarView />;
      case "settings":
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
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 font-sans transition-colors antialiased">
      
      {/* Sidebar navigation panel */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={userRole} 
        userName={userName} 
        userEmail={userEmail} 
        onLogout={handleLogout}
        darkMode={true}
      />

      {/* Main app panel wrapper */}
      <main className="flex-1 min-w-0 flex flex-col min-h-screen relative">
        
        {/* Nice responsive sticky top bar with quick user settings */}
        <header className="sticky top-0 bg-white/70 dark:bg-slate-950/70 backdrop-blur-md border-b border-slate-100 dark:border-slate-900 px-8 py-4 flex items-center justify-between z-30">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
              {settings.schoolName}
            </span>
            <span className="hidden sm:inline px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500">
              {settings.academicYear}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span className="hidden sm:inline">Connecté en tant que: <span className="font-extrabold text-slate-800 dark:text-white capitalize">{userName}</span></span>
            <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase text-teal-700 bg-teal-50 dark:bg-teal-950 dark:text-teal-400 tracking-wider">
              {userRole}
            </span>
          </div>
        </header>

        {/* Routed dynamic body */}
        <div className="flex-1 p-8 overflow-y-auto max-w-7xl w-full mx-auto pb-16">
          {renderActiveScreen()}
        </div>

      </main>

    </div>
  );
}
