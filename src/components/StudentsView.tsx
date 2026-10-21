import React from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Download, 
  Upload, 
  X, 
  UserSquare, 
  Phone, 
  BadgeCheck,
  Building,
  Mail,
  Copy,
  Check,
  Grid,
  List
} from "lucide-react";
import { Student, Class, SchoolLevel } from "../types";
import { exportToCSV, printDocument } from "../dbStore";
import StudentImporter from "./StudentImporter";

interface StudentsViewProps {
  students: Student[];
  classes: Class[];
  onSaveStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  userRole?: string;
  schoolLevel?: string;
}

export default function StudentsView({ 
  students, 
  classes, 
  onSaveStudent, 
  onDeleteStudent,
  userRole,
  schoolLevel: userSchoolLevel
}: StudentsViewProps) {
  // Normalize user school level to determine allowed levels
  const normUserLevel = (userSchoolLevel || "").toUpperCase();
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
  const [levelFilter, setLevelFilter] = React.useState<string>(defaultUserLevelStr);
  const [classFilter, setClassFilter] = React.useState<string>("");
  
  // Enforce level filter for restricted roles
  React.useEffect(() => {
    if (!isAllLevels) {
      setLevelFilter(defaultUserLevelStr);
    }
  }, [defaultUserLevelStr, isAllLevels]);
  
  // Modal states
  const [editingStudent, setEditingStudent] = React.useState<Student | null>(null);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isImporterOpen, setIsImporterOpen] = React.useState(false);

  // Form Fields
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [gender, setGender] = React.useState<"M" | "F">("M");
  const [birthDate, setBirthDate] = React.useState("");
  const [parentName, setParentName] = React.useState("");
  const [parentPhone, setParentPhone] = React.useState("");
  const [parentEmail, setParentEmail] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [schoolLevel, setSchoolLevel] = React.useState<SchoolLevel>(SchoolLevel.PRIMAIRE);
  const [className, setClassName] = React.useState("");
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  // Populate dynamic class selection based on selected level
  const filteredClassesForSelect = React.useMemo(() => {
    return classes.filter(c => c.schoolLevel === schoolLevel);
  }, [classes, schoolLevel]);

  // Set default class if current selection is not within level
  React.useEffect(() => {
    if (filteredClassesForSelect.length > 0) {
      if (!filteredClassesForSelect.some(c => c.className === className)) {
        setClassName(filteredClassesForSelect[0].className);
      }
    } else {
      setClassName("");
    }
  }, [filteredClassesForSelect, schoolLevel, className]);

  // Open modal for adding
  const openAddModal = () => {
    setEditingStudent(null);
    setFirstName("");
    setLastName("");
    setGender("M");
    setBirthDate("2018-01-01");
    setParentName("");
    setParentPhone("+212 6");
    setParentEmail("");
    setAddress("");
    setSchoolLevel(SchoolLevel.PRIMAIRE);
    
    const CPClass = classes.find(c => c.schoolLevel === SchoolLevel.PRIMAIRE);
    setClassName(CPClass ? CPClass.className : "");
    
    setIsModalOpen(true);
  };

  // Open modal for editing
  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFirstName(student.firstName);
    setLastName(student.lastName);
    setGender(student.gender);
    setBirthDate(student.birthDate);
    setParentName(student.parentName);
    setParentPhone(student.parentPhone);
    setParentEmail(student.parentEmail || "");
    setAddress(student.address || "");
    setSchoolLevel(student.schoolLevel as SchoolLevel);
    setClassName(student.className);
    setIsModalOpen(true);
  };

  // Handle Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !parentName.trim() || !parentPhone.trim() || !className) {
      showFeedback("Veuillez remplir tous les champs obligatoires (*).");
      return;
    }

    const studentToSave: Student = {
      studentId: editingStudent ? editingStudent.studentId : `s_${Date.now()}`,
      firstName: firstName.trim(),
      lastName: lastName.trim().toUpperCase(),
      photo: editingStudent ? editingStudent.photo : "",
      gender,
      birthDate,
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      parentEmail: parentEmail.trim(),
      address: address.trim(),
      schoolLevel,
      className,
      createdAt: editingStudent ? editingStudent.createdAt : new Date().toISOString()
    };

    onSaveStudent(studentToSave);
    setIsModalOpen(false);
    showFeedback(editingStudent ? "Élève modifié avec succès !" : "Nouvel élève enregistré avec succès !");
  };

  // Handle deletion
  const handleDeleteClick = (std: Student) => {
    if (window.confirm(`Voulez-vous vraiment désinscrire définitivement l'élève ${std.firstName} ${std.lastName} ?`)) {
      onDeleteStudent(std.studentId);
      showFeedback(`Élève ${std.firstName} ${std.lastName} désinscrit.`);
    }
  };

  // Import dynamic bulk simulators
  const handleBulkMockImport = () => {
    const freshMockStudents: Student[] = [
      {
        studentId: `s_mock_${Date.now()}_1`,
        firstName: "Malak",
        lastName: "FAWZI",
        photo: "",
        gender: "F",
        birthDate: "2018-05-18",
        parentName: "Nabil Fawzi",
        parentPhone: "+212 661-897321",
        parentEmail: "nfawzi@gmail.com",
        address: "Gauthier, Casablanca",
        schoolLevel: SchoolLevel.PRIMAIRE,
        className: "CP - Cactus",
        createdAt: new Date().toISOString()
      },
      {
        studentId: `s_mock_${Date.now()}_2`,
        firstName: "Zouhair",
        lastName: "NAJI",
        photo: "",
        gender: "M",
        birthDate: "2013-09-02",
        parentName: "Adil Naji",
        parentPhone: "+212 662-349081",
        parentEmail: "a.naji@yahoo.fr",
        address: "Maarif Extension, Casablanca",
        schoolLevel: SchoolLevel.PRIMAIRE,
        className: "CM2 - Étoiles",
        createdAt: new Date().toISOString()
      },
      {
        studentId: `s_mock_${Date.now()}_3`,
        firstName: "Nour",
        lastName: "SAJID",
        photo: "",
        gender: "F",
        birthDate: "2012-04-11",
        parentName: "Latifa Sajid",
        parentPhone: "+212 663-712349",
        parentEmail: "lsajid@finances.gov.ma",
        address: "CIL, Casablanca",
        schoolLevel: SchoolLevel.COLLEGE,
        className: "6ème - Atlas",
        createdAt: new Date().toISOString()
      },
      {
        studentId: `s_mock_${Date.now()}_4`,
        firstName: "Walid",
        lastName: "BENJELLOUN",
        photo: "",
        gender: "M",
        birthDate: "2008-01-22",
        parentName: "Fouad Benjelloun",
        parentPhone: "+212 664-901248",
        parentEmail: "f.benjelloun@bmce.ma",
        address: "Racine, Casablanca",
        schoolLevel: SchoolLevel.LYCEE,
        className: "2ème Bacc Sci-Math",
        createdAt: new Date().toISOString()
      }
    ];

    if (confirm("Importer 4 profils d'élèves de démonstration pour de nouvelles simulations ?")) {
      freshMockStudents.forEach(st => {
        onSaveStudent(st);
      });
      alert("4 élèves de démonstration importés avec succès ! Les totaux des effectifs de classe ont été recalculés.");
    }
  };

  const handleImportConfirm = (importedStudents: Student[]) => {
    importedStudents.forEach(st => {
      onSaveStudent(st);
    });
  };

  // Run PDF export with school header and logo
  const handleExportStudentsPDF = () => {
    const documentTitle = "Registre Matricule & Liste Officielle des Élèves";
    const filterInfo = [
      levelFilter ? `Cycle: ${levelFilter}` : "Tous les cycles",
      classFilter ? `Classe: ${classFilter}` : "Toutes les classes",
      `Total: ${filteredStudents.length} élèves`
    ].join(" | ");

    const rowsHtml = filteredStudents.map((s) => `
      <tr>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 11px;">${s.studentId}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${s.lastName} ${s.firstName}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: center;">${s.gender}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${s.className}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${s.schoolLevel}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0;">${s.parentName}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-family: monospace; font-size: 11px;">${s.parentPhone}</td>
      </tr>
    `).join("");

    const tableHtml = `
      <p style="font-size: 12px; color: #64748b; margin-bottom: 15px;"><strong>Filtres :</strong> ${filterInfo}</p>
      <table style="width: 100%; text-align: left; border-collapse: collapse;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Matricule</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Nom & Prénom</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e; text-align: center;">Genre</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Classe</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Cycle</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Tuteur</th>
            <th style="padding: 10px; border-bottom: 2px solid #cbd5e1; color: #0f766e;">Tél. Tuteur</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="7" style="padding: 20px; text-align: center; color: #94a3b8;">Aucun élève trouvé</td></tr>`}
        </tbody>
      </table>
    `;

    printDocument(documentTitle, tableHtml);
  };

  // Filter students based on filter inputs
  const filteredStudents = React.useMemo(() => {
    return students.filter(s => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = q === "" || 
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q) ||
        (s.parentPhone && s.parentPhone.includes(q)) ||
        (s.parentEmail && s.parentEmail.toLowerCase().includes(q));

      const matchLevel = levelFilter === "" || s.schoolLevel === levelFilter;
      const matchClass = classFilter === "" || s.className === classFilter;

      return matchQuery && matchLevel && matchClass;
    });
  }, [students, searchQuery, levelFilter, classFilter]);

  return (
    <div className="space-y-6">
      
      {/* Feedback banner */}
      {feedback && (
        <div className="p-3.5 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 rounded-xl text-xs font-semibold animate-in fade-in duration-200 flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-teal-600 hover:text-teal-800 text-xs font-bold">Fermer</button>
        </div>
      )}

      {/* Title & Top buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Gestion des Élèves</h2>
          <p className="text-sm text-slate-500 mt-1">Inscriptions, fiches individuelles et exports académiques de scolarité.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          
          {userRole !== "Directeur" && (
            <button
              onClick={() => setIsImporterOpen(true)}
              id="btn-import-students-standard"
              className="flex-1 sm:flex-initial min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/30 dark:hover:bg-teal-900/40 text-teal-700 dark:text-teal-400 font-bold text-xs rounded-xl border border-teal-200 dark:border-teal-900/50 transition-colors cursor-pointer shadow-xs"
            >
              <Upload size={15} className="text-teal-600 dark:text-teal-400" />
              Importer des listes
            </button>
          )}

          {/* Exportation désactivée pour la session enseignant */}
          {userRole !== "Enseignant" && (
            <button
              onClick={handleExportStudentsPDF}
              id="btn-export-students-pdf"
              className="flex-1 sm:flex-initial min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-semibold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            >
              <Download size={15} />
              <span>Exporter PDF</span>
            </button>
          )}

          {userRole !== "Directeur" && (
            <button
              onClick={openAddModal}
              id="btn-add-student-trigger"
              className="w-full sm:w-auto min-h-[40px] flex items-center justify-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl transition-all shadow-md shadow-teal-500/10 cursor-pointer"
            >
              <Plus size={16} />
              Inscrire un Élève
            </button>
          )}

        </div>
      </div>

      {/* Filter and Search Bar Row */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher par nom, parent, téléphone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-1 focus:ring-teal-500 focus:outline-none dark:bg-slate-950 dark:text-white"
          />
        </div>

        {/* Level Selector filter */}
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
                <option value="">Tous les Niveaux</option>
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

        {/* Class Filter Selector */}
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

      <div className="text-xs text-slate-500 font-medium">
        <strong>{filteredStudents.length}</strong> {filteredStudents.length > 1 ? "élèves correspondants" : "élève correspondant"} sur {students.length} inscrits.
      </div>

      {/* Table Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        {/* Mobile scroll hint */}
        <div className="md:hidden px-4 py-2 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-500 font-semibold flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <span>← Défiler horizontalement pour voir les colonnes →</span>
          <span className="font-bold text-teal-600 dark:text-teal-400">{filteredStudents.length} élèves</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold text-[11px] uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <th className="py-4 px-6">ID / Nom d'élève</th>
                <th className="py-4 px-4">Sexe</th>
                <th className="py-4 px-4">Cycle Scolaire</th>
                <th className="py-4 px-4">Classe Affectée</th>
                <th className="py-4 px-4">Responsable / Tuteur</th>
                <th className="py-4 px-4">Contact Tuteur</th>
                {userRole !== "Directeur" && <th className="py-4 px-6 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {filteredStudents.map((student) => (
                <tr key={student.studentId} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 text-xs transition-colors">
                  
                  {/* Photo & Name */}
                  <td className="py-3 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400 flex items-center justify-center font-extrabold text-xs">
                        {student.firstName[0]}{student.lastName[0]}
                      </div>
                      <div>
                        <span className="font-extrabold text-slate-800 dark:text-white text-xs block">{student.firstName} {student.lastName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">ID: {student.studentId}</span>
                      </div>
                    </div>
                  </td>

                  {/* Gender badge */}
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      student.gender === "M" ? "bg-blue-50 text-blue-600 dark:bg-blue-950/40" : "bg-purple-50 text-purple-600 dark:bg-purple-950/40"
                    }`}>
                      {student.gender}
                    </span>
                  </td>

                  {/* Level cycle */}
                  <td className="py-3 px-4 font-semibold text-slate-600 dark:text-slate-400">
                    {student.schoolLevel}
                  </td>

                  {/* Class Name */}
                  <td className="py-3 px-4">
                    <span className="font-bold text-teal-700 dark:text-teal-400">{student.className}</span>
                  </td>

                  {/* Parent name */}
                  <td className="py-3 px-4 font-semibold text-slate-850 dark:text-slate-200">
                    {student.parentName}
                  </td>

                  {/* Contact phone & email */}
                  <td className="py-3 px-4 text-slate-500 font-mono text-[11px] space-y-0.5">
                    <div className="flex items-center gap-1">
                      <Phone size={10} />
                      <span>{student.parentPhone}</span>
                    </div>
                    {student.parentEmail && (
                      <span className="text-[10px] text-slate-400 block max-w-[150px] truncate">{student.parentEmail}</span>
                    )}
                  </td>

                  {/* Action buttons */}
                  {userRole !== "Directeur" && (
                    <td className="py-3 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(student)}
                          title="Modifier l'élève"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center p-2 rounded-xl hover:bg-teal-50 dark:hover:bg-teal-950 text-teal-600 hover:text-teal-700 transition-colors cursor-pointer"
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          onClick={() => handleDeleteClick(student)}
                          title="Désinscrire l'élève"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950 text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  )}

                </tr>
              ))}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-400">
                    Aucun élève trouvé correspondant à vos critères de recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal - Register & Edit student */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-100 dark:border-slate-800 max-h-[92vh] flex flex-col my-auto">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <UserSquare size={18} className="text-teal-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm sm:text-base">
                  {editingStudent ? `Modifier Inscription — ${editingStudent.firstName}` : "Inscrire un Nouvel Élève (GSGF)"}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form body */}
            <form onSubmit={handleFormSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 overflow-y-auto flex-1">
              
              {/* Field block 1: Identity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nom de famille *</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Field block 2: Gender & Birth date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sexe *</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setGender("M")}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border text-center cursor-pointer ${
                        gender === "M" 
                          ? "bg-blue-50 text-blue-600 border-blue-200" 
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-gray-300"
                      }`}
                    >
                      Garçon (M)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGender("F")}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border text-center cursor-pointer ${
                        gender === "F" 
                          ? "bg-purple-50 text-purple-600 border-purple-200" 
                          : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-gray-300"
                      }`}
                    >
                      Fille (F)
                    </button>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date de Naissance *</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Field block 3: Cycle level and class */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Niveau Scolaire *</label>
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
                      <option value={defaultUserLevelStr || SchoolLevel.PRIMAIRE}>
                        {defaultUserLevelStr || "Primaire"} (Votre niveau)
                      </option>
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Classe Affectée *</label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-gray-300"
                  >
                    {filteredClassesForSelect.map(c => (
                      <option key={c.classId} value={c.className}>{c.className}</option>
                    ))}
                    {filteredClassesForSelect.length === 0 && (
                      <option value="">Aucune classe (Créer d'abord)</option>
                    )}
                  </select>
                </div>
              </div>

              {/* Parent info */}
              <div className="space-y-1 bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800 space-y-3">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Building size={12} className="text-teal-600" />
                  Informations de Contact Tuteurs / Parents
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nom Complet Responsable *</label>
                    <input
                      type="text"
                      required
                      placeholder="M. ou Mme ..."
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Téléphone Principal *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+212 6..."
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Adresse Email Parent (Optionnel)</label>
                  <input
                    type="email"
                    placeholder="parent@example.com"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Adresse Résidence Familiale</label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 min-h-[44px] flex items-center justify-center py-2 px-3 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl text-center cursor-pointer transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] flex items-center justify-center py-2 px-3 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl text-center shadow-md shadow-teal-500/10 cursor-pointer transition-colors"
                >
                  {editingStudent ? "Sauvegarder l'Élève" : "Créer l'Inscription"}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      <StudentImporter
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        classes={classes}
        onImportConfirm={handleImportConfirm}
      />

    </div>
  );
}
