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
  onLogout: () => void;
  darkMode: boolean;
}

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  userRole, 
  userName, 
  userEmail,
  onLogout,
  darkMode
}: SidebarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navigationItems = [
    { id: "dashboard", label: "Tableau de Bord", icon: BarChart3, roles: ["Directeur", "Administrateur", "Enseignant", "Surveillant"] },
    { id: "directeur", label: "Section Directeur", icon: BarChart3, roles: ["Directeur", "Administrateur"] },
    { id: "appel", label: "Faire l'Appel", icon: CheckSquare, roles: ["Directeur", "Administrateur", "Enseignant", "Surveillant"] },
    { id: "students", label: "Gestion Élèves", icon: Users, roles: ["Directeur", "Administrateur"] },
    { id: "classes", label: "Gestion Classes", icon: BookOpen, roles: ["Directeur", "Administrateur"] },
    { id: "history", label: "Historique Absences", icon: History, roles: ["Directeur", "Administrateur", "Enseignant", "Surveillant"] },
    { id: "justifications", label: "Pièces Justificatives", icon: FileText, roles: ["Directeur", "Administrateur", "Surveillant"] },
    { id: "reports", label: "Rapports & Exports", icon: FileText, roles: ["Directeur"] },
    { id: "communication", label: "Communication Tuteurs", icon: Mail, roles: ["Directeur", "Administrateur", "Surveillant"] },
    { id: "calendar", label: "Calendrier Scolaire", icon: CalendarIcon, roles: ["Directeur", "Administrateur", "Surveillant"] },
    { id: "settings", label: "Configuration", icon: SettingsIcon, roles: ["Directeur", "Administrateur"] }
  ];

  const filteredNavItems = navigationItems.filter(item => item.roles.includes(userRole));

  const roleStyles: { [key: string]: string } = {
    "Directeur": "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50",
    "Administrateur": "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/50",
    "Enseignant": "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50",
    "Surveillant": "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50",
  };

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-slate-100 bg-white dark:bg-slate-900 dark:border-slate-800 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold text-sm">GF</div>
          <span className="font-bold text-slate-800 dark:text-white tracking-tight">GSGF Assiduité</span>
        </div>
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          id="btn-mobile-menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Backdrop for mobile */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Containers */}
      <aside className={`
        fixed inset-y-0 left-0 bg-slate-900 text-slate-300 w-64 transform ${mobileOpen ? "translate-x-0" : "-translate-x-full"} 
        transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:flex md:flex-col md:h-screen z-50
      `}>
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500 flex items-center justify-center text-slate-900 font-extrabold text-lg shadow-lg shadow-teal-500/20">
            GF
          </div>
          <div>
            <h1 className="font-extrabold text-white text-base tracking-tight leading-none">GS Générations</h1>
            <span className="text-[10px] text-teal-400 font-bold tracking-widest uppercase">Futures - Casablanca</span>
          </div>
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
              <div className="flex items-center gap-1 mt-0.5" style={{ minWidth: 0 }}>
                <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded-md border inline-flex items-center gap-0.5 ${roleStyles[userRole] || "bg-slate-800 text-slate-400 border-slate-700"}`}>
                  <ShieldCheck size={9} />
                  {userRole}
                </span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => {
              if (confirm("Voulez-vous fermer votre session d'assiduité du GSGF ?")) {
                onLogout();
              }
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
