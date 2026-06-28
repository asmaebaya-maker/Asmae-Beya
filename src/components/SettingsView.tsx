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
}

export default function SettingsView({ settings, onSaveSettings }: SettingsViewProps) {
  
  // Local Form state initialized from props
  const [schoolName, setSchoolName] = React.useState(settings.schoolName || "Groupe Scolaire Générations Futures (GSGF)");
  const [address, setAddress] = React.useState(settings.address || "Hay Riad, Rabat, Maroc");
  const [phone, setPhone] = React.useState(settings.phone || "+212 537 123 456");
  const [email, setEmail] = React.useState(settings.email || "contact@gsgenerationsfutures.ma");
  const [automaticAlerts, setAutomaticAlerts] = React.useState(settings.automaticAlerts ?? true);

  // Connection diagnostics states
  const [firebaseStatus, setFirebaseStatus] = React.useState<"conencting" | "offline_local" | "online">("online");
  const [syncCount, setSyncCount] = React.useState(18);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolName.trim()) {
      alert("Veuillez renseigner le nom de l'établissement.");
      return;
    }

    const updated: Setting = {
      ...settings,
      schoolName: schoolName.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      automaticAlerts
    };

    onSaveSettings(updated);
    alert("Paramètres de l'établissement sauvegardés avec succès !");
  };

  return (
    <div className="space-y-6">
      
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

            <div className="grid grid-cols-2 gap-3">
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

            <button
              type="submit"
              id="btn-save-settings-submit"
              className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/10 cursor-pointer"
            >
              <Save size={14} />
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
                  FIRESTORE LISTENERS : CONNECTÉ
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                La base de données synchronise automatiquement vos modifications hors ligne grâce au localStorage embarqué.
              </p>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-50 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Mode d'exécution Sécurité</span>
              <div className="flex items-center gap-1.5 text-emerald-600 font-bold">
                <ShieldCheck size={14} />
                <span>Réglementations d'accès actives</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Les politiques de sécurité Firestore régissent les accès (Enseignant principal restreint à sa classe vs Directeur universel).
              </p>
            </div>

            {/* Platform indicator credentials */}
            <div className="space-y-3 pt-4 border-t border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 p-3 rounded-lg border">
              <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <CloudLightning size={12} className="text-teal-600" />
                Dépôt de Déploiement Cloud
              </span>
              <div className="text-[10.5px] font-mono text-slate-400 space-y-1">
                <p>Status: Production-Ready</p>
                <p>Platform: Client / Host</p>
                <p>Version: GSGF v1.2.0-Prod</p>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
