import React from "react";
import { 
  X, 
  Upload, 
  ClipboardPaste, 
  FileSpreadsheet, 
  FileText, 
  FileBox, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle,
  Plus,
  Trash2,
  Info
} from "lucide-react";
import { Student, Class, SchoolLevel } from "../types";
import * as XLSX from "xlsx";

interface StudentImporterProps {
  isOpen: boolean;
  onClose: () => void;
  classes: Class[];
  onImportConfirm: (students: Student[]) => void;
}

type ImportTab = "file" | "paste";
type Step = "setup" | "parsing" | "review" | "success";

export default function StudentImporter({
  isOpen,
  onClose,
  classes,
  onImportConfirm
}: StudentImporterProps) {
  
  if (!isOpen) return null;

  // Wizard States
  const [step, setStep] = React.useState<Step>("setup");
  const [activeTab, setActiveTab] = React.useState<ImportTab>("file");
  const [pasteText, setPasteText] = React.useState("");
  const [isParsing, setIsParsing] = React.useState(false);
  const [loadingMessage, setLoadingMessage] = React.useState("Analyse et traitement du document...");
  const [errorMsg, setErrorMsg] = React.useState("");
  
  // Loaded list for review
  const [parsedStudents, setParsedStudents] = React.useState<Partial<Student>[]>([]);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);

  // Reassuring animated messages for loading screen
  const loadingMessages = [
    "Lecture et traitement du document en cours...",
    "Extraction automatique des noms, prénoms et genres...",
    "Récupération des coordonnées des tuteurs légaux...",
    "Validation des formats de numéros de téléphone et d'adresses...",
    "Association avec la grille de classes de Sala Jadida..."
  ];

  React.useEffect(() => {
    if (isParsing) {
      let idx = 0;
      const interval = setInterval(() => {
        idx = (idx + 1) % loadingMessages.length;
        setLoadingMessage(loadingMessages[idx]);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [isParsing]);

  // Clean states on opening/closing
  const resetForm = () => {
    setStep("setup");
    setActiveTab("file");
    setPasteText("");
    setIsParsing(false);
    setErrorMsg("");
    setParsedStudents([]);
    setSelectedFile(null);
  };

  React.useEffect(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen]);

  // Handle Drag & Drop
  const [dragActive, setDragActive] = React.useState(false);
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Route file to correct parser
  const processFile = (file: File) => {
    setSelectedFile(file);
    setErrorMsg("");
    const ext = file.name.split(".").pop()?.toLowerCase();
    
    if (ext === "xlsx" || ext === "xls") {
      // Excel File -> client parsing using SheetJS -> Gemini Text API
      handleExcelFile(file);
    } else if (ext === "pdf") {
      // PDF File -> Server API with Native PDF parsing by Gemini
      handlePdfFile(file);
    } else if (ext === "csv" || ext === "txt") {
      // Plain text/CSV -> read and parse using Gemini Text API
      handleTextFile(file);
    } else {
      setErrorMsg("Format non pris en charge. Veuillez charger un fichier Excel (.xlsx, .xls), PDF (.pdf) ou Texte/CSV (.csv, .txt).");
      setSelectedFile(null);
    }
  };

  // Parse Excel on client side
  const handleExcelFile = (file: File) => {
    setIsParsing(true);
    setStep("parsing");
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error("Impossible de lire le contenu du fichier.");
        
        const workbook = XLSX.read(data, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        
        // Convert Sheet to plain-text CSV representation
        const csvContent = XLSX.utils.sheet_to_csv(sheet);
        await parseTextWithAI(csvContent, file.name);
      } catch (err: any) {
        setErrorMsg("Erreur lors de l'extraction des données Excel : " + err.message);
        setStep("setup");
        setIsParsing(false);
      }
    };
    reader.onerror = () => {
      setErrorMsg("Erreur de chargement du fichier Excel.");
      setStep("setup");
      setIsParsing(false);
    };
    reader.readAsBinaryString(file);
  };

  // Parse CSV/Text on client side
  const handleTextFile = (file: File) => {
    setIsParsing(true);
    setStep("parsing");
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        await parseTextWithAI(text, file.name);
      } catch (err: any) {
        setErrorMsg("Erreur de lecture du fichier texte : " + err.message);
        setStep("setup");
        setIsParsing(false);
      }
    };
    reader.readAsText(file);
  };

  // Parse PDF on server-side natively using Gemini
  const handlePdfFile = (file: File) => {
    setIsParsing(true);
    setStep("parsing");
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const result = e.target?.result as string;
        const base64 = result.split(",")[1]; // extract base64 part
        
        const response = await fetch("/api/import/pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            fileBase64: base64, 
            existingClasses: classes.map(c => ({ className: c.className, schoolLevel: c.schoolLevel }))
          })
        });
        
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Erreur serveur lors de la lecture du document");
        
        setParsedStudents(data.students);
        setStep("review");
      } catch (err: any) {
        setErrorMsg("Échec de l'analyse du PDF : " + err.message);
        setStep("setup");
      } finally {
        setIsParsing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Common function to send text context to AI
  const parseTextWithAI = async (text: string, sourceName?: string) => {
    setIsParsing(true);
    setStep("parsing");
    try {
      const response = await fetch("/api/import/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          text, 
          existingClasses: classes.map(c => ({ className: c.className, schoolLevel: c.schoolLevel }))
        })
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Erreur de traitement");
      
      setParsedStudents(data.students);
      setStep("review");
    } catch (err: any) {
      setErrorMsg("Échec de l'analyse par l'IA : " + err.message);
      setStep("setup");
    } finally {
      setIsParsing(false);
    }
  };

  const handlePasteSubmit = () => {
    if (!pasteText.trim()) {
      setErrorMsg("Veuillez coller du texte avant de démarrer l'analyse.");
      return;
    }
    parseTextWithAI(pasteText, "Texte collé");
  };

  // Editable row handlers
  const updateStudentField = (index: number, field: string, value: any) => {
    setParsedStudents(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      
      // Auto adjust className list if level changes
      if (field === "schoolLevel") {
        const correctClasses = classes.filter(c => c.schoolLevel === value);
        if (correctClasses.length > 0) {
          updated[index].className = correctClasses[0].className;
        } else {
          updated[index].className = "";
        }
      }
      
      return updated;
    });
  };

  const removeRow = (index: number) => {
    setParsedStudents(prev => prev.filter((_, i) => i !== index));
  };

  const addRow = () => {
    setParsedStudents(prev => [
      ...prev,
      {
        firstName: "",
        lastName: "",
        gender: "M",
        birthDate: "2018-01-01",
        parentName: "",
        parentPhone: "+212 600-000000",
        parentEmail: "",
        address: "Sala Jadida, Maroc",
        schoolLevel: SchoolLevel.PRIMAIRE,
        className: classes.find(c => c.schoolLevel === SchoolLevel.PRIMAIRE)?.className || ""
      }
    ]);
  };

  // Confirm and persist
  const handleConfirmSave = () => {
    // Validate rows
    const invalidRows = parsedStudents.filter(
      s => !s.firstName?.trim() || !s.lastName?.trim() || !s.parentName?.trim() || !s.className
    );

    if (invalidRows.length > 0) {
      alert("Veuillez compléter les informations obligatoires (Prénom, Nom, Tuteur et Classe) de tous les élèves de la liste avant d'enregistrer.");
      return;
    }

    // Convert to strict Student models
    const finalizedStudents: Student[] = parsedStudents.map((s, idx) => ({
      studentId: `s_import_${Date.now()}_${idx}`,
      firstName: s.firstName!.trim(),
      lastName: s.lastName!.trim().toUpperCase(),
      photo: "",
      gender: s.gender as "M" | "F",
      birthDate: s.birthDate || "2018-01-01",
      parentName: s.parentName!.trim(),
      parentPhone: s.parentPhone || "+212 600-000000",
      parentEmail: s.parentEmail || "",
      address: s.address || "Sala Jadida, Maroc",
      schoolLevel: s.schoolLevel as SchoolLevel,
      className: s.className!,
      createdAt: new Date().toISOString()
    }));

    onImportConfirm(finalizedStudents);
    setStep("success");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      
      {/* Importer Window container */}
      <div className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-5xl shadow-2xl border border-slate-150 dark:border-slate-850 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-auto">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-850 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-600 flex items-center justify-center shrink-0">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                Importation de Listes d'Élèves
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Alimentez l'annuaire depuis des fichiers Excel, PDF ou listes de texte
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content body based on current step */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 min-h-[250px]">
          
          {/* STEP 1: SETUP */}
          {step === "setup" && (
            <div className="space-y-6">
              
              {/* Tabs */}
              <div className="flex flex-col sm:flex-row gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <button
                  onClick={() => setActiveTab("file")}
                  className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 border transition-all ${
                    activeTab === "file"
                      ? "bg-teal-600 text-white border-teal-600 shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <Upload size={14} />
                  Charger un fichier (Excel, PDF, CSV)
                </button>
                <button
                  onClick={() => setActiveTab("paste")}
                  className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-2 border transition-all ${
                    activeTab === "paste"
                      ? "bg-teal-600 text-white border-teal-600 shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800"
                  }`}
                >
                  <ClipboardPaste size={14} />
                  Copier-coller du texte brut
                </button>
              </div>

              {/* Error Notice */}
              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* TAB 1: FILE UPLOAD */}
              {activeTab === "file" && (
                <div className="space-y-4">
                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed rounded-2xl py-12 px-6 text-center transition-all ${
                      dragActive
                        ? "border-teal-500 bg-teal-500/5"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 hover:bg-slate-50 dark:hover:bg-slate-900/50"
                    }`}
                  >
                    <input
                      type="file"
                      id="file-importer-input"
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".xlsx,.xls,.pdf,.csv,.txt"
                    />
                    
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shadow-xs">
                        <Upload size={24} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-white">
                          Faites glisser votre fichier ici, ou{" "}
                          <label
                            htmlFor="file-importer-input"
                            className="text-teal-600 dark:text-teal-400 hover:underline cursor-pointer font-extrabold"
                          >
                            parcourez vos dossiers
                          </label>
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                          Fichiers supportés : Excel (.xlsx, .xls), PDF (.pdf), CSV/Texte (.csv, .txt)
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Informational Hint */}
                  <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-150 dark:border-slate-800 p-4 rounded-xl flex items-start gap-3">
                    <Info size={16} className="text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" />
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-white">Comment fonctionne l'importation automatique ?</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Le système analyse le document chargé pour en extraire et structurer les profils d'élèves. Les colonnes et la langue sont détectées automatiquement pour associer chaque élève au bon niveau d'études, attribuer un genre probable d'après le prénom et le lier à l'une de vos classes existantes.
                      </p>
                    </div>
                  </div>

                  {/* Icon representations */}
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2">
                      <FileSpreadsheet className="text-green-600" size={18} />
                      <div className="text-[10px]">
                        <p className="font-bold text-slate-700 dark:text-white">Fichiers Excel</p>
                        <p className="text-slate-400">Tableaux d'inscriptions</p>
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2">
                      <FileText className="text-red-600" size={18} />
                      <div className="text-[10px]">
                        <p className="font-bold text-slate-700 dark:text-white">Documents PDF</p>
                        <p className="text-slate-400">Listes scolaires officielles</p>
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center gap-2">
                      <FileBox className="text-blue-600" size={18} />
                      <div className="text-[10px]">
                        <p className="font-bold text-slate-700 dark:text-white">Listes Word & TXT</p>
                        <p className="text-slate-400">Utiliser le copier-coller</p>
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* TAB 2: COPY-PASTE TEXT */}
              {activeTab === "paste" && (
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Collez vos lignes de texte ou tableaux bruts
                    </label>
                    <textarea
                      rows={8}
                      placeholder="Exemple :&#10;Yassine EL MANSOURI - Masculin - Né le 12/04/2018. Parent : Kamil El Mansouri (Tél : 0661123456) - Niveau Primaire - Classe : CP - Cactus&#10;Amina Bennani - F - Parent Siham - Tél 0662-349081 - Maarif Casablanca - CM2"
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      className="w-full p-4 text-xs font-mono border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-1 focus:ring-teal-500 focus:outline-none dark:bg-slate-950 dark:text-white bg-slate-50"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handlePasteSubmit}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 cursor-pointer shadow-md shadow-teal-500/15"
                    >
                      <CheckCircle2 size={14} />
                      Analyser le texte
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* STEP 2: PARSING LOADER */}
          {step === "parsing" && (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-4 border-slate-100 dark:border-slate-900 border-t-teal-600 animate-spin flex items-center justify-center">
                </div>
                <div className="absolute inset-0 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              </div>
              <div className="text-center space-y-2 max-w-sm">
                <h4 className="text-xs font-bold text-slate-800 dark:text-white">Traitement automatique en cours</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 h-10 transition-all font-medium leading-relaxed">
                  {loadingMessage}
                </p>
                <div className="w-48 h-1.5 bg-slate-100 dark:bg-slate-900 rounded-full mx-auto overflow-hidden">
                  <div className="h-full bg-teal-600 rounded-full animate-progress" style={{ width: '40%' }}></div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW EDITS */}
          {step === "review" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold flex items-center gap-2">
                  <FileSpreadsheet size={14} className="text-teal-600" />
                  Le système a extrait {parsedStudents.length} élèves. Veuillez vérifier et associer les classes définitives :
                </span>
                <button
                  onClick={addRow}
                  className="px-3 py-1 bg-white hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={12} />
                  Ajouter une ligne
                </button>
              </div>

              {parsedStudents.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <AlertTriangle className="mx-auto text-amber-500" size={24} />
                  <p className="text-xs text-slate-500">Aucun élève n'a pu être extrait du document. Veuillez recharger un autre document ou saisir du texte plus clair.</p>
                  <button onClick={() => setStep("setup")} className="text-xs text-teal-600 font-bold hover:underline">Retour à l'accueil</button>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-850 rounded-xl overflow-hidden shadow-xs">
                  <table className="w-full text-[11px] border-collapse text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                      <tr>
                        <th className="py-2.5 px-3">Prénom *</th>
                        <th className="py-2.5 px-3">Nom *</th>
                        <th className="py-2.5 px-3">Genre</th>
                        <th className="py-2.5 px-3">Né le</th>
                        <th className="py-2.5 px-3">Tuteur principal *</th>
                        <th className="py-2.5 px-3">Téléphone tuteur</th>
                        <th className="py-2.5 px-3">Niveau</th>
                        <th className="py-2.5 px-3">Classe attribuée *</th>
                        <th className="py-2.5 px-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-850 dark:bg-slate-950">
                      {parsedStudents.map((st, index) => {
                        // Filter classes belonging to student's level
                        const availableClassesForLevel = classes.filter(c => c.schoolLevel === st.schoolLevel);

                        return (
                          <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                            {/* FirstName */}
                            <td className="py-2 px-2.5">
                              <input
                                type="text"
                                required
                                value={st.firstName || ""}
                                onChange={(e) => updateStudentField(index, "firstName", e.target.value)}
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                              />
                            </td>
                            {/* LastName */}
                            <td className="py-2 px-2.5">
                              <input
                                type="text"
                                required
                                value={st.lastName || ""}
                                onChange={(e) => updateStudentField(index, "lastName", e.target.value)}
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 uppercase dark:text-white"
                              />
                            </td>
                            {/* Gender */}
                            <td className="py-2 px-2.5">
                              <select
                                value={st.gender || "M"}
                                onChange={(e) => updateStudentField(index, "gender", e.target.value)}
                                className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-gray-300"
                              >
                                <option value="M">M</option>
                                <option value="F">F</option>
                              </select>
                            </td>
                            {/* BirthDate */}
                            <td className="py-2 px-2.5">
                              <input
                                type="date"
                                value={st.birthDate || ""}
                                onChange={(e) => updateStudentField(index, "birthDate", e.target.value)}
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white text-[10px]"
                              />
                            </td>
                            {/* Parent Name */}
                            <td className="py-2 px-2.5">
                              <input
                                type="text"
                                required
                                value={st.parentName || ""}
                                onChange={(e) => updateStudentField(index, "parentName", e.target.value)}
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                              />
                            </td>
                            {/* Parent Phone */}
                            <td className="py-2 px-2.5">
                              <input
                                type="text"
                                value={st.parentPhone || ""}
                                onChange={(e) => updateStudentField(index, "parentPhone", e.target.value)}
                                className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                              />
                            </td>
                            {/* Level */}
                            <td className="py-2 px-2.5">
                              <select
                                value={st.schoolLevel || SchoolLevel.PRIMAIRE}
                                onChange={(e) => updateStudentField(index, "schoolLevel", e.target.value)}
                                className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-gray-300"
                              >
                                <option value={SchoolLevel.PRESCOLAIRE}>Préscolaire</option>
                                <option value={SchoolLevel.PRIMAIRE}>Primaire</option>
                                <option value={SchoolLevel.COLLEGE}>Collège</option>
                                <option value={SchoolLevel.LYCEE}>Lycée</option>
                              </select>
                            </td>
                            {/* Class Attribute */}
                            <td className="py-2 px-2.5">
                              <select
                                value={st.className || ""}
                                onChange={(e) => updateStudentField(index, "className", e.target.value)}
                                className="w-full px-1.5 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-gray-300 font-semibold"
                              >
                                <option value="">Choisir la classe...</option>
                                {availableClassesForLevel.map(c => (
                                  <option key={c.classId} value={c.className}>
                                    {c.className}
                                  </option>
                                ))}
                              </select>
                            </td>
                            {/* Row Delete Action */}
                            <td className="py-2 px-2.5 text-center">
                              <button
                                onClick={() => removeRow(index)}
                                className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors"
                                title="Supprimer de la liste"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: SUCCESS SUMMARY */}
          {step === "success" && (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center shadow-md shadow-green-500/5">
                <CheckCircle2 size={36} className="animate-bounce" />
              </div>
              <div className="text-center space-y-2 max-w-sm">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">Importation Terminée avec Succès !</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Tous les profils ont été inscrits dans l'application. Les listes d'assiduité, les effectifs des classes de scolarité ainsi que les journaux de bord ont été mis à jour automatiquement.
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-100 dark:border-slate-850 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/50">
          <div>
            {step === "review" && (
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold block text-center sm:text-left">
                * Champs requis pour persister l'élève
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2 justify-end">
            {step === "review" && (
              <>
                <button
                  type="button"
                  onClick={() => setStep("setup")}
                  className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer flex items-center justify-center"
                >
                  Retour
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  disabled={parsedStudents.length === 0}
                  className="flex-1 sm:flex-initial min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl cursor-pointer shadow-md shadow-teal-500/10 flex items-center justify-center"
                >
                  Confirmer ({parsedStudents.length} élèves)
                </button>
              </>
            )}

            {step === "setup" && (
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[42px] px-5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer flex items-center justify-center"
              >
                Fermer
              </button>
            )}

            {step === "success" && (
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl cursor-pointer flex items-center justify-center"
              >
                Terminer
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
