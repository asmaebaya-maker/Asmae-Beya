import React from "react";
import { 
  FileText, 
  Printer, 
  Search, 
  BadgeHelp,
  Calculator,
  Percent,
  CalendarDays
} from "lucide-react";
import { Student, Class, Attendance, AttendanceStatus, SchoolLevel } from "../types";
import { printDocument } from "../dbStore";

interface ReportsViewProps {
  students: Student[];
  classes: Class[];
  attendance: Attendance[];
  userRole?: string;
  schoolLevel?: string;
}

export default function ReportsView({ students, classes, attendance, userRole, schoolLevel }: ReportsViewProps) {
  // Normalize user school level
  const normUserLevel = (schoolLevel || "").toUpperCase();
  const isAllLevels = normUserLevel === "ALL" || normUserLevel === "TOUS" || (userRole || "").toUpperCase() === "DIRECTEUR" || userRole === "Directeur";

  const defaultInitialLevel = React.useMemo(() => {
    if (isAllLevels) return null;
    if (normUserLevel.includes("COLLEG")) return SchoolLevel.COLLEGE;
    if (normUserLevel.includes("LYCE")) return SchoolLevel.LYCEE;
    if (normUserLevel.includes("MATERNEL") || normUserLevel.includes("PRESCOL")) return SchoolLevel.PRESCOLAIRE;
    return SchoolLevel.PRIMAIRE;
  }, [normUserLevel, isAllLevels]);

  const availableClasses = React.useMemo(() => {
    if (isAllLevels || !defaultInitialLevel) return classes;
    return classes.filter(c => c.schoolLevel === defaultInitialLevel);
  }, [classes, isAllLevels, defaultInitialLevel]);

  // Selection States
  const [reportType, setReportType] = React.useState<"journalier" | "mensuel">("journalier");
  const [selectedClass, setSelectedClass] = React.useState("");
  const [selectedMonth, setSelectedMonth] = React.useState(() => new Date().toISOString().substring(0, 7));
  const [selectedDate, setSelectedDate] = React.useState(() => new Date().toISOString().split('T')[0]);

  React.useEffect(() => {
    if (availableClasses.length > 0 && !selectedClass) {
      setSelectedClass(availableClasses[0].className);
    }
  }, [availableClasses, selectedClass]);

  // Compile calculations based on report choices
  const reportLogs = React.useMemo(() => {
    return attendance.filter(a => {
      const matchClass = selectedClass === "" || a.className === selectedClass;
      const matchTime = reportType === "journalier" 
        ? a.date === selectedDate
        : a.date.startsWith(selectedMonth);

      return matchClass && matchTime;
    });
  }, [attendance, reportType, selectedClass, selectedDate, selectedMonth]);

  const reportMetrics = React.useMemo(() => {
    const evaluatedLogs = reportLogs.filter(a => a.status !== AttendanceStatus.NOT_RECORDED);
    const totalLines = evaluatedLogs.length;
    if (totalLines === 0) {
      return { total: 0, present: 0, absent: 0, late: 0, justified: 0, unrecorded: reportLogs.length, rate: 0 };
    }

    const absent = evaluatedLogs.filter(a => (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && !a.isJustified).length;
    const late = evaluatedLogs.filter(a => a.status === AttendanceStatus.RETARD).length;
    const justified = evaluatedLogs.filter(a => a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true).length;
    const present = evaluatedLogs.filter(a => a.status === AttendanceStatus.PRESENT).length;
    const unrecorded = reportLogs.filter(a => a.status === AttendanceStatus.NOT_RECORDED).length;

    const rate = Math.round(((present + late) / totalLines) * 100);

    return {
      total: totalLines,
      present,
      absent,
      late,
      justified,
      unrecorded,
      rate
    };
  }, [reportLogs]);

  // HTML Print Report Formulation
  const handlePrintPDF = () => {
    const documentTitle = reportType === "journalier" 
      ? `Rapport Journalier d'Assiduité — Classe ${selectedClass} le ${selectedDate.split('-').reverse().join('/')}`
      : `Bilan Mensuel des Absences — Classe ${selectedClass} (${selectedMonth})`;

    const tableRowsHtml = reportLogs.map(a => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${a.studentName}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${a.date.split('-').reverse().join('/')}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">Séance ${a.session || 1}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${a.status}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-style: italic; color: #64748b;">${a.justification || "—"}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">${a.createdBy}</td>
      </tr>
    `).join("");

    const metricsHtml = `
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px; background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0;">
        <div>
          <span style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold;">Séances analysées</span>
          <h3 style="margin: 5px 0 0 0; font-size: 22px; color: #1e293b; font-weight: 800;">${reportMetrics.total}</h3>
        </div>
        <div>
          <span style="font-size: 11px; text-transform: uppercase; color: #10b981; font-weight: bold;">Présents</span>
          <h3 style="margin: 5px 0 0 0; font-size: 22px; color: #10b981; font-weight: 800;">${reportMetrics.present}</h3>
        </div>
        <div>
          <span style="font-size: 11px; text-transform: uppercase; color: #ef4444; font-weight: bold;">Absences (Injustifiées)</span>
          <h3 style="margin: 5px 0 0 0; font-size: 22px; color: #ef4444; font-weight: 800;">${reportMetrics.absent} ${reportMetrics.justified > 0 ? `<sub style="font-size:12px; color:#6366f1;">+${reportMetrics.justified}J</sub>` : ""}</h3>
        </div>
        <div>
          <span style="font-size: 11px; text-transform: uppercase; color: #4f46e5; font-weight: bold;">Taux de présence</span>
          <h3 style="margin: 5px 0 0 0; font-size: 22px; color: #4f46e5; font-weight: 800;">${reportMetrics.rate}%</h3>
        </div>
      </div>
    `;

    const tableHtml = `
      <table style="width: 100%; text-align: left; border-collapse: collapse; margin-top: 20px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Nom complet</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Date</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e; text-align: center;">Séance</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Statut</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Motif</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Saisi par</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml || `<tr><td colspan="6" style="padding: 20px; text-align: center; color: #94a3b8;">Aucun enregistrement d'assiduité dans ce filtre</td></tr>`}
        </tbody>
      </table>
    `;

    printDocument(documentTitle, metricsHtml + tableHtml);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Centre de Rapports & Bilan d'Absences</h2>
        <p className="text-sm text-slate-500 mt-1">Confection de rapports statistiques, préparation des fichiers pour conseils de classe et exports imprimables.</p>
      </div>

      {/* Selector controls */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
        
        <div className="flex border-b border-slate-50 dark:border-slate-800 pb-3 gap-6">
          <button
            onClick={() => setReportType("journalier")}
            className={`font-bold text-xs pb-2 transition-all cursor-pointer ${
              reportType === "journalier" ? "text-teal-600 border-b-2 border-teal-500 font-extrabold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            Rapport Journalier
          </button>
          <button
            onClick={() => setReportType("mensuel")}
            className={`font-bold text-xs pb-2 transition-all cursor-pointer ${
              reportType === "mensuel" ? "text-teal-600 border-b-2 border-teal-500 font-extrabold" : "text-slate-400 hover:text-slate-600"
            }`}
          >
            Bilan Mensuel
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Class picks */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Classe cible *</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
            >
              <option value="">{isAllLevels ? "Toutes les Classes (GSGF)" : "Toutes les Classes de votre niveau"}</option>
              {availableClasses.map(cl => (
                <option key={cl.classId} value={cl.className}>{cl.className}</option>
              ))}
            </select>
          </div>

          {/* Date Picker conditional */}
          {reportType === "journalier" ? (
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date du rapport *</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
              />
            </div>
          ) : (
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Mois d'analyse *</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}

          {/* Action trigger buttons */}
          <div className="flex items-end">
            <button
              onClick={handlePrintPDF}
              id="btn-print-pdf-trigger"
              className="w-full min-h-[44px] py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-teal-500/10 transition-colors cursor-pointer"
            >
              <Printer size={16} />
              Imprimer PDF
            </button>
          </div>

        </div>

      </div>

      {/* Generated Report View Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 sm:p-6 rounded-2xl shadow-sm space-y-5 sm:space-y-6">
        
        {/* Statistics highlights inside layout */}
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Visualisation du Rapport Pré-généré</h3>
          <span className="text-[10px] text-teal-600 dark:text-teal-400 font-bold flex items-center gap-1 font-mono uppercase">
            <Calculator size={12} />
            Indicateurs calculés
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-slate-50/50 dark:bg-slate-950/20 p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Lignes assiduité</p>
            <p className="text-xl font-black text-slate-800 dark:text-white mt-1">{reportMetrics.total}</p>
          </div>
          <div className="bg-slate-50/50 dark:bg-slate-950/20 p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            <p className="text-[10px] text-emerald-600 uppercase tracking-wider font-bold">Présences constatées</p>
            <p className="text-xl font-black text-emerald-600 mt-1">{reportMetrics.present}</p>
          </div>
          <div className="bg-slate-50/50 dark:bg-slate-950/20 p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            <p className="text-[10px] text-rose-600 uppercase tracking-wider font-bold">Absences non justifiées</p>
            <p className="text-xl font-black text-rose-600 mt-1">{reportMetrics.absent}</p>
          </div>
          <div className="bg-slate-50/50 dark:bg-slate-950/20 p-3.5 sm:p-4 rounded-xl border border-slate-100 dark:border-slate-800">
            <p className="text-[10px] text-teal-600 uppercase tracking-wider font-bold">Taux de présence global</p>
            <p className="text-xl font-black text-teal-600 mt-1">{reportMetrics.rate}%</p>
          </div>
        </div>

        {/* Live summary table list */}
        <div className="border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
          {/* Mobile scroll hint */}
          <div className="md:hidden px-4 py-2 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-500 font-semibold flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
            <span>← Défiler horizontalement pour voir le tableau →</span>
            <span className="font-bold text-teal-600 dark:text-teal-400">{reportLogs.length} entrées</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                  <th className="py-3 px-5">Nom complet</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Commentaire d'assiduité</th>
                  <th className="py-3 px-5">Saisi par</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-gray-300">
                {reportLogs.map((a, i) => (
                  <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                    <td className="py-3 px-5 font-bold text-slate-800 dark:text-white">{a.studentName}</td>
                    <td className="py-3 px-4 font-mono font-semibold">{a.date.split('-').reverse().join('/')}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.status === AttendanceStatus.PRESENT ? "bg-emerald-50 text-emerald-700" :
                        a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED ? "bg-rose-50 text-rose-700" :
                        a.status === AttendanceStatus.RETARD ? "bg-amber-50 text-amber-700" :
                        "bg-indigo-50 text-indigo-700"
                      }`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 italic text-slate-400 max-w-xs">{a.justification || "—"}</td>
                    <td className="py-3 px-5 text-slate-450">{a.createdBy}</td>
                  </tr>
                ))}
                {reportLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-slate-400">
                      Aucune ligne de présence ne répond à la configuration de filtres ci-dessus.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
