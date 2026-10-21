import React from "react";
import { 
  BadgeCheck, 
  UserX, 
  Clock, 
  CheckSquare, 
  Save, 
  HelpCircle,
  CalendarCheck2,
  Lock,
  AlertTriangle,
  RotateCcw,
  Check,
  X
} from "lucide-react";
import { Student, Class, SchoolLevel, Attendance, AttendanceStatus } from "../types";

interface AttendanceViewProps {
  students: Student[];
  classes: Class[];
  attendance?: Attendance[];
  onSaveAttendanceBatch: (sheets: Attendance[]) => void;
  userName: string;
  userRole?: string;
  schoolLevel?: string;
  userSubject?: string;
}

export const SESSIONS = [
  { id: 1, label: "Séance 1 (08h30 - 09h20)", time: "08h30 - 09h20" },
  { id: 2, label: "Séance 2 (09h20 - 10h10)", time: "09h20 - 10h10" },
  { id: 3, label: "Séance 3 (10h20 - 11h15)", time: "10h20 - 11h15" },
  { id: 4, label: "Séance 4 (11h15 - 12h00)", time: "11h15 - 12h00" },
  { id: 5, label: "Séance 5 (12h50 - 13h30)", time: "12h50 - 13h30" },
  { id: 6, label: "Séance 6 (13h30 - 14h30)", time: "13h30 - 14h30" },
  { id: 7, label: "Séance 7 (14h30 - 15h15)", time: "14h30 - 15h15" },
  { id: 8, label: "Séance 8 (15h15 - 16h00)", time: "15h15 - 16h00" }
];

export default function AttendanceView({ 
  students, 
  classes, 
  attendance = [],
  onSaveAttendanceBatch,
  userName,
  userRole,
  schoolLevel,
  userSubject
}: AttendanceViewProps) {
  // Normalize user school level to determine allowed levels
  const normUserLevel = (schoolLevel || "").toUpperCase();
  const isAllLevels = normUserLevel === "ALL" || normUserLevel === "TOUS" || (userRole || "").toUpperCase() === "DIRECTEUR" || userRole === "Directeur";

  const defaultInitialLevel = React.useMemo(() => {
    if (isAllLevels) return SchoolLevel.PRIMAIRE;
    if (normUserLevel.includes("COLLEG")) return SchoolLevel.COLLEGE;
    if (normUserLevel.includes("LYCE")) return SchoolLevel.LYCEE;
    if (normUserLevel.includes("MATERNEL") || normUserLevel.includes("PRESCOL")) return SchoolLevel.PRESCOLAIRE;
    return SchoolLevel.PRIMAIRE;
  }, [normUserLevel, isAllLevels]);

  // States
  const [selectedLevel, setSelectedLevel] = React.useState<SchoolLevel>(defaultInitialLevel);
  const [selectedClass, setSelectedClass] = React.useState("");
  const [attendanceDate, setAttendanceDate] = React.useState(() => new Date().toISOString().split('T')[0]);
  const [selectedSession, setSelectedSession] = React.useState<number>(1);

  // Session rolls state container
  const [rollSheet, setRollSheet] = React.useState<{ [studentId: string]: { status: AttendanceStatus; note: string } }>({});

  // Confirmation modal and notification banner states
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = React.useState<string | null>(null);
  const [saveErrorMessage, setSaveErrorMessage] = React.useState<string | null>(null);

  // If user level is restricted to a single cycle, enforce it immediately
  React.useEffect(() => {
    if (!isAllLevels) {
      setSelectedLevel(defaultInitialLevel);
    }
  }, [defaultInitialLevel, isAllLevels]);

  // Dynamic filter lists
  const levelClasses = React.useMemo(() => {
    return classes.filter(c => c.schoolLevel === selectedLevel);
  }, [classes, selectedLevel]);

  // Handle class default triggers
  React.useEffect(() => {
    if (levelClasses.length > 0) {
      if (!levelClasses.some(c => c.className === selectedClass)) {
        setSelectedClass(levelClasses[0].className);
      }
    } else {
      setSelectedClass("");
    }
  }, [levelClasses, selectedLevel, selectedClass]);

  // Compile active students
  const activeClassStudents = React.useMemo(() => {
    if (!selectedClass) return [];
    return students.filter(s => s.className === selectedClass);
  }, [students, selectedClass]);

  // Load existing data for this class + date + session if already present, or initialize as NOT_RECORDED
  React.useEffect(() => {
    const freshRoll: typeof rollSheet = {};
    activeClassStudents.forEach(st => {
      // Find existing record matching student + date + session (or session 1 for legacy records)
      const existing = attendance.find(a => 
        a.studentId === st.studentId && 
        a.date === attendanceDate && 
        (a.session || 1) === selectedSession
      );

      if (existing) {
        freshRoll[st.studentId] = {
          status: (existing.status as AttendanceStatus) || AttendanceStatus.NOT_RECORDED,
          note: existing.justification || ""
        };
      } else {
        // IMPORTANT: Non saisi ≠ Présent. Default to NOT_RECORDED
        freshRoll[st.studentId] = {
          status: AttendanceStatus.NOT_RECORDED,
          note: ""
        };
      }
    });
    setRollSheet(freshRoll);
  }, [activeClassStudents, attendanceDate, selectedSession, attendance]);

  // Shortcut checks
  const markAllStatus = (status: AttendanceStatus) => {
    const updated = { ...rollSheet };
    activeClassStudents.forEach(st => {
      updated[st.studentId] = {
        ...updated[st.studentId],
        status
      };
    });
    setRollSheet(updated);
  };

  const updateIndividualStatus = (stId: string, status: AttendanceStatus) => {
    setRollSheet(prev => ({
      ...prev,
      [stId]: {
        ...prev[stId],
        status
      }
    }));
  };

  const updateIndividualNote = (stId: string, note: string) => {
    setRollSheet(prev => ({
      ...prev,
      [stId]: {
        ...prev[stId],
        note
      }
    }));
  };

  // Status counters for the current active sheet
  const summaryStats = React.useMemo(() => {
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let unrecordedCount = 0;
    let justifiedCount = 0;

    activeClassStudents.forEach(st => {
      const entry = rollSheet[st.studentId];
      const status = entry?.status || AttendanceStatus.NOT_RECORDED;

      if (status === AttendanceStatus.PRESENT) presentCount++;
      else if (status === AttendanceStatus.ABSENT || status === AttendanceStatus.UNJUSTIFIED) absentCount++;
      else if (status === AttendanceStatus.RETARD) lateCount++;
      else if (status === AttendanceStatus.JUSTIFIED) justifiedCount++;
      else unrecordedCount++;
    });

    return {
      present: presentCount,
      absent: absentCount,
      late: lateCount,
      justified: justifiedCount,
      unrecorded: unrecordedCount,
      total: activeClassStudents.length
    };
  }, [activeClassStudents, rollSheet]);

  const currentSessionObj = React.useMemo(() => {
    return SESSIONS.find(s => s.id === selectedSession) || SESSIONS[0];
  }, [selectedSession]);

  // Open confirmation modal
  const handleOpenConfirmModal = () => {
    if (activeClassStudents.length === 0) {
      setSaveErrorMessage("Aucun élève à évaluer dans la classe sélectionnée.");
      setTimeout(() => setSaveErrorMessage(null), 4000);
      return;
    }
    setSaveErrorMessage(null);
    setShowConfirmModal(true);
  };

  // Confirm and execute batch save
  const handleConfirmSave = () => {
    const items: Attendance[] = activeClassStudents.map(st => {
      const entry = rollSheet[st.studentId] || { status: AttendanceStatus.NOT_RECORDED, note: "" };
      const attendanceId = `att_${attendanceDate}_s${selectedSession}_${st.studentId}`;
      return {
        attendanceId,
        studentId: st.studentId,
        studentName: `${st.firstName} ${st.lastName}`,
        className: st.className,
        schoolLevel: st.schoolLevel,
        date: attendanceDate,
        session: selectedSession,
        status: entry.status,
        justification: entry.note,
        isJustified: entry.status === AttendanceStatus.JUSTIFIED,
        createdBy: userName || "Enseignant",
        createdAt: new Date().toISOString()
      };
    });

    onSaveAttendanceBatch(items);
    setShowConfirmModal(false);
    setSaveSuccessMessage(`Feuille d'appel enregistrée avec succès pour le ${attendanceDate} — ${currentSessionObj.label} (${selectedClass})`);
    setTimeout(() => {
      setSaveSuccessMessage(null);
    }, 6000);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Faire l'Appel par Séance</h2>
            {userSubject && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                Matière : {userSubject}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">Saisie d'assiduité précise (élève + date + séance 1 à 8) avec distinction rigoureuse des statuts.</p>
        </div>
      </div>

      {/* In-app Notification Feedback */}
      {saveSuccessMessage && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 rounded-2xl text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Check size={16} />
            </div>
            <span>{saveSuccessMessage}</span>
          </div>
          <button 
            type="button"
            onClick={() => setSaveSuccessMessage(null)} 
            className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-100 p-1 rounded-lg"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {saveErrorMessage && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 rounded-2xl text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-rose-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle size={16} />
            </div>
            <span>{saveErrorMessage}</span>
          </div>
          <button 
            type="button"
            onClick={() => setSaveErrorMessage(null)} 
            className="text-rose-600 hover:text-rose-800 dark:hover:text-rose-100 p-1 rounded-lg"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Selectors card panel */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Étape 1: Configurer la Séance</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Level */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Niveau d'étude Cycle</label>
            <select
              value={selectedLevel}
              disabled={!isAllLevels}
              onChange={(e) => setSelectedLevel(e.target.value as SchoolLevel)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-gray-300 disabled:opacity-75 disabled:cursor-not-allowed font-semibold"
            >
              {isAllLevels ? (
                <>
                  <option value={SchoolLevel.PRESCOLAIRE}>Préscolaire</option>
                  <option value={SchoolLevel.PRIMAIRE}>Primaire</option>
                  <option value={SchoolLevel.COLLEGE}>Collège</option>
                  <option value={SchoolLevel.LYCEE}>Lycée</option>
                </>
              ) : (
                <option value={defaultInitialLevel}>
                  {defaultInitialLevel} (Votre niveau d'affectation)
                </option>
              )}
            </select>
          </div>

          {/* Class selection */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Classe</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-gray-300"
            >
              {levelClasses.map(c => (
                <option key={c.classId} value={c.className}>{c.className}</option>
              ))}
              {levelClasses.length === 0 && (
                <option value="">Aucune classe enregistrée</option>
              )}
            </select>
          </div>

          {/* Date selection picker */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Date d'appel</label>
            <input
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {/* Séance selection (1 to 8) */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Séance du jour (1 à 8)
            </label>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-teal-400 font-semibold"
            >
              {SESSIONS.map(s => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {activeClassStudents.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border text-center py-20 rounded-2xl text-slate-400 space-y-4">
          <CalendarCheck2 size={44} className="mx-auto text-slate-300" />
          <div className="space-y-1">
            <p className="font-bold text-slate-700 dark:text-gray-200">Aucun élève inscrit dans cette classe</p>
            <p className="text-xs text-slate-500">Choisissez une autre classe ou inscrivez de nouveaux profils dans le menu "Gestion Élèves".</p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm space-y-4">
          
          {/* List header with bulk check shortcuts and live counters */}
          {/* List header with bulk check shortcuts and live counters */}
          <div className="p-4 sm:p-6 border-b border-slate-50 dark:border-slate-800 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-slate-50/55 dark:bg-slate-950/20">
            <div>
              <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-widest font-mono">
                APPEL DE CLASSE • SÉANCE {selectedSession}
              </span>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-base mt-0.5">
                {selectedClass} ({activeClassStudents.length} élèves inscrits)
              </h3>
            </div>
            
            {/* Quick selectors triggers */}
            {userRole !== "Directeur" && (
              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                <span className="text-xs text-slate-400 font-semibold mr-1.5 hidden xl:inline">Action groupée :</span>
                
                <button
                  type="button"
                  onClick={() => markAllStatus(AttendanceStatus.PRESENT)}
                  id="btn-mark-all-present"
                  className="flex-1 sm:flex-initial min-h-[38px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-xl border border-emerald-200/60 transition-colors cursor-pointer"
                >
                  <BadgeCheck size={15} />
                  Tous Présents
                </button>

                <button
                  type="button"
                  onClick={() => markAllStatus(AttendanceStatus.ABSENT)}
                  id="btn-mark-all-absent"
                  className="flex-1 sm:flex-initial min-h-[38px] flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs rounded-xl border border-rose-200/60 transition-colors cursor-pointer"
                >
                  <UserX size={15} />
                  Tous Absents
                </button>

                <button
                  type="button"
                  onClick={() => markAllStatus(AttendanceStatus.NOT_RECORDED)}
                  id="btn-mark-all-unrecorded"
                  className="w-full sm:w-auto min-h-[38px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} />
                  Réinitialiser (Non saisis)
                </button>

              </div>
            )}
          </div>

          {/* Real-time counters summary row */}
          <div className="px-4 sm:px-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-100 dark:border-emerald-900 flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">Présents</span>
              <span className="text-base font-extrabold text-emerald-800 dark:text-emerald-300">{summaryStats.present}</span>
            </div>
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-100 dark:border-rose-900 flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400">Absents</span>
              <span className="text-base font-extrabold text-rose-800 dark:text-rose-300">{summaryStats.absent}</span>
            </div>
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-100 dark:border-amber-900 flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">Retards</span>
              <span className="text-base font-extrabold text-amber-800 dark:text-amber-300">{summaryStats.late}</span>
            </div>
            <div className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
              summaryStats.unrecorded > 0 
                ? "bg-slate-100 dark:bg-slate-800 border-amber-300 dark:border-amber-700/60" 
                : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800"
            }`}>
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                {summaryStats.unrecorded > 0 && <AlertTriangle size={13} className="text-amber-500 inline" />}
                Non saisis
              </span>
              <span className={`text-base font-extrabold ${summaryStats.unrecorded > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-500"}`}>
                {summaryStats.unrecorded}
              </span>
            </div>
          </div>

          {/* Unrecorded Alert Warning Banner */}
          {summaryStats.unrecorded > 0 && (
            <div className="mx-4 sm:mx-6 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle size={16} className="shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Attention :</strong> {summaryStats.unrecorded} élève(s) sont encore au statut <em>"Non saisi"</em>. Ils ne sont pas comptabilisés comme présents.
              </span>
            </div>
          )}

          {/* MOBILE VIEW: Touch-friendly Student Cards (Android & iPhone) */}
          <div className="md:hidden px-3.5 space-y-3 pb-4">
            {activeClassStudents.map((st) => {
              const val = rollSheet[st.studentId] || { status: AttendanceStatus.NOT_RECORDED, note: "" };
              const isUnrecorded = val.status === AttendanceStatus.NOT_RECORDED;

              return (
                <div 
                  key={st.studentId}
                  className={`p-3.5 rounded-2xl border transition-all space-y-3 ${
                    isUnrecorded 
                      ? "bg-amber-50/25 dark:bg-amber-950/15 border-amber-200 dark:border-amber-800/60" 
                      : val.status === AttendanceStatus.PRESENT
                      ? "bg-emerald-50/20 dark:bg-emerald-950/10 border-emerald-200/60 dark:border-emerald-800/40"
                      : val.status === AttendanceStatus.ABSENT || val.status === AttendanceStatus.UNJUSTIFIED
                      ? "bg-rose-50/20 dark:bg-rose-950/10 border-rose-200/60 dark:border-rose-800/40"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  {/* Student Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${
                        isUnrecorded 
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                          : "bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300"
                      }`}>
                        {st.firstName[0]}{st.lastName[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-slate-800 dark:text-white text-sm leading-tight truncate">
                          {st.firstName} {st.lastName}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono block truncate">Tuteur : {st.parentName}</span>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                      val.status === AttendanceStatus.PRESENT ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" :
                      val.status === AttendanceStatus.ABSENT || val.status === AttendanceStatus.UNJUSTIFIED ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" :
                      val.status === AttendanceStatus.RETARD ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" :
                      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}>
                      {val.status}
                    </span>
                  </div>

                  {/* 4 Large Touch Buttons */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {/* PRESENT */}
                    <button
                      type="button"
                      onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.PRESENT)}
                      id={`btn-m-present-${st.studentId}`}
                      className={`min-h-[42px] py-2 px-1 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                        val.status === AttendanceStatus.PRESENT
                          ? "bg-emerald-500 text-white border-emerald-600 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                      } ${userRole === "Directeur" ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      <BadgeCheck size={16} />
                      <span className="text-[10px] leading-none">Présent</span>
                    </button>

                    {/* ABSENT */}
                    <button
                      type="button"
                      onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.ABSENT)}
                      id={`btn-m-absent-${st.studentId}`}
                      className={`min-h-[42px] py-2 px-1 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                        val.status === AttendanceStatus.ABSENT || val.status === AttendanceStatus.UNJUSTIFIED
                          ? "bg-rose-500 text-white border-rose-600 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400"
                      } ${userRole === "Directeur" ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      <UserX size={16} />
                      <span className="text-[10px] leading-none">Absent</span>
                    </button>

                    {/* RETARD */}
                    <button
                      type="button"
                      onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.RETARD)}
                      id={`btn-m-late-${st.studentId}`}
                      className={`min-h-[42px] py-2 px-1 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                        val.status === AttendanceStatus.RETARD
                          ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400"
                      } ${userRole === "Directeur" ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      <Clock size={16} />
                      <span className="text-[10px] leading-none">Retard</span>
                    </button>

                    {/* NON SAISI */}
                    <button
                      type="button"
                      onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.NOT_RECORDED)}
                      id={`btn-m-unrecorded-${st.studentId}`}
                      className={`min-h-[42px] py-2 px-1 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1 border transition-all cursor-pointer ${
                        val.status === AttendanceStatus.NOT_RECORDED
                          ? "bg-slate-500 text-white border-slate-600 shadow-xs"
                          : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400"
                      } ${userRole === "Directeur" ? "opacity-60 pointer-events-none" : ""}`}
                    >
                      <HelpCircle size={16} />
                      <span className="text-[10px] leading-none">Non saisi</span>
                    </button>
                  </div>

                  {/* Note input */}
                  <input
                    type="text"
                    placeholder={userRole === "Directeur" ? "Aucune note" : "Note ou motif rapide (ex: Maladie)..."}
                    value={val.note}
                    disabled={userRole === "Directeur"}
                    onChange={(e) => updateIndividualNote(st.studentId, e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500 rounded-xl dark:bg-slate-950 dark:text-white disabled:opacity-55"
                  />
                </div>
              );
            })}
          </div>

          {/* DESKTOP VIEW: Classical Table with clearly visible scrollbar */}
          <div className="hidden md:block px-6 pb-6 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left border-collapse">
              <thead>
                <tr className="text-slate-400 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                  <th className="pb-3 w-1/4">Élève</th>
                  <th className="pb-3 text-center">Présent</th>
                  <th className="pb-3 text-center">Absent</th>
                  <th className="pb-3 text-center">Retard</th>
                  <th className="pb-3 text-center">Non saisi</th>
                  <th className="pb-3 pl-6 w-1/3">Motif / Justification rapide</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeClassStudents.map((st) => {
                  const val = rollSheet[st.studentId] || { status: AttendanceStatus.NOT_RECORDED, note: "" };
                  const isUnrecorded = val.status === AttendanceStatus.NOT_RECORDED;

                  return (
                    <tr 
                      key={st.studentId} 
                      className={`text-xs text-slate-700 dark:text-slate-300 transition-colors ${
                        isUnrecorded ? "bg-amber-50/20 dark:bg-amber-950/10" : "hover:bg-slate-50/30"
                      }`}
                    >
                      
                      {/* Student info key */}
                      <td className="py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                            isUnrecorded 
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                              : "bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400"
                          }`}>
                            {st.firstName[0]}{st.lastName[0]}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-extrabold text-slate-800 dark:text-white leading-tight">
                                {st.firstName} {st.lastName}
                              </p>
                              {isUnrecorded && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                                  À traiter
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] text-slate-400 font-mono">Tuteur: {st.parentName}</span>
                          </div>
                        </div>
                      </td>

                      {/* PRESENT check */}
                      <td className="py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.PRESENT)}
                          id={`btn-stcheck-present-${st.studentId}`}
                          title="Marquer Présent"
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.PRESENT 
                              ? "bg-emerald-500 border-emerald-600 text-white shadow-sm" 
                              : "border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {val.status === AttendanceStatus.PRESENT && <BadgeCheck size={16} />}
                        </button>
                      </td>

                      {/* ABSENT Check */}
                      <td className="py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.ABSENT)}
                          id={`btn-stcheck-absent-${st.studentId}`}
                          title="Marquer Absent"
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.ABSENT || val.status === AttendanceStatus.UNJUSTIFIED
                              ? "bg-rose-500 border-rose-600 text-white shadow-sm" 
                              : "border-slate-200 dark:border-slate-700 hover:border-rose-400"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {(val.status === AttendanceStatus.ABSENT || val.status === AttendanceStatus.UNJUSTIFIED) && <UserX size={16} />}
                        </button>
                      </td>

                      {/* RETARD Check */}
                      <td className="py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.RETARD)}
                          id={`btn-stcheck-late-${st.studentId}`}
                          title="Marquer Retard"
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.RETARD 
                              ? "bg-amber-500 border-amber-600 text-white shadow-sm" 
                              : "border-slate-200 dark:border-slate-700 hover:border-amber-400"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {val.status === AttendanceStatus.RETARD && <Clock size={16} />}
                        </button>
                      </td>

                      {/* NON SAISI Check */}
                      <td className="py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.NOT_RECORDED)}
                          id={`btn-stcheck-unrecorded-${st.studentId}`}
                          title="Statut Non saisi"
                          className={`w-8 h-8 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.NOT_RECORDED 
                              ? "bg-slate-400 border-slate-500 text-white shadow-sm dark:bg-slate-600 dark:border-slate-500" 
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-400"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {val.status === AttendanceStatus.NOT_RECORDED && <HelpCircle size={15} />}
                        </button>
                      </td>

                      {/* Instant comment input note */}
                      <td className="py-3.5 pl-6">
                        <input
                          type="text"
                          placeholder={userRole === "Directeur" ? "Aucune note" : "Note de motif (ex: Maladie, Transport)..."}
                          value={val.note}
                          disabled={userRole === "Directeur"}
                          onChange={(e) => updateIndividualNote(st.studentId, e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-gray-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500 rounded-md dark:bg-slate-950 dark:text-white disabled:opacity-55"
                        />
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Validation section */}
          <div className="p-4 sm:p-6 border-t border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <p className="text-xs text-slate-500">
              {userRole === "Directeur" 
                ? "Vous consultez la feuille d'appel d'assiduité du GSGF en mode Direction (Lecture Seule)."
                : `Enregistrer la séance ${selectedSession} du ${attendanceDate}. Toute modification pour cette même séance remplacera la saisie précédente sans doublon.`}
            </p>
            {userRole !== "Directeur" ? (
              <button
                type="button"
                onClick={handleOpenConfirmModal}
                id="btn-submit-roll-sheet"
                className="min-h-[44px] flex items-center justify-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-teal-500/10 w-full sm:w-auto shrink-0 cursor-pointer"
              >
                <Save size={16} />
                Enregistrer l'Appel (Séance {selectedSession})
              </button>
            ) : (
              <div className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-550 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 select-none shrink-0">
                <Lock size={14} />
                Édition Verrouillée
              </div>
            )}
          </div>

        </div>
      )}

      {/* Modal de Confirmation d'enregistrement */}
      {showConfirmModal && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowConfirmModal(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-4 sm:p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <CheckSquare size={18} />
                </div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Confirmation de l'appel</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowConfirmModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Info Card */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span className="text-slate-400 font-medium">Classe :</span>
                <span className="font-bold text-slate-800 dark:text-white">{selectedClass}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span className="text-slate-400 font-medium">Date :</span>
                <span className="font-bold text-slate-800 dark:text-white">{attendanceDate}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span className="text-slate-400 font-medium">Séance :</span>
                <span className="font-bold text-teal-600 dark:text-teal-400">{currentSessionObj.label}</span>
              </div>
              {userSubject && (
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400 font-medium">Matière :</span>
                  <span className="font-bold text-slate-800 dark:text-white">{userSubject}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                <span className="text-slate-400 font-medium">Effectif évalué :</span>
                <span className="font-bold text-slate-800 dark:text-white">{activeClassStudents.length} élève(s)</span>
              </div>
            </div>

            {/* Badges Breakdown */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Répartition des statuts</span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between">
                  <span className="text-emerald-800 dark:text-emerald-300 font-medium">Présents</span>
                  <span className="font-bold text-emerald-900 dark:text-emerald-200">{summaryStats.present}</span>
                </div>
                <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between">
                  <span className="text-rose-800 dark:text-rose-300 font-medium">Absents</span>
                  <span className="font-bold text-rose-900 dark:text-rose-200">{summaryStats.absent}</span>
                </div>
                <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between">
                  <span className="text-amber-800 dark:text-amber-300 font-medium">En retard</span>
                  <span className="font-bold text-amber-900 dark:text-amber-200">{summaryStats.late}</span>
                </div>
                <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between">
                  <span className="text-indigo-800 dark:text-indigo-300 font-medium">Justifiées</span>
                  <span className="font-bold text-indigo-900 dark:text-indigo-200">{summaryStats.justified}</span>
                </div>
              </div>
            </div>

            {/* Warning if unrecorded */}
            {summaryStats.unrecorded > 0 && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-xl text-amber-800 dark:text-amber-300 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>{summaryStats.unrecorded} élève(s) non évalué(s)</span>
                </div>
                <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-400">
                  Les élèves au statut "Non saisi" seront enregistrés comme non traités et ne seront pas convertis en présents.
                </p>
              </div>
            )}

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Êtes-vous sûr de vouloir enregistrer cette feuille d'appel ? Les données seront immédiatement synchronisées.
            </p>

            {/* Buttons */}
            <div className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 min-h-[44px] flex items-center justify-center py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                className="flex-1 min-h-[44px] flex items-center justify-center py-2.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl cursor-pointer transition-colors shadow-md shadow-teal-500/10"
              >
                Confirmer et Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
