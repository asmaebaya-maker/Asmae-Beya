import React from "react";
import { 
  Send, 
  Mail, 
  MessageSquare, 
  History, 
  Search, 
  Filter, 
  Check, 
  Copy, 
  X, 
  UserCheck2, 
  Phone, 
  AlertCircle,
  Award,
  BookOpen,
  Info,
  Pencil
} from "lucide-react";
import { Student, Class, Notification, SchoolLevel } from "../types";

interface CommunicationViewProps {
  students: Student[];
  classes: Class[];
  notifications: Notification[];
  onAddNotification: (notif: Notification) => void;
  userRole?: string;
  schoolLevel?: string;
  onSaveStudent?: (student: Student) => void;
}

export default function CommunicationView({ 
  students, 
  classes,
  notifications, 
  onAddNotification,
  userRole,
  schoolLevel,
  onSaveStudent
}: CommunicationViewProps) {
  // Normalize user school level
  const normUserLevel = (schoolLevel || "").toUpperCase();
  const isAllLevels = normUserLevel === "ALL" || normUserLevel === "TOUS" || (userRole || "").toUpperCase() === "DIRECTEUR" || userRole === "Directeur";

  const defaultUserLevelStr = React.useMemo(() => {
    if (isAllLevels) return "";
    if (normUserLevel.includes("COLLEG")) return SchoolLevel.COLLEGE;
    if (normUserLevel.includes("LYCE")) return SchoolLevel.LYCEE;
    if (normUserLevel.includes("MATERNEL") || normUserLevel.includes("PRESCOL")) return SchoolLevel.PRESCOLAIRE;
    return SchoolLevel.PRIMAIRE;
  }, [normUserLevel, isAllLevels]);

  // Filtering states
  const [searchQuery, setSearchQuery] = React.useState("");
  const [levelFilter, setLevelFilter] = React.useState<string>(defaultUserLevelStr);
  const [classFilter, setClassFilter] = React.useState<string>("");

  React.useEffect(() => {
    if (!isAllLevels) {
      setLevelFilter(defaultUserLevelStr);
    }
  }, [defaultUserLevelStr, isAllLevels]);

  // Clipboard copy state
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Redacting / Modal states
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [modalStudent, setModalStudent] = React.useState<Student | null>(null);
  const [modalType, setModalType] = React.useState<"sms" | "email">("sms");
  const [selectedTemplate, setSelectedTemplate] = React.useState<"absence" | "retard" | "felicitation" | "comportement">("absence");
  const [customSubject, setCustomSubject] = React.useState("");
  const [customBody, setCustomBody] = React.useState("");

  // Edit contact states
  const [isEditContactOpen, setIsEditContactOpen] = React.useState(false);
  const [editStudent, setEditStudent] = React.useState<Student | null>(null);
  const [editPhone, setEditPhone] = React.useState("");
  const [editEmail, setEditEmail] = React.useState("");

  // Professional predefined templates with automatic student name mapping
  const templates = React.useMemo(() => ({
    sms: {
      absence: {
        body: (name: string) => `Cher parent, nous vous informons que votre enfant ${name} est absent ce jour sans motif reçu. Merci de régulariser sa situation auprès de la direction du GSGF dans les plus brefs délais. Tél: +212537123456.`
      },
      retard: {
        body: (name: string) => `Cher parent, votre enfant ${name} est arrivé en retard aujourd'hui. Merci de veiller au respect des horaires de l'école pour préserver sa scolarité. Groupe Scolaire Générations Futures.`
      },
      felicitation: {
        body: (name: string) => `Cher parent, félicitations ! Votre enfant ${name} s'est fait remarquer de manière très positive ce trimestre par son travail et son comportement exemplaire. La Direction GSGF.`
      },
      comportement: {
        body: (name: string) => `Cher parent, nous vous prions de bien vouloir prendre connaissance du mot de comportement concernant votre enfant ${name} sur son carnet et nous le retourner signé. Vie Scolaire GSGF.`
      }
    },
    email: {
      absence: {
        title: "Notification d'absence injustifiée — Groupe Scolaire Générations Futures",
        body: (name: string) => `Chers parents,\n\nNous vous informons par la présente que votre enfant ${name} a été noté absent ce jour sans déclaration préalable auprès de la vie scolaire.\n\nL'assiduité étant un facteur clé de réussite, nous vous prions de bien vouloir justifier cette absence dans les plus brefs délais auprès de notre secrétariat en répondant à ce message ou par téléphone au +212 537 123 456.\n\nCordialement,\nLe Service de la Vie Scolaire\nGroupe Scolaire Générations Futures (GSGF)`
      },
      retard: {
        title: "Rapport de retard scolaire — Groupe Scolaire Générations Futures",
        body: (name: string) => `Chers parents,\n\nNous vous informons que votre enfant ${name} est arrivé en retard lors de l'entrée en classe ce jour.\n\nLes retards répétés nuisent au bon déroulement des enseignements de votre enfant ainsi qu'à la dynamique de sa classe. Nous comptons sur votre précieuse collaboration pour veiller au respect strict de l'horaire de rentrée.\n\nCordialement,\nLa Vie Scolaire GSGF`
      },
      felicitation: {
        title: "Lettre de félicitations académiques — Groupe Scolaire Générations Futures",
        body: (name: string) => `Chers parents,\n\nC'est avec une grande joie que nous vous adressons ce message pour saluer les excellents résultats et le comportement irréprochable de votre enfant ${name} au cours de cette période.\n\nSon investissement personnel et son esprit d'initiative font honneur à notre établissement. Nous tenons à vous remercier chaleureusement pour votre soutien continu au quotidien.\n\nFélicitations et bonne continuation !\n\nCordialement,\nLa Direction du Groupe Scolaire Générations Futures`
      },
      comportement: {
        title: "Suivi de comportement et de discipline — Groupe Scolaire Générations Futures",
        body: (name: string) => `Chers parents,\n\nNous vous prions de bien vouloir prendre connaissance d'un rapport de comportement concernant votre enfant ${name} rédigé aujourd'hui par l'équipe pédagogique.\n\nNous vous invitons à consulter son carnet de correspondance scolaire ce soir afin de signer la notification et de vous entretenir avec lui pour éviter toute récidive.\n\nNous restons à votre entière disposition pour tout rendez-vous d'orientation ou d'échange disciplinaire.\n\nCordialement,\nLa Direction de l'Établissement GSGF`
      }
    }
  }), []);

  // Update subject and body automatically when template, student, or type changes
  React.useEffect(() => {
    if (modalStudent) {
      const studentFullName = `${modalStudent.firstName} ${modalStudent.lastName}`;
      if (modalType === "sms") {
        setCustomSubject("Alerte SMS");
        setCustomBody(templates.sms[selectedTemplate].body(studentFullName));
      } else {
        setCustomSubject(templates.email[selectedTemplate].title);
        setCustomBody(templates.email[selectedTemplate].body(studentFullName));
      }
    }
  }, [modalStudent, modalType, selectedTemplate, templates]);

  // Handler to prepare modal for a student
  const handlePrepareMessage = (student: Student, type: "sms" | "email") => {
    setModalStudent(student);
    setModalType(type);
    setSelectedTemplate("absence"); // Default
    setIsModalOpen(true);
  };

  // Handle clipboard copies with visual feedback
  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Open edit modal for tutor contact info
  const handleOpenEditContact = (student: Student) => {
    setEditStudent(student);
    setEditPhone(student.parentPhone);
    setEditEmail(student.parentEmail || "");
    setIsEditContactOpen(true);
  };

  // Save updated contact info in the DB
  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStudent || !onSaveStudent) return;

    const updatedStudent: Student = {
      ...editStudent,
      parentPhone: editPhone.trim(),
      parentEmail: editEmail.trim() || undefined
    };

    onSaveStudent(updatedStudent);
    setIsEditContactOpen(false);
    setEditStudent(null);
  };

  // Filter students
  const filteredStudents = React.useMemo(() => {
    return students.filter(s => {
      const query = searchQuery.toLowerCase().trim();
      const matchQuery = query === "" || 
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(query) ||
        s.parentName.toLowerCase().includes(query) ||
        (s.parentPhone && s.parentPhone.includes(query)) ||
        (s.parentEmail && s.parentEmail.toLowerCase().includes(query));

      const matchLevel = levelFilter === "" || s.schoolLevel === levelFilter;
      const matchClass = classFilter === "" || s.className === classFilter;

      return matchQuery && matchLevel && matchClass;
    });
  }, [students, searchQuery, levelFilter, classFilter]);

  // Send notification handler (Sends real Email or SMS in real-time if configured, else warns and logs simulation)
  const [isSending, setIsSending] = React.useState(false);

  const handleSendSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalStudent) return;
    if (!customBody.trim()) {
      alert("Le corps du message ne peut pas être vide.");
      return;
    }

    const recipientContact = modalType === "email" 
      ? (modalStudent.parentEmail || "") 
      : modalStudent.parentPhone;

    if (modalType === "email" && !recipientContact) {
      alert("L'élève n'a pas d'adresse e-mail de parent configurée.");
      return;
    }

    setIsSending(true);

    try {
      let response;
      if (modalType === "email") {
        response = await fetch("/api/send-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: recipientContact,
            subject: customSubject || `GSGF Info - Assiduité de ${modalStudent.firstName}`,
            body: customBody.trim()
          })
        });
      } else {
        response = await fetch("/api/send-sms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            to: recipientContact,
            body: customBody.trim()
          })
        });
      }

      const result = await response.json();

      if (result.success) {
        const newNotification: Notification = {
          notificationId: `notif_${Date.now()}`,
          title: `${modalType.toUpperCase()} Réel Envoyé : ${modalStudent.firstName} ${modalStudent.lastName}`,
          message: customBody.trim(),
          date: new Date().toISOString(),
          sentToEmail: recipientContact,
          type: modalType
        };

        onAddNotification(newNotification);
        setIsModalOpen(false);
        alert(`Message ${modalType.toUpperCase()} envoyé EN TEMPS RÉEL avec succès à ${modalStudent.parentName} (${recipientContact}) !`);
      } else if (result.configNeeded) {
        // Fallback or warning if credentials are not set
        const proceedWithSimulation = confirm(
          `${result.message}\n\nSouhaitez-vous tout de même simuler l'envoi et enregistrer la notification dans l'historique ?`
        );

        if (proceedWithSimulation) {
          const newNotification: Notification = {
            notificationId: `notif_${Date.now()}`,
            title: `${modalType.toUpperCase()} Simulé : ${modalStudent.firstName} ${modalStudent.lastName}`,
            message: customBody.trim(),
            date: new Date().toISOString(),
            sentToEmail: recipientContact || "Non renseigné",
            type: modalType
          };

          onAddNotification(newNotification);
          setIsModalOpen(false);
          alert(`Message simulé et enregistré avec succès.`);
        }
      } else {
        alert(result.message || "Erreur lors de l'envoi du message.");
      }
    } catch (err: any) {
      console.error("Error sending communication:", err);
      alert("Une erreur de communication avec le serveur s'est produite.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header Section */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 p-4 sm:p-6 rounded-2xl text-white shadow-md border border-slate-800">
        <div className="max-w-3xl">
          <span className="px-2.5 py-1 text-[10px] font-black bg-teal-500/20 text-teal-350 rounded-full border border-teal-500/30 uppercase tracking-widest">
            Module de Communication Parents
          </span>
          <h2 className="text-xl font-bold mt-3 leading-tight">Portail de Communication Tuteurs</h2>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
            Recherchez rapidement les coordonnées des tuteurs par niveau, classe ou nom d'élève. Envoyez des SMS ou e-mails professionnels pré-rédigés mentionnant automatiquement le nom de l'élève pour notifier une absence, un retard, un mot de comportement ou des félicitations.
          </p>
        </div>
      </div>

      {/* Advanced Filter Row (Synced from what we had in students) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3">
        {/* Search by student name or parent */}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par élève, parent, téléphone, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none dark:bg-slate-950 dark:text-white"
          />
        </div>

        {/* Level filter */}
        <div className="w-full md:w-48 relative">
          <select
            value={levelFilter}
            disabled={!isAllLevels}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setClassFilter(""); // Reset class upon level change
            }}
            className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-gray-300 disabled:opacity-75 disabled:cursor-not-allowed font-semibold"
          >
            {isAllLevels ? (
              <>
                <option value="">Tous les Cycles (Niveaux)</option>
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
        </div>

        {/* Class Filter */}
        <div className="w-full md:w-48 relative">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-gray-300"
          >
            <option value="">Toutes les Classes</option>
            {classes
              .filter(cl => levelFilter === "" || cl.schoolLevel === levelFilter)
              .map(cl => (
                <option key={cl.classId} value={cl.className}>{cl.className}</option>
              ))
            }
          </select>
        </div>
      </div>

      {/* Main Grid: Left is Cards List, Right is history logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column - Fiches Contacts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2">
              <UserCheck2 size={15} className="text-teal-600" />
              Fiches de Communication Tuteurs ({filteredStudents.length})
            </h3>
            <span className="text-[11px] text-slate-500 font-medium">
              Filtres actifs: {filteredStudents.length} / {students.length} élèves
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStudents.map((student) => (
              <div 
                key={student.studentId}
                className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all space-y-4 relative overflow-hidden group"
              >
                {/* Top decorative gradient bar */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-teal-500 via-teal-600 to-indigo-500"></div>

                {/* Card Student Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center font-extrabold text-xs border border-teal-100/50 dark:border-teal-900/30">
                      {student.firstName[0]}{student.lastName[0]}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-800 dark:text-white text-xs">
                        {student.firstName} {student.lastName}
                      </h4>
                      <p className="text-[9px] text-slate-400 font-mono mt-0.5">ID: {student.studentId}</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-0.5">
                    <span className="text-[9px] font-black text-teal-600 bg-teal-50 dark:bg-teal-950/50 px-2 py-0.5 rounded-full border border-teal-100/50 dark:border-teal-900/50 uppercase tracking-wide">
                      {student.className}
                    </span>
                    <span className="text-[8px] text-slate-400 font-semibold uppercase">
                      {student.schoolLevel}
                    </span>
                  </div>
                </div>

                {/* Parent Block Details */}
                <div className="bg-slate-50/75 dark:bg-slate-950/45 p-3.5 rounded-xl border border-slate-100 dark:border-slate-850 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Responsable Légal</span>
                    <span className="text-[9px] text-slate-500 font-mono">Tuteur Principal</span>
                  </div>
                  
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    M. / Mme. {student.parentName}
                  </p>

                  <div className="divide-y divide-slate-100/80 dark:divide-slate-850 pt-1">
                    
                    {/* Phone details display + quick copy */}
                    <div className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-md bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                          <Phone size={10} />
                        </div>
                        <span className="text-xs font-mono font-extrabold text-slate-700 dark:text-slate-300">
                          {student.parentPhone}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleCopyText(student.parentPhone, `${student.studentId}-phone`)}
                          className="p-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 rounded text-slate-500 transition-colors cursor-pointer flex items-center gap-1"
                          title="Copier le numéro de téléphone"
                        >
                          {copiedId === `${student.studentId}-phone` ? (
                            <span className="text-[9px] text-green-500 font-bold flex items-center gap-0.5"><Check size={10} /> Copié !</span>
                          ) : (
                            <Copy size={11} />
                          )}
                        </button>
                        {userRole === "Administrateur" && (
                          <button
                            onClick={() => handleOpenEditContact(student)}
                            className="p-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 rounded text-teal-600 dark:text-teal-400 hover:text-teal-700 transition-colors cursor-pointer flex items-center gap-1"
                            title="Modifier le numéro de téléphone"
                          >
                            <Pencil size={11} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Email details display + quick copy */}
                    <div className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2 overflow-hidden mr-2">
                        <div className="w-5 h-5 rounded-md bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                          <Mail size={10} />
                        </div>
                        {student.parentEmail ? (
                          <span className="text-xs text-slate-600 dark:text-slate-300 truncate max-w-[140px]" title={student.parentEmail}>
                            {student.parentEmail}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Non renseigné</span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        {student.parentEmail && (
                          <button
                            onClick={() => handleCopyText(student.parentEmail || "", `${student.studentId}-email`)}
                            className="p-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 rounded text-slate-500 transition-colors cursor-pointer flex items-center gap-1"
                            title="Copier l'adresse email"
                          >
                            {copiedId === `${student.studentId}-email` ? (
                              <span className="text-[9px] text-green-500 font-bold flex items-center gap-0.5"><Check size={10} /> Copié !</span>
                            ) : (
                              <Copy size={11} />
                            )}
                          </button>
                        )}
                        {userRole === "Administrateur" && (
                          <button
                            onClick={() => handleOpenEditContact(student)}
                            className="p-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 rounded text-teal-600 dark:text-teal-400 hover:text-teal-700 transition-colors cursor-pointer flex items-center gap-1"
                            title="Modifier l'adresse email"
                          >
                            <Pencil size={11} />
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                </div>

                {/* Send Buttons (Strictly SMS & Email, NO calls) */}
                {userRole !== "Directeur" && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => handlePrepareMessage(student, "sms")}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/20 dark:hover:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-bold rounded-xl border border-amber-100 dark:border-amber-900/30 transition-colors cursor-pointer shadow-xs"
                    >
                      <MessageSquare size={13} />
                      Préparer SMS
                    </button>
                    <button
                      onClick={() => handlePrepareMessage(student, "email")}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/20 dark:hover:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold rounded-xl border border-blue-100 dark:border-blue-900/30 transition-colors cursor-pointer shadow-xs"
                    >
                      <Mail size={13} />
                      Préparer E-mail
                    </button>
                  </div>
                )}

              </div>
            ))}

            {filteredStudents.length === 0 && (
              <div className="col-span-full bg-white dark:bg-slate-900 text-center py-20 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-400">
                Aucun tuteur ou élève correspondant à vos critères de filtrage.
              </div>
            )}
          </div>
        </div>

        {/* Right column - Envoi History Timeline */}
        <div className="bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3.5 flex justify-between items-center">
              <h3 className="font-extrabold text-slate-800 dark:text-white text-xs uppercase tracking-wider flex items-center gap-2">
                <History size={14} className="text-slate-400" />
                Registre d'Envoi des Communications ({notifications.length})
              </h3>
            </div>

            <div className="overflow-y-auto max-h-[550px] divide-y divide-slate-100 dark:divide-slate-800/80 pr-1 space-y-4 mt-2">
              {notifications.map((notif) => (
                <div key={notif.notificationId} className="py-3.5 space-y-2 text-xs">
                  
                  {/* Badge & Meta */}
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                        notif.type === "email" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400" :
                        notif.type === "sms" ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400" : "bg-slate-50 text-slate-700 dark:bg-slate-900"
                      }`}>
                        {notif.type || "Système"}
                      </span>
                      <h4 className="font-extrabold text-slate-800 dark:text-white text-[11px] leading-tight max-w-[140px] truncate" title={notif.title}>
                        {notif.title}
                      </h4>
                    </div>
                    <span className="text-[9px] text-slate-400 font-mono">
                      {new Date(notif.date).toLocaleDateString("fr-FR")} à {new Date(notif.date).toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Pre line Message body */}
                  <p className="bg-slate-50/50 dark:bg-slate-950/20 p-3 rounded-lg border border-slate-100 dark:border-slate-850 text-slate-600 dark:text-slate-300 font-sans leading-relaxed whitespace-pre-line text-[10px]">
                    {notif.message}
                  </p>

                  {/* Sent Coordinates */}
                  {notif.sentToEmail && (
                    <span className="text-[9px] text-slate-400 block font-mono pl-1">
                      ↳ Destinataire: <strong className="text-slate-500 dark:text-slate-300">{notif.sentToEmail}</strong>
                    </span>
                  )}

                </div>
              ))}

              {notifications.length === 0 && (
                <div className="text-center py-24 text-slate-400 text-xs">
                  Aucun message transmis ou historisé pour le moment.
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 text-[10px] text-slate-400 flex items-start gap-1.5">
            <Info size={12} className="shrink-0 text-slate-400 mt-0.5" />
            <span>
              Les messages envoyés sont sauvegardés en temps réel dans l'historique et correspondent aux alertes tuteurs.
            </span>
          </div>

        </div>

      </div>

      {/* Rédiger / Send Predefined Template Preview Modal */}
      {isModalOpen && modalStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200 my-auto max-h-[92vh] overflow-y-auto flex flex-col">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <span className={`p-1.5 rounded-lg shrink-0 ${modalType === "sms" ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"}`}>
                  {modalType === "sms" ? <MessageSquare size={16} /> : <Mail size={16} />}
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm truncate">
                    Rédiger un {modalType.toUpperCase()} Professionnel
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">Destinataire : {modalStudent.parentName} ({modalStudent.parentPhone})</p>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form body */}
            <form onSubmit={handleSendSimulation} className="p-4 sm:p-6 space-y-4">
              
              {/* Template Category Picker */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Choisir un modèle de message *</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTemplate("absence")}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      selectedTemplate === "absence"
                        ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-slate-600 dark:text-slate-400 dark:hover:bg-slate-950"
                    }`}
                  >
                    <AlertCircle size={14} className={selectedTemplate === "absence" ? "text-rose-600" : "text-slate-400"} />
                    Absence
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTemplate("retard")}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      selectedTemplate === "retard"
                        ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-slate-600 dark:text-slate-400 dark:hover:bg-slate-950"
                    }`}
                  >
                    <History size={14} className={selectedTemplate === "retard" ? "text-amber-600" : "text-slate-400"} />
                    Retard
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTemplate("felicitation")}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      selectedTemplate === "felicitation"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-slate-600 dark:text-slate-400 dark:hover:bg-slate-950"
                    }`}
                  >
                    <Award size={14} className={selectedTemplate === "felicitation" ? "text-emerald-600" : "text-slate-400"} />
                    Félicitations
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTemplate("comportement")}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      selectedTemplate === "comportement"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 text-slate-600 dark:text-slate-400 dark:hover:bg-slate-950"
                    }`}
                  >
                    <BookOpen size={14} className={selectedTemplate === "comportement" ? "text-indigo-600" : "text-slate-400"} />
                    Comportement
                  </button>
                </div>
              </div>

              {/* Subject if email */}
              {modalType === "email" && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Objet du Courriel</label>
                  <input
                    type="text"
                    required
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-semibold"
                  />
                </div>
              )}

              {/* Message Body Input */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Contenu Professionnel du Message</label>
                  <span className="text-[9px] text-teal-600 bg-teal-50 dark:bg-teal-950 px-1.5 py-0.5 rounded font-bold">
                    {modalStudent.firstName} {modalStudent.lastName} Mentionné
                  </span>
                </div>
                <textarea
                  rows={modalType === "sms" ? 4 : 8}
                  required
                  value={customBody}
                  onChange={(e) => setCustomBody(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-sans leading-relaxed"
                />
              </div>

              {/* Recipient Details Preview Box */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-100 dark:border-slate-850 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Canal : {modalType === "sms" ? "Alerte Mobile SMS" : "Email Courriel"}</span>
                <span>Destinataire : {modalType === "sms" ? modalStudent.parentPhone : (modalStudent.parentEmail || "Aucun e-mail")}</span>
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px] px-5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-350 font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="min-h-[44px] px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-teal-500/10 cursor-pointer"
                >
                  {isSending ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      Envoi en cours...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Envoyer l'alerte
                    </>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Modal - Edit Tutor Contact Info */}
      {isEditContactOpen && editStudent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200 my-auto max-h-[92vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400">
                  <Pencil size={16} />
                </span>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">
                    Modifier les Coordonnées du Tuteur
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Élève : {editStudent.firstName} {editStudent.lastName}</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setIsEditContactOpen(false);
                  setEditStudent(null);
                }}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form body */}
            <form onSubmit={handleSaveContact} className="p-6 space-y-4">
              
              {/* Parent Name display */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-100 dark:border-slate-850 text-xs text-slate-600 dark:text-slate-400">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Responsable Légal</span>
                <strong className="text-slate-800 dark:text-slate-200">M. / Mme. {editStudent.parentName}</strong>
              </div>

              {/* Phone Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Numéro de Téléphone *</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Phone size={14} />
                  </div>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-mono"
                    placeholder="+212 600-000000"
                  />
                </div>
              </div>

              {/* Email Input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Adresse E-mail</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail size={14} />
                  </div>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                    placeholder="tuteur@example.com"
                  />
                </div>
                <p className="text-[9px] text-slate-400 italic">Optionnel. Permet d'envoyer des courriels administratifs.</p>
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditContactOpen(false);
                    setEditStudent(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-350 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-teal-500/10 cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
