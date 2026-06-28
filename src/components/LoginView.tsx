import React from "react";
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  HelpCircle, 
  ShieldCheck, 
  Sparkles,
  ArrowRight
} from "lucide-react";
import { Role } from "../types";

interface LoginViewProps {
  onLoginSuccess: (email: string, name: string, role: Role) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  
  // Inputs
  const [email, setEmail] = React.useState("asmae.baya@gmail.com");
  const [password, setPassword] = React.useState("Gsgf2026!");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [showForgotModal, setShowForgotModal] = React.useState(false);
  const [forgotEmail, setForgotEmail] = React.useState("");

  // Pre-configured Simulator Profiles Click
  const simulatorProfiles = [
    {
      role: Role.DIRECTEUR,
      name: "Asmae BAYA",
      email: "asmae.baya@gmail.com",
      badge: "Directeur"
    },
    {
      role: Role.ADMINISTRATEUR,
      name: "Sami BENNIS",
      email: "sami.bennis@gmail.com",
      badge: "Admin"
    },
    {
      role: Role.ENSEIGNANT,
      name: "Prof. Youssef ALAOUI",
      email: "youssef.alaoui@gmail.com",
      badge: "Prof CM2"
    },
    {
      role: Role.SURVEILLANT,
      name: "Amina NACIRI",
      email: "amina.naciri@gmail.com",
      badge: "Vie Scolaire"
    }
  ];

  const handleProfileSimulatorClick = (prof: typeof simulatorProfiles[0]) => {
    setEmail(prof.email);
    setPassword("Gsgf2026!");
    onLoginSuccess(prof.email, prof.name, prof.role);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Veuillez remplir tous les champs.");
      return;
    }

    // Match simulated profiles dynamically
    const matchedSim = simulatorProfiles.find(s => s.email.toLowerCase() === email.trim().toLowerCase());
    if (matchedSim) {
      onLoginSuccess(matchedSim.email, matchedSim.name, matchedSim.role);
    } else {
      // General fallbacks if they input custom details
      onLoginSuccess(email, "Utilisateur Invité", Role.ENSEIGNANT);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      alert("Veuillez saisir votre adresse email.");
      return;
    }
    alert(`Un lien de réinitialisation sécurisé de mot de passe a été envoyé à ${forgotEmail}. Veuillez vérifier votre boîte de réception.`);
    setShowForgotModal(false);
    setForgotEmail("");
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between p-6 relative overflow-hidden" style={{ backgroundImage: "radial-gradient(ellipse at top right, rgba(13,148,136,0.08), transparent 50%), radial-gradient(ellipse at bottom left, rgba(79,70,229,0.05), transparent 50%)" }}>
      
      {/* Decorative vector grid shapes */}
      <div className="absolute top-0 left-0 w-full h-full opacity-[0.02] pointer-events-none bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]" />

      {/* Header identity */}
      <div className="flex justify-between items-center w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-teal-600 flex items-center justify-center font-black text-white text-base shadow-lg shadow-teal-500/20">
            GS
          </div>
          <div>
            <span className="font-extrabold text-sm block tracking-widest text-white">GSGF</span>
            <span className="text-[9px] text-teal-400 font-bold block uppercase tracking-wider">Générations Futures</span>
          </div>
        </div>
        <span className="text-[10px] text-slate-500 font-mono">FRANÇAIS — MAROC</span>
      </div>

      {/* Main card box containment */}
      <div className="w-full max-w-md mx-auto my-auto bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-8 space-y-6 relative z-10 animate-in fade-in zoom-in-95 duration-300">
        
        {/* Title branding */}
        <div className="text-center space-y-1.5">
          <span className="text-[10px] bg-teal-900/40 text-teal-400 font-bold px-3 py-1 rounded-full uppercase tracking-widest inline-block border border-teal-800/30">
            Portail d'Assiduité Scolaire
          </span>
          <h2 className="text-xl font-black text-white tracking-tight pt-2">Espace de Connexion Sécurisé</h2>
          <p className="text-xs text-slate-400">Authentification Groupe Scolaire Générations Futures</p>
        </div>

        {errorMsg && (
          <div className="bg-rose-950/40 border border-rose-800/40 text-rose-350 p-3 rounded-lg text-xs font-semibold text-center leading-tight">
            {errorMsg}
          </div>
        )}

        {/* Traditional Form */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Adresse de Courriel (Email)</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@example.com"
                className="w-full bg-slate-950 text-white text-xs pl-9 pr-4 py-2 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Mot de passe</label>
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 text-white text-xs pl-9 pr-10 py-2 border border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-350 cursor-pointer"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            id="btn-login-submit"
            className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/10 cursor-pointer"
          >
            Se Connecter à la Plateforme
            <ArrowRight size={14} />
          </button>

        </form>

        {/* Simulated Profiles Shortcut choice triggers */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 text-center flex items-center justify-center gap-1.5">
            <ShieldCheck size={12} className="text-teal-500" />
            Simulateur - Connexion Rapide (Profils Types)
          </p>

          <div className="grid grid-cols-2 gap-2">
            {simulatorProfiles.map((prof) => (
              <button
                key={prof.email}
                type="button"
                onClick={() => handleProfileSimulatorClick(prof)}
                id={`btn-login-sim-${prof.role}`}
                className="p-2.5 bg-slate-950/60 hover:bg-slate-800 border border-slate-850 hover:border-slate-700 rounded-xl text-left transition-all group flex flex-col justify-between min-h-[60px] cursor-pointer"
              >
                <div className="flex justify-between items-start w-full">
                  <span className="font-mono text-[9px] text-teal-400 font-bold tracking-wider">{prof.badge}</span>
                </div>
                <p className="text-xs font-bold text-white mt-1 group-hover:text-teal-300 leading-tight truncate w-full">{prof.name}</p>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Footer credits */}
      <div className="w-full text-center max-w-md mx-auto pt-4 relative z-10">
        <p className="text-[10px] text-slate-500">© 2026 Groupe Scolaire Générations Futures (GSGF) — Rabat, Maroc.</p>
        <p className="text-[9px] text-slate-600 mt-1">Plateforme conforme aux standards de l'Éducation Nationale.</p>
      </div>

      {/* Recover Password Modal mockup */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm overflow-hidden p-6 space-y-4">
            
            <div className="flex justify-between items-start">
              <h3 className="font-bold text-white text-sm">Mot de passe oublié ?</h3>
              <button 
                onClick={() => setShowForgotModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Saisissez l'adresse mail institutionnelle rattachée à votre profil scolaire. Nous vous transmettrons un lien de régénération récurrente.
            </p>

            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <input
                type="email"
                required
                placeholder="nom@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-white text-xs px-3 py-2 rounded-lg focus:outline-none"
              />
              
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="flex-1 py-1.5 text-xs font-semibold text-slate-450 bg-slate-800 hover:bg-slate-750 rounded-lg"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg"
                >
                  Envoyer
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

// Icon helper since lucide X was not imported
function X({ size }: { size: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
  );
}
