import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Lock, UserRound, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";
import { startLogin } from "@/const";
import BrandLogo from "@/components/BrandLogo";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem("threadsense-name")?.replace(/"/g, "") || "Aarav";
    } catch {
      return "Aarav";
    }
  });
  const [password, setPassword] = useState("••••••••");

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    try {
      localStorage.setItem("threadsense-name", JSON.stringify(name || "Aarav"));
    } catch {}
    toast.success(`Welcome back, ${name || "Aarav"}`);
    setLocation("/overview");
  }

  return (
    <div className="onboarding-page" style={{ justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
      <div className="onboarding-decoration onboarding-decoration--one" />
      <div className="onboarding-decoration onboarding-decoration--two" />
      
      <header className="onboarding-top" style={{ position: "absolute", top: 24, left: 32, right: 32 }}>
        <BrandLogo variant="full" size="md" />
      </header>

      <section className="onboarding-card" style={{ maxWidth: 440, width: "100%", padding: "40px 32px" }}>
        <div className="flex justify-center mb-6">
          <BrandLogo variant="full" size="lg" showTagline showSubtitle />
        </div>
        <div className="eyebrow" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Sparkles size={14} /> SIGN IN TO YOUR STYLE SYSTEM
        </div>
        
        <h1 style={{ fontSize: "2rem", marginBottom: 8 }}>
          Welcome back to<br />
          <em>ThreadSense AI.</em>
        </h1>

        <p className="lead" style={{ fontSize: "0.95rem", marginBottom: 28 }}>
          Sign in to access your digital wardrobe, 3D try-on studio, and saved favorites.
        </p>

        <form onSubmit={handleLogin} className="form-grid" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Name / First Name</span>
            <div style={{ position: "relative" }}>
              <input
                autoFocus
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter your name"
                style={{ width: "100%", paddingLeft: 38 }}
              />
              <UserRound size={16} style={{ position: "absolute", left: 12, top: 12, color: "var(--text-tertiary)" }} />
            </div>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Password</span>
            <div style={{ position: "relative" }}>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{ width: "100%", paddingLeft: 38 }}
              />
              <Lock size={16} style={{ position: "absolute", left: 12, top: 12, color: "var(--text-tertiary)" }} />
            </div>
          </label>

          <button
            type="submit"
            className="primary-button"
            style={{ width: "100%", justifyContent: "center", marginTop: 8, height: 44 }}
          >
            Sign In to Studio <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid rgba(255,255,255,0.08)", textAlign: "center" }}>
          <button
            type="button"
            className="secondary-button"
            style={{ width: "100%", justifyContent: "center", background: "rgba(255,255,255,0.05)" }}
            onClick={() => startLogin()}
          >
            Authenticate with Manus OAuth
          </button>
        </div>
      </section>
    </div>
  );
}
