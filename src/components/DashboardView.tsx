import React from "react";
import TeacherDashboardView from "./TeacherDashboardView";
import { 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  TrendingUp, 
  CheckSquare, 
  UserPlus, 
  Mail, 
  ArrowRight,
  Bell,
  CalendarCheck
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { Student, Class, Attendance, Notification, AttendanceStatus, SchoolLevel } from "../types";

interface DashboardViewProps {
  students: Student[];
  classes: Class[];
  attendance: Attendance[];
  notifications: Notification[];
  setActiveTab: (tab: string) => void;
  userRole: string;
  userName?: string;
  schoolLevel?: string;
  userSubject?: string;
}

export default function DashboardView({ 
  students, 
  classes, 
  attendance, 
  notifications, 
  setActiveTab,
  userRole,
  userName,
  schoolLevel,
  userSubject
}: DashboardViewProps) {
  const normRole = (userRole || "").toUpperCase();
  if (normRole === "ENSEIGNANT" || userRole === "Enseignant") {
    return (
      <TeacherDashboardView
        students={students}
        classes={classes}
        attendance={attendance}
        setActiveTab={setActiveTab}
        userName={userName}
        schoolLevel={schoolLevel}
        userSubject={userSubject}
      />
    );
  }
  
  // Compute Stats for TODAY
  const todayStr = React.useMemo(() => new Date().toISOString().split('T')[0], []);
  
  // Filter attendance for the current selected or latest day
  const latestDayAttendance = React.useMemo(() => {
    // Pick today's attendance
    const todayList = attendance.filter(a => a.date === todayStr);
    if (todayList.length > 0) return todayList;

    // Fallback: Pick latest date present in logs
    if (attendance.length === 0) return [];
    const dates = Array.from(new Set(attendance.map(a => a.date))).sort();
    const maxDate = dates[dates.length - 1];
    return attendance.filter(a => a.date === maxDate);
  }, [attendance, todayStr]);

  const activeDateLabel = React.useMemo(() => {
    if (attendance.length === 0) return "Aucun appel";
    const todayList = attendance.filter(a => a.date === todayStr);
    if (todayList.length > 0) return "Aujourd'hui";
    
    const dates = Array.from(new Set(attendance.map(a => a.date))).sort();
    const maxDate = dates[dates.length - 1];
    if (!maxDate) return "Aucun appel";
    const parts = maxDate.split('-');
    return `Dernier appel: ${parts[2]}/${parts[1]}/${parts[0]}`;
  }, [attendance, todayStr]);

  const stats = React.useMemo(() => {
    const totalCount = students.length;
    const dayAttendance = latestDayAttendance;

    // Distinguish accurately according to Requirements 5, 6 & 12:
    // 1. Unique absent students (never count multiple sessions of same student as multiple students)
    const absentStudentIds = new Set(
      dayAttendance
        .filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED || a.status === AttendanceStatus.JUSTIFIED)
        .map(a => a.studentId)
    );
    const uniqueAbsentStudents = absentStudentIds.size;

    // 2. Unique present students
    const presentStudentIds = new Set(
      dayAttendance
        .filter(a => a.status === AttendanceStatus.PRESENT)
        .map(a => a.studentId)
    );
    const uniquePresentStudents = presentStudentIds.size;

    // 3. Attendance events
    const presentEvents = dayAttendance.filter(a => a.status === AttendanceStatus.PRESENT).length;
    const unjustifiedEvents = dayAttendance.filter(a => (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && !a.isJustified).length;
    const justifiedEvents = dayAttendance.filter(a => a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true).length;
    const totalAbsenceEvents = unjustifiedEvents + justifiedEvents;
    const lateEvents = dayAttendance.filter(a => a.status === AttendanceStatus.RETARD).length;
    const unrecordedEvents = dayAttendance.filter(a => a.status === AttendanceStatus.NOT_RECORDED).length;

    // 4. Appels non terminés: distinct combinations of (className + session) with NOT_RECORDED students
    const incompleteCallsMap = new Set<string>();
    dayAttendance.forEach(a => {
      if (a.status === AttendanceStatus.NOT_RECORDED) {
        incompleteCallsMap.add(`${a.className}_s${a.session || 1}`);
      }
    });
    const unfinishedCallsCount = incompleteCallsMap.size;

    // 5. Total evaluated sessions for presence rate (strictly excluding NOT_RECORDED)
    const evaluatedSessions = dayAttendance.filter(a => a.status !== AttendanceStatus.NOT_RECORDED).length;
    
    // 6. Presence rate: strictly based on evaluated sessions, no artificial default fallback
    const rate = evaluatedSessions > 0
      ? Math.round(((presentEvents + lateEvents) / evaluatedSessions) * 100)
      : 0;

    return {
      total: totalCount,
      uniquePresent: uniquePresentStudents,
      uniqueAbsent: uniqueAbsentStudents,
      presentEvents,
      absentEvents: totalAbsenceEvents,
      justified: justifiedEvents,
      unjustified: unjustifiedEvents,
      late: lateEvents,
      unrecordedCount: unrecordedEvents,
      unfinishedCalls: unfinishedCallsCount,
      attendanceRate: Math.max(0, Math.min(100, rate)),
      evaluatedSessions
    };
  }, [students, latestDayAttendance]);

  // -------------------------------------------------------------------------
  // CHART DATA COMPILATION
  // -------------------------------------------------------------------------

  // 1. Attendance percentage by school levels
  const levelChartData = React.useMemo(() => {
    const levels = [SchoolLevel.PRESCOLAIRE, SchoolLevel.PRIMAIRE, SchoolLevel.COLLEGE, SchoolLevel.LYCEE];
    return levels.map(level => {
      const levelStudents = students.filter(s => s.schoolLevel === level);
      const studentIds = levelStudents.map(s => s.studentId);
      
      const levelAtt = latestDayAttendance.filter(a => studentIds.includes(a.studentId) && a.status !== AttendanceStatus.NOT_RECORDED);
      const total = levelAtt.length;
      
      if (total === 0) {
        return { name: level, Présents: 0, Absents: 0, Retards: 0, Justifiés: 0 };
      }

      const pCount = levelAtt.filter(a => a.status === AttendanceStatus.PRESENT).length;
      const aCount = levelAtt.filter(a => (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && !a.isJustified).length;
      const rCount = levelAtt.filter(a => a.status === AttendanceStatus.RETARD).length;
      const jCount = levelAtt.filter(a => a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true).length;

      return {
        name: level,
        Présents: pCount,
        Absents: aCount,
        Justifiés: jCount,
        Retards: rCount
      };
    });
  }, [students, latestDayAttendance]);

  // 2. Trend lines of presence (Last 5 operating days)
  const trendChartData = React.useMemo(() => {
    if (attendance.length === 0) return [];
    
    // Get unique sorted dates from attendance logs
    const dates = Array.from(new Set(attendance.map(a => a.date))).sort();
    const last5Dates = dates.slice(-5);

    return last5Dates.map(dStr => {
      const dayLogs = attendance.filter(a => a.date === dStr && a.status !== AttendanceStatus.NOT_RECORDED);
      const total = dayLogs.length;
      const parts = dStr.split('-');
      if (total === 0) return { date: `${parts[2]}/${parts[1]}`, "Taux de Présence": 0 };
      
      const presentOrLate = dayLogs.filter(a => a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.RETARD).length;
      const rate = Math.round((presentOrLate / total) * 100);

      return {
        date: `${parts[2]}/${parts[1]}`,
        "Taux de Présence": rate
      };
    });
  }, [attendance]);

  // 3. Distribution chart
  const pieData = [
    { name: "Présents", value: stats.presentEvents, color: "#0d9488" },
    { name: "Absents non justifiés", value: stats.unjustified, color: "#e11d48" },
    { name: "En Retard", value: stats.late, color: "#d97706" },
    { name: "Justifiés", value: stats.justified, color: "#4f46e5" },
    { name: "Non saisis", value: stats.unrecordedCount, color: "#94a3b8" }
  ].filter(p => p.value > 0);

  return (
    <div className="space-y-6">
      
      {/* Upper Status Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">
            {userName ? `Bienvenue, ${userName}` : "Bonjour, Panel de l'Assiduité"} 👋
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500">
            <span className="font-semibold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded-md border border-teal-100 dark:border-teal-900">
              {normRole === "DIRECTEUR" ? "Niveau : Tous les établissements" : `Niveau : ${schoolLevel === "ALL" ? "Tous les établissements" : (schoolLevel || "Primaire")}`}
            </span>
            <span className="text-slate-400">•</span>
            <span>Groupe Scolaire Génération Future (GSGF)</span>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3.5 sm:px-4 py-1.5 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 font-semibold border border-teal-100 dark:border-teal-900 rounded-xl text-xs sm:text-sm shrink-0">
          <CalendarCheck size={16} />
          <span>{activeDateLabel}</span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total Students */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3.5 sm:gap-4 hover:border-slate-200 transition-colors">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider sm:tracking-widest leading-none block truncate">Élèves inscrits</span>
            <h3 id="stat-total-students" className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white mt-1 leading-tight">{stats.total}</h3>
            <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">{classes.length} classes configurées</p>
          </div>
        </div>

        {/* Present Students */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3.5 sm:gap-4 hover:border-slate-200 transition-colors">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider sm:tracking-widest leading-none block truncate">Présents ce jour</span>
            <h3 id="stat-present-students" className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white mt-1 leading-tight">{stats.uniquePresent}</h3>
            <p className="text-[10px] sm:text-[11px] text-teal-600 dark:text-teal-400 mt-0.5 truncate">{stats.presentEvents} séances de présence</p>
          </div>
        </div>

        {/* Absent Students */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3.5 sm:gap-4 hover:border-slate-200 transition-colors">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider sm:tracking-widest leading-none block truncate">Élèves absents</span>
            <h3 id="stat-absent-students" className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white mt-1 leading-tight">
              {stats.uniqueAbsent}
              {stats.justified > 0 && (
                <span className="text-xs font-semibold text-indigo-500 ml-1.5 bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.5 rounded">
                  +{stats.justified}J
                </span>
              )}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-rose-600 dark:text-rose-400 mt-0.5 truncate">
              {stats.absentEvents} séances ({stats.unjustified} non justifiées)
            </p>
          </div>
        </div>

        {/* Attendance Percentage */}
        <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3.5 sm:gap-4 hover:border-slate-200 transition-colors">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <TrendingUp size={20} />
          </div>
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider sm:tracking-widest leading-none block truncate">Taux d'assiduité</span>
            <h3 id="stat-attendance-rate" className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 leading-tight">{stats.attendanceRate}%</h3>
            <p className="text-[10px] sm:text-[11px] text-indigo-500 mt-0.5 truncate">
              {stats.evaluatedSessions > 0 ? `Calculé sur ${stats.evaluatedSessions} séances` : "Aucune séance"}
            </p>
          </div>
        </div>

      </div>

      {/* Unfinished Calls / Non Saisis Notification Banner if any */}
      {(stats.unfinishedCalls > 0 || stats.unrecordedCount > 0) && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="font-bold">Appels non terminés détectés</p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                {stats.unfinishedCalls} séance(s) incomplète(s) avec un total de {stats.unrecordedCount} élève(s) au statut "Non saisi" (non comptés comme présents).
              </p>
            </div>
          </div>
          {userRole !== "Directeur" && (
            <button
              onClick={() => setActiveTab("appel")}
              className="w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0 text-center"
            >
              Compléter l'appel
            </button>
          )}
        </div>
      )}

      {/* Quick Access Actions Grid */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
        <h4 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Actions Rapides d'Assiduité</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
          
          {userRole !== "Directeur" && userRole !== "Surveillant" && (
            <button 
              onClick={() => setActiveTab("appel")}
              id="qactive-do-attendance"
              className="min-h-[72px] flex flex-col items-center justify-center p-3.5 sm:p-4 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-xl transition-colors border border-teal-100 cursor-pointer"
            >
              <CheckSquare size={22} className="mb-1.5" />
              <span className="font-bold text-xs text-center">Faire l'Appel</span>
            </button>
          )}

          {userRole === "Administrateur" && (
            <button 
              onClick={() => setActiveTab("students")}
              id="qactive-add-student"
              className="min-h-[72px] flex flex-col items-center justify-center p-3.5 sm:p-4 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-xl transition-colors border border-blue-100 cursor-pointer"
            >
              <UserPlus size={22} className="mb-1.5" />
              <span className="font-bold text-xs text-center">Inscrire un Élève</span>
            </button>
          )}

          {userRole !== "Directeur" && (
            <button 
              onClick={() => setActiveTab("history")}
              id="qactive-absences-history"
              className="min-h-[72px] flex flex-col items-center justify-center p-3.5 sm:p-4 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl transition-colors border border-purple-100 cursor-pointer"
            >
              <AlertTriangle size={22} className="mb-1.5" />
              <span className="font-bold text-xs text-center">Feuille d'Absence</span>
            </button>
          )}

          {userRole !== "Directeur" && (
            <button 
              onClick={() => setActiveTab("communication")}
              id="qactive-parent-coms"
              className="min-h-[72px] flex flex-col items-center justify-center p-3.5 sm:p-4 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl transition-colors border border-amber-100 cursor-pointer"
            >
              <Mail size={22} className="mb-1.5" />
              <span className="font-bold text-xs text-center">Alerter Tuteurs</span>
            </button>
          )}

        </div>
      </div>

      {/* Charts Block */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Presence level bar charts */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex border-b border-slate-100 dark:border-slate-800 pb-3 justify-between items-center">
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Répartition par Niveau d'Étude ({activeDateLabel})</h4>
            <span className="text-xs text-slate-400">Élèves présents & absents</span>
          </div>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Présents" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Absents" fill="#e11d48" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Retards" fill="#d97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Global Circle breakdown */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Distribution Globale</h4>
            <p className="text-xs text-slate-400">Ratio assiduité du jour sélectionné</p>
          </div>
          
          {pieData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-slate-400 text-xs gap-2">
              <Clock size={36} className="text-slate-300" />
              <span>Aucune donnée d'appel disponible</span>
            </div>
          ) : (
            <>
              <div className="h-44 my-2 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              <div className="space-y-1.5">
                {pieData.map((d, index) => (
                  <div key={index} className="flex items-center justify-between text-xs font-medium">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-slate-600 dark:text-slate-400">{d.name}</span>
                    </div>
                    <span className="font-bold text-slate-800 dark:text-white">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

      </div>

      {/* Row with Trend and Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend line chart */}
        <div className={`${userRole === "Directeur" ? "lg:col-span-2" : "lg:col-span-3"} bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4`}>
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h4 className="font-bold text-slate-800 dark:text-white text-sm">Évolution d'Assiduité (5 derniers jours de classe)</h4>
            <p className="text-xs text-slate-400">Tendance globale de présence en pourcentage</p>
          </div>

          {trendChartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
              <CalendarCheck size={36} className="text-slate-300" />
              <span>Attente de plusieurs jours d'appels pour dessiner la courbe d'assiduité</span>
            </div>
          ) : (
            <div className="h-60 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} domain={[70, 100]} tickLine={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="Taux de Présence" stroke="#4f46e5" strokeWidth={3} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent logs & notifications - Affiché uniquement pour la session Directeur */}
        {userRole === "Directeur" && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
              <h4 className="font-bold text-slate-800 dark:text-white text-sm">Flux d'activités</h4>
              <Bell size={16} className="text-slate-400" />
            </div>

            <div className="flex-1 overflow-y-auto mt-4 space-y-4 pr-1 max-h-[260px]">
              {notifications.slice(0, 4).map((notif) => (
                <div key={notif.notificationId} className="flex gap-3 text-xs">
                  <div className={`mt-0.5 shrink-0 w-6 h-6 rounded-lg flex items-center justify-center ${
                    notif.type === "email" ? "bg-blue-50 text-blue-700" :
                    notif.type === "sms" ? "bg-amber-50 text-amber-700" : "bg-teal-50 text-teal-700"
                  }`}>
                    <Bell size={12} />
                  </div>
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-bold text-slate-800 dark:text-white leading-tight">{notif.title}</p>
                    <p className="text-slate-400 truncate max-w-[200px]">{notif.message}</p>
                    <span className="text-[10px] text-slate-400 font-mono inline-block">
                      {new Date(notif.date).toLocaleDateString("fr-FR")} à {new Date(notif.date).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
              {notifications.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-xs">
                  Aucun log d'activité récent.
                </div>
              )}
            </div>

            <button 
              onClick={() => setActiveTab("directeur")}
              className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 text-xs text-teal-600 hover:text-teal-700 font-bold w-full cursor-pointer"
            >
              <span>Accéder à la Section Direction</span>
              <ArrowRight size={12} />
            </button>
          </div>
        )}

      </div>

    </div>
  );
}
