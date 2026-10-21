import React from "react";
import { 
  Building, 
  BookOpen, 
  Users, 
  CheckSquare, 
  AlertTriangle, 
  TrendingUp, 
  GraduationCap,
  CalendarCheck
} from "lucide-react";
import { Student, Class, Attendance, AttendanceStatus, isLevelAllowed, normalizeLevel, formatLevelName } from "../types";

interface LevelSectionViewProps {
  levelKey: "MATERNELLE" | "PRIMAIRE" | "COLLEGE" | "LYCEE";
  userRole: string;
  userLevel: string;
  students: Student[];
  classes: Class[];
  attendance: Attendance[];
  setActiveTab: (tab: string) => void;
}

export default function LevelSectionView({
  levelKey,
  userRole,
  userLevel,
  students,
  classes,
  attendance,
  setActiveTab
}: LevelSectionViewProps) {
  const allowed = isLevelAllowed(userRole, userLevel, levelKey);

  // If unauthorized: return the exact 403 Forbidden message requirement
  if (!allowed) {
    return (
      <div className="p-8 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 max-w-xl mx-auto my-12 animate-in fade-in">
        <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center">
          <AlertTriangle size={24} />
        </div>
        <h3 className="text-base font-bold">Accès restreint</h3>
        <p className="text-xs font-semibold">
          Accès refusé : vous n'avez pas l'autorisation d'accéder à ce niveau ({formatLevelName(levelKey)}).
        </p>
        <p className="text-[11px] text-slate-500">
          Votre compte est restreint à votre cycle d'enseignement autorisé ({formatLevelName(userLevel)}).
        </p>
      </div>
    );
  }

  // Filter students and classes for this level
  const levelStudents = students.filter(s => normalizeLevel(s.schoolLevel) === levelKey);
  const levelClasses = classes.filter(c => normalizeLevel(c.schoolLevel) === levelKey);
  const levelStudentIds = new Set(levelStudents.map(s => s.studentId));
  const levelAttendance = attendance.filter(a => levelStudentIds.has(a.studentId) || normalizeLevel(a.schoolLevel) === levelKey);

  const todayStr = new Date().toISOString().split("T")[0];
  const todayAttendance = levelAttendance.filter(a => a.date === todayStr);

  const absentCount = new Set(
    todayAttendance
      .filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED)
      .map(a => a.studentId)
  ).size;

  const presentCount = new Set(
    todayAttendance
      .filter(a => a.status === AttendanceStatus.PRESENT)
      .map(a => a.studentId)
  ).size;

  return (
    <div className="space-y-6 animate-in fade-in">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <GraduationCap size={22} className="text-teal-600" />
            <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">
              Section Scolaire : {formatLevelName(levelKey)}
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gestion pédagogique et suivi de l'assiduité dédié au cycle {formatLevelName(levelKey)}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("appel")}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
          >
            <CheckSquare size={14} />
            Faire l'appel
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Élèves Inscrits</span>
            <p className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{levelStudents.length}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center shrink-0">
            <BookOpen size={20} />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Classes Ouvertes</span>
            <p className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{levelClasses.length}</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Absents Aujourd'hui</span>
            <p className="text-2xl font-black text-slate-800 dark:text-white mt-0.5">{absentCount}</p>
          </div>
        </div>

      </div>

      {/* Classes list in this level */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
          <BookOpen size={16} className="text-teal-600" />
          Classes rattachées au cycle {formatLevelName(levelKey)}
        </h3>

        {levelClasses.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">Aucune classe configurée pour ce cycle.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {levelClasses.map(cl => (
              <div 
                key={cl.classId} 
                className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white text-sm">{cl.className}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{cl.studentCount || 0} élève(s)</p>
                </div>
                <button
                  onClick={() => setActiveTab("appel")}
                  className="px-2.5 py-1 text-[11px] font-bold text-teal-600 bg-teal-50 dark:bg-teal-950/60 rounded-lg hover:bg-teal-100 cursor-pointer"
                >
                  Appel
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Students list preview in this level */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden space-y-2 p-6">
        <div className="flex justify-between items-center pb-2">
          <h3 className="font-bold text-slate-800 dark:text-white text-sm flex items-center gap-2">
            <Users size={16} className="text-teal-600" />
            Élèves inscrits dans ce cycle ({levelStudents.length})
          </h3>
          <button
            onClick={() => setActiveTab("students")}
            className="text-xs font-bold text-teal-600 hover:text-teal-700 cursor-pointer"
          >
            Voir tous les élèves →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[550px] text-left text-xs">
            <thead className="text-[10px] uppercase font-bold text-slate-400 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-2.5">Nom et Prénom</th>
                <th className="py-2.5">Classe</th>
                <th className="py-2.5">Genre</th>
                <th className="py-2.5">Tuteur</th>
                <th className="py-2.5">Téléphone Tuteur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {levelStudents.slice(0, 8).map(st => (
                <tr key={st.studentId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 font-bold text-slate-800 dark:text-white">
                    {st.lastName} {st.firstName}
                  </td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300 font-semibold">{st.className}</td>
                  <td className="py-2.5 text-slate-500">{st.gender === "M" ? "Masculin" : "Féminin"}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-300">{st.parentName}</td>
                  <td className="py-2.5 font-mono text-slate-500">{st.parentPhone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
