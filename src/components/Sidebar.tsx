import React from "react";
import { 
  BarChart3, 
  Users, 
  BookOpen, 
  CheckSquare, 
  History, 
  FileText, 
  Mail, 
  Calendar as CalendarIcon, 
  Settings as SettingsIcon, 
  LogOut, 
  User as UserIcon,
  ShieldCheck,
  Menu,
  X
} from "lucide-react";
import { Role } from "../types";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole: string;
  userName: string;
  userEmail: string;
  schoolLevel?: string;
  userSubject?: string;
  onLogout: () => void;
  darkMode: boolean;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  userRole, 
  userName, 
  userEmail,
  schoolLevel,
  userSubject,
  onLogout,
  darkMode
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  // Normalize role and level
  const normRole = (userRole || "").toUpperCase();
  const isDirecteur = normRole === "DIRECTEUR" || userRole === "Directeur";
  const isResponsable = normRole === "RESPONSABLE";
  const isEnseignant = normRole === "ENSEIGNANT" || userRole === "Enseignant";
  const isSurveillant = normRole === "SURVEILLANT" || userRole === "Surveillant";

  const navigationItems = [
    { id: "dashboard", label: "Dashboard", icon: BarChart3, visible: true },
    { id: "directeur", label: "Section Directeur", icon: BarChart3, visible: isDirecteur },
    { id: "users", label: "Gestion des Utilisateurs", icon: Users, visible: isDirecteur },
    { id: "students", label: "Élèves", icon: Users, visible: isDirecteur || isResponsable },
    { id: "classes", label: "Classes & Niveaux", icon: BookOpen, visible: isDirecteur || isResponsable },
    { id: "appel", label: "Faire l'Appel", icon: CheckSquare, visible: isDirecteur || isResponsable || isEnseignant },
    { id: "history", label: "Absences & Présence", icon: History, visible: true },
    { id: "justifications", label: "Pièces Justificatives", icon: FileText, visible: isDirecteur || isResponsable || isSurveillant },
    { id: "reports", label: "Rapports & Statistiques", icon: FileText, visible: isDirecteur || isResponsable },
    { id: "communication", label: "Communication Tuteurs", icon: Mail, visible: isDirecteur || isResponsable || isSurveillant },
    { id: "calendar", label: "Calendrier Scolaire", icon: CalendarIcon, visible: !isEnseignant },
    { id: "settings", label: "Paramètres", icon: SettingsIcon, visible: isDirecteur }
  ];

  const filteredNavItems = navigationItems.filter(item => item.visible);

  const roleStyles: { [key: string]: string } = {
    "DIRECTEUR": "bg-red-950/60 text-red-400 border-red-800/60",
    "Directeur": "bg-red-950/60 text-red-400 border-red-800/60",
    "RESPONSABLE": "bg-indigo-950/60 text-indigo-400 border-indigo-800/60",
    "Responsable": "bg-indigo-950/60 text-indigo-400 border-indigo-800/60",
    "ENSEIGNANT": "bg-emerald-950/60 text-emerald-400 border-emerald-800/60",
    "Enseignant": "bg-emerald-950/60 text-emerald-400 border-emerald-800/60",
    "SURVEILLANT": "bg-amber-950/60 text-amber-400 border-amber-800/60",
    "Surveillant": "bg-amber-950/60 text-amber-400 border-amber-800/60",
    "Administrateur": "bg-blue-950/60 text-blue-400 border-blue-800/60",
  };

  const formatLevelDisplay = (level?: string) => {
    if (!level || level.toUpperCase() === "ALL" || level.toUpperCase() === "TOUS") {
      return "Tous les établissements";
    }
    const up = level.toUpperCase();
    if (up === "MATERNELLE" || up === "PRESCOLAIRE" || up === "PRÉSCOLAIRE") return "Maternelle";
    if (up === "PRIMAIRE") return "Primaire";
    if (up === "COLLEGE" || up === "COLLÈGE") return "Collège";
    if (up === "LYCEE" || up === "LYCÉE") return "Lycée";
    return level;
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 pt-[max(0.75rem,env(safe-area-inset-top))] border-b border-slate-100 bg-white dark:bg-slate-900 dark:border-slate-800 sticky top-0 z-40 shadow-xs w-full shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img 
            src="/logo.jpg" 
            alt="Logo Gestion d'absence" 
            className="w-9 h-9 rounded-xl object-contain bg-white border border-slate-200 dark:border-slate-700 shadow-sm p-0.5 shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="min-w-0">
            <span className="font-extrabold text-slate-800 dark:text-white tracking-tight text-sm block truncate">Gestion d'absence</span>
            <span className="text-[10px] text-teal-600 dark:text-teal-400 font-bold tracking-wider uppercase block">GSGF • {userRole}</span>
          </div>
        </div>
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          id="btn-mobile-menu"
          aria-label="Menu principal"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Containers */}
      <aside className={`
        fixed inset-y-0 left-0 bg-slate-900 text-slate-300 w-72 max-w-[85vw] transform ${mobileOpen ? "translate-x-0" : "-translate-x-full"} 
        transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:flex md:flex-col md:h-screen z-50
        pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] shadow-2xl md:shadow-none
      `}>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/logo.jpg" 
              alt="Logo Gestion d'absence" 
              className="w-11 h-11 rounded-xl object-contain border border-slate-700 shadow-lg shadow-teal-500/5 bg-white p-1 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="font-extrabold text-white text-base tracking-tight leading-none">Gestion d'absence</h1>
              <span className="text-[10px] text-teal-400 font-bold tracking-widest uppercase">GSGF Assiduité</span>
            </div>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-1">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                id={`nav-${item.id}`}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150
                  ${isActive 
                    ? "bg-teal-600/10 text-teal-400 border-l-4 border-teal-500 font-semibold pl-3" 
                    : "hover:bg-slate-800 hover:text-white"
                  }
                `}
              >
                <Icon size={18} className={isActive ? "text-teal-400" : "text-slate-400"} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* User profile card footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
              <UserIcon size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate leading-tight">{userName || "Utilisateur GSGF"}</p>
              <div className="flex flex-wrap items-center gap-1 mt-1" style={{ minWidth: 0 }}>
                <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded border inline-flex items-center gap-0.5 ${roleStyles[userRole] || "bg-slate-800 text-slate-400 border-slate-700"}`}>
                  <ShieldCheck size={9} />
                  {userRole}
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-semibold rounded bg-slate-800 text-teal-400 border border-slate-700 truncate max-w-[110px]">
                  {formatLevelDisplay(schoolLevel)}
                </span>
                {userSubject && (
                  <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 truncate max-w-[120px]" title={`Matière : ${userSubject}`}>
                    {userSubject}
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <button
            onClick={() => {
              onLogout();
            }}
            id="btn-logout"
            className="w-full flex items-center justify-center gap-2 py-2 px-3 hover:text-red-400 text-slate-400 hover:bg-red-500/10 text-xs font-semibold rounded-lg border border-transparent hover:border-red-500/25 transition-all"
          >
            <LogOut size={14} />
            Se Déconnecter
          </button>
        </div>
      </aside>
    </>
  );
}
