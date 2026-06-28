import React from "react";
import { 
  BadgeCheck, 
  UserX, 
  Clock, 
  CheckSquare, 
  Save, 
  HelpCircle,
  CalendarCheck2,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { Student, Class, SchoolLevel, Attendance, AttendanceStatus } from "../types";

interface AttendanceViewProps {
  students: Student[];
  classes: Class[];
  onSaveAttendanceBatch: (sheets: Attendance[]) => void;
  userName: string;
  userRole?: string;
}

export default function AttendanceView({ 
  students, 
  classes, 
  onSaveAttendanceBatch,
  userName,
  userRole
}: AttendanceViewProps) {
  
  // States
  const [selectedLevel, setSelectedLevel] = React.useState<SchoolLevel>(SchoolLevel.PRIMAIRE);
  const [selectedClass, setSelectedClass] = React.useState("");
  const [attendanceDate, setAttendanceDate] = React.useState(() => new Date().toISOString().split('T')[0]);

  // Session rolls state container
  const [rollSheet, setRollSheet] = React.useState<{ [studentId: string]: { status: AttendanceStatus; note: string } }>({});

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

  // Bootstrap empty roll inputs when the active list changes
  React.useEffect(() => {
    const freshRoll: typeof rollSheet = {};
    activeClassStudents.forEach(st => {
      freshRoll[st.studentId] = {
        status: AttendanceStatus.PRESENT,
        note: ""
      };
    });
    setRollSheet(freshRoll);
  }, [activeClassStudents]);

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

  // Submit batch
  const handleSaveRollCall = () => {
    if (activeClassStudents.length === 0) {
      alert("Aucun élève à évaluer.");
      return;
    }

    const items: Attendance[] = activeClassStudents.map(st => {
      const entry = rollSheet[st.studentId] || { status: AttendanceStatus.PRESENT, note: "" };
      return {
        attendanceId: `att_${attendanceDate}_${st.studentId}`,
        studentId: st.studentId,
        studentName: `${st.firstName} ${st.lastName}`,
        className: st.className,
        schoolLevel: st.schoolLevel,
        date: attendanceDate,
        status: entry.status,
        justification: entry.note,
        createdBy: userName || "Enseignant Principal",
        createdAt: new Date().toISOString()
      };
    });

    onSaveAttendanceBatch(items);
    alert(`Feuille d'appel validée avec succès pour le ${attendanceDate} — Classe: ${selectedClass}`);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Faire l'Appel Journalier</h2>
          <p className="text-sm text-slate-500 mt-1">Saisie rapide d'assiduité par classe avec synchronisation en temps réel sur tous les appareils.</p>
        </div>
      </div>

      {/* Selectors card panel */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Étape 1: Configurer la Session</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Level */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Niveau d'étude Cycle</label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as SchoolLevel)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-gray-300"
            >
              <option value={SchoolLevel.PRESCOLAIRE}>Préscolaire</option>
              <option value={SchoolLevel.PRIMAIRE}>Primaire</option>
              <option value={SchoolLevel.COLLEGE}>Collège</option>
              <option value={SchoolLevel.LYCEE}>Lycée</option>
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
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
            />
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
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm space-y-6">
          
          {/* List header with bulk check shortcuts */}
          <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/55 dark:bg-slate-950/20">
            <div>
              <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-widest font-mono">APPEL DE CLASSE</span>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-base mt-0.5">{selectedClass} ({activeClassStudents.length} élèves inscrits)</h3>
            </div>
            
            {/* Quick selectors triggers */}
            {userRole !== "Directeur" && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400 font-semibold mr-1.5 hidden lg:inline">Cocher de masse:</span>
                
                <button
                  onClick={() => markAllStatus(AttendanceStatus.PRESENT)}
                  id="btn-mark-all-present"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs rounded-lg border border-emerald-100 transition-colors cursor-pointer"
                >
                  <BadgeCheck size={14} />
                  Tous Présents
                </button>

                <button
                  onClick={() => markAllStatus(AttendanceStatus.ABSENT)}
                  id="btn-mark-all-absent"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 font-bold text-xs rounded-lg border border-rose-100 transition-colors cursor-pointer"
                >
                  <UserX size={14} />
                  Tous Absents
                </button>

              </div>
            )}
          </div>

          {/* Roll taking table */}
          <div className="px-6 pb-6 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-slate-400 font-extrabold text-[10px] uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                  <th className="pb-3 w-1/3">Élève</th>
                  <th className="pb-3 text-center">Présent</th>
                  <th className="pb-3 text-center">Absent</th>
                  <th className="pb-3 text-center">Retard</th>
                  <th className="pb-3 pl-6 w-1/3">Motif / Justification rapide</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeClassStudents.map((st) => {
                  const val = rollSheet[st.studentId] || { status: AttendanceStatus.PRESENT, note: "" };
                  
                  return (
                    <tr key={st.studentId} className="hover:bg-slate-50/20 text-xs text-slate-700 dark:text-slate-300 transition-colors">
                      
                      {/* Student info key */}
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-teal-600 dark:text-teal-400">
                            {st.firstName[0]}{st.lastName[0]}
                          </div>
                          <div>
                            <p className="font-extrabold text-slate-800 dark:text-white leading-tight">{st.firstName} {st.lastName}</p>
                            <span className="text-[9px] text-slate-400 font-mono">Tuteur: {st.parentName}</span>
                          </div>
                        </div>
                      </td>

                      {/* PRESENT check */}
                      <td className="py-4 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.PRESENT)}
                          id={`btn-stcheck-present-${st.studentId}`}
                          className={`w-6 h-6 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.PRESENT 
                              ? "bg-emerald-500 border-emerald-600 text-white shadow-sm" 
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {val.status === AttendanceStatus.PRESENT && <BadgeCheck size={14} />}
                        </button>
                      </td>

                      {/* ABSENT Check */}
                      <td className="py-4 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.ABSENT)}
                          id={`btn-stcheck-absent-${st.studentId}`}
                          className={`w-6 h-6 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.ABSENT 
                              ? "bg-rose-500 border-rose-600 text-white shadow-sm" 
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {val.status === AttendanceStatus.ABSENT && <UserX size={14} />}
                        </button>
                      </td>

                      {/* RETARD Check */}
                      <td className="py-4 text-center">
                        <button
                          type="button"
                          onClick={() => userRole !== "Directeur" && updateIndividualStatus(st.studentId, AttendanceStatus.RETARD)}
                          id={`btn-stcheck-late-${st.studentId}`}
                          className={`w-6 h-6 rounded-full inline-flex items-center justify-center border-2 transition-all ${
                            val.status === AttendanceStatus.RETARD 
                              ? "bg-amber-500 border-amber-600 text-white shadow-sm" 
                              : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
                          } ${userRole === "Directeur" ? "cursor-default" : "cursor-pointer"}`}
                        >
                          {val.status === AttendanceStatus.RETARD && <Clock size={14} />}
                        </button>
                      </td>

                      {/* Instant comment input note */}
                      <td className="py-4 pl-6">
                        <input
                          type="text"
                          placeholder={userRole === "Directeur" ? "Aucune note" : "Note de motif..."}
                          value={val.note}
                          disabled={userRole === "Directeur"}
                          onChange={(e) => updateIndividualNote(st.studentId, e.target.value)}
                          className="w-full px-2.5 py-1 text-xs border border-gray-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500 rounded-md dark:bg-slate-950 dark:text-white disabled:opacity-55"
                        />
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Validation section */}
          <div className="p-6 border-t border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <p className="text-xs text-slate-500">
              {userRole === "Directeur" 
                ? "Vous consultez la feuille d'appel d'assiduité du GSGF en mode Direction (Lecture Seule). Toute opération d'édition directe requiert un profil Enseignant ou Surveillant."
                : `En soumettant cette feuille d'appel, l'assiduité est enregistrée pour ${activeClassStudents.length} élèves. Les tuteurs des absents seront immédiatement notifiés si la communication automatique est active.`}
            </p>
            {userRole !== "Directeur" ? (
              <button
                onClick={handleSaveRollCall}
                id="btn-submit-roll-sheet"
                className="flex items-center justify-center gap-1.5 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-teal-500/10 w-full sm:w-auto shrink-0 cursor-pointer"
              >
                <Save size={16} />
                Enregistrer l'Appel de la journée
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

    </div>
  );
}
