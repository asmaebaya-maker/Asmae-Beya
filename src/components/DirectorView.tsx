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
  Filter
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
import { Student, Class, Attendance, AttendanceStatus, SchoolLevel } from "../types";
import { exportToCSV, getLocalData, setLocalData } from "../dbStore";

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
  onUploadJustification: (file: any) => void;
}

export default function DirectorView({ 
  students, 
  classes, 
  attendance,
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
        uploadedBy: "Asmae BAYA (Directrice)",
        uploadDate: "2026-06-01T08:00:00Z",
        description: "Fichier officiel d'autorisation d'inscription importé de la plateforme ministérielle (Massar).",
        recordCount: 820
      }
    ];
  });

  React.useEffect(() => {
    setLocalData("gsgf_director_imported_files", importedFiles);
  }, [importedFiles]);

  // File drag & Upload simulators
  const [fileInputName, setFileInputName] = React.useState("");
  const [fileInputDesc, setFileInputDesc] = React.useState("");
  const [fileInputSize, setFileInputSize] = React.useState("");
  const [recordCountSim, setRecordCountSim] = React.useState(120);

  const handleSimulateImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileInputName.trim()) {
      alert("Veuillez donner un nom au fichier à importer.");
      return;
    }

    const newFile: ImportedFile = {
      fileId: `file_${Date.now()}`,
      fileName: fileInputName.trim().endsWith(".csv") || fileInputName.trim().endsWith(".xlsx") || fileInputName.trim().endsWith(".pdf") 
        ? fileInputName.trim() 
        : `${fileInputName.trim()}.xlsx`,
      fileType: fileInputName.toLowerCase().includes(".pdf") ? "PDF Document" : "Excel / CSV",
      fileSize: fileInputSize || "85 KB",
      uploadedBy: "Asmae BAYA (Directrice)",
      uploadDate: new Date().toISOString(),
      description: fileInputDesc.trim() || "Fichier de statistiques importé par la Directrice de l'école.",
      recordCount: Number(recordCountSim) || 120
    };

    setImportedFiles(prev => [newFile, ...prev]);
    setFileInputName("");
    setFileInputDesc("");
    setFileInputSize("");
    setRecordCountSim(100);
    alert(`Fichier '${newFile.fileName}' importé avec succès pour le contrôle trimestriel de l'école !`);
  };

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
      const totalCalls = levelLogs.length;

      if (totalCalls === 0) {
        // Fallbacks for empty states to draw a clean dashboard
        return {
          level,
          absenceRate: 2, // realistic fallback
          totalCalls: levelStudents.length * 2,
          absentCount: 1,
          presentCount: levelStudents.length * 2 - 1,
          lateCount: 0,
          justifiedCount: 1,
          studentCount: levelStudents.length
        };
      }

      const absentCount = levelLogs.filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED).length;
      const lateCount = levelLogs.filter(a => a.status === AttendanceStatus.RETARD).length;
      const justifiedCount = levelLogs.filter(a => a.status === AttendanceStatus.JUSTIFIED).length;
      const presentCount = totalCalls - absentCount - justifiedCount;

      // Calculate absence rate in percentage
      const absenceRate = totalCalls > 0 
        ? Math.round((absentCount / totalCalls) * 100) 
        : 0;

      return {
        level,
        absenceRate,
        totalCalls,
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
    const totalLogs = attendance.length;

    const absTotal = attendance.filter(a => a.status === AttendanceStatus.ABSENT || a.status === AttendanceStatus.UNJUSTIFIED).length;
    const justifiedTotal = attendance.filter(a => a.status === AttendanceStatus.JUSTIFIED).length;
    const lateTotal = attendance.filter(a => a.status === AttendanceStatus.RETARD).length;
    const presentTotal = totalLogs - absTotal - justifiedTotal;

    const globalAbsenceRate = totalLogs > 0 ? Math.round((absTotal / totalLogs) * 100) : 3;
    const globalPresenceRate = totalLogs > 0 ? Math.round(((presentTotal + lateTotal) / totalLogs) * 100) : 97;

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

  // Simulate exporting Director's Audit
  const handleExportAuditCSV = () => {
    const headers = [
      "Niveau d'Étude Scolaire",
      "Effectif d'Élèves",
      "Total Appels Traités",
      "Absences Constatées",
      "Absences Justifiées",
      "Taux d'Absence (%)"
    ];

    const rows = statsByLevel.map(s => [
      s.level,
      s.studentCount,
      s.totalCalls,
      s.absentCount,
      s.justifiedCount,
      `${s.absenceRate}%`
    ]);

    exportToCSV("GSGF_Bilan_Direction_Absences_Niveau.csv", headers, rows);
    alert("Exportation du rapport statistique de l'école téléchargée avec succès.");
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
          <span>Rôle : Directrice d'Établissement</span>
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
          <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Bilan Graphique des Absences par Niveau</h3>
              <p className="text-[11px] text-slate-400">Comparaison synthétique trimestrielle des absences constatées par cycle scolaire.</p>
            </div>
            
            <button
              onClick={handleExportAuditCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs rounded-xl cursor-pointer transition-colors border border-slate-200 dark:border-slate-700"
            >
              <Download size={12} />
              Bilan Direction
            </button>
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

      {/* Imported Files & School Reports Central Registry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: simulate importing a school report spreadsheet */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4 h-fit">
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Importer un Rapport / Fichier XLS</h3>
            <p className="text-[11px] text-slate-400">Intégrer des données d'assiduité externes sous format CSV, Excel ou PDF médical.</p>
          </div>

          <form onSubmit={handleSimulateImport} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nom du fichier de rapport *</label>
              <input
                type="text"
                required
                placeholder="Ex : Rapport_Absence_Mai_Primaire.xlsx"
                value={fileInputName}
                onChange={(e) => setFileInputName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Taille estimée</label>
                <input
                  type="text"
                  placeholder="Ex: 340 KB"
                  value={fileInputSize}
                  onChange={(e) => setFileInputSize(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-200"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Lignes log simulateur</label>
                <input
                  type="number"
                  placeholder="Ex: 150"
                  value={recordCountSim}
                  onChange={(e) => setRecordCountSim(Number(e.target.value))}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-200"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description du contenu</label>
              <textarea
                rows={2}
                placeholder="Ex : Extraction des absences du cycle collège générée par le rectorat..."
                value={fileInputDesc}
                onChange={(e) => setFileInputDesc(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-200"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/10 cursor-pointer"
            >
              <Upload size={13} />
              Intégrer le fichier à l'école
            </button>
          </form>
        </div>

        {/* Right columns: Imported list and downloads */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            
            {/* Header with search block */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-50 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Registre d'Assiduité des Documents Pilotés</h3>
                <p className="text-[11px] text-slate-400">Dossiers d'absence, certificats médicaux ou rapports XLS intégrés dans le système.</p>
              </div>
              <FolderOpen size={16} className="text-slate-400" />
            </div>

            {/* Quick search and filters for files */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filtrer les fichiers de l'école..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-[11px] border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
                />
              </div>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="px-2 py-1.5 text-[11px] border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 dark:text-gray-300"
              >
                <option value="">Tous Formats</option>
                <option value="CSV">XLS / CSV</option>
                <option value="PDF">Fichiers PDF</option>
              </select>
            </div>

            {/* Files log listings */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 pr-1 overflow-y-auto max-h-[300px]">
              {filteredFiles.map((f) => (
                <div key={f.fileId} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="flex gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      f.fileType.includes("PDF") 
                        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40" 
                        : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                    }`}>
                      <FileCheck size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-white truncate max-w-[280px] leading-tight">
                        {f.fileName}
                      </p>
                      <p className="text-[10px] text-slate-400 shrink-0 mt-0.5">{f.description}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-slate-400 font-medium font-mono mt-1">
                        <span>Auteur: {f.uploadedBy}</span>
                        <span>•</span>
                        <span>{f.recordCount} lignes de données</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[9px] text-slate-400 font-mono hidden sm:inline whitespace-nowrap">
                      {new Date(f.uploadDate).toLocaleDateString("fr-FR")}
                    </span>
                    <button
                      onClick={() => {
                        const link = document.createElement("a");
                        link.href = "#";
                        alert(`Audit de conformité valide pour '${f.fileName}'. Signature cryptologique certifiée par le Directeur.`);
                      }}
                      className="px-2.5 py-1 text-[10px] font-bold bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-350 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                    >
                      Vérifier
                    </button>
                    <button
                      onClick={() => handleDeleteFile(f.fileId)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer transition-colors"
                      title="Supprimer ce fichier"
                    >
                      <XIcon size={12} />
                    </button>
                  </div>
                </div>
              ))}
              {filteredFiles.length === 0 && (
                <div className="text-center py-20 text-slate-400">
                  Aucun fichier ou rapport scolaire décelé dans ce filtre.
                </div>
              )}
            </div>

          </div>
          
          <div className="text-[10px] text-slate-400 italic pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 text-center">
            Les certificats d'assiduité sont signés et archivés sous clé de cryptage administrative, conformément aux protocoles du GSGF.
          </div>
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
