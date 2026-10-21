import React from "react";
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  ArrowRight,
  Info,
  GraduationCap
} from "lucide-react";
import { Role } from "../types";
import { setAuthToken } from "../dbStore";

interface LoginViewProps {
  onLoginSuccess: (email: string, name: string, role: Role, schoolLevel?: string, token?: string, subject?: string, assignedClasses?: string[]) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  // Inputs
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [showForgotModal, setShowForgotModal] = React.useState(false);
  const [forgotEmail, setForgotEmail] = React.useState("");

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg("Veuillez saisir votre email professionnel et votre mot de passe.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Always generic error as requested: "Email ou mot de passe incorrect."
        setErrorMsg(data.error || "Email ou mot de passe incorrect.");
        setLoading(false);
        return;
      }

      if (data.token && data.user) {
        setAuthToken(data.token);
        localStorage.setItem("gsgf_user_data", JSON.stringify(data.user));
        localStorage.setItem("gsgf_current_user_email", data.user.email);
        localStorage.setItem("gsgf_current_user_name", data.user.fullName || data.user.name);
        localStorage.setItem("gsgf_current_user_role", data.user.role);
        localStorage.setItem("gsgf_current_user_level", data.user.schoolLevel || "ALL");
        if (data.user.subject) {
          localStorage.setItem("gsgf_current_user_subject", data.user.subject);
        } else {
          localStorage.removeItem("gsgf_current_user_subject");
        }
        if (data.user.assignedClasses && Array.isArray(data.user.assignedClasses)) {
          localStorage.setItem("gsgf_current_user_classes", JSON.stringify(data.user.assignedClasses));
        } else {
          localStorage.removeItem("gsgf_current_user_classes");
        }

        onLoginSuccess(
          data.user.email,
          data.user.fullName || data.user.name,
          data.user.role as Role,
          data.user.schoolLevel,
          data.token,
          data.user.subject,
          data.user.assignedClasses
        );
      } else {
        setErrorMsg("Email ou mot de passe incorrect.");
      }
    } catch (err: any) {
      console.error("Erreur de connexion:", err);
      setErrorMsg("Email ou mot de passe incorrect.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      return;
    }
    alert(`Pour des raisons de sécurité, veuillez vous rapprocher de la Direction Générale du GSGF pour réinitialiser vos accès.`);
    setShowForgotModal(false);
    setForgotEmail("");
  };

  return (
    <div className="min-h-screen min-h-[100dvh] w-full bg-slate-950 flex flex-col justify-between p-4 sm:p-6 relative overflow-y-auto overflow-x-hidden pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+2rem))] overscroll-y-contain" style={{ backgroundImage: "radial-gradient(ellipse at top right, rgba(13,148,136,0.08), transparent 50%), radial-gradient(ellipse at bottom left, rgba(79,70,229,0.05), transparent 50%)" }}>
      
      {/* Decorative vector grid shapes */}
      <div className="absolute top-0 left-0 w-full h-full opacity-[0.02] pointer-events-none bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />

      {/* Header identity */}
      <div className="flex justify-between items-center w-full max-w-7xl mx-auto shrink-0">
        <div className="flex items-center gap-2">
          <img 
            src="/logo.jpg" 
            alt="Logo Gestion d'absence" 
            className="w-10 h-10 rounded-xl object-contain shadow-lg border border-slate-800 bg-white p-0.5"
            referrerPolicy="no-referrer"
          />
          <div>
            <span className="font-extrabold text-sm block tracking-widest text-white">GSGF</span>
            <span className="text-[9px] text-teal-400 font-bold block uppercase tracking-wider">Gestion d'absence Pro</span>
          </div>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">PORTAIL SÉCURISÉ — MAROC</span>
      </div>

      {/* Main card box containment */}
      <div className="w-full max-w-md mx-auto my-4 sm:my-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-4 sm:p-8 space-y-4 sm:space-y-6 relative z-10 animate-in fade-in zoom-in-95 duration-300 shrink-0">
        
        {/* Title branding with school banner and logo */}
        <div className="relative rounded-t-xl overflow-hidden -mx-4 -mt-4 sm:-mx-8 sm:-mt-8 h-36 sm:h-40 bg-slate-950 mb-2 border-b border-slate-800">
          <img 
            src="/src/assets/images/gsgf_official_banner_1783369412150.jpg" 
            alt="Groupe Scolaire Générations Futures Banner" 
            className="w-full h-full object-cover opacity-70"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/50 to-transparent" />
          
          <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 right-3 sm:right-4 flex items-center gap-2.5 sm:gap-3">
            <img 
              src="/logo.jpg" 
              alt="Logo Gestion d'absence" 
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain border border-slate-700 shadow-md bg-white p-1 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="text-left min-w-0">
              <span className="text-[9px] bg-teal-500 text-slate-950 font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider inline-block">
                PORTAIL ASSIDUITÉ
              </span>
              <h1 className="text-xs sm:text-sm font-black text-white tracking-tight mt-0.5 truncate">Connexion Institutionnelle</h1>
              <p className="text-[9px] text-slate-300 truncate">Groupe Scolaire Génération Future</p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div id="login-error-message" className="bg-rose-950/40 border border-rose-800/40 text-rose-300 p-3 rounded-lg text-xs font-semibold text-center leading-tight animate-in fade-in">
            {errorMsg}
          </div>
        )}

        {/* Real Email & Password Form */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Email professionnel
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
              <input
                type="email"
                required
                id="input-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prenom.nom@gsgf.ma"
                className="w-full bg-slate-950 text-white text-xs pl-9 pr-4 py-2.5 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 font-medium"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Mot de passe
              </label>
              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                className="text-[10px] text-teal-400 hover:text-teal-300 font-bold hover:underline cursor-pointer"
              >
                Mot de passe oublié ?
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
              <input
                type={showPassword ? "text" : "password"}
                required
                id="input-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 text-white text-xs pl-9 pr-10 py-2.5 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            id="btn-login-submit"
            disabled={loading}
            className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/10 cursor-pointer transition-all active:scale-[0.99]"
          >
            {loading ? "Vérification..." : "Se connecter"}
            <ArrowRight size={14} />
          </button>

          {/* Comptes de test pour tests & synchronisation multi-appareils */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold uppercase tracking-wider text-slate-400">
                Comptes de test (1 clic)
              </span>
              <span className="text-teal-400 font-mono text-[9px] bg-teal-950/60 border border-teal-800/40 px-1.5 py-0.5 rounded">
                Sync PC ↔ Téléphone
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("asmae.baya@gmail.com");
                  setPassword("Gsgf2026!");
                  setErrorMsg("");
                }}
                className="p-2.5 rounded-xl bg-slate-950/80 border border-teal-500/30 hover:border-teal-400 hover:bg-slate-800/60 text-left transition-all cursor-pointer group active:scale-[0.98]"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-teal-300">
                  <ShieldCheck size={13} className="text-teal-400 shrink-0" />
                  <span>Directeur</span>
                </div>
                <div className="text-[10px] text-slate-300 font-mono truncate mt-0.5">asmae.baya@gmail.com</div>
                <div className="text-[9px] text-slate-400 mt-0.5 flex items-center justify-between">
                  <span>Accès Global (Tous niveaux)</span>
                  <span className="text-teal-400/80 font-mono">Gsgf2026!</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail("asmae@gsgf.ma");
                  setPassword("Gsgf2026!");
                  setErrorMsg("");
                }}
                className="p-2.5 rounded-xl bg-slate-950/80 border border-indigo-500/30 hover:border-indigo-400 hover:bg-slate-800/60 text-left transition-all cursor-pointer group active:scale-[0.98]"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-300">
                  <GraduationCap size={13} className="text-indigo-400 shrink-0" />
                  <span>Enseignant</span>
                </div>
                <div className="text-[10px] text-slate-300 font-mono truncate mt-0.5">asmae@gsgf.ma</div>
                <div className="text-[9px] text-slate-400 mt-0.5 flex items-center justify-between">
                  <span>Primaire (CP, CM2)</span>
                  <span className="text-indigo-400/80 font-mono">Gsgf2026!</span>
                </div>
              </button>
            </div>
          </div>
        </form>

        {/* Inscription Notice (Requirement 14) */}
        <div className="p-3.5 bg-slate-950/60 border border-slate-850 rounded-xl space-y-1 text-slate-400">
          <div className="flex items-center gap-1.5 text-slate-300 font-bold text-[10px] uppercase tracking-wider">
            <Info size={12} className="text-teal-400 shrink-0" />
            <span>Création de compte & Inscription</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400">
            Votre compte doit être créé par l'administration de Groupe Scolaire Génération Future. Contactez la Direction pour obtenir vos accès.
          </p>
        </div>

      </div>

      {/* Footer credits */}
      <div className="w-full text-center max-w-md mx-auto pt-4 pb-8 sm:pb-4 relative z-10 shrink-0">
        <p className="text-[10px] text-slate-500">© 2026 Groupe Scolaire Génération Future (GSGF) — Rabat, Maroc.</p>
        <p className="text-[9px] text-slate-600 mt-0.5">Authentification sécurisée avec contrôle d'accès RBAC et restrictions par niveau.</p>
      </div>

      {/* Recover Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            
            <div className="flex justify-between items-start">
              <h3 className="font-bold text-white text-sm">Assistance Identifiants</h3>
              <button 
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Pour des raisons de confidentialité et de conformité académique, la réinitialisation de mot de passe est gérée exclusivement par le Directeur de l'établissement.
            </p>

            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <input
                type="email"
                required
                placeholder="prenom.nom@gsgf.ma"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs px-3 py-2 rounded-lg focus:outline-none"
              />
              
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="flex-1 min-h-[42px] flex items-center justify-center py-2 px-3 text-xs font-semibold text-slate-400 bg-slate-800 hover:bg-slate-700 rounded-xl cursor-pointer transition-colors"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] flex items-center justify-center py-2 px-3 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl cursor-pointer transition-colors shadow-md shadow-teal-500/10"
                >
                  Demander réinitialisation
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

function X({ size }: { size: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
  );
}
