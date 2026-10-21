import React from "react";
import { 
  Search, 
  Trash2, 
  Calendar, 
  HelpCircle, 
  Filter, 
  AlertTriangle, 
  CheckCircle,
  FileSpreadsheet,
  FileText,
  Printer,
  Check,
  X
} from "lucide-react";
import { Student, Attendance, Class, SchoolLevel, AttendanceStatus } from "../types";
import { exportToCSV, printDocument } from "../dbStore";
import { SESSIONS } from "./AttendanceView";

interface HistoryViewProps {
  attendance: Attendance[];
  students: Student[];
  classes: Class[];
  userRole?: string;
  schoolLevel?: string;
}

export default function HistoryView({ attendance, students, classes, userRole, schoolLevel }: HistoryViewProps) {
  // Normalize user school level to determine allowed levels
  const normUserLevel = (schoolLevel || "").toUpperCase();
  const isAllLevels = normUserLevel === "ALL" || normUserLevel === "TOUS" || (userRole || "").toUpperCase() === "DIRECTEUR" || userRole === "Directeur";

  const defaultUserLevelStr = React.useMemo(() => {
    if (isAllLevels) return "";
    if (normUserLevel.includes("COLLEG")) return SchoolLevel.COLLEGE;
    if (normUserLevel.includes("LYCE")) return SchoolLevel.LYCEE;
    if (normUserLevel.includes("MATERNEL") || normUserLevel.includes("PRESCOL")) return SchoolLevel.PRESCOLAIRE;
    return SchoolLevel.PRIMAIRE;
  }, [normUserLevel, isAllLevels]);

  // States
  const [searchQuery, setSearchQuery] = React.useState("");
  const [levelFilter, setLevelFilter] = React.useState(defaultUserLevelStr);
  const [classFilter, setClassFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [sessionFilter, setSessionFilter] = React.useState("");
  const [justifiedFilter, setJustifiedFilter] = React.useState("");
  const [selectedMonth, setSelectedMonth] = React.useState("");
  const [selectedDate, setSelectedDate] = React.useState("");

  // Enforce level filter for restricted roles
  React.useEffect(() => {
    if (!isAllLevels) {
      setLevelFilter(defaultUserLevelStr);
    }
  }, [defaultUserLevelStr, isAllLevels]);

  // Clean filters button
  const handleClearFilters = () => {
    setSearchQuery("");
    setLevelFilter(isAllLevels ? "" : defaultUserLevelStr);
    setClassFilter("");
    setStatusFilter("");
    setSessionFilter("");
    setJustifiedFilter("");
    setSelectedMonth("");
    setSelectedDate("");
  };

  // Compile unique months present in logs (YYYY-MM Format)
  const availableMonths = React.useMemo(() => {
    const list = attendance.map(a => a.date.substring(0, 7));
    return Array.from(new Set(list)).sort().reverse(); // Descending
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
      const matchName = q === "" || a.studentName.toLowerCase().includes(q) || a.studentId.toLowerCase().includes(q);
      
      const matchLevel = levelFilter === "" || a.schoolLevel === levelFilter;
      const matchClass = classFilter === "" || a.className === classFilter;
      const matchStatus = statusFilter === "" || a.status === statusFilter;
      const matchMonth = selectedMonth === "" || a.date.startsWith(selectedMonth);
      const matchDate = selectedDate === "" || a.date === selectedDate;
      const matchSession = sessionFilter === "" || String(a.session || 1) === sessionFilter;

      const isJustified = a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true;
      const isUnjustified = (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && !a.isJustified;
      const matchJustified = justifiedFilter === "" 
        ? true 
        : justifiedFilter === "yes" 
          ? isJustified 
          : isUnjustified;

      return matchName && matchLevel && matchClass && matchStatus && matchMonth && matchDate && matchSession && matchJustified;
    });
  }, [attendance, searchQuery, levelFilter, classFilter, statusFilter, sessionFilter, justifiedFilter, selectedMonth, selectedDate]);

  const countByStatus = (status: AttendanceStatus) => {
    return filteredAttendance.filter(a => a.status === status).length;
  };

  // Run statistics summary of absences
  const totalAbsents = countByStatus(AttendanceStatus.ABSENT) + countByStatus(AttendanceStatus.UNJUSTIFIED);
  const totalJustified = filteredAttendance.filter(a => a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true).length;
  const totalLate = countByStatus(AttendanceStatus.RETARD);
  const totalPresents = countByStatus(AttendanceStatus.PRESENT);
  const totalUnrecorded = countByStatus(AttendanceStatus.NOT_RECORDED);

  // Exporter en document officiel PDF contenant le logo
  const handleExportPDF = () => {
    const documentTitle = "Registre Général d'Assiduité — Journal des Séances";

    const filterInfo = [
      classFilter ? `Classe: ${classFilter}` : "Toutes les classes",
      sessionFilter ? `Séance: ${sessionFilter}` : "Toutes les séances",
      statusFilter ? `Statut: ${statusFilter}` : "Tous les statuts",
      selectedDate ? `Date: ${selectedDate.split('-').reverse().join('/')}` : "",
      selectedMonth ? `Mois: ${selectedMonth}` : "",
    ].filter(Boolean).join(" | ");

    const summaryCardsHtml = `
      <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 24px; background: #f8fafc; padding: 16px; border-radius: 10px; border: 1px solid #e2e8f0;">
        <div style="text-align: center;">
          <span style="font-size: 10px; text-transform: uppercase; color: #10b981; font-weight: bold;">Présences</span>
          <div style="font-size: 20px; font-weight: 800; color: #10b981; margin-top: 4px;">${totalPresents}</div>
        </div>
        <div style="text-align: center;">
          <span style="font-size: 10px; text-transform: uppercase; color: #ef4444; font-weight: bold;">Absences</span>
          <div style="font-size: 20px; font-weight: 800; color: #ef4444; margin-top: 4px;">${totalAbsents}</div>
        </div>
        <div style="text-align: center;">
          <span style="font-size: 10px; text-transform: uppercase; color: #6366f1; font-weight: bold;">Justifiées</span>
          <div style="font-size: 20px; font-weight: 800; color: #6366f1; margin-top: 4px;">${totalJustified}</div>
        </div>
        <div style="text-align: center;">
          <span style="font-size: 10px; text-transform: uppercase; color: #f59e0b; font-weight: bold;">Retards</span>
          <div style="font-size: 20px; font-weight: 800; color: #f59e0b; margin-top: 4px;">${totalLate}</div>
        </div>
        <div style="text-align: center;">
          <span style="font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold;">Non saisis</span>
          <div style="font-size: 20px; font-weight: 800; color: #64748b; margin-top: 4px;">${totalUnrecorded}</div>
        </div>
      </div>
      <p style="font-size: 11px; color: #64748b; margin-bottom: 15px;"><strong>Filtres appliqués :</strong> ${filterInfo}</p>
    `;

    const tableRowsHtml = filteredAttendance.map(a => {
      const isJust = a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true;
      const statusBadge = a.status === AttendanceStatus.PRESENT ? '<span style="color: #10b981; font-weight: bold;">Présent</span>' :
                          a.status === AttendanceStatus.RETARD ? '<span style="color: #f59e0b; font-weight: bold;">Retard</span>' :
                          a.status === AttendanceStatus.NOT_RECORDED ? '<span style="color: #64748b; font-style: italic;">Non saisi</span>' :
                          '<span style="color: #ef4444; font-weight: bold;">Absent</span>';

      return `
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${a.date.split('-').reverse().join('/')}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold; color: #0f766e;">Séance ${a.session || 1}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${a.studentName}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${a.className}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${statusBadge}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-style: italic; color: #64748b;">${a.justification || "—"}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">${isJust ? '<strong style="color: #10b981;">Oui</strong>' : '<span style="color: #94a3b8;">Non</span>'}</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">${a.createdBy}</td>
        </tr>
      `;
    }).join("");

    const tableHtml = `
      <table style="width: 100%; text-align: left; border-collapse: collapse;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Date</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e; text-align: center;">Séance</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Élève</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Classe</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Statut</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Motif</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e; text-align: center;">Justifiée</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Opérateur</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml || `<tr><td colspan="8" style="padding: 20px; text-align: center; color: #94a3b8;">Aucun enregistrement d'assiduité</td></tr>`}
        </tbody>
      </table>
    `;

    printDocument(documentTitle, summaryCardsHtml + tableHtml);
  };

  return (
    <div className="space-y-6">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Historique d'Assiduité par Élève & Séance</h2>
          <p className="text-sm text-slate-500 mt-1 font-sans">
            Index consultatif précis : Date | Séance | Statut | Motif | Justification avec filtres multi-critères.
          </p>
        </div>
        {/* Exportation désactivée pour la session enseignant (réservée à la direction et l'administration) */}
        {userRole !== "Enseignant" && (
          <button
            type="button"
            onClick={handleExportPDF}
            id="btn-export-history-pdf"
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-teal-500/10 transition-colors cursor-pointer shrink-0"
          >
            <Printer size={16} />
            <span>Exporter en PDF (avec Logo)</span>
          </button>
        )}
      </div>

      {/* Stats Summary cards row for this search */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        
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

        <div className="col-span-2 md:col-span-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Non Saisis</span>
          <h4 className="text-lg font-black text-slate-500 mt-1">{totalUnrecorded}</h4>
        </div>

      </div>

      {/* Query Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-3">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 block flex items-center gap-1">
          <Filter size={12} />
          Filtres de recherche avancés (Élève, Classe, Date, Période, Séance, Statut, Justification)
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2.5">
          
          {/* Query text: Student */}
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Élève ou ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
            />
          </div>

          {/* Level Filter */}
          <select
            value={levelFilter}
            disabled={!isAllLevels}
            onChange={(e) => { setLevelFilter(e.target.value); setClassFilter(""); }}
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300 disabled:opacity-75 disabled:cursor-not-allowed font-semibold"
          >
            {isAllLevels ? (
              <>
                <option value="">Tous les Cycles</option>
                <option value={SchoolLevel.PRESCOLAIRE}>Préscolaire</option>
                <option value={SchoolLevel.PRIMAIRE}>Primaire</option>
                <option value={SchoolLevel.COLLEGE}>Collège</option>
                <option value={SchoolLevel.LYCEE}>Lycée</option>
              </>
            ) : (
              <option value={defaultUserLevelStr}>
                {defaultUserLevelStr} (Votre niveau)
              </option>
            )}
          </select>

          {/* Class filter */}
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Toutes les Classes</option>
            {classes
              .filter(cl => levelFilter === "" || cl.schoolLevel === levelFilter)
              .map(cl => (
                <option key={cl.classId} value={cl.className}>{cl.className}</option>
              ))
            }
          </select>

          {/* Séance filter (1 to 8) */}
          <select
            value={sessionFilter}
            onChange={(e) => setSessionFilter(e.target.value)}
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300 font-semibold"
          >
            <option value="">Toutes Séances</option>
            {SESSIONS.map(s => (
              <option key={s.id} value={String(s.id)}>{s.label}</option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Tous Statuts</option>
            <option value={AttendanceStatus.PRESENT}>Présent</option>
            <option value={AttendanceStatus.ABSENT}>Absent</option>
            <option value={AttendanceStatus.RETARD}>En Retard</option>
            <option value={AttendanceStatus.JUSTIFIED}>Absence Justifiée</option>
            <option value={AttendanceStatus.NOT_RECORDED}>Non saisi</option>
          </select>

          {/* Justified / Unjustified filter */}
          <select
            value={justifiedFilter}
            onChange={(e) => setJustifiedFilter(e.target.value)}
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Justification : Toutes</option>
            <option value="yes">Justifiée (Oui)</option>
            <option value="no">Non Justifiée (Non)</option>
          </select>

          {/* Month query */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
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
            className="px-2 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
          />

        </div>

        {/* Clear buttons filters */}
        {(searchQuery || levelFilter || classFilter || statusFilter || sessionFilter || justifiedFilter || selectedMonth || selectedDate) && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-[11px] font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
            >
              Réinitialiser tous les filtres
            </button>
          </div>
        )}

      </div>

      {/* Grid of Results strictly formatting: Date | Séance | Statut | Motif | Justification */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
        {/* Mobile scroll hint */}
        <div className="md:hidden px-4 py-2.5 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-500 font-semibold flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <span>← Défiler horizontalement pour voir toutes les colonnes →</span>
          <span className="font-bold text-teal-600 dark:text-teal-400">{filteredAttendance.length} entrées</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold text-[10px] uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <th className="py-4 px-5">Élève</th>
                <th className="py-4 px-3">Classe</th>
                <th className="py-4 px-3">Date</th>
                <th className="py-4 px-3 text-center">Séance</th>
                <th className="py-4 px-4">Statut</th>
                <th className="py-4 px-4">Motif</th>
                <th className="py-4 px-3 text-center">Justification</th>
                <th className="py-4 px-4">Saisi par</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredAttendance.map((a) => {
                const sessionNum = a.session || 1;
                const isJustified = a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true;
                
                return (
                  <tr key={a.attendanceId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 text-xs transition-colors">
                    
                    {/* Student Name */}
                    <td className="py-3 px-5 font-extrabold text-slate-800 dark:text-white">
                      {a.studentName}
                    </td>

                    {/* Class */}
                    <td className="py-3 px-3 font-semibold text-teal-700 dark:text-teal-400">
                      {a.className}
                    </td>

                    {/* Date */}
                    <td className="py-3 px-3 font-mono font-semibold">
                      {a.date.split('-').reverse().join('/')}
                    </td>

                    {/* Séance */}
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded font-black text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {sessionNum}
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                        a.status === AttendanceStatus.PRESENT ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400" :
                        a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400" :
                        a.status === AttendanceStatus.RETARD ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400" :
                        a.status === AttendanceStatus.JUSTIFIED ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400" :
                        "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          a.status === AttendanceStatus.PRESENT ? "bg-emerald-500" :
                          a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED ? "bg-rose-500" :
                          a.status === AttendanceStatus.RETARD ? "bg-amber-500" :
                          a.status === AttendanceStatus.JUSTIFIED ? "bg-indigo-500" :
                          "bg-slate-400"
                        }`} />
                        {a.status}
                      </span>
                    </td>

                    {/* Motif */}
                    <td className="py-3 px-4 text-slate-500 italic max-w-xs truncate">
                      {a.justification || "—"}
                    </td>

                    {/* Justification: Oui / Non */}
                    <td className="py-3 px-3 text-center">
                      {isJustified ? (
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 inline-flex items-center gap-1">
                          <Check size={11} />
                          Oui
                        </span>
                      ) : (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) ? (
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 inline-flex items-center gap-1">
                          <X size={11} />
                          Non
                        </span>
                      ) : (
                        <span className="text-slate-400 font-mono text-xs">—</span>
                      )}
                    </td>

                    {/* Author logger */}
                    <td className="py-3 px-4 text-slate-400 font-medium">
                      {a.createdBy}
                    </td>

                  </tr>
                );
              })}
              {filteredAttendance.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-400">
                    Aucun enregistrement d'assiduité correspondant à vos critères de filtres.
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
