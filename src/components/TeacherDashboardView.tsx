import React from "react";
import { 
  CalendarCheck, 
  CheckSquare, 
  Edit3, 
  History, 
  TrendingUp, 
  AlertTriangle, 
  Clock, 
  BookOpen, 
  ArrowRight,
  Users,
  Sparkles
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { Student, Class, Attendance, AttendanceStatus } from "../types";

interface TeacherDashboardViewProps {
  students: Student[];
  classes: Class[];
  attendance: Attendance[];
  setActiveTab: (tab: string) => void;
  userName?: string;
  schoolLevel?: string;
  userSubject?: string;
}

export default function TeacherDashboardView({
  students,
  classes,
  attendance,
  setActiveTab,
  userName,
  schoolLevel,
  userSubject
}: TeacherDashboardViewProps) {
  const todayStr = React.useMemo(() => new Date().toISOString().split('T')[0], []);

  // Emploi du temps personnalisé selon la matière et les classes réelles de l'enseignant
  const scheduledSessions = React.useMemo(() => {
    const subjectTitle = userSubject || "Cours principal";
    if (classes.length === 0) {
      return [
        { time: "08h30 - 09h20", subject: `${subjectTitle} (Séance 1)`, className: "Aucune classe assignée", room: "Salle 12" }
      ];
    }
    const defaultTimes = [
      "08h30 - 09h20",
      "09h20 - 10h10",
      "10h20 - 11h15",
      "11h15 - 12h00",
      "12h50 - 13h30",
      "13h30 - 14h30",
      "14h30 - 15h15",
      "15h15 - 16h00"
    ];
    const defaultRooms = ["Salle 12", "Salle 14", "Labo Sciences", "Salle Informatique"];
    
    return classes.slice(0, 4).map((c, idx) => ({
      time: defaultTimes[idx % defaultTimes.length],
      subject: `${subjectTitle} - Cours & Suivi`,
      className: c.className,
      room: defaultRooms[idx % defaultRooms.length]
    }));
  }, [classes, userSubject]);

  // Calculs statistiques spécifiques (5. Consulter des statistiques)
  const teacherStats = React.useMemo(() => {
    const evaluatedRecords = attendance.filter(a => a.status !== AttendanceStatus.NOT_RECORDED);
    const totalRecords = evaluatedRecords.length;
    if (totalRecords === 0) {
      return { rate: 0, absByClass: [], topAbsentees: [] };
    }

    const presentOrLate = evaluatedRecords.filter(a => a.status === AttendanceStatus.PRESENT || a.status === AttendanceStatus.RETARD).length;
    const rate = Math.round((presentOrLate / totalRecords) * 100);

    // Nombre d'absences par classe (absences réelles)
    const absLogs = attendance.filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED);
    const classMap: { [key: string]: number } = {};
    classes.forEach(c => { classMap[c.className] = 0; });
    absLogs.forEach(a => {
      classMap[a.className] = (classMap[a.className] || 0) + 1;
    });

    const absByClass = Object.entries(classMap).map(([className, count]) => ({
      name: className,
      Absences: count
    }));

    // Liste des étudiants ayant le plus d'absences
    const stMap: { [id: string]: { name: string; className: string; count: number } } = {};
    absLogs.forEach(a => {
      if (!stMap[a.studentId]) {
        stMap[a.studentId] = { name: a.studentName, className: a.className, count: 0 };
      }
      stMap[a.studentId].count += 1;
    });

    const topAbsentees = Object.values(stMap)
      .sort((x, y) => y.count - x.count)
      .slice(0, 5);

    return { rate, absByClass, topAbsentees };
  }, [attendance, classes]);

  return (
    <div className="space-y-8">
      
      {/* Upper Welcome Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-emerald-600 text-white p-4 sm:p-6 rounded-2xl shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles size={20} className="text-emerald-200" />
            <h2 className="text-xl font-bold tracking-tight">
              {userName ? `Bienvenue, ${userName}` : "Espace Pédagogique Enseignant"}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-emerald-100">
            {userSubject && (
              <span className="font-bold bg-white text-emerald-800 px-2.5 py-0.5 rounded-md shadow-xs">
                Matière : {userSubject}
              </span>
            )}
            <span className="font-semibold bg-emerald-700/80 px-2.5 py-0.5 rounded-md border border-emerald-500 text-white">
              Niveau : {schoolLevel === "ALL" ? "Tous les établissements" : (schoolLevel || "Primaire")}
            </span>
            <span>•</span>
            <span>{classes.length} classe(s) assignée(s)</span>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-700/60 rounded-xl border border-emerald-500 text-xs font-semibold">
          <Clock size={15} />
          <span>Aujourd'hui : {new Date().toLocaleDateString("fr-FR", { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
      </div>

      {/* 1. Consulter son emploi du temps */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 rounded-lg shrink-0">
              <BookOpen size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white text-base">1. Consulter son emploi du temps</h3>
              <p className="text-xs text-slate-400">Voir les cours programmés. Sélectionner une classe et une séance.</p>
            </div>
          </div>
          <span className="text-xs font-bold text-teal-600 bg-teal-50 dark:bg-teal-950/40 px-2.5 py-1 rounded-full shrink-0">
            3 séances aujourd'hui
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {scheduledSessions.map((session, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-teal-300 dark:hover:border-teal-700 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono font-bold">
                  <span>{session.time}</span>
                  <span className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">{session.room}</span>
                </div>
                <h4 className="font-bold text-slate-800 dark:text-white text-sm mt-2">{session.subject}</h4>
                <p className="text-xs font-semibold text-teal-600 dark:text-teal-400 mt-1">Classe : {session.className}</p>
              </div>
              <button
                onClick={() => setActiveTab("appel")}
                className="mt-4 w-full min-h-[40px] py-2.5 px-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Sélectionner & Faire l'appel</span>
                <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Actions Rapides (2. Faire l'appel, 3. Modifier un appel, 4. Historique) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        
        {/* 2. Faire l'appel */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-teal-400 transition-colors">
          <div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-4">
              <CheckSquare size={20} />
            </div>
            <h3 className="font-bold text-slate-800 dark:text-white text-base">2. Faire l'appel</h3>
            <ul className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1 list-disc list-inside pl-1">
              <li>Afficher la liste des étudiants</li>
              <li>Marquer Présent, Absent, ou En retard</li>
              <li>Enregistrer l'appel en temps réel</li>
            </ul>
          </div>
          <button
            onClick={() => setActiveTab("appel")}
            className="mt-6 w-full min-h-[44px] py-2.5 px-4 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-600 hover:text-white text-teal-700 dark:text-teal-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-teal-200 dark:border-teal-800 transition-all cursor-pointer"
          >
            <span>Ouvrir la Feuille d'Appel</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* 3. Modifier un appel */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-amber-400 transition-colors">
          <div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
              <Edit3 size={20} />
            </div>
            <h3 className="font-bold text-slate-800 dark:text-white text-base">3. Modifier un appel</h3>
            <ul className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1 list-disc list-inside pl-1">
              <li>Corriger une absence enregistrée par erreur</li>
              <li>Modifier le statut d'un étudiant</li>
              <li>Valable avant validation ou dans le délai</li>
            </ul>
          </div>
          <button
            onClick={() => setActiveTab("appel")}
            className="mt-6 w-full min-h-[44px] py-2.5 px-4 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-600 hover:text-white text-amber-700 dark:text-amber-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-amber-200 dark:border-amber-800 transition-all cursor-pointer"
          >
            <span>Corriger un Appel Récent</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* 4. Consulter l'historique des absences */}
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-indigo-400 transition-colors">
          <div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
              <History size={20} />
            </div>
            <h3 className="font-bold text-slate-800 dark:text-white text-base">4. Historique des absences</h3>
            <ul className="text-xs text-slate-500 dark:text-slate-400 mt-2 space-y-1 list-disc list-inside pl-1">
              <li>Voir les absences de toutes vos classes</li>
              <li>Rechercher par date ou séance</li>
              <li>Filtrer par étudiant ou statut</li>
            </ul>
          </div>
          <button
            onClick={() => setActiveTab("history")}
            className="mt-6 w-full min-h-[44px] py-2.5 px-4 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 font-bold rounded-xl text-xs flex items-center justify-center gap-2 border border-indigo-200 dark:border-indigo-800 transition-all cursor-pointer"
          >
            <span>Consulter les Registres</span>
            <ArrowRight size={14} />
          </button>
        </div>

      </div>

      {/* 5. Consulter des statistiques */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-bold text-slate-800 dark:text-white text-base flex items-center gap-2">
            <TrendingUp size={18} className="text-teal-600" />
            <span>5. Consulter des statistiques pédagogiques</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Nombre d'absences par classe, taux de présence global et liste des étudiants les plus absents.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Taux de présence */}
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col justify-center items-center text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Taux de Présence Global</span>
            <div className="text-5xl font-black text-teal-600 dark:text-teal-400 mt-3">{teacherStats.rate}%</div>
            <p className="text-xs text-slate-500 mt-2">Moyenne calculée sur l'ensemble de vos appels enregistrés</p>
          </div>

          {/* Nombre d'absences par classe */}
          <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3 block">Nombre d'absences par classe</span>
            <div className="flex-1 min-h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teacherStats.absByClass}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" fontSize={11} stroke="#94a3b8" tickLine={false} />
                  <YAxis fontSize={11} stroke="#94a3b8" tickLine={false} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="Absences" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Liste des étudiants ayant le plus d'absences */}
          <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
              <AlertTriangle size={14} className="text-rose-500" />
              <span>Étudiants avec le plus d'absences</span>
            </span>
            <div className="space-y-2 overflow-y-auto flex-1">
              {teacherStats.topAbsentees.length === 0 ? (
                <div className="text-xs text-slate-400 py-6 text-center">Aucune absence enregistrée.</div>
              ) : (
                teacherStats.topAbsentees.map((st, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-white">{st.name}</p>
                      <span className="text-[10px] text-slate-400">{st.className}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded font-black text-rose-700 bg-rose-100 dark:bg-rose-950/80 dark:text-rose-300">
                      {st.count} abs
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
