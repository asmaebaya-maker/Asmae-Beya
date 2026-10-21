import React from "react";
import { 
  UserCheck, 
  UserPlus, 
  UserX, 
  KeyRound, 
  Edit3, 
  Trash2, 
  Search, 
  Filter, 
  ShieldCheck, 
  Building, 
  Check, 
  X, 
  AlertTriangle,
  GraduationCap,
  BookOpen
} from "lucide-react";
import { User, Role, SchoolLevel, normalizeRole, normalizeLevel, formatLevelName, Class, TEACHER_SUBJECTS } from "../types";
import { dbFetchUsers, dbCreateUser, dbUpdateUser, dbDeleteUser, getLocalData } from "../dbStore";

interface UsersManagementViewProps {
  currentUserId?: string;
  onRefresh?: () => void;
  classes?: Class[];
}

const PRESET_SUBJECTS = [
  "Français",
  "Mathématiques",
  "Arabe",
  "Informatique",
  "Anglais",
  "Arts plastiques",
  "Coran (Quran)",
  "Théâtre",
  "Musique",
  "Physique-Chimie",
  "Autre"
];

export default function UsersManagementView({ currentUserId, onRefresh, classes: propClasses }: UsersManagementViewProps) {
  const [users, setUsers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [actionLoading, setActionLoading] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<string>("ALL");
  const [levelFilter, setLevelFilter] = React.useState<string>("ALL");
  const [statusMessage, setStatusMessage] = React.useState<{ text: string; type: "success" | "error" } | null>(null);

  // Available classes
  const classesList = React.useMemo(() => {
    if (propClasses && propClasses.length > 0) return propClasses;
    return getLocalData<Class[]>("gsgf_classes", []);
  }, [propClasses]);

  // Modals state
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<User | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = React.useState<User | null>(null);
  const [userToDelete, setUserToDelete] = React.useState<User | null>(null);

  // Add User Form State
  const [addNom, setAddNom] = React.useState("");
  const [addPrenom, setAddPrenom] = React.useState("");
  const [addEmail, setAddEmail] = React.useState("");
  const [addPassword, setAddPassword] = React.useState("");
  const [addRole, setAddRole] = React.useState<Role>(Role.ENSEIGNANT);
  const [addLevel, setAddLevel] = React.useState<string>("PRIMAIRE");
  const [addSubject, setAddSubject] = React.useState<string>("Français");
  const [addCustomSubject, setAddCustomSubject] = React.useState<string>("");
  const [addAssignedClasses, setAddAssignedClasses] = React.useState<string[]>([]);
  const [addStatus, setAddStatus] = React.useState<boolean>(true);

  // Edit User Form State
  const [editName, setEditName] = React.useState("");
  const [editRole, setEditRole] = React.useState<string>("");
  const [editLevel, setEditLevel] = React.useState<string>("");
  const [editSubject, setEditSubject] = React.useState<string>("Français");
  const [editCustomSubject, setEditCustomSubject] = React.useState<string>("");
  const [editAssignedClasses, setEditAssignedClasses] = React.useState<string[]>([]);
  const [editStatus, setEditStatus] = React.useState<boolean>(true);

  // Reset Password State
  const [newPassword, setNewPassword] = React.useState("");

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await dbFetchUsers();
      setUsers(data);
    } catch (err: any) {
      console.error("Erreur chargement utilisateurs:", err);
      setStatusMessage({ text: err.message || "Erreur de chargement des utilisateurs", type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Create User Handler
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addNom.trim() || !addPrenom.trim() || !addEmail.trim() || !addPassword) {
      setStatusMessage({ text: "Veuillez renseigner tous les champs obligatoires.", type: "error" });
      return;
    }

    const finalSubject = addRole === Role.ENSEIGNANT
      ? (addSubject === "Autre" ? addCustomSubject.trim() : addSubject)
      : "";

    if (addRole === Role.ENSEIGNANT && addSubject === "Autre" && !addCustomSubject.trim()) {
      setStatusMessage({ text: "Veuillez préciser la matière enseignée.", type: "error" });
      return;
    }

    setActionLoading(true);
    setStatusMessage(null);
    try {
      const fullName = `${addNom.trim()} ${addPrenom.trim()}`;
      await dbCreateUser({
        name: fullName,
        firstName: addPrenom.trim(),
        lastName: addNom.trim(),
        email: addEmail.trim(),
        password: addPassword,
        role: addRole,
        schoolLevel: addRole === Role.DIRECTEUR ? "ALL" : addLevel,
        subject: finalSubject,
        assignedClasses: addRole === Role.ENSEIGNANT ? addAssignedClasses : [],
        isActive: addStatus
      });

      setStatusMessage({ text: `Compte créé avec succès pour ${fullName}.`, type: "success" });
      setShowAddModal(false);
      // Reset form
      setAddNom("");
      setAddPrenom("");
      setAddEmail("");
      setAddPassword("");
      setAddRole(Role.ENSEIGNANT);
      setAddLevel("PRIMAIRE");
      setAddSubject("Français");
      setAddCustomSubject("");
      setAddAssignedClasses([]);
      setAddStatus(true);
      await loadUsers();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Échec de la création du compte.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Edit User Handler
  const handleOpenEdit = (u: User) => {
    setEditingUser(u);
    setEditName(u.fullName || u.name || "");
    setEditRole(normalizeRole(u.role));
    setEditLevel(normalizeLevel(u.schoolLevel));
    setEditStatus(u.isActive !== false);

    const existingSubj = u.subject || "";
    if (PRESET_SUBJECTS.includes(existingSubj)) {
      setEditSubject(existingSubj);
      setEditCustomSubject("");
    } else if (existingSubj) {
      setEditSubject("Autre");
      setEditCustomSubject(existingSubj);
    } else {
      setEditSubject(normalizeLevel(u.schoolLevel) === "COLLEGE" ? "Physique-Chimie" : "Français");
      setEditCustomSubject("");
    }

    setEditAssignedClasses(Array.isArray(u.assignedClasses) ? u.assignedClasses : []);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const finalSubject = editRole === "ENSEIGNANT"
      ? (editSubject === "Autre" ? editCustomSubject.trim() : editSubject)
      : "";

    if (editRole === "ENSEIGNANT" && editSubject === "Autre" && !editCustomSubject.trim()) {
      setStatusMessage({ text: "Veuillez préciser la matière enseignée.", type: "error" });
      return;
    }

    setActionLoading(true);
    setStatusMessage(null);
    try {
      await dbUpdateUser(editingUser.userId || (editingUser as any).id, {
        name: editName.trim(),
        fullName: editName.trim(),
        role: editRole,
        schoolLevel: editRole === "DIRECTEUR" ? "ALL" : editLevel,
        subject: finalSubject,
        assignedClasses: editRole === "ENSEIGNANT" ? editAssignedClasses : [],
        isActive: editStatus
      });

      setStatusMessage({ text: `Utilisateur mis à jour avec succès.`, type: "success" });
      setEditingUser(null);
      await loadUsers();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Échec de la mise à jour.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle Status Handler
  const handleToggleStatus = async (u: User) => {
    const isPrimaryDirector = u.email === "mohammed.elkhouaja@gmail.com" || u.userId === "user-dir";
    if (isPrimaryDirector && u.isActive) {
      setStatusMessage({ text: "Impossible de désactiver le Directeur principal.", type: "error" });
      return;
    }

    setActionLoading(true);
    setStatusMessage(null);
    try {
      const newStatus = !u.isActive;
      await dbUpdateUser(u.userId || (u as any).id, {
        isActive: newStatus
      });
      setStatusMessage({ 
        text: `Compte ${u.email} ${newStatus ? "réactivé" : "désactivé"} avec succès.`, 
        type: "success" 
      });
      await loadUsers();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Erreur de changement de statut.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Reset Password Handler
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordUser || !newPassword) return;

    setActionLoading(true);
    setStatusMessage(null);
    try {
      await dbUpdateUser(resetPasswordUser.userId || (resetPasswordUser as any).id, {
        password: newPassword
      });
      setStatusMessage({ text: `Mot de passe réinitialisé pour ${resetPasswordUser.email}.`, type: "success" });
      setResetPasswordUser(null);
      setNewPassword("");
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Erreur lors de la réinitialisation du mot de passe.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Delete User Handler: Open Confirmation Modal
  const handleDeleteUserClick = (u: User) => {
    const isPrimaryDirector = u.email === "mohammed.elkhouaja@gmail.com" || u.userId === "user-dir";
    if (isPrimaryDirector) {
      setStatusMessage({ text: "Le compte directeur principal ne peut pas être supprimé.", type: "error" });
      return;
    }
    setUserToDelete(u);
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;

    setActionLoading(true);
    setStatusMessage(null);
    try {
      await dbDeleteUser(userToDelete.userId || (userToDelete as any).id);
      setStatusMessage({ text: `Compte de ${userToDelete.fullName || userToDelete.name} supprimé avec succès.`, type: "success" });
      setUserToDelete(null);
      await loadUsers();
      if (onRefresh) onRefresh();
    } catch (err: any) {
      setStatusMessage({ text: err.message || "Échec de la suppression.", type: "error" });
    } finally {
      setActionLoading(false);
    }
  };

  // Classes available for current level in Add/Edit modals
  const availableAddClasses = React.useMemo(() => {
    return classesList.filter(c => normalizeLevel(c.schoolLevel) === normalizeLevel(addLevel));
  }, [classesList, addLevel]);

  const availableEditClasses = React.useMemo(() => {
    return classesList.filter(c => normalizeLevel(c.schoolLevel) === normalizeLevel(editLevel));
  }, [classesList, editLevel]);

  // Filter users
  const filteredUsers = React.useMemo(() => {
    return users.filter(u => {
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q || 
        (u.fullName || u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.subject || "").toLowerCase().includes(q) ||
        (u.assignedClasses || []).some(c => c.toLowerCase().includes(q));

      const normR = normalizeRole(u.role);
      const matchRole = roleFilter === "ALL" || normR === roleFilter;

      const normL = normalizeLevel(u.schoolLevel);
      const matchLevel = levelFilter === "ALL" || normL === levelFilter;

      return matchQuery && matchRole && matchLevel;
    });
  }, [users, searchQuery, roleFilter, levelFilter]);

  const getRoleBadge = (roleStr: string) => {
    const r = normalizeRole(roleStr);
    switch (r) {
      case "DIRECTEUR":
        return <span className="px-2.5 py-1 bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 rounded-full font-bold text-[10px] uppercase tracking-wider">Directeur</span>;
      case "RESPONSABLE":
        return <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-full font-bold text-[10px] uppercase tracking-wider">Responsable</span>;
      case "ENSEIGNANT":
        return <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-full font-bold text-[10px] uppercase tracking-wider">Enseignant</span>;
      case "SURVEILLANT":
        return <span className="px-2.5 py-1 bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 rounded-full font-bold text-[10px] uppercase tracking-wider">Surveillant</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 rounded-full font-bold text-[10px] uppercase tracking-wider">{roleStr}</span>;
    }
  };

  const getLevelBadge = (levelStr: string) => {
    const l = normalizeLevel(levelStr);
    switch (l) {
      case "MATERNELLE":
        return <span className="px-2.5 py-1 bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300 border border-pink-200 dark:border-pink-900/50 rounded-lg text-xs font-semibold">Maternelle</span>;
      case "PRIMAIRE":
        return <span className="px-2.5 py-1 bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300 border border-teal-200 dark:border-teal-900/50 rounded-lg text-xs font-semibold">Primaire</span>;
      case "COLLEGE":
        return <span className="px-2.5 py-1 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-900/50 rounded-lg text-xs font-semibold">Collège</span>;
      case "LYCEE":
        return <span className="px-2.5 py-1 bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-900/50 rounded-lg text-xs font-semibold">Lycée</span>;
      case "ALL":
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-semibold">Tous (Établissement)</span>;
      default:
        return <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs">{levelStr}</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={22} className="text-red-600" />
            <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Gestion des Utilisateurs & Droits RBAC</h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Création, modification des niveaux scolaires autorisés et contrôle des accès réservés à la Direction GSGF.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          id="btn-add-user"
          className="w-full sm:w-auto min-h-[40px] px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-red-500/10 cursor-pointer transition-colors shrink-0"
        >
          <UserPlus size={16} />
          + Ajouter un utilisateur
        </button>
      </div>

      {/* Status banner */}
      {statusMessage && (
        <div className={`p-4 rounded-xl border text-xs font-semibold flex items-center justify-between ${
          statusMessage.type === "success" 
            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800" 
            : "bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800"
        }`}>
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="p-1 hover:opacity-70">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par nom, email..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-slate-50/50 dark:bg-slate-950 dark:text-white focus:outline-none focus:ring-1 focus:ring-red-500"
          />
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="flex-1 md:flex-initial px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-white dark:bg-slate-950 dark:text-white font-medium focus:outline-none"
          >
            <option value="ALL">Tous les Rôles</option>
            <option value="DIRECTEUR">Directeur</option>
            <option value="RESPONSABLE">Responsable</option>
            <option value="ENSEIGNANT">Enseignant</option>
            <option value="SURVEILLANT">Surveillant</option>
          </select>

          {/* Level Filter */}
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="flex-1 md:flex-initial px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl text-xs bg-white dark:bg-slate-950 dark:text-white font-medium focus:outline-none"
          >
            <option value="ALL">Tous les Niveaux</option>
            <option value="MATERNELLE">Maternelle</option>
            <option value="PRIMAIRE">Primaire</option>
            <option value="COLLEGE">Collège</option>
            <option value="LYCEE">Lycée</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Mobile scroll hint */}
        <div className="md:hidden px-4 py-2 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-500 font-semibold flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <span>← Défiler horizontalement pour voir toutes les colonnes →</span>
          <span className="font-bold text-red-600 dark:text-red-400">{filteredUsers.length} utilisateurs</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="p-4">Utilisateur</th>
                <th className="p-4">Email Professionnel</th>
                <th className="p-4">Rôle</th>
                <th className="p-4">Niveau Autorisé</th>
                <th className="p-4">Statut</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-medium">
                    Chargement des utilisateurs...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-medium">
                    Aucun compte utilisateur trouvé.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isPrimaryDirector = u.email === "mohammed.elkhouaja@gmail.com" || u.userId === "user-dir";
                  return (
                    <tr key={u.userId || (u as any).id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-4 font-bold text-slate-800 dark:text-white">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold flex items-center justify-center text-xs">
                            {(u.fullName || u.name || "?").charAt(0).toUpperCase()}
                          </div>
                          <span>{u.fullName || u.name}</span>
                        </div>
                      </td>
                      <td className="p-4 font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                        {u.email}
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {getRoleBadge(u.role)}
                          {normalizeRole(u.role) === "ENSEIGNANT" && (
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                <BookOpen size={10} className="text-emerald-600 dark:text-emerald-400" />
                                {u.subject ? `Matière : ${u.subject}` : "Matière non assignée"}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1">
                          {getLevelBadge(u.schoolLevel)}
                          {normalizeRole(u.role) === "ENSEIGNANT" && u.assignedClasses && u.assignedClasses.length > 0 && (
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                              Classes: <span className="font-semibold text-slate-700 dark:text-slate-200">{u.assignedClasses.join(", ")}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Désactivé
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Modifier */}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            title="Modifier le compte"
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center p-2 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Edit3 size={16} />
                          </button>

                          {/* Reset Password */}
                          <button
                            onClick={() => {
                              setResetPasswordUser(u);
                              setNewPassword("");
                            }}
                            title="Réinitialiser le mot de passe"
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center p-2 text-slate-500 hover:text-amber-600 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
                          >
                            <KeyRound size={16} />
                          </button>

                          {/* Toggle Active */}
                          <button
                            onClick={() => handleToggleStatus(u)}
                            disabled={isPrimaryDirector}
                            title={u.isActive ? "Désactiver le compte" : "Réactiver le compte"}
                            className={`min-w-[36px] min-h-[36px] flex items-center justify-center p-2 rounded-xl transition-colors cursor-pointer ${
                              u.isActive
                                ? "text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                                : "text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                            } ${isPrimaryDirector ? "opacity-30 cursor-not-allowed" : ""}`}
                          >
                            {u.isActive ? <UserX size={16} /> : <UserCheck size={16} />}
                          </button>

                          {/* Delete User */}
                          <button
                            onClick={() => handleDeleteUserClick(u)}
                            disabled={isPrimaryDirector}
                            title="Supprimer définitivement"
                            className={`min-w-[36px] min-h-[36px] flex items-center justify-center p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer ${
                              isPrimaryDirector ? "opacity-30 cursor-not-allowed" : ""
                            }`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Ajouter un utilisateur */}
      {showAddModal && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[92vh] my-auto overflow-hidden">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 px-5 py-3.5 shrink-0 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <UserPlus size={18} className="text-red-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Ajouter un nouvel utilisateur</h3>
              </div>
              <button 
                type="button"
                onClick={() => setShowAddModal(false)} 
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="overflow-y-auto px-5 py-4 space-y-4 text-xs flex-1 overscroll-contain">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Nom *</label>
                    <input
                      type="text"
                      required
                      value={addNom}
                      onChange={(e) => setAddNom(e.target.value)}
                      placeholder="Baya"
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold"
                    />
                  </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Prénom *</label>
                  <input
                    type="text"
                    required
                    value={addPrenom}
                    onChange={(e) => setAddPrenom(e.target.value)}
                    placeholder="Asmae"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Email professionnel *</label>
                <input
                  type="email"
                  required
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="asmae@gsgf.ma"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Mot de passe temporaire *</label>
                <input
                  type="password"
                  required
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Rôle *</label>
                  <select
                    value={addRole}
                    onChange={(e) => {
                      const r = e.target.value as Role;
                      setAddRole(r);
                      if (r === Role.DIRECTEUR) {
                        setAddLevel("ALL");
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold"
                  >
                    <option value={Role.ENSEIGNANT}>Enseignant</option>
                    <option value={Role.RESPONSABLE}>Responsable</option>
                    <option value={Role.SURVEILLANT}>Surveillant</option>
                    <option value={Role.DIRECTEUR}>Directeur</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Niveau d'accès *</label>
                  <select
                    value={addLevel}
                    disabled={addRole === Role.DIRECTEUR}
                    onChange={(e) => setAddLevel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold disabled:opacity-50"
                  >
                    <option value="PRIMAIRE">Primaire</option>
                    <option value="COLLEGE">Collège</option>
                    <option value="LYCEE">Lycée</option>
                    <option value="MATERNELLE">Maternelle</option>
                    {addRole === Role.DIRECTEUR && <option value="ALL">Tous les établissements</option>}
                  </select>
                </div>
              </div>

              {/* Specific Teacher Configuration (Matière & Classes assignées) */}
              {addRole === Role.ENSEIGNANT && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block flex items-center gap-1.5">
                      <BookOpen size={12} className="text-red-600" />
                      Matière enseignée *
                    </label>
                    <select
                      value={addSubject}
                      onChange={(e) => setAddSubject(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-900 dark:text-white font-semibold"
                    >
                      <option value="Français">Français</option>
                      <option value="Mathématiques">Mathématiques (Math)</option>
                      <option value="Arabe">Arabe</option>
                      <option value="Informatique">Informatique</option>
                      <option value="Anglais">Anglais</option>
                      <option value="Arts plastiques">Arts plastiques</option>
                      <option value="Coran (Quran)">Coran (Quran)</option>
                      <option value="Théâtre">Théâtre</option>
                      <option value="Musique">Musique</option>
                      <option value="Physique-Chimie">Physique-Chimie {addLevel === "COLLEGE" ? "(Recommandé pour Collège)" : ""}</option>
                      <option value="Autre">Autre matière (écrire la matière...)</option>
                    </select>
                  </div>

                  {addSubject === "Autre" && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Préciser la matière enseignée *
                      </label>
                      <input
                        type="text"
                        required
                        value={addCustomSubject}
                        onChange={(e) => setAddCustomSubject(e.target.value)}
                        placeholder="ex: SVT, Philosophie, Histoire-Géo..."
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-900 dark:text-white font-semibold"
                      />
                    </div>
                  )}

                  {/* Class assignment for teacher */}
                  {availableAddClasses.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          Classes assignées ({addAssignedClasses.length} / {availableAddClasses.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            if (addAssignedClasses.length === availableAddClasses.length) {
                              setAddAssignedClasses([]);
                            } else {
                              setAddAssignedClasses(availableAddClasses.map(c => c.className));
                            }
                          }}
                          className="text-[10px] text-teal-600 dark:text-teal-400 font-bold hover:underline cursor-pointer"
                        >
                          {addAssignedClasses.length === availableAddClasses.length ? "Désélectionner tout" : "Toutes les classes"}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-tight">
                        L'enseignant aura accès uniquement à ces classes et leurs élèves.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-1">
                        {availableAddClasses.map(cl => {
                          const isChecked = addAssignedClasses.includes(cl.className);
                          return (
                            <label key={cl.classId} className={`flex items-center gap-2 p-1.5 rounded-lg text-xs cursor-pointer border transition-colors ${
                              isChecked
                                ? "bg-teal-50 dark:bg-teal-950/40 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 font-bold"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                            }`}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setAddAssignedClasses(prev => [...prev, cl.className]);
                                  } else {
                                    setAddAssignedClasses(prev => prev.filter(cn => cn !== cl.className));
                                  }
                                }}
                                className="rounded text-teal-600 focus:ring-teal-500"
                              />
                              <span className="truncate">{cl.className}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1 pt-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Statut du compte</label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAddStatus(!addStatus)}
                    className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                      addStatus ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                    }`}
                  >
                    {addStatus ? <Check size={14} /> : <X size={14} />}
                    {addStatus ? "Statut : Actif" : "Statut : Inactif"}
                  </button>
                </div>
              </div>

              </div>

              {/* Pied de page fixe / Toujours visible */}
              <div className="flex gap-2 p-4 px-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                >
                  Annuler / Fermer
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer disabled:opacity-50 transition-colors shadow-sm"
                >
                  {actionLoading ? "Création..." : "Créer le compte"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Modifier un utilisateur */}
      {editingUser && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingUser(null);
          }}
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[92vh] my-auto overflow-hidden">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 px-5 py-3.5 shrink-0 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <Edit3 size={18} className="text-red-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Modifier le profil utilisateur</h3>
              </div>
              <button 
                type="button"
                onClick={() => setEditingUser(null)} 
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="overflow-y-auto px-5 py-4 space-y-4 text-xs flex-1 overscroll-contain">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Nom complet *</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold"
                  />
                </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Email professionnel (fixe)</label>
                <input
                  type="email"
                  disabled
                  value={editingUser.email}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Rôle *</label>
                  <select
                    value={editRole}
                    disabled={editingUser.email === "mohammed.elkhouaja@gmail.com" || editingUser.userId === "user-dir"}
                    onChange={(e) => {
                      const r = e.target.value;
                      setEditRole(r);
                      if (r === "DIRECTEUR") setEditLevel("ALL");
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold disabled:opacity-50"
                  >
                    <option value="ENSEIGNANT">Enseignant</option>
                    <option value="RESPONSABLE">Responsable</option>
                    <option value="SURVEILLANT">Surveillant</option>
                    <option value="DIRECTEUR">Directeur</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Niveau d'accès *</label>
                  <select
                    value={editLevel}
                    disabled={editRole === "DIRECTEUR"}
                    onChange={(e) => setEditLevel(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-950 dark:text-white font-semibold disabled:opacity-50"
                  >
                    <option value="PRIMAIRE">Primaire</option>
                    <option value="COLLEGE">Collège</option>
                    <option value="LYCEE">Lycée</option>
                    <option value="MATERNELLE">Maternelle</option>
                    {editRole === "DIRECTEUR" && <option value="ALL">Tous les établissements</option>}
                  </select>
                </div>
              </div>

              {/* Specific Teacher Configuration in Edit Modal */}
              {editRole === "ENSEIGNANT" && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block flex items-center gap-1.5">
                      <BookOpen size={12} className="text-red-600" />
                      Matière enseignée *
                    </label>
                    <select
                      value={editSubject}
                      onChange={(e) => setEditSubject(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-900 dark:text-white font-semibold"
                    >
                      <option value="Français">Français</option>
                      <option value="Mathématiques">Mathématiques (Math)</option>
                      <option value="Arabe">Arabe</option>
                      <option value="Informatique">Informatique</option>
                      <option value="Anglais">Anglais</option>
                      <option value="Arts plastiques">Arts plastiques</option>
                      <option value="Coran (Quran)">Coran (Quran)</option>
                      <option value="Théâtre">Théâtre</option>
                      <option value="Musique">Musique</option>
                      <option value="Physique-Chimie">Physique-Chimie {editLevel === "COLLEGE" ? "(Recommandé pour Collège)" : ""}</option>
                      <option value="Autre">Autre matière (écrire la matière...)</option>
                    </select>
                  </div>

                  {editSubject === "Autre" && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Préciser la matière enseignée *
                      </label>
                      <input
                        type="text"
                        required
                        value={editCustomSubject}
                        onChange={(e) => setEditCustomSubject(e.target.value)}
                        placeholder="ex: SVT, Philosophie, Histoire-Géo..."
                        className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500 dark:bg-slate-900 dark:text-white font-semibold"
                      />
                    </div>
                  )}

                  {/* Class assignment for teacher */}
                  {availableEditClasses.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                          Classes assignées ({editAssignedClasses.length} / {availableEditClasses.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            if (editAssignedClasses.length === availableEditClasses.length) {
                              setEditAssignedClasses([]);
                            } else {
                              setEditAssignedClasses(availableEditClasses.map(c => c.className));
                            }
                          }}
                          className="text-[10px] text-teal-600 dark:text-teal-400 font-bold hover:underline cursor-pointer"
                        >
                          {editAssignedClasses.length === availableEditClasses.length ? "Désélectionner tout" : "Toutes les classes"}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-tight">
                        L'enseignant aura accès uniquement à ces classes et leurs élèves.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-1">
                        {availableEditClasses.map(cl => {
                          const isChecked = editAssignedClasses.includes(cl.className);
                          return (
                            <label key={cl.classId} className={`flex items-center gap-2 p-1.5 rounded-lg text-xs cursor-pointer border transition-colors ${
                              isChecked
                                ? "bg-teal-50 dark:bg-teal-950/40 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 font-bold"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                            }`}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEditAssignedClasses(prev => [...prev, cl.className]);
                                  } else {
                                    setEditAssignedClasses(prev => prev.filter(cn => cn !== cl.className));
                                  }
                                }}
                                className="rounded text-teal-600 focus:ring-teal-500"
                              />
                              <span className="truncate">{cl.className}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1 pt-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Statut d'activité</label>
                <button
                  type="button"
                  disabled={editingUser.email === "mohammed.elkhouaja@gmail.com" || editingUser.userId === "user-dir"}
                  onClick={() => setEditStatus(!editStatus)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                    editStatus ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                  }`}
                >
                  {editStatus ? <Check size={14} /> : <X size={14} />}
                  {editStatus ? "Compte Actif" : "Compte Désactivé"}
                </button>
              </div>

              </div>

              {/* Pied de page fixe / Toujours visible */}
              <div className="flex gap-2 p-4 px-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                >
                  Annuler / Fermer
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl cursor-pointer disabled:opacity-50 transition-colors shadow-sm"
                >
                  {actionLoading ? "Sauvegarde..." : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Réinitialiser le mot de passe */}
      {resetPasswordUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound size={18} className="text-amber-600" />
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Nouveau Mot de Passe</h3>
              </div>
              <button onClick={() => setResetPasswordUser(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Définir un nouveau mot de passe temporaire pour l'utilisateur <strong>{resetPasswordUser.email}</strong>.
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Nouveau Mot de Passe *</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-amber-500 dark:bg-slate-950 dark:text-white font-mono"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl cursor-pointer disabled:opacity-50 transition-colors shadow-sm"
                >
                  {actionLoading ? "Modification..." : "Valider"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirmation de Suppression d'utilisateur */}
      {userToDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 dark:text-white text-sm">Supprimer ce compte ?</h3>
                <p className="text-[11px] text-slate-400">Cette action est définitive et irréversible.</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-850 space-y-1 text-xs">
              <p className="font-bold text-slate-800 dark:text-white">{userToDelete.fullName || userToDelete.name}</p>
              <p className="font-mono text-slate-500 text-[11px]">{userToDelete.email}</p>
              <div className="flex items-center gap-2 pt-1">
                {getRoleBadge(userToDelete.role)}
                {getLevelBadge(userToDelete.schoolLevel)}
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Voulez-vous vraiment supprimer cet utilisateur du système d'assiduité GSGF ? Toutes ses autorisations seront révoquées immédiatement.
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                disabled={actionLoading}
                className="flex-1 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={actionLoading}
                className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer disabled:opacity-50 transition-colors shadow-sm"
              >
                {actionLoading ? "Suppression..." : "Confirmer la suppression"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
