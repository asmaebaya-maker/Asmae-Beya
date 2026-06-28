import React from "react";
import { 
  Search, 
  Trash2, 
  Calendar, 
  HelpCircle, 
  Filter, 
  AlertTriangle, 
  CheckCircle,
  FileSpreadsheet
} from "lucide-react";
import { Student, Attendance, Class, SchoolLevel, AttendanceStatus } from "../types";
import { exportToCSV } from "../dbStore";

interface HistoryViewProps {
  attendance: Attendance[];
  students: Student[];
  classes: Class[];
}

export default function HistoryView({ attendance, students, classes }: HistoryViewProps) {
  
  // States
  const [searchQuery, setSearchQuery] = React.useState("");
  const [levelFilter, setLevelFilter] = React.useState("");
  const [classFilter, setClassFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [selectedMonth, setSelectedMonth] = React.useState("");
  const [selectedDate, setSelectedDate] = React.useState("");

  // Clean filters button
  const handleClearFilters = () => {
    setSearchQuery("");
    setLevelFilter("");
    setClassFilter("");
    setStatusFilter("");
    setSelectedMonth("");
    setSelectedDate("");
  };

  // Compile unique months present in logs (YYYY-MM Format)
  const availableMonths = React.useMemo(() => {
    const list = attendance.map(a => a.date.substring(0, 7));
    return Array.from(new Set(list)).sort().reverse(); // Decending
  }, [attendance]);

  const monthLabel = (mStr: string) => {
    const parts = mStr.split('-');
    const months = [
      "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
      "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
    ];
    const idx = parseInt(parts[1], 10) - 1;
    return `${months[idx]} ${parts[0]}`;
  };

  // Filter list
  const filteredAttendance = React.useMemo(() => {
    return attendance.filter(a => {
      const q = searchQuery.toLowerCase().trim();
      const matchName = q === "" || a.studentName.toLowerCase().includes(q) || a.studentId.includes(q);
      
      const matchLevel = levelFilter === "" || a.schoolLevel === levelFilter;
      const matchClass = classFilter === "" || a.className === classFilter;
      const matchStatus = statusFilter === "" || a.status === statusFilter;
      const matchMonth = selectedMonth === "" || a.date.startsWith(selectedMonth);
      const matchDate = selectedDate === "" || a.date === selectedDate;

      return matchName && matchLevel && matchClass && matchStatus && matchMonth && matchDate;
    });
  }, [attendance, searchQuery, levelFilter, classFilter, statusFilter, selectedMonth, selectedDate]);

  const countByStatus = (status: AttendanceStatus) => {
    return filteredAttendance.filter(a => a.status === status).length;
  };

  // Run statistics summary of absences
  const totalAbsents = countByStatus(AttendanceStatus.ABSENT) + countByStatus(AttendanceStatus.UNJUSTIFIED);
  const totalJustified = countByStatus(AttendanceStatus.JUSTIFIED);
  const totalLate = countByStatus(AttendanceStatus.RETARD);
  const totalPresents = countByStatus(AttendanceStatus.PRESENT);

  const handleExportCSV = () => {
    const headers = [
      "ID Élève",
      "Nom complet",
      "Niveau",
      "Classe",
      "Date",
      "Statut d'assiduité",
      "Commentaire / Justification",
      "Appel saisi par",
      "Date d'enregistrement"
    ];

    const rows = filteredAttendance.map(a => [
      a.studentId,
      a.studentName,
      a.schoolLevel,
      a.className,
      a.date,
      a.status,
      a.justification || "",
      a.createdBy,
      a.createdAt
    ]);

    exportToCSV("GSGF_Journal_Presences.csv", headers, rows);
  };

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Historique d'Assiduité</h2>
          <p className="text-sm text-slate-500 mt-1 font-sans">Index consultatif des absences de chaque classe avec filtres multi-critères.</p>
        </div>
        <button
          onClick={handleExportCSV}
          id="btn-export-history"
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-semibold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
        >
          <FileSpreadsheet size={15} />
          Exporter cette vue (Excel CSV)
        </button>
      </div>

      {/* Stats Summary cards row for this search */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Présences</span>
          <h4 className="text-lg font-black text-emerald-600 mt-1">{totalPresents}</h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Absences non justifiées</span>
          <h4 className="text-lg font-black text-rose-600 mt-1">{totalAbsents}</h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Absences Justifiées</span>
          <h4 className="text-lg font-black text-indigo-600 mt-1">{totalJustified}</h4>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Arrivées Retardées</span>
          <h4 className="text-lg font-black text-amber-500 mt-1">{totalLate}</h4>
        </div>

      </div>

      {/* Query Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-3">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block flex items-center gap-1">
          <Filter size={12} />
          Filtres de recherche avancés
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          
          {/* Query text */}
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Élève ou ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
            />
          </div>

          {/* Level Filter */}
          <select
            value={levelFilter}
            onChange={(e) => { setLevelFilter(e.target.value); setClassFilter(""); }}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Tous les Cycles</option>
            <option value={SchoolLevel.PRESCOLAIRE}>Préscolaire</option>
            <option value={SchoolLevel.PRIMAIRE}>Primaire</option>
            <option value={SchoolLevel.COLLEGE}>Collège</option>
            <option value={SchoolLevel.LYCEE}>Lycée</option>
          </select>

          {/* Class filter */}
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Toutes les Classes</option>
            {classes
              .filter(cl => levelFilter === "" || cl.schoolLevel === levelFilter)
              .map(cl => (
                <option key={cl.classId} value={cl.className}>{cl.className}</option>
              ))
            }
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Tous les Statuts</option>
            <option value={AttendanceStatus.PRESENT}>Présent</option>
            <option value={AttendanceStatus.ABSENT}>Absent</option>
            <option value={AttendanceStatus.RETARD}>En Retard</option>
            <option value={AttendanceStatus.JUSTIFIED}>Absence Justifiée</option>
          </select>

          {/* Month query */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Tous les Mois</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </select>

          {/* Date Picker direct */}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
          />

        </div>

        {/* Clear buttons filters */}
        {(searchQuery || levelFilter || classFilter || statusFilter || selectedMonth || selectedDate) && (
          <div className="flex justify-end">
            <button
              onClick={handleClearFilters}
              className="text-[11px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1"
            >
              Réinitialiser les filtres
            </button>
          </div>
        )}

      </div>

      {/* Grid of Results */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold text-[10px] uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <th className="py-4 px-6">Élève</th>
                <th className="py-4 px-4">Cycle</th>
                <th className="py-4 px-4">Classe</th>
                <th className="py-4 px-4">Date d'appel</th>
                <th className="py-4 px-4">Statut d'assiduité</th>
                <th className="py-4 px-4">Note / Justification</th>
                <th className="py-4 px-6">Saisi par</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredAttendance.map((a) => {
                
                return (
                  <tr key={a.attendanceId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 text-xs transition-colors">
                    
                    {/* Name */}
                    <td className="py-3.5 px-6 font-extrabold text-slate-800 dark:text-white">
                      {a.studentName}
                    </td>

                    {/* Level */}
                    <td className="py-3.5 px-4 text-slate-500 font-semibold">
                      {a.schoolLevel}
                    </td>

                    {/* Class */}
                    <td className="py-3.5 px-4 font-bold text-teal-700 dark:text-teal-400">
                      {a.className}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 font-mono font-semibold">
                      {a.date.split('-').reverse().join('/')}
                    </td>

                    {/* Status badge */}
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                        a.status === AttendanceStatus.PRESENT ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" :
                        a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400" :
                        a.status === AttendanceStatus.RETARD ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400" :
                        "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          a.status === AttendanceStatus.PRESENT ? "bg-emerald-500" :
                          a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED ? "bg-rose-500" :
                          a.status === AttendanceStatus.RETARD ? "bg-amber-500" : "bg-indigo-500"
                        }`} />
                        {a.status}
                      </span>
                    </td>

                    {/* Commentary */}
                    <td className="py-3.5 px-4 text-slate-500 italic max-w-xs truncate">
                      {a.justification || "—"}
                    </td>

                    {/* Author logger */}
                    <td className="py-3.5 px-6 text-slate-400 font-medium">
                      {a.createdBy}
                    </td>

                  </tr>
                );
              })}
              {filteredAttendance.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    Aucun appel correspondant à vos critères de filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
