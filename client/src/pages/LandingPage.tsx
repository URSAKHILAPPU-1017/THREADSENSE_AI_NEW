import { ArrowRight, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import BrandLogo from "@/components/BrandLogo";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="splash-screen">
      <div className="splash-ribbon splash-ribbon--one" />
      <div className="splash-ribbon splash-ribbon--two" />
      <div className="splash-content">
        <div className="splash-hello">
          hello<span>.</span>
        </div>
        <div className="splash-brand">
          <BrandLogo variant="full" size="hero" showTagline showSubtitle />
        </div>
        <div className="splash-footer" style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <span>PERSONAL STYLE INTELLIGENCE</span>
          <div style={{ display: "flex", gap: "12px" }}>
            <button
              type="button"
              className="secondary-button"
              style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)" }}
              onClick={() => setLocation("/login")}
            >
              Sign In
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={() => setLocation("/overview")}
            >
              Enter Studio <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
