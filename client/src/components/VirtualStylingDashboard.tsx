import React, { useState, useRef, useEffect } from "react";
import {
  User,
  Camera,
  ShieldCheck,
  Eye,
  Trash2,
  Sparkles,
  Layers3,
  Shirt,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import ThreadView3D from "./ThreadView3D";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import type { Outfit } from "@/pages/Home";

interface Props {
  outfit: Outfit;
  gender: "Male" | "Female" | "Other / Prefer not to say";
  setGender?: (gender: "Male" | "Female" | "Other / Prefer not to say") => void;
  rotate: number;
  setRotate: (rotate: number) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  skin: number;
  setSkin: (skin: number) => void;
  userId?: string;
}

export default function VirtualStylingDashboard({
  outfit,
  gender,
  setGender,
  rotate,
  setRotate,
  zoom,
  setZoom,
  skin,
  setSkin,
  userId = "guest",
}: Props) {
  const [activeTab, setActiveTab] = useState<"3d" | "photo">("3d");

  // Avatar Customization State
  const [hairStyle, setHairStyle] = useState("Classic");
  const [hairColor, setHairColor] = useState("#2e1810");
  const [bodyScale, setBodyScale] = useState(1.0);

  // Photo Try-On State
  const [personImageBase64, setPersonImageBase64] = useState<string | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // tRPC Queries & Mutations
  const avatarProfileQuery = trpc.virtualStyling.getAvatarProfile.useQuery(
    { userId },
    { refetchOnWindowFocus: false }
  );

  useEffect(() => {
    const data = avatarProfileQuery.data as any;
    if (data) {
      if (data.avatarGender && setGender) setGender(data.avatarGender as any);
      if (data.skinToneIndex !== undefined) setSkin(data.skinToneIndex);
      if (data.hairStyle) setHairStyle(data.hairStyle);
      if (data.hairColorHex) setHairColor(data.hairColorHex);
      if (data.bodyScale) setBodyScale(Number(data.bodyScale));
    }
  }, [avatarProfileQuery.data]);

  const wardrobeQuery = trpc.wardrobe.list.useQuery({ userId }, { refetchOnWindowFocus: false });

  const tryOnSessionsQuery = trpc.virtualStyling.getTryOnSessions.useQuery(
    { userId },
    { refetchOnWindowFocus: false }
  );

  const saveAvatarMutation = trpc.virtualStyling.saveAvatarProfile.useMutation({
    onSuccess: () => {
      toast.success("3D Avatar Profile preferences saved!");
    },
    onError: (err) => {
      toast.error(`Failed to save avatar: ${err.message}`);
    },
  });

  const requestTryOnMutation = trpc.virtualStyling.requestVirtualTryOn.useMutation({
    onSuccess: (data) => {
      toast.success("Virtual try-on analysis complete!");
      tryOnSessionsQuery.refetch();
    },
    onError: (err) => {
      toast.error(`Virtual try-on error: ${err.message}`);
    },
  });

  const deleteSessionMutation = trpc.virtualStyling.deleteTryOnSession.useMutation({
    onSuccess: () => {
      toast.success("Try-on image permanently deleted.");
      tryOnSessionsQuery.refetch();
    },
    onError: (err) => {
      toast.error(`Deletion failed: ${err.message}`);
    },
  });

  const handlePhotoSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Photo exceeds 10MB limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setPersonImageBase64(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleExecuteTryOn = () => {
    if (!personImageBase64) {
      toast.error("Please upload a portrait or full-body photo.");
      return;
    }
    if (!selectedGarmentId) {
      toast.error("Please choose a garment from your wardrobe.");
      return;
    }
    if (!consentGiven) {
      toast.error("Please provide explicit consent to process your photo.");
      return;
    }

    requestTryOnMutation.mutate({
      userId,
      garmentId: selectedGarmentId,
      personBase64: personImageBase64,
      consentGiven: true,
    });
  };

  const handleSaveAvatar = () => {
    saveAvatarMutation.mutate({
      userId,
      avatarGender: gender,
      skinToneIndex: skin,
      hairStyle,
      hairColorHex: hairColor,
      bodyScale,
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Tab Switcher */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          background: "#0f172a",
          padding: "6px",
          borderRadius: "10px",
          border: "1px solid #1e293b",
          alignSelf: "flex-start",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("3d")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 18px",
            borderRadius: "8px",
            border: "none",
            background: activeTab === "3d" ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "transparent",
            color: activeTab === "3d" ? "#ffffff" : "#94a3b8",
            fontSize: "0.88rem",
            fontWeight: 500,
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
        >
          <User size={16} /> Tab 1: 3D Avatar Studio
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("photo")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 18px",
            borderRadius: "8px",
            border: "none",
            background: activeTab === "photo" ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "transparent",
            color: activeTab === "photo" ? "#ffffff" : "#94a3b8",
            fontSize: "0.88rem",
            fontWeight: 500,
            cursor: "pointer",
            transition: "all 0.2s ease",
          }}
        >
          <Camera size={16} /> Tab 2: AI Virtual Try-On (Photo)
        </button>
      </div>

      {/* TAB 1: 3D AVATAR STUDIO */}
      {activeTab === "3d" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "20px" }}>
          {/* Main 3D Canvas */}
          <div
            style={{
              position: "relative",
              minHeight: "560px",
              background: "#090d16",
              borderRadius: "14px",
              overflow: "hidden",
              border: "1px solid #1e293b",
            }}
          >
            <ThreadView3D
              outfit={outfit}
              gender={gender}
              rotate={rotate}
              zoom={zoom}
              skin={skin}
            />

            {/* Quick Rotate / Zoom Toolbar */}
            <div
              style={{
                position: "absolute",
                bottom: "16px",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                background: "rgba(15, 23, 42, 0.8)",
                backdropFilter: "blur(8px)",
                padding: "8px 16px",
                borderRadius: "30px",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                zIndex: 10,
              }}
            >
              <button
                type="button"
                onClick={() => setRotate(rotate - 25)}
                style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}
              >
                <ChevronLeft size={18} />
              </button>
              <span style={{ fontSize: "0.78rem", color: "#94a3b8", display: "flex", alignItems: "center", gap: "6px" }}>
                <RotateCcw size={14} /> Rotate
              </span>
              <button
                type="button"
                onClick={() => setRotate(rotate + 25)}
                style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}
              >
                <ChevronRight size={18} />
              </button>
              <div style={{ width: "1px", height: "16px", background: "rgba(255, 255, 255, 0.15)" }} />
              <button
                type="button"
                onClick={() => setZoom(Math.max(0.78, zoom - 0.1))}
                style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}
              >
                <ZoomOut size={16} />
              </button>
              <button
                type="button"
                onClick={() => setZoom(Math.min(1.28, zoom + 0.1))}
                style={{ background: "transparent", border: "none", color: "#cbd5e1", cursor: "pointer" }}
              >
                <ZoomIn size={16} />
              </button>
            </div>
          </div>

          {/* 3D Customization Panel */}
          <div
            style={{
              background: "#111827",
              border: "1px solid #1f2937",
              borderRadius: "14px",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <h4 style={{ margin: 0, fontSize: "1rem", color: "#f8fafc" }}>Avatar Customization</h4>

            {/* Gender Toggle */}
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "#94a3b8", marginBottom: "6px" }}>
                Gender Presentation
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                {(["Male", "Female"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender?.(g)}
                    style={{
                      flex: 1,
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid",
                      borderColor: gender === g ? "#3b82f6" : "#374151",
                      background: gender === g ? "rgba(59, 130, 246, 0.2)" : "rgba(31, 41, 55, 0.5)",
                      color: gender === g ? "#ffffff" : "#94a3b8",
                      fontSize: "0.82rem",
                      cursor: "pointer",
                    }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Skin Tone Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span style={{ fontSize: "0.82rem", color: "#94a3b8" }}>Skin Tone</span>
                <span style={{ fontSize: "0.82rem", color: "#f8fafc", fontWeight: 600 }}>
                  {["Light", "Warm Fair", "Medium", "Deep Tan", "Rich"][skin] || "Medium"}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="4"
                value={skin}
                onChange={(e) => setSkin(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#6366f1" }}
              />
            </div>

            {/* Hair Style */}
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "#94a3b8", marginBottom: "6px" }}>
                Hair Style
              </label>
              <select
                value={hairStyle}
                onChange={(e) => setHairStyle(e.target.value)}
                style={{
                  width: "100%",
                  background: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "6px",
                  padding: "8px 12px",
                  color: "#f8fafc",
                  fontSize: "0.85rem",
                }}
              >
                <option value="Classic">Classic Short</option>
                <option value="SidePart">Side Part</option>
                <option value="Bob">Textured Bob</option>
                <option value="LongWave">Long Natural Waves</option>
                <option value="Buzz">Buzz Cut</option>
              </select>
            </div>

            {/* Hair Color */}
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "#94a3b8", marginBottom: "6px" }}>
                Hair Color
              </label>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                  type="color"
                  value={hairColor}
                  onChange={(e) => setHairColor(e.target.value)}
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "6px",
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                  }}
                />
                <span style={{ fontSize: "0.82rem", color: "#cbd5e1" }}>{hairColor}</span>
              </div>
            </div>

            {/* Body Scale */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                <span style={{ fontSize: "0.82rem", color: "#94a3b8" }}>Body Proportions</span>
                <span style={{ fontSize: "0.82rem", color: "#f8fafc" }}>{bodyScale.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="0.9"
                max="1.15"
                step="0.01"
                value={bodyScale}
                onChange={(e) => setBodyScale(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#6366f1" }}
              />
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={handleSaveAvatar}
              disabled={saveAvatarMutation.isPending}
              style={{ marginTop: "auto" }}
            >
              {saveAvatarMutation.isPending ? "Saving..." : "Save Avatar Profile"}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: AI VIRTUAL TRY-ON (PHOTO) */}
      {activeTab === "photo" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Privacy & Consent Banner */}
          <div
            style={{
              background: "rgba(59, 130, 246, 0.08)",
              border: "1px solid rgba(59, 130, 246, 0.3)",
              borderRadius: "12px",
              padding: "16px",
              display: "flex",
              alignItems: "flex-start",
              gap: "12px",
            }}
          >
            <ShieldCheck size={24} color="#60a5fa" style={{ flexShrink: 0, marginTop: "2px" }} />
            <div>
              <h4 style={{ margin: "0 0 4px 0", color: "#93c5fd", fontSize: "0.95rem" }}>
                Voluntary & Private AI Try-On Pipeline
              </h4>
              <p style={{ margin: "0 0 10px 0", color: "#cbd5e1", fontSize: "0.84rem", lineHeight: 1.4 }}>
                This is a distinct image-based generative synthesis pipeline separate from 3D avatars. Your photo is processed only for drape analysis and fit simulation. You retain 100% control with 1-click permanent deletion.
              </p>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                />
                <span style={{ fontSize: "0.82rem", color: "#f8fafc", fontWeight: 500 }}>
                  I consent to THREADSENSE AI processing my photo for virtual try-on analysis.
                </span>
              </label>
            </div>
          </div>

          {/* Upload & Garment Selector */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
            {/* Person Photo Upload */}
            <div
              style={{
                background: "#111827",
                border: "1px solid #1f2937",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "280px",
                textAlign: "center",
              }}
            >
              {personImageBase64 ? (
                <div style={{ width: "100%", textAlign: "center" }}>
                  <img
                    src={personImageBase64}
                    alt="Uploaded user portrait"
                    style={{
                      maxHeight: "220px",
                      borderRadius: "8px",
                      objectFit: "contain",
                      marginBottom: "12px",
                    }}
                  />
                  <div>
                    <button
                      type="button"
                      onClick={() => setPersonImageBase64(null)}
                      style={{
                        background: "rgba(239, 68, 68, 0.2)",
                        border: "1px solid rgba(239, 68, 68, 0.4)",
                        color: "#fca5a5",
                        borderRadius: "6px",
                        padding: "6px 12px",
                        fontSize: "0.8rem",
                        cursor: "pointer",
                      }}
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <Camera size={36} color="#60a5fa" style={{ marginBottom: "12px" }} />
                  <h4 style={{ margin: "0 0 6px 0", color: "#f8fafc" }}>Upload Your Portrait</h4>
                  <p style={{ margin: "0 0 16px 0", fontSize: "0.82rem", color: "#94a3b8", maxWidth: "260px" }}>
                    Clear front portrait or full-body photo in good lighting (JPG/PNG &lt; 10MB).
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => handlePhotoSelect(e.target.files)}
                  />
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Select Photo
                  </button>
                </div>
              )}
            </div>

            {/* Garment Selector */}
            <div
              style={{
                background: "#111827",
                border: "1px solid #1f2937",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              <h4 style={{ margin: 0, color: "#f8fafc" }}>Select Garment From Your Wardrobe</h4>
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#94a3b8" }}>
                Choose which piece you want to virtually try on.
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
                  gap: "10px",
                  maxHeight: "200px",
                  overflowY: "auto",
                  padding: "4px",
                }}
              >
                {wardrobeQuery.data?.map((g: any) => {
                  const isSelected = selectedGarmentId === g.id;
                  const imgSrc = g.imageUrl || g.referenceImage;
                  return (
                    <div
                      key={g.id}
                      onClick={() => setSelectedGarmentId(g.id)}
                      style={{
                        background: isSelected ? "rgba(59, 130, 246, 0.2)" : "#1f2937",
                        border: "2px solid",
                        borderColor: isSelected ? "#3b82f6" : "transparent",
                        borderRadius: "8px",
                        padding: "8px",
                        cursor: "pointer",
                        textAlign: "center",
                      }}
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={g.name}
                          style={{ width: "100%", height: "60px", objectFit: "cover", borderRadius: "4px" }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "100%",
                            height: "60px",
                            background: "rgba(255, 255, 255, 0.05)",
                            borderRadius: "4px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Shirt size={20} color="#94a3b8" />
                        </div>
                      )}
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.72rem",
                          color: "#cbd5e1",
                          marginTop: "4px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {g.name}
                      </span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={handleExecuteTryOn}
                disabled={requestTryOnMutation.isPending || !consentGiven || !personImageBase64 || !selectedGarmentId}
                style={{ marginTop: "auto" }}
              >
                {requestTryOnMutation.isPending ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" /> Synthesizing Drape...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Run Virtual Try-On
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Try-On History & Side-by-Side Review */}
          {tryOnSessionsQuery.data && tryOnSessionsQuery.data.length > 0 && (
            <div
              style={{
                background: "#111827",
                border: "1px solid #1f2937",
                borderRadius: "12px",
                padding: "20px",
              }}
            >
              <h4 style={{ margin: "0 0 16px 0", color: "#f8fafc" }}>Virtual Try-On Sessions & Comparison</h4>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {tryOnSessionsQuery.data.map((session: any) => (
                  <div
                    key={session.id}
                    style={{
                      background: "#1f2937",
                      border: "1px solid #374151",
                      borderRadius: "10px",
                      padding: "16px",
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "20px",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                      {/* Person Portrait */}
                      <div style={{ textAlign: "center" }}>
                        <img
                          src={session.personImageUrl}
                          alt="Person Portrait"
                          style={{ width: "90px", height: "110px", objectFit: "cover", borderRadius: "6px" }}
                        />
                        <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>User Photo</span>
                      </div>

                      {/* Garment Image */}
                      <div style={{ textAlign: "center" }}>
                        {session.garmentImageUrl ? (
                          <img
                            src={session.garmentImageUrl}
                            alt="Garment"
                            style={{ width: "90px", height: "110px", objectFit: "cover", borderRadius: "6px" }}
                          />
                        ) : (
                          <div
                            style={{
                              width: "90px",
                              height: "110px",
                              background: "#111827",
                              borderRadius: "6px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <Shirt size={24} color="#60a5fa" />
                          </div>
                        )}
                        <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Garment</span>
                      </div>

                      {/* Session Info */}
                      <div style={{ maxWidth: "420px" }}>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }}>
                          <span
                            style={{
                              fontSize: "0.75rem",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              background:
                                session.status === "completed"
                                  ? "rgba(16, 185, 129, 0.2)"
                                  : session.status === "simulated_local"
                                  ? "rgba(59, 130, 246, 0.2)"
                                  : "rgba(245, 158, 11, 0.2)",
                              color:
                                session.status === "completed"
                                  ? "#6ee7b7"
                                  : session.status === "simulated_local"
                                  ? "#93c5fd"
                                  : "#fcd34d",
                            }}
                          >
                            Status: {session.status}
                          </span>
                          <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                            Provider: {session.providerUsed}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: "0.84rem", color: "#e2e8f0", lineHeight: 1.4 }}>
                          {session.statusMessage || "Virtual try-on synthesis staged for side-by-side comparison."}
                        </p>
                      </div>
                    </div>

                    {/* Delete Action */}
                    <button
                      type="button"
                      onClick={() => deleteSessionMutation.mutate({ id: session.id, userId })}
                      disabled={deleteSessionMutation.isPending}
                      style={{
                        background: "rgba(239, 68, 68, 0.15)",
                        border: "1px solid rgba(239, 68, 68, 0.3)",
                        borderRadius: "6px",
                        padding: "8px 12px",
                        color: "#fca5a5",
                        fontSize: "0.82rem",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Trash2 size={14} /> Delete Photo
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
