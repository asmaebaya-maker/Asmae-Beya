import React from "react";
import { 
  Upload, 
  FileCheck, 
  Image, 
  BadgeHelp,
  CornerDownRight,
  ArrowRight,
  Trash,
  CheckCircle,
  Clock,
  UserCheck
} from "lucide-react";
import { Student, Justification } from "../types";

interface JustificationsViewProps {
  justifications: Justification[];
  students: Student[];
  onUploadJustification: (just: Justification) => void;
  userRole?: string;
}

export default function JustificationsView({ 
  justifications, 
  students, 
  onUploadJustification,
  userRole
}: JustificationsViewProps) {
  
  // States
  const [selectedStudentId, setSelectedStudentId] = React.useState("");
  const [dragActive, setDragActive] = React.useState(false);
  const [fileName, setFileName] = React.useState("");
  const [fileBase64, setFileBase64] = React.useState("");

  React.useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].studentId);
    }
  }, [students, selectedStudentId]);

  // Drag handers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Process files
  const processFile = (file: File) => {
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onloadend = () => {
      setFileBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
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
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Submit
  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      alert("Veuillez sélectionner un élève.");
      return;
    }
    if (!fileBase64) {
      alert("Veuillez charger un fichier justificatif.");
      return;
    }

    const matchedStudent = students.find(s => s.studentId === selectedStudentId);

    const newJustification: Justification = {
      justificationId: `just_${Date.now()}`,
      studentId: selectedStudentId,
      fileUrl: fileBase64,
      fileName: fileName || "Certificat_Medical.pdf",
      uploadDate: new Date().toISOString()
    };

    onUploadJustification(newJustification);
    
    // Reset state
    setFileName("");
    setFileBase64("");
    alert(`Le certificat médical de ${matchedStudent?.firstName} ${matchedStudent?.lastName} a bien été téléversé ! Son absence correspondante a été requalifiée en "Absence justifiée".`);
  };

  // Download receipt / attachment helper
  const handleDownloadFile = (just: Justification) => {
    const link = document.createElement("a");
    link.href = just.fileUrl;
    link.download = just.fileName || "Justificatif_Scolaire.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Pièces Justificatives d'Absence</h2>
        <p className="text-sm text-slate-500 mt-1">Numérisation et téléversement des certificats médicaux ou lettres parentales avec impact immédiat sur le registre d'absence.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: upload form widget */}
        {userRole !== "Directeur" && (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
            
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Enregistrer un Justificatif</h3>
              <p className="text-[11px] text-slate-400">Lie un document numérique à la fiche assiduité de l'élève.</p>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              
              {/* Student pick */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Élève concerné *</label>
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

              {/* Drag drop zone */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Uploader le justificatif *</label>
                
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`
                    border-2 border-dashed rounded-xl p-6 text-center transition-all flex flex-col items-center justify-center gap-2 cursor-pointer
                    ${dragActive 
                      ? "border-teal-500 bg-teal-500/5" 
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/50 dark:bg-slate-950/20"
                    }
                  `}
                  onClick={() => document.getElementById("file-upload-input")?.click()}
                >
                  <div className="w-10 h-10 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                    <Upload size={18} />
                  </div>
                  
                  {fileName ? (
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-white max-w-[200px] truncate mx-auto">{fileName}</p>
                      <p className="text-[10px] text-emerald-600 mt-0.5">Fichier chargé au format Base64</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Glissez-déposez le document ici</p>
                      <p className="text-[10px] text-slate-400 mt-1"> PDF, PNG ou JPG (Max 5Mo)</p>
                    </div>
                  )}

                  <input
                    id="file-upload-input"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg text/plain"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>

              </div>

              <button
                type="submit"
                id="btn-upload-justification-submit"
                className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-teal-500/10 cursor-pointer"
              >
                Associer et Requalifier l'Absence
              </button>

            </form>

          </div>
        )}

        {/* Right column: listing history */}
        <div className={`${userRole === "Directeur" ? "lg:col-span-3" : "lg:col-span-2"} bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between`}>
          <div className="border-b border-slate-50 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm">Registre des Pièces Téléversées</h3>
            <p className="text-[11px] text-slate-400">Certificats médicaux archivés et consultables.</p>
          </div>

          <div className="overflow-y-auto max-h-[360px] divide-y divide-slate-100 dark:divide-slate-800 mt-4 pr-1">
            {justifications.map((just) => {
              const student = students.find(s => s.studentId === just.studentId);
              
              return (
                <div key={just.justificationId} className="py-3 flex items-center justify-between text-xs gap-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center shrink-0">
                      <FileCheck size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-white leading-tight">
                        {student ? `${student.firstName} ${student.lastName}` : "Élève Inconnu"}
                      </p>
                      <span className="text-[10px] text-slate-400 block truncate max-w-[250px]">
                        Pièce jointe: {just.fileName}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(just.uploadDate).toLocaleDateString("fr-FR")}
                    </span>
                    <button
                      onClick={() => handleDownloadFile(just)}
                      className="px-2.5 py-1 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white text-slate-600 rounded-lg shrink-0 cursor-pointer"
                    >
                      Consulter
                    </button>
                  </div>
                </div>
              );
            })}
            {justifications.length === 0 && (
              <div className="text-center py-20 text-slate-400">
                Aucun justificatif dématérialisé pour le moment.
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
