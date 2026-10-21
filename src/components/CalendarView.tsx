import React from "react";
import { 
  Calendar, 
  Trash2, 
  Plus, 
  X, 
  Award, 
  Coffee, 
  PenTool, 
  Hourglass,
  CalendarDays
} from "lucide-react";
import { SchoolEvent } from "../types";
import { dbSaveCalendarEvent, dbDeleteCalendarEvent, getLocalData } from "../dbStore";

export default function CalendarView() {
  
  // States
  const [events, setEvents] = React.useState<SchoolEvent[]>([]);
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  // Form states
  const [title, setTitle] = React.useState("");
  const [date, setDate] = React.useState(() => new Date().toISOString().split('T')[0]);
  const [type, setType] = React.useState<"holiday" | "exam" | "event" | "deadline">("event");
  const [description, setDescription] = React.useState("");

  // Load local
  const syncCalendarFromLocal = () => {
    const list = getLocalData<SchoolEvent[]>("gsgf_events", []);
    // Sort chronology
    list.sort((a,b) => a.date.localeCompare(b.date));
    setEvents(list);
  };

  React.useEffect(() => {
    syncCalendarFromLocal();
  }, []);

  // Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) {
      alert("Veuillez remplir les champs obligatoires.");
      return;
    }

    const newEv: SchoolEvent = {
      eventId: `e_${Date.now()}`,
      title: title.trim(),
      date,
      type,
      description: description.trim()
    };

    dbSaveCalendarEvent(newEv);
    syncCalendarFromLocal();
    
    // Reset
    setTitle("");
    setDescription("");
    setIsModalOpen(false);
    alert("Événement ajouté au calendrier de l'établissement !");
  };

  // Delete
  const handleDeleteClick = (ev: SchoolEvent) => {
    if (confirm(`Retirer l'événement '${ev.title}' du planning public ?`)) {
      dbDeleteCalendarEvent(ev.eventId);
      syncCalendarFromLocal();
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Calendrier Annuel GSGF</h2>
          <p className="text-sm text-slate-500 mt-1">Planification des examens, congés scolaires et réunions administratives de l'année.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          id="btn-add-event-trigger"
          className="w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-teal-500/10 cursor-pointer"
        >
          <Plus size={16} />
          Ajouter une date importante
        </button>
      </div>

      {/* Grid of timelines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main interactive timeline list (spanning 2 cols) */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="border-b border-slate-50 dark:border-slate-800 pb-3 flex justify-between items-center">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Dates Importantes Chronologiques</h3>
            <CalendarDays size={16} className="text-slate-400" />
          </div>

          <div className="relative border-l border-slate-100 dark:border-slate-800 pl-4 ml-2 space-y-6">
            {events.map((ev) => (
              <div key={ev.eventId} className="relative group text-xs text-slate-600 dark:text-slate-350">
                
                {/* Visual bullet marker color based on type */}
                <span className={`
                  absolute -left-[24px] top-1.5 w-3 h-3 rounded-full border-2 border-white dark:border-slate-900 shadow-xs
                  ${ev.type === "holiday" ? "bg-amber-500" :
                    ev.type === "exam" ? "bg-red-500" :
                    ev.type === "deadline" ? "bg-indigo-500" : "bg-teal-500"}
                `} />

                <div className="space-y-1">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <span className="font-mono text-teal-600 dark:text-teal-400 font-bold bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded text-[10px]">
                        {ev.date.split('-').reverse().join('/')}
                      </span>
                      <h4 className="font-extrabold text-slate-800 dark:text-white text-xs mt-1.5">{ev.title}</h4>
                    </div>
                    
                    <button
                      onClick={() => handleDeleteClick(ev)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-50 text-rose-500 transition-all cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <p className="text-slate-400 leading-relaxed text-[11px] font-sans">{ev.description || "—"}</p>
                </div>

              </div>
            ))}
            {events.length === 0 && (
              <div className="text-center py-20 text-slate-400 -ml-2 border-none">
                Aucun événement inscrit au planning.
              </div>
            )}
          </div>

        </div>

        {/* Legend panel side metrics card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-800 dark:text-white text-sm border-b pb-3 border-slate-50 dark:border-slate-800">Légende & Cycles Scolaires</h3>
          
          <div className="space-y-4">
            <div className="flex gap-3 text-xs">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                <Award size={16} />
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-white">Événements (Gris-Teal)</p>
                <p className="text-slate-400 text-[10px]">Fêtes, journées pédagogiques, portes ouvertes de l'école.</p>
              </div>
            </div>

            <div className="flex gap-3 text-xs">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Coffee size={16} />
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-white">Vacances & Congés (Orange)</p>
                <p className="text-slate-400 text-[10px]">Fermeture officielle des grilles pour élèves et professeurs.</p>
              </div>
            </div>

            <div className="flex gap-3 text-xs">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <PenTool size={16} />
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-white">Examens (Rouge)</p>
                <p className="text-slate-400 text-[10px]">Périodes de contrôles continus, examens semestriels et du Bacc.</p>
              </div>
            </div>

            <div className="flex gap-3 text-xs">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-750 flex items-center justify-center shrink-0">
                <Hourglass size={16} />
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-white">Conseils & Budgets (Indigo)</p>
                <p className="text-slate-400 text-[10px]">Saisie réglementaire d'absences, dates butoirs de bilans trimestriels.</p>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Modal - Create academic Event */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-sm shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-100 dark:border-slate-800 my-auto max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-teal-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">
                  Ajouter un Événement Scolaire
                </h3>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form list fields */}
            <form onSubmit={handleFormSubmit} className="p-5 sm:p-6 space-y-4">
              
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Intitulé de l'événement *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Vacances de Printemps, Contrôles..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Type d'échéance *</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300 font-semibold"
                >
                  <option value="event">Événement simple de l'école</option>
                  <option value="holiday">Vacances & jours fériés scolaires</option>
                  <option value="exam">Sessions d'examens nationaux</option>
                  <option value="deadline">Date limite / Saisie de rapports</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description des détails</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                />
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
                  Ajouter au Calendrier
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
