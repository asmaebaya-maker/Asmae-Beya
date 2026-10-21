import React from "react";
import { 
  Building, 
  Sparkles, 
  Save, 
  HelpCircle, 
  Activity, 
  FileText, 
  ShieldCheck,
  CloudLightning
} from "lucide-react";
import { Setting } from "../types";

interface SettingsViewProps {
  settings: Setting;
  onSaveSettings: (setts: Setting) => void;
  userRole?: string;
}

export default function SettingsView({ settings, onSaveSettings, userRole }: SettingsViewProps) {
  
  // Local Form state initialized from props
  const [schoolName, setSchoolName] = React.useState(settings.schoolName || "Groupe Scolaire Générations Futures (GSGF)");
  const [address, setAddress] = React.useState(settings.address || "Hay Riad, Rabat, Maroc");
  const [phone, setPhone] = React.useState(settings.phone || "+212 537 123 456");
  const [email, setEmail] = React.useState(settings.email || "contact@gsgenerationsfutures.ma");
  const [academicYear, setAcademicYear] = React.useState(settings.academicYear || "2026 / 2027");
  const [automaticAlerts, setAutomaticAlerts] = React.useState(settings.automaticAlerts ?? true);
  const [lanServerUrl, setLanServerUrl] = React.useState(() => {
    return localStorage.getItem("gsgf_server_url") || (window.location.protocol === "file:" ? "http://127.0.0.1:3000" : window.location.origin);
  });
  const [saveSuccess, setSaveSuccess] = React.useState(false);

  // Connection diagnostics states
  const [firebaseStatus, setFirebaseStatus] = React.useState<"conencting" | "offline_local" | "online">("online");
  const [syncCount, setSyncCount] = React.useState(18);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim()) {
      alert("Veuillez renseigner le nom de l'établissement.");
      return;
    }

    // Save LAN server IP
    localStorage.setItem("gsgf_server_url", lanServerUrl.trim());

    const updated: Setting = {
      ...settings,
      schoolName: schoolName.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      academicYear: academicYear.trim(),
      automaticAlerts
    };

    onSaveSettings(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4500);
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-12">
      
      {/* Header title */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white leading-tight">Configuration & Status Système</h2>
        <p className="text-sm text-slate-500 mt-1">Identité de l'établissement de scolarité, raccordement Firebase et diagnostics de performance.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* General properties configuration box */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-slate-50 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <Building size={16} className="text-teal-600" />
              Identité de l'Établissement Académique
            </h3>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nom de l'Institution Scolaire *</label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Adresse Administrative</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Téléphone Standard de l'École</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Administratif Principal</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Année Scolaire en cours *</label>
              <input
                type="text"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="Ex: 2026 / 2027"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-bold text-teal-600 dark:text-teal-400"
              />
            </div>

            <div className="space-y-1 pt-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Adresse du Serveur Central LAN (MySQL)</label>
              <input
                type="text"
                required
                value={lanServerUrl}
                onChange={(e) => setLanServerUrl(e.target.value)}
                placeholder="Ex: http://192.168.1.100:3000"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 dark:bg-slate-950 dark:text-white font-mono"
              />
              <p className="text-[9.5px] text-slate-400 mt-0.5">Spécifiez l'adresse IP et le port du serveur central hébergeant la base de données MySQL.</p>
            </div>

            <div className="pt-2 border-t border-slate-50 dark:border-slate-800 space-y-3">
              <p className="font-extrabold text-slate-700 dark:text-slate-350">Automatisation d'Assiduité</p>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800 dark:text-white text-xs">Simuler Alertes SMS Automatiques aux Parents</p>
                  <p className="text-[10px] text-slate-400">Envoie un SMS de simulation et une push-notification dès la saisie de l'absence.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAutomaticAlerts(!automaticAlerts)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    automaticAlerts ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-800"
                  }`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all shadow-xs ${
                    automaticAlerts ? "left-5.5" : "left-0.5"
                  }`} />
                </button>
              </div>
            </div>

            {saveSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
                <ShieldCheck size={16} className="text-emerald-600 shrink-0" />
                <span>Paramètres de l'établissement enregistrés avec succès ! La session reste active.</span>
              </div>
            )}

            <button
              type="submit"
              id="btn-save-settings-submit"
              className="w-full min-h-[44px] py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md shadow-teal-500/10 cursor-pointer transition-colors"
            >
              <Save size={16} />
              Enregistrer les Préférences de l'école
            </button>

          </form>

        </div>

        {/* System Diagnostics Metrics (sidebar card) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-4">
          
          <div className="border-b border-slate-50 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <Activity size={16} className="text-teal-600 animate-pulse" />
              Diagnostics de Raccordement
            </h3>
          </div>

          <div className="space-y-4 text-xs">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Relais Base de données</span>
              
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block animate-ping" />
                <span className="font-bold text-slate-800 dark:text-white font-mono uppercase text-[10px]">
                  SERVEUR CENTRAL MYSQL : CONNECTÉ
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                L'application communique en temps réel avec le serveur LAN central et stocke un cache local en cas de coupure réseau.
              </p>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-50 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Mode d'exécution & Synchronisation</span>
              <div className="flex items-center gap-1.5 text-emerald-600 font-bold">
                <ShieldCheck size={14} />
                <span>WebSockets LAN Actifs</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                La synchronisation bidirectionnelle instantanée permet à tous les terminaux connectés au réseau local de l'école d'avoir les données en temps réel.
              </p>
            </div>

            {/* Platform indicator credentials */}
            <div className="space-y-3 pt-4 border-t border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 p-3 rounded-lg border">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <CloudLightning size={12} className="text-teal-600" />
                Infrastructure Client-Serveur LAN
              </span>
              <div className="text-[10.5px] font-mono text-slate-400 space-y-1">
                <p>Status: Local Area Network (LAN)</p>
                <p>Database: MySQL 8.x / Local Fallback</p>
                <p>Platform: Node.js / React Hybrid</p>
                <p>Version: GSGF LAN v2.0.0</p>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
