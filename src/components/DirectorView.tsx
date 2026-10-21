import React from "react";
import { 
  ShieldAlert, 
  TrendingDown, 
  TrendingUp, 
  FileText, 
  FileSpreadsheet, 
  Upload, 
  Download, 
  BadgeHelp,
  FolderOpen,
  PieChart as PieceIcon,
  Calculator,
  UserCheck2,
  Lock,
  LineChart as LineIcon,
  BookOpen,
  Users2,
  CalendarDays,
  FileCheck,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  Search,
  Filter,
  Bell,
  Clock,
  ArrowRight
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
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";
import { Student, Class, Attendance, AttendanceStatus, SchoolLevel, Notification } from "../types";
import { exportToCSV, getLocalData, setLocalData, printDocument } from "../dbStore";

interface ImportedFile {
  fileId: string;
  fileName: string;
  fileType: string;
  fileSize: string;
  uploadedBy: string;
  uploadDate: string;
  description: string;
  recordCount: number;
}

interface DirectorViewProps {
  students: Student[];
  classes: Class[];
  attendance: Attendance[];
  notifications?: Notification[];
  onUploadJustification: (file: any) => void;
  userRole?: string;
}

export default function DirectorView({ 
  students, 
  classes, 
  attendance,
  notifications = [],
  userRole
}: DirectorViewProps) {
  
  // Selection / Search states
  const [levelFilter, setLevelFilter] = React.useState<string>("");
  const [searchQuery, setSearchQuery] = React.useState("");
  
  // Local state for Director's imported report logs
  const [importedFiles, setImportedFiles] = React.useState<ImportedFile[]>(() => {
    const cached = getLocalData<ImportedFile[]>("gsgf_director_imported_files", []);
    if (cached.length > 0) return cached;
    
    // Default mock list of school files for initial state consistency
    return [
      {
        fileId: "f_imp_001",
        fileName: "Export_Assiduité_Trimestre_1_Primaire.csv",
        fileType: "CSV / Excel",
        fileSize: "142 KB",
        uploadedBy: "Sami BENNIS (Admin)",
        uploadDate: "2026-04-15T14:30:00Z",
        description: "Bilan global d'assiduité du premier trimestre validé pour le cycle Primaire.",
        recordCount: 1850
      },
      {
        fileId: "f_imp_002",
        fileName: "Rapport_Conseil_De_Classe_College_S1.pdf",
        fileType: "PDF Document",
        fileSize: "2.4 MB",
        uploadedBy: "Amina NACIRI (Vie Scolaire)",
        uploadDate: "2026-05-10T10:15:00Z",
        description: "Rapports d'assiduité soumis aux conseils de classes de 3ème et 4ème.",
        recordCount: 450
      },
      {
        fileId: "f_imp_003",
        fileName: "Import_Ministere_Inscriptions_Finit.xlsx",
        fileType: "Excel Spreadsheet",
        fileSize: "512 KB",
        uploadedBy: "Mohammed EL KHOUAJA (Directeur)",
        uploadDate: "2026-06-01T08:00:00Z",
        description: "Fichier officiel d'autorisation d'inscription importé de la plateforme ministérielle (Massar).",
        recordCount: 820
      }
    ];
  });

  React.useEffect(() => {
    setLocalData("gsgf_director_imported_files", importedFiles);
  }, [importedFiles]);

  const handleDeleteFile = (fileId: string) => {
    if (confirm("Voulez-vous supprimer ce rapport du registre d'importation ?")) {
      setImportedFiles(prev => prev.filter(f => f.fileId !== fileId));
    }
  };

  // 1. Calculate Dynamically Absence rates for EACH school level (Niveau)
  const statsByLevel = React.useMemo(() => {
    const levels = [SchoolLevel.PRESCOLAIRE, SchoolLevel.PRIMAIRE, SchoolLevel.COLLEGE, SchoolLevel.LYCEE];
    
    return levels.map(level => {
      const levelStudents = students.filter(s => s.schoolLevel === level);
      const studentIds = levelStudents.map(s => s.studentId);
      
      const levelLogs = attendance.filter(a => studentIds.includes(a.studentId));
      const evaluatedCalls = levelLogs.filter(a => a.status !== AttendanceStatus.NOT_RECORDED).length;

      if (evaluatedCalls === 0) {
        return {
          level,
          absenceRate: 0,
          totalCalls: 0,
          absentCount: 0,
          presentCount: 0,
          lateCount: 0,
          justifiedCount: 0,
          studentCount: levelStudents.length
        };
      }

      const absentCount = levelLogs.filter(a => (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && !a.isJustified).length;
      const lateCount = levelLogs.filter(a => a.status === AttendanceStatus.RETARD).length;
      const justifiedCount = levelLogs.filter(a => a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true).length;
      const presentCount = levelLogs.filter(a => a.status === AttendanceStatus.PRESENT).length;

      // Calculate absence rate strictly from evaluated records
      const absenceRate = Math.round((absentCount / evaluatedCalls) * 100);

      return {
        level,
        absenceRate,
        totalCalls: evaluatedCalls,
        absentCount,
        presentCount,
        lateCount,
        justifiedCount,
        studentCount: levelStudents.length
      };
    });
  }, [students, attendance]);

  // Global School overview metrics
  const globalSchoolMetrics = React.useMemo(() => {
    const totalStudents = students.length;
    const totalClasses = classes.length;
    const evaluatedLogs = attendance.filter(a => a.status !== AttendanceStatus.NOT_RECORDED);
    const totalLogs = evaluatedLogs.length;

    const absTotal = evaluatedLogs.filter(a => (a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED) && !a.isJustified).length;
    const justifiedTotal = evaluatedLogs.filter(a => a.status === AttendanceStatus.JUSTIFIED || a.isJustified === true).length;
    const lateTotal = evaluatedLogs.filter(a => a.status === AttendanceStatus.RETARD).length;
    const presentTotal = evaluatedLogs.filter(a => a.status === AttendanceStatus.PRESENT).length;

    const globalAbsenceRate = totalLogs > 0 ? Math.round((absTotal / totalLogs) * 100) : 0;
    const globalPresenceRate = totalLogs > 0 ? Math.round(((presentTotal + lateTotal) / totalLogs) * 100) : 0;

    return {
      totalStudents,
      totalClasses,
      totalLogs,
      absTotal,
      justifiedTotal,
      lateTotal,
      globalAbsenceRate,
      globalPresenceRate
    };
  }, [students, classes, attendance]);

  // Chart data formatted for recharts
  const levelAbsenceChartData = React.useMemo(() => {
    return statsByLevel.map(s => ({
      name: s.level,
      "Taux d'Absence (%)": s.absenceRate,
      "Élèves Inscrits": s.studentCount
    }));
  }, [statsByLevel]);

  // Filter imported files
  const filteredFiles = React.useMemo(() => {
    return importedFiles.filter(f => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = q === "" || 
        f.fileName.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.uploadedBy.toLowerCase().includes(q);
      
      const matchType = levelFilter === "" || 
        (levelFilter === "CSV" && f.fileType.includes("CSV")) ||
        (levelFilter === "PDF" && f.fileType.includes("PDF")) ||
        (levelFilter === "Excel" && f.fileType.includes("Excel"));

      return matchSearch && matchType;
    });
  }, [importedFiles, searchQuery, levelFilter]);

  // Export Director's Audit as PDF with official school header
  const handleExportAuditPDF = () => {
    const htmlContent = `
      <div class="mb-4">
        <h5 class="pb-2 font-bold" style="color: #0f766e; font-weight: 700; border-bottom: 1px solid #cbd5e1;">1. Indicateurs Majeurs de l'Établissement (GSGF)</h5>
        <div class="row g-3 mt-1">
          <div class="col-6 col-md-3">
            <div class="p-3 border rounded text-center" style="background-color: #f8fafc; border-color: #e2e8f0 !important;">
              <span class="text-muted d-block uppercase tracking-wider" style="font-size: 10px; font-weight: 600;">Présence Globale</span>
              <strong class="text-success fs-4 d-block mt-1">${globalSchoolMetrics.globalPresenceRate}%</strong>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-3 border rounded text-center" style="background-color: #f8fafc; border-color: #e2e8f0 !important;">
              <span class="text-muted d-block uppercase tracking-wider" style="font-size: 10px; font-weight: 600;">Taux d'Absence</span>
              <strong class="text-danger fs-4 d-block mt-1">${globalSchoolMetrics.globalAbsenceRate}%</strong>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-3 border rounded text-center" style="background-color: #f8fafc; border-color: #e2e8f0 !important;">
              <span class="text-muted d-block uppercase tracking-wider" style="font-size: 10px; font-weight: 600;">Retards Relevés</span>
              <strong class="text-dark fs-4 d-block mt-1">${globalSchoolMetrics.lateTotal}</strong>
            </div>
          </div>
          <div class="col-6 col-md-3">
            <div class="p-3 border rounded text-center" style="background-color: #f8fafc; border-color: #e2e8f0 !important;">
              <span class="text-muted d-block uppercase tracking-wider" style="font-size: 10px; font-weight: 600;">Médiations / Justifiés</span>
              <strong class="text-primary fs-4 d-block mt-1">${globalSchoolMetrics.justifiedTotal}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="mb-4">
        <h5 class="pb-2 font-bold" style="color: #0f766e; font-weight: 700; border-bottom: 1px solid #cbd5e1;">2. Répartition des Effectifs Globaux</h5>
        <div class="row g-3 mt-1">
          <div class="col-6">
            <div class="p-3 border rounded text-center" style="background-color: #f8fafc; border-color: #e2e8f0 !important;">
              <span class="text-muted d-block uppercase tracking-wider" style="font-size: 10px; font-weight: 600;">Total Élèves Inscrits</span>
              <strong class="text-dark fs-5 d-block mt-1">${globalSchoolMetrics.totalStudents} Élèves</strong>
            </div>
          </div>
          <div class="col-6">
            <div class="p-3 border rounded text-center" style="background-color: #f8fafc; border-color: #e2e8f0 !important;">
              <span class="text-muted d-block uppercase tracking-wider" style="font-size: 10px; font-weight: 600;">Total Classes Opérationnelles</span>
              <strong class="text-dark fs-5 d-block mt-1">${globalSchoolMetrics.totalClasses} Classes</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="mb-4">
        <h5 class="pb-2 font-bold" style="color: #0f766e; font-weight: 700; border-bottom: 1px solid #cbd5e1;">3. Statistiques de l'Assiduité par Cycle / Niveau</h5>
        <table class="table table-bordered align-middle">
          <thead>
            <tr>
              <th class="text-center">Cycle / Niveau</th>
              <th class="text-center">Effectif Élèves</th>
              <th class="text-center">Total Appels</th>
              <th class="text-center">Absences Constatées</th>
              <th class="text-center">Absences Justifiées</th>
              <th class="text-center">Retards Relevés</th>
              <th class="text-center">Taux d'Absence (%)</th>
            </tr>
          </thead>
          <tbody>
            ${statsByLevel.map(s => `
              <tr>
                <td class="fw-bold">${s.level}</td>
                <td class="text-center font-monospace">${s.studentCount}</td>
                <td class="text-center font-monospace">${s.totalCalls}</td>
                <td class="text-center font-monospace text-danger">${s.absentCount}</td>
                <td class="text-center font-monospace text-success">${s.justifiedCount}</td>
                <td class="text-center font-monospace text-warning">${s.lateCount}</td>
                <td class="text-center font-monospace fw-bold" style="color: ${s.absenceRate > 8 ? '#dc3545' : s.absenceRate > 5 ? '#ffc107' : '#198754'}">${s.absenceRate}%</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    printDocument("Bilan Global de l'Assiduité Scolaire", htmlContent);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper Status Banner with warnings */}
      <div className="bg-red-500/10 border border-red-500/20 dark:bg-red-950/20 dark:border-red-900/40 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Lock className="text-red-700 dark:text-red-400 shrink-0" size={18} />
            <span className="text-[10px] uppercase font-bold tracking-widest text-red-700 dark:text-red-400 font-mono">Session de Pilotage Directeur Active</span>
          </div>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-red-400">Section Direction — Accès Sécurisé & Lecture Seule</h2>
          <p className="text-xs text-slate-500 dark:text-gray-400">
            Conformément à la politique d'assiduité, votre session d'observation directoriale désactive les changements directs pour sécuriser le registre officiel d'assiduité de l'école.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-350 shadow-xs shrink-0 font-mono">
          <span>Rôle : Directeur d'Établissement</span>
        </div>
      </div>

      {/* Dynamic stats card for school level tracking */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {statsByLevel.map((stat, i) => {
          // Color coding depending on level
          const textColors = [
            "text-amber-600 dark:text-amber-400",
            "text-teal-600 dark:text-teal-400",
            "text-indigo-600 dark:text-indigo-400",
            "text-rose-600 dark:text-rose-400"
          ];
          const borderColors = [
            "border-amber-100 dark:border-amber-950/60",
            "border-teal-100 dark:border-teal-950/60",
            "border-indigo-100 dark:border-indigo-950/60",
            "border-rose-100 dark:border-rose-950/60"
          ];
          const textBgColors = [
            "bg-amber-500/10 text-amber-700",
            "bg-teal-500/10 text-teal-700",
            "bg-indigo-500/10 text-indigo-700",
            "bg-rose-500/10 text-rose-700"
          ];

          return (
            <div key={i} className={`bg-white dark:bg-slate-900 duration-150 transition-all border p-5 rounded-2xl shadow-xs space-y-3 ${borderColors[i]}`}>
              <div className="flex justify-between items-start">
                <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${textBgColors[i]}`}>
                  {stat.level}
                </span>
                <span className="text-[10px] text-slate-400 font-mono font-semibold">{stat.studentCount} Éls</span>
              </div>
              
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Taux d'Absence</span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <h3 className={`text-2xl font-black ${textColors[i]}`}>{stat.absenceRate}%</h3>
                  <span className="text-[10px] text-slate-400 font-semibold font-mono">sur {stat.totalCalls} appels</span>
                </div>
              </div>

              {/* Status Indicator slider */}
              <div className="space-y-1.5">
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full ${
                      stat.absenceRate > 8 ? "bg-rose-500" :
                      stat.absenceRate > 5 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${stat.absenceRate}%` }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                  <span>Abs: {stat.absentCount}</span>
                  <span>Justifiés: {stat.justifiedCount}</span>
                  <span>Légaux (Téléc): {stat.lateCount} ret</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Global Indicators section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Absence rate charts for each school levels */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-50 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Bilan Graphique des Absences par Niveau</h3>
              <p className="text-[11px] text-slate-400">Comparaison synthétique trimestrielle des absences constatées par cycle scolaire.</p>
            </div>
            
            {userRole !== "Administrateur" && (
              <button
                type="button"
                onClick={handleExportAuditPDF}
                className="w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs rounded-xl cursor-pointer transition-colors border border-slate-200 dark:border-slate-700"
              >
                <Download size={14} />
                Bilan Direction (PDF)
              </button>
            )}
          </div>

          <div className="h-64 mt-4 select-none">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={levelAbsenceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis name="Taux d'Absence (%)" stroke="#94a3b8" fontSize={11} tickLine={false} unit="%" />
                <Tooltip formatter={(value) => [`${value}%`, "Taux d'Absence"]} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Taux d'Absence (%)" fill="#ef4444" radius={[6, 6, 0, 0]} name="Taux d'Absence Actuelle" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Global summary reports metrics */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="border-b border-slate-50 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Indicateurs Majeurs du GSGF</h3>
            <p className="text-[11px] text-slate-400">Synthèse consolidée des statistiques d'assiduité globale.</p>
          </div>

          <div className="py-4 space-y-4">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-medium">Présence globale de l'école</span>
              <span className="font-bold text-emerald-600 text-sm">{globalSchoolMetrics.globalPresenceRate}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${globalSchoolMetrics.globalPresenceRate}%` }} />
            </div>

            <div className="flex justify-between items-center text-xs pt-1">
              <span className="text-slate-500 font-medium">Taux d'absence générale décelé</span>
              <span className="font-bold text-rose-500 text-sm">{globalSchoolMetrics.globalAbsenceRate}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-rose-500 rounded-full" style={{ width: `${globalSchoolMetrics.globalAbsenceRate}%` }} />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-950/40 p-2.5 rounded-xl text-center border border-slate-100 dark:border-slate-850">
                <span className="text-[10px] text-slate-400 block font-medium">Retards relevés</span>
                <span className="font-black text-slate-800 dark:text-white text-sm block mt-0.5">{globalSchoolMetrics.lateTotal}</span>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950/40 p-2.5 rounded-xl text-center border border-slate-100 dark:border-slate-850">
                <span className="text-[10px] text-slate-400 block font-medium">Médiations Validées</span>
                <span className="font-black text-indigo-600 block mt-0.5 text-sm">{globalSchoolMetrics.justifiedTotal}</span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <div className="p-3 bg-teal-500/5 text-teal-700 dark:text-teal-400 rounded-xl border border-teal-500/10 text-center text-[11px] font-medium leading-normal flex items-center justify-center gap-1.5">
              <Sparkles size={13} />
              L'école se situe dans le seuil vert d'assiduité.
            </div>
          </div>
        </div>

      </div>

      {/* Flux d'activités & Alertes en Temps Réel — Réservé exclusivement à la Session Direction */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-50 dark:border-slate-800 pb-3 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Bell size={16} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Flux d'activités & Journal des Alertes</h3>
              <p className="text-[11px] text-slate-400">Flux d'activité exclusif à la session Direction : suivi des appels, alertes SMS aux tuteurs et seuils d'absence.</p>
            </div>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono">
            {notifications.length} événements enregistrés
          </span>
        </div>

        <div className="space-y-3 pt-2">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              Aucun événement récent dans le flux d'activité.
            </div>
          ) : (
            notifications.slice(0, 6).map((notif) => (
              <div 
                key={notif.notificationId} 
                className="flex items-start justify-between p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 hover:border-teal-200 dark:hover:border-teal-800 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`mt-0.5 shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
                    notif.type === "sms" ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" :
                    notif.type === "email" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400" :
                    "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400"
                  }`}>
                    <Bell size={13} />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-slate-800 dark:text-white text-xs">{notif.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-2 leading-relaxed">{notif.message}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right pl-3 text-[10px] font-mono text-slate-400">
                  <span>{new Date(notif.date).toLocaleDateString("fr-FR")}</span>
                  <span className="block">{new Date(notif.date).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </div>
  );
}

// Compact X asset since lucide lucide-x isn't explicitly mapped
function XIcon({ size }: { size: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
  );
}
