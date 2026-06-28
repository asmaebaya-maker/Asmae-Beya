import React from "react";
import { 
  Send, 
  Mail, 
  MessageSquare, 
  BadgeHelp, 
  History, 
  Plus, 
  X, 
  FileText,
  UserCheck2,
  Clock
} from "lucide-react";
import { Student, Notification } from "../types";

interface CommunicationViewProps {
  students: Student[];
  notifications: Notification[];
  onAddNotification: (notif: Notification) => void;
  userRole?: string;
}

export default function CommunicationView({ 
  students, 
  notifications, 
  onAddNotification,
  userRole 
}: CommunicationViewProps) {
  
  // Selection States
  const [selectedStudentId, setSelectedStudentId] = React.useState("");
  const [messageType, setMessageType] = React.useState<"email" | "sms">("email");
  const [selectedTemplate, setSelectedTemplate] = React.useState("absence");
  const [customTitle, setCustomTitle] = React.useState("Alerte d'absence injustifiée");
  const [customBody, setCustomBody] = React.useState("");

  React.useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].studentId);
    }
  }, [students, selectedStudentId]);

  // Selected Student Object
  const currentStudent = React.useMemo(() => {
    return students.find(s => s.studentId === selectedStudentId);
  }, [students, selectedStudentId]);

  // Pre-filled Templates Logic
  const templates = {
    absence: {
      title: "Alerte d'absence injustifiée - GSGF",
      body: (stdName: string) => `Chers parents,\n\nNous vous informons que votre enfant ${stdName} est noté absent ce jour sans déclaration préalable auprès de la vie scolaire.\n\nNous vous prions de bien vouloir justifier son absence auprès de l'administration du Groupe Scolaire Générations Futures dans les plus brefs délais.\n\nCordialement,\nLa Direction Générations Futures`
    },
    retard: {
      title: "Notification d'arrivée tardive - GSGF",
      body: (stdName: string) => `Cher parent,\n\nNous vous informons que votre enfant ${stdName} est arrivé en retard ce matin. Ce retard perturbe son entrée en cours et fait l'objet d'un suivi sur son bulletin de présence.\n\nMerci de veiller au respect des horaires d'ouverture des grilles.\n\nLa Vie Scolaire GSGF`
    },
    felicitation: {
      title: "Félicitations pour assiduité - GSGF",
      body: (stdName: string) => `Chers parents,\n\nNous tenons à saluer l'assiduité et la ponctualité exemplaire de votre enfant ${stdName} au cours de cette période académique. Ce sérieux contribue directement à son succès scolaire.\n\nFélicitations et merci de votre accompagnement.\n\nLa Direction du GSGF`
    }
  };

  // Sync templates selection with state inputs
  React.useEffect(() => {
    if (currentStudent) {
      const name = `${currentStudent.firstName} ${currentStudent.lastName}`;
      if (selectedTemplate === "absence") {
        setCustomTitle(templates.absence.title);
        setCustomBody(templates.absence.body(name));
      } else if (selectedTemplate === "retard") {
        setCustomTitle(templates.retard.title);
        setCustomBody(templates.retard.body(name));
      } else if (selectedTemplate === "felicitation") {
        setCustomTitle(templates.felicitation.title);
        setCustomBody(templates.felicitation.body(name));
      }
    }
  }, [selectedTemplate, selectedStudentId, currentStudent]);

  // Handle send notification simulation
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      alert("Veuillez choisir un élève destinataire.");
      return;
    }
    if (!customBody.trim()) {
      alert("Le corps du message ne peut pas être vide.");
      return;
    }

    const matched = students.find(s => s.studentId === selectedStudentId);

    const newNotification: Notification = {
      notificationId: `notif_${Date.now()}`,
      title: matched ? `${messageType.toUpperCase()} envoyé au parent de ${matched.firstName} ${matched.lastName}` : customTitle,
      message: customBody.trim(),
      date: new Date().toISOString(),
      sentToEmail: matched?.parentEmail || matched?.parentPhone || "",
      type: messageType
    };

    onAddNotification(newNotification);
    alert(`Message de simulation transmis avec succès aux coordonnées du parent ${matched?.parentName}!`);
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Portail de Communication Parents</h2>
        <p className="text-sm text-slate-500 mt-1">Notification directe par SMS ou Courriel des absences, retards ou félicitations scolaires.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Creation Box form */}
        {userRole !== "Directeur" && (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Rédiger une Alerte SMS/Email</h3>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-4">
              
              {/* Student pick */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Élève tuteur destinataire *</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
                >
                  {students.map(s => (
                    <option key={s.studentId} value={s.studentId}>{s.lastName} {s.firstName} ({s.className})</option>
                  ))}
                </select>
              </div>

              {/* Parent contact information layout card */}
              {currentStudent && (
                <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-lg border border-slate-100 dark:border-slate-850 space-y-2 text-xs">
                  <div className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-350">
                    <UserCheck2 size={13} className="text-teal-600" />
                    <span>Tuteur: {currentStudent.parentName}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 space-y-0.5 font-mono">
                    <p>Tél: {currentStudent.parentPhone}</p>
                    {currentStudent.parentEmail && <p>Email: {currentStudent.parentEmail}</p>}
                  </div>
                </div>
              )}

              {/* Message type */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Canal d'alerte *</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMessageType("email")}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border text-center cursor-pointer ${
                      messageType === "email" 
                        ? "bg-blue-50 text-blue-600 border-blue-200" 
                        : "border-slate-200 dark:border-slate-800 dark:text-gray-300"
                    }`}
                  >
                    Courriel (Email)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageType("sms")}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border text-center cursor-pointer ${
                      messageType === "sms" 
                        ? "bg-amber-50 text-amber-600 border-amber-200" 
                        : "border-slate-200 dark:border-slate-800 dark:text-gray-300"
                    }`}
                  >
                    Alerte Mobile SMS
                  </button>
                </div>
              </div>

              {/* Fast template chooser option */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Modèles types *</label>
                <select
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-gray-300"
                >
                  <option value="absence">Absence injustifiée scolaire</option>
                  <option value="retard">Alerte d'arrivée tardive</option>
                  <option value="felicitation">Félicitations trimestrielles</option>
                </select>
              </div>

              {/* Custom fields editing message */}
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Objet du courrier</label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Corps du message</label>
                  <textarea
                    rows={6}
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none dark:bg-slate-950 dark:text-white font-serif"
                  />
                </div>
              </div>

              <button
                type="submit"
                id="btn-send-parent-message"
                className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/10 cursor-pointer"
              >
                <Send size={13} />
                Simuler l'envoi de l'alerte
              </button>

            </form>

          </div>
        )}

        {/* Right column: Outbound logs timeline */}
        <div className={`${userRole === "Directeur" ? "lg:col-span-3" : "lg:col-span-2"} bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between`}>
          <div className="border-b border-slate-50 dark:border-slate-800 pb-3 flex justify-between items-center">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Registre d'Envoi & Suivi des Notifications ({notifications.length})</h3>
            <History size={15} className="text-slate-400" />
          </div>

          <div className="overflow-y-auto max-h-[440px] divide-y divide-slate-100 dark:divide-slate-800 mt-4 pr-1 space-y-4">
            {notifications.map((notif) => (
              <div key={notif.notificationId} className="py-4 space-y-2 text-xs">
                
                {/* Header info */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                      notif.type === "email" ? "bg-blue-50 text-blue-700" :
                      notif.type === "sms" ? "bg-amber-50 text-amber-700" : "bg-teal-50 text-teal-700"
                    }`}>
                      {notif.type || "Système"}
                    </span>
                    <h4 className="font-extrabold text-slate-800 dark:text-white">{notif.title}</h4>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(notif.date).toLocaleDateString("fr-FR")} à {new Date(notif.date).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Body paragraph */}
                <p className="bg-slate-50/50 dark:bg-slate-950/20 p-3 rounded-lg border border-slate-100 dark:border-slate-850 text-slate-600 dark:text-slate-300 font-serif leading-relaxed whitespace-pre-line text-[11px]">
                  {notif.message}
                </p>

                {/* Destination info */}
                {notif.sentToEmail && (
                  <span className="text-[10px] text-slate-400 block font-mono pl-1">
                    ↳ Destinataire: {notif.sentToEmail}
                  </span>
                )}

              </div>
            ))}
            {notifications.length === 0 && (
              <div className="text-center py-20 text-slate-400">
                Aucune communication parente relancée à ce jour.
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
