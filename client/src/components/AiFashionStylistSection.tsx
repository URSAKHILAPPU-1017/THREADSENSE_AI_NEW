import React, { useState } from "react";
import {
  Sparkles,
  Send,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Layers3,
  Shirt,
  Plus,
  RefreshCw,
  Tag,
  ArrowRight,
  Info,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import type { Outfit } from "@/pages/Home";

interface Props {
  onSelectOutfit?: (outfit: Outfit) => void;
  userId?: string;
}

const PROMPT_SUGGESTIONS = [
  "College presentation tomorrow with clean sneakers",
  "Smart casual office meeting with white shirt and chinos",
  "Traditional festive kurta for a wedding celebration",
  "Date night dinner outfit with subtle contrast",
  "Effortless weekend streetwear with blue jeans",
];

export default function AiFashionStylistSection({ onSelectOutfit, userId = "guest" }: Props) {
  const [prompt, setPrompt] = useState("");
  const [activePlanDate, setActivePlanDate] = useState("");
  const [selectedOutfitToPlan, setSelectedOutfitToPlan] = useState<any | null>(null);

  const gapsQuery = trpc.stylist.getWardrobeGaps.useQuery(
    { userId },
    { refetchOnWindowFocus: false }
  );

  const consultMutation = trpc.stylist.consult.useMutation({
    onSuccess: (data) => {
      toast.success("AI Stylist created curated looks!");
    },
    onError: (err) => {
      toast.error(`Stylist consultation failed: ${err.message}`);
    },
  });

  const savePlanMutation = trpc.stylist.savePlan.useMutation({
    onSuccess: () => {
      toast.success("Look scheduled to your outfit planner!");
      setSelectedOutfitToPlan(null);
      setActivePlanDate("");
    },
    onError: (err) => {
      toast.error(`Failed to schedule look: ${err.message}`);
    },
  });

  const handleConsult = (inputPrompt: string) => {
    if (!inputPrompt.trim()) return;
    consultMutation.mutate({
      prompt: inputPrompt,
      userId,
    });
  };

  const handleSavePlan = (outfit: any) => {
    if (!activePlanDate) {
      toast.error("Please pick a date for your outfit plan");
      return;
    }
    savePlanMutation.mutate({
      userId,
      plannedDate: activePlanDate,
      occasion: outfit.occasion || "Stylist Look",
      title: outfit.title,
      topGarmentId: outfit.topGarmentId,
      bottomGarmentId: outfit.bottomGarmentId,
      shoesGarmentId: outfit.shoesGarmentId,
      notes: outfit.reason || "Curated by AI Stylist",
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", marginBottom: "32px" }}>
      {/* Central Natural Language Prompt Bar */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.8) 100%)",
          border: "1px solid rgba(99, 102, 241, 0.25)",
          borderRadius: "14px",
          padding: "20px",
          backdropFilter: "blur(12px)",
          boxShadow: "0 8px 32px -8px rgba(0, 0, 0, 0.3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={18} color="#fff" />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "#f8fafc" }}>
              Stage 06: Advanced AI Fashion Stylist
            </h3>
            <p style={{ margin: 0, fontSize: "0.82rem", color: "#94a3b8" }}>
              Ask anything in natural language. The stylist evaluates your genuine wardrobe, color profile, and fit preferences.
            </p>
          </div>
        </div>

        {/* Input field */}
        <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleConsult(prompt)}
            placeholder="e.g., I have a college presentation tomorrow, need an outfit with blue jeans..."
            style={{
              flex: 1,
              background: "rgba(15, 23, 42, 0.6)",
              border: "1px solid rgba(148, 163, 184, 0.2)",
              borderRadius: "10px",
              padding: "12px 16px",
              color: "#f8fafc",
              fontSize: "0.95rem",
              outline: "none",
            }}
          />
          <button
            type="button"
            className="primary-button"
            onClick={() => handleConsult(prompt)}
            disabled={consultMutation.isPending || !prompt.trim()}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "0 22px",
              cursor: consultMutation.isPending ? "not-allowed" : "pointer",
            }}
          >
            {consultMutation.isPending ? (
              <>
                <RefreshCw size={16} className="animate-spin" /> Styling...
              </>
            ) : (
              <>
                <Send size={16} /> Consult Stylist
              </>
            )}
          </button>
        </div>

        {/* Prompt Suggestions */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "14px" }}>
          <span style={{ fontSize: "0.78rem", color: "#64748b", alignSelf: "center" }}>Quick prompts:</span>
          {PROMPT_SUGGESTIONS.map((sug, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setPrompt(sug);
                handleConsult(sug);
              }}
              style={{
                background: "rgba(30, 41, 59, 0.5)",
                border: "1px solid rgba(148, 163, 184, 0.15)",
                borderRadius: "20px",
                padding: "4px 12px",
                fontSize: "0.78rem",
                color: "#cbd5e1",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {sug}
            </button>
          ))}
        </div>
      </div>

      {/* Consultation Results */}
      {consultMutation.data && (
        <div
          style={{
            background: "rgba(15, 23, 42, 0.6)",
            border: "1px solid rgba(99, 102, 241, 0.2)",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          {/* Interpreted Intent Badge Row */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", marginBottom: "16px" }}>
            <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>Stylist Intent:</span>
            <span
              style={{
                background: "rgba(99, 102, 241, 0.15)",
                border: "1px solid rgba(99, 102, 241, 0.3)",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "0.82rem",
                color: "#a5b4fc",
              }}
            >
              Occasion: {consultMutation.data.interpretedIntent.occasion}
            </span>
            <span
              style={{
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "0.82rem",
                color: "#6ee7b7",
              }}
            >
              Style: {consultMutation.data.interpretedIntent.style}
            </span>
            {consultMutation.data.interpretedIntent.isIndianFashion && (
              <span
                style={{
                  background: "rgba(245, 158, 11, 0.15)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "0.82rem",
                  color: "#fcd34d",
                }}
              >
                Traditional / Indian Intelligence
              </span>
            )}
          </div>

          {/* Conversational Explanation */}
          <div
            style={{
              background: "rgba(30, 41, 59, 0.4)",
              borderLeft: "3px solid #6366f1",
              padding: "12px 16px",
              borderRadius: "0 8px 8px 0",
              color: "#e2e8f0",
              fontSize: "0.92rem",
              lineHeight: 1.5,
              marginBottom: "20px",
            }}
          >
            {consultMutation.data.replyMessage}
          </div>

          {/* Recommended Looks Carousel / Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
            {consultMutation.data.recommendations.map((rec: any, idx: number) => (
              <div
                key={rec.id || idx}
                style={{
                  background: "#1e293b",
                  border: "1px solid rgba(148, 163, 184, 0.15)",
                  borderRadius: "10px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", color: "#94a3b8" }}>
                      Look {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#60a5fa" }}>
                      {rec.score}/100 Match
                    </span>
                  </div>
                  <h4 style={{ margin: "0 0 8px 0", fontSize: "1rem", color: "#f8fafc" }}>{rec.title}</h4>
                  <p style={{ margin: "0 0 12px 0", fontSize: "0.82rem", color: "#94a3b8", lineHeight: 1.4 }}>
                    {rec.reason}
                  </p>

                  {/* Garments Breakdown */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.82rem", color: "#cbd5e1" }}>
                      <Shirt size={14} color="#60a5fa" />
                      <span>{rec.topGarment?.name || rec.top}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.82rem", color: "#cbd5e1" }}>
                      <Layers3 size={14} color="#34d399" />
                      <span>{rec.bottomGarment?.name || rec.bottom}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: "8px", borderTop: "1px solid rgba(148, 163, 184, 0.1)", paddingTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectOutfit) {
                        onSelectOutfit({
                          id: rec.id,
                          title: rec.title,
                          top: rec.topGarment?.name || rec.top,
                          bottom: rec.bottomGarment?.name || rec.bottom,
                          shoes: rec.shoesGarment?.name || rec.shoes || "Minimal Sneakers",
                          topColor: rec.topGarment?.primaryColor || "neutral",
                          bottomColor: rec.bottomGarment?.primaryColor || "neutral",
                          accent: rec.topGarment?.accentColors?.[0] || "neutral",
                          occasion: rec.occasion || "Stylist",
                          score: rec.score || 92,
                          reason: rec.reason,
                          tags: rec.tags || ["AI Stylist", "Wardrobe Match"],
                          colorNote: rec.colorNote || "Harmonized palette",
                        });
                        toast.success(`Loaded "${rec.title}" into 3D ThreadView!`);
                      }
                    }}
                    style={{
                      flex: 1,
                      background: "rgba(99, 102, 241, 0.15)",
                      border: "1px solid rgba(99, 102, 241, 0.3)",
                      borderRadius: "6px",
                      padding: "8px 12px",
                      color: "#a5b4fc",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    View in 3D <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedOutfitToPlan(rec)}
                    style={{
                      background: "rgba(148, 163, 184, 0.1)",
                      border: "1px solid rgba(148, 163, 184, 0.2)",
                      borderRadius: "6px",
                      padding: "8px 10px",
                      color: "#cbd5e1",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Calendar size={14} /> Plan
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Outfit Planner Modal / Bar */}
      {selectedOutfitToPlan && (
        <div
          style={{
            background: "#0f172a",
            border: "1px solid #3b82f6",
            borderRadius: "10px",
            padding: "16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <h4 style={{ margin: "0 0 4px 0", color: "#f8fafc" }}>
              Schedule "{selectedOutfitToPlan.title}"
            </h4>
            <span style={{ fontSize: "0.82rem", color: "#94a3b8" }}>
              Assign to your weekly fashion calendar
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <input
              type="date"
              value={activePlanDate}
              onChange={(e) => setActivePlanDate(e.target.value)}
              style={{
                background: "#1e293b",
                border: "1px solid #475569",
                borderRadius: "6px",
                padding: "8px 12px",
                color: "#f8fafc",
                fontSize: "0.85rem",
              }}
            />
            <button
              type="button"
              className="primary-button"
              onClick={() => handleSavePlan(selectedOutfitToPlan)}
              disabled={savePlanMutation.isPending}
            >
              {savePlanMutation.isPending ? "Saving..." : "Confirm Schedule"}
            </button>
            <button
              type="button"
              onClick={() => setSelectedOutfitToPlan(null)}
              style={{
                background: "transparent",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                padding: "6px",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Wardrobe Gap Analysis Card */}
      {gapsQuery.data && (
        <div
          style={{
            background: "#111827",
            border: "1px solid #1f2937",
            borderRadius: "12px",
            padding: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
            <Info size={18} color="#f59e0b" />
            <h4 style={{ margin: 0, fontSize: "1rem", color: "#f3f4f6" }}>
              Wardrobe Gap & Versatility Intelligence
            </h4>
          </div>
          <p style={{ margin: "0 0 16px 0", fontSize: "0.84rem", color: "#9ca3af" }}>
            {gapsQuery.data.summaryNote}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
            {gapsQuery.data.gaps.map((gap: any, idx: number) => (
              <div
                key={idx}
                style={{
                  background: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  padding: "12px 14px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#f9fafb" }}>
                    {gap.category}
                  </span>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      background:
                        gap.importance === "High"
                          ? "rgba(239, 68, 68, 0.2)"
                          : gap.importance === "Medium"
                          ? "rgba(245, 158, 11, 0.2)"
                          : "rgba(107, 114, 128, 0.2)",
                      color:
                        gap.importance === "High"
                          ? "#fca5a5"
                          : gap.importance === "Medium"
                          ? "#fcd34d"
                          : "#d1d5db",
                    }}
                  >
                    {gap.importance} Priority
                  </span>
                </div>
                <p style={{ margin: "0 0 8px 0", fontSize: "0.78rem", color: "#9ca3af", lineHeight: 1.4 }}>
                  {gap.reason}
                </p>
                <div style={{ fontSize: "0.78rem", color: "#60a5fa" }}>
                  <strong>Suggested:</strong> {gap.recommendedGarment}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
