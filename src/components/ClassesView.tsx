import React from "react";
import { 
  Plus, 
  Trash2, 
  NotebookTabs, 
  X, 
  GraduationCap, 
  Users2,
  CalendarDays
} from "lucide-react";
import { Student, Class, SchoolLevel } from "../types";

interface ClassesViewProps {
  classes: Class[];
  students: Student[];
  onSaveClass: (cl: Class) => void;
  onDeleteClass: (classId: string) => void;
  userRole?: string;
  schoolLevel?: string;
}

export default function ClassesView({ 
  classes, 
  students, 
  onSaveClass, 
  onDeleteClass,
  userRole,
  schoolLevel: userSchoolLevel
}: ClassesViewProps) {
  // Normalize user school level
  const normUserLevel = (userSchoolLevel || "").toUpperCase();
  const isAllLevels = normUserLevel === "ALL" || normUserLevel === "TOUS" || (userRole || "").toUpperCase() === "DIRECTEUR" || userRole === "Directeur";

  const defaultInitialLevel = React.useMemo(() => {
    if (isAllLevels) return SchoolLevel.PRIMAIRE;
    if (normUserLevel.includes("COLLEG")) return SchoolLevel.COLLEGE;
    if (normUserLevel.includes("LYCE")) return SchoolLevel.LYCEE;
    if (normUserLevel.includes("MATERNEL") || normUserLevel.includes("PRESCOL")) return SchoolLevel.PRESCOLAIRE;
    return SchoolLevel.PRIMAIRE;
  }, [normUserLevel, isAllLevels]);

  // State
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [className, setClassName] = React.useState("");
  const [schoolLevel, setSchoolLevel] = React.useState<SchoolLevel>(defaultInitialLevel);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isAllLevels) {
      setSchoolLevel(defaultInitialLevel);
    }
  }, [defaultInitialLevel, isAllLevels]);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  // Submit Class
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) {
      showFeedback("Veuillez saisir un nom de classe.");
      return;
    }

    // Check duplicate
    if (classes.some(c => c.className.toLowerCase() === className.trim().toLowerCase())) {
      showFeedback("Une classe avec ce nom existe déjà.");
      return;
    }

    const newClass: Class = {
      classId: `c_${Date.now()}`,
      className: className.trim(),
      schoolLevel,
      studentCount: 0, // Recalculated dynamically
      createdAt: new Date().toISOString()
    };

    onSaveClass(newClass);
    setIsModalOpen(false);
    setClassName("");
    showFeedback("Classe ajoutée avec succès !");
  };

  const handleDeleteClick = (cl: Class) => {
    const studentCount = students.filter(s => s.className === cl.className).length;
    if (studentCount > 0) {
      showFeedback(`Impossible d'effacer cette classe, car ${studentCount} élèves y sont rattachés. Veuillez d'abord réaffecter ces élèves.`);
      return;
    }

    if (window.confirm(`Voulez-vous supprimer définitivement la classe '${cl.className}' ?`)) {
      onDeleteClass(cl.classId);
      showFeedback(`Classe '${cl.className}' supprimée avec succès.`);
    }
  };

  // Compile classes with exact student count computed in real time (and filtered by level if restricted)
  const augmentedClasses = React.useMemo(() => {
    return classes
      .filter(cl => isAllLevels || cl.schoolLevel === defaultInitialLevel)
      .map(cl => {
        const actualCount = students.filter(s => s.className === cl.className).length;
        return {
          ...cl,
          studentCount: actualCount
        };
      });
  }, [classes, students, isAllLevels, defaultInitialLevel]);

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      {feedback && (
        <div className="p-3.5 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 rounded-xl text-xs font-semibold animate-in fade-in duration-200 flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-teal-600 hover:text-teal-800 text-xs font-bold">Fermer</button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Gestion des Classes</h2>
          <p className="text-sm text-slate-500 mt-1">Structure des classes par cycle d'études et suivi des effectifs scolaires.</p>
        </div>
        {userRole !== "Directeur" && (
          <button
            onClick={() => setIsModalOpen(true)}
            id="btn-add-class-trigger"
            className="w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-teal-500/10 cursor-pointer"
          >
            <Plus size={16} />
            Créer une Classe
          </button>
        )}
      </div>

      {/* Grid List of classes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {augmentedClasses.map((cl) => {
          
          return (
            <div key={cl.classId} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm hover:border-slate-200 transition-colors flex flex-col justify-between">
              
              {/* Header card info */}
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                    cl.schoolLevel === SchoolLevel.PRESCOLAIRE ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40" :
                    cl.schoolLevel === SchoolLevel.PRIMAIRE ? "bg-teal-50 text-teal-700 dark:bg-teal-950/40" :
                    cl.schoolLevel === SchoolLevel.COLLEGE ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40" :
                    "bg-rose-50 text-rose-700 dark:bg-rose-950/40"
                  }`}>
                    {cl.schoolLevel}
                  </span>
                  
                  {userRole !== "Directeur" && (
                    <button
                      onClick={() => handleDeleteClick(cl)}
                      id={`btn-delete-class-${cl.classId}`}
                      title="Supprimer la classe"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-500 hover:text-rose-700 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-slate-800 dark:text-white tracking-tight">{cl.className}</h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-1 flex items-center gap-1">
                    <CalendarDays size={10} />
                    Inauguré le {new Date(cl.createdAt).toLocaleDateString("fr-FR")}
                  </p>
                </div>
              </div>

              {/* Counts metrics */}
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-500">
                  <Users2 size={16} className="text-teal-600" />
                  <span className="text-xs font-semibold">Élèves inscrits:</span>
                </div>
                <span className="text-base font-black text-slate-800 dark:text-white">{cl.studentCount}</span>
              </div>

            </div>
          );
        })}
        {augmentedClasses.length === 0 && (
          <div className="col-span-full bg-white dark:bg-slate-900 border text-center py-16 rounded-2xl text-slate-400">
            Aucune classe n'est encore enregistrée. Créez-en une pour y affecter des élèves.
          </div>
        )}
      </div>

      {/* Modal - Create class */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-100 dark:border-slate-800 my-auto max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <NotebookTabs size={18} className="text-teal-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">
                  Créer une Nouvelle Classe
                </h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form list */}
            <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nom de la classe *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: CP - Olivier, 3ème - B, etc."
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cycle de rattachement *</label>
                <select
                  value={schoolLevel}
                  disabled={!isAllLevels}
                  onChange={(e) => setSchoolLevel(e.target.value as SchoolLevel)}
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

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 min-h-[44px] flex items-center justify-center py-2 px-3 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl text-center cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] flex items-center justify-center py-2 px-3 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl text-center shadow-md shadow-teal-500/10 cursor-pointer"
                >
                  Créer la classe
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
