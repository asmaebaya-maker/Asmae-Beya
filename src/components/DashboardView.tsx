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
}

export default function DashboardView({ 
  students, 
  classes, 
  attendance, 
  notifications, 
  setActiveTab,
  userRole
}: DashboardViewProps) {
  if (userRole === "Enseignant") {
    return (
      <TeacherDashboardView
        students={students}
        classes={classes}
        attendance={attendance}
        setActiveTab={setActiveTab}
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

    const present = dayAttendance.filter(a => a.status === AttendanceStatus.PRESENT).length;
    const absent = dayAttendance.filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED).length;
    const late = dayAttendance.filter(a => a.status === AttendanceStatus.RETARD).length;
    const justified = dayAttendance.filter(a => a.status === AttendanceStatus.JUSTIFIED).length;

    // Total checked in this sheet
    const checked = dayAttendance.length;
    
    // Remaining are assumed present if class isn't fully taken
    const calculatedAbsent = absent;
    const calculatedLate = late;
    const calculatedJustified = justified;
    
    const calculatedPresent = checked > 0 
      ? (checked - calculatedAbsent - calculatedJustified) // include retard
      : totalCount;

    const rate = checked > 0 
      ? Math.round(((calculatedPresent) / checked) * 100) 
      : 100;

    return {
      total: totalCount,
      present: calculatedPresent,
      absent: calculatedAbsent,
      justified: calculatedJustified,
      late: calculatedLate,
      attendanceRate: Math.max(0, Math.min(100, rate)),
      sheetSize: checked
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
      
      const levelAtt = latestDayAttendance.filter(a => studentIds.includes(a.studentId));
      const total = levelAtt.length;
      
      if (total === 0) {
        return { name: level, Présents: levelStudents.length, Absents: 0, Retards: 0 };
      }

      const pCount = levelAtt.filter(a => a.status === AttendanceStatus.PRESENT).length;
      const aCount = levelAtt.filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED).length;
      const rCount = levelAtt.filter(a => a.status === AttendanceStatus.RETARD).length;
      const jCount = levelAtt.filter(a => a.status === AttendanceStatus.JUSTIFIED).length;

      return {
        name: level,
        Présents: pCount + rCount, // Counts presence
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
      const dayLogs = attendance.filter(a => a.date === dStr);
      const total = dayLogs.length;
      if (total === 0) return { date: dStr, Taux: 100 };
      
      const abs = dayLogs.filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED).length;
      const just = dayLogs.filter(a => a.status === AttendanceStatus.JUSTIFIED).length;
      const rate = Math.round(((total - abs - just) / total) * 100);

      const parts = dStr.split('-');
      return {
        date: `${parts[2]}/${parts[1]}`,
        "Taux de Présence": rate
      };
    });
  }, [attendance]);

  // 3. Distribution chart
  const pieData = [
    { name: "Présents", value: stats.present, color: "#0d9488" },
    { name: "Absents", value: stats.absent, color: "#e11d48" },
    { name: "En Retard", value: stats.late, color: "#d97706" },
    { name: "Justifiés", value: stats.justified, color: "#4f46e5" }
  ].filter(p => p.value > 0);

  return (
    <div className="space-y-6">
      
      {/* Upper Status Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Bonjour, Panel de l'Assiduité 👋</h2>
          <p className="text-sm text-slate-500 mt-1">Groupe Scolaire Générations Futures (GSGF) — Suivi Administratif des Élèves.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-1.5 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 font-semibold border border-teal-100 dark:border-teal-900 rounded-xl text-sm">
          <CalendarCheck size={16} />
          <span>{activeDateLabel}</span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Students */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-4 hover:border-slate-200 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest leading-none">Élèves inscrits</span>
            <h3 id="stat-total-students" className="text-2xl font-black text-slate-800 dark:text-white mt-1 leading-tight">{stats.total}</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">{classes.length} classes configurées</p>
          </div>
        </div>

        {/* Present Students */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-4 hover:border-slate-200 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest leading-none">Présents ce jour</span>
            <h3 id="stat-present-students" className="text-2xl font-black text-slate-800 dark:text-white mt-1 leading-tight">{stats.present}</h3>
            <p className="text-[11px] text-teal-600 dark:text-teal-400 mt-0.5">Assiduité active</p>
          </div>
        </div>

        {/* Absent Students */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-4 hover:border-slate-200 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <AlertTriangle size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest leading-none">Absents ce jour</span>
            <h3 id="stat-absent-students" className="text-2xl font-black text-slate-800 dark:text-white mt-1 leading-tight">
              {stats.absent}
              {stats.justified > 0 && (
                <span className="text-xs font-semibold text-indigo-500 ml-1.5 bg-indigo-50 dark:bg-indigo-950/50 px-1.5 py-0.5 rounded">
                  +{stats.justified}J
                </span>
              )}
            </h3>
            <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5">Nécessite relance tuteurs</p>
          </div>
        </div>

        {/* Attendance Percentage */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-4 hover:border-slate-200 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <TrendingUp size={22} />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest leading-none">Taux d'assiduité</span>
            <h3 id="stat-attendance-rate" className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 leading-tight">{stats.attendanceRate}%</h3>
            <p className="text-[11px] text-indigo-500 mt-0.5">Objectif global: 95%</p>
          </div>
        </div>

      </div>

      {/* Quick Access Actions Grid */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
        <h4 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Actions Rapides d'Assiduité</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          
          <button 
            onClick={() => setActiveTab("appel")}
            id="qactive-do-attendance"
            className="flex flex-col items-center justify-center p-4 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-xl transition-colors border border-teal-100 cursor-pointer"
          >
            <CheckSquare size={20} className="mb-2" />
            <span className="font-semibold text-xs text-center">Faire l'Appel</span>
          </button>

          {["Directeur", "Administrateur"].includes(userRole) && (
            <button 
              onClick={() => setActiveTab("students")}
              id="qactive-add-student"
              className="flex flex-col items-center justify-center p-4 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-xl transition-colors border border-blue-100 cursor-pointer"
            >
              <UserPlus size={20} className="mb-2" />
              <span className="font-semibold text-xs text-center">Inscrire un Élève</span>
            </button>
          )}

          <button 
            onClick={() => setActiveTab("history")}
            id="qactive-absences-history"
            className="flex flex-col items-center justify-center p-4 bg-purple-50 hover:bg-purple-100 text-purple-800 rounded-xl transition-colors border border-purple-100 cursor-pointer"
          >
            <AlertTriangle size={20} className="mb-2" />
            <span className="font-semibold text-xs text-center">Feuille d'Absence</span>
          </button>

          <button 
            onClick={() => setActiveTab("communication")}
            id="qactive-parent-coms"
            className="flex flex-col items-center justify-center p-4 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-xl transition-colors border border-amber-100 cursor-pointer"
          >
            <Mail size={20} className="mb-2" />
            <span className="font-semibold text-xs text-center">Alerter Tuteurs</span>
          </button>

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
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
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

        {/* Recent logs & notifications */}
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
            onClick={() => setActiveTab("communication")}
            className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-1.5 text-xs text-teal-600 hover:text-teal-700 font-bold w-full"
          >
            <span>Voir toutes les alertes envoyées</span>
            <ArrowRight size={12} />
          </button>
        </div>

      </div>

    </div>
  );
}
