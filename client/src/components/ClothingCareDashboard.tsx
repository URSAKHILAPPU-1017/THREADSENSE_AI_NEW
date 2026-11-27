import React, { useState, useRef } from "react";
import {
  Sparkles,
  Droplets,
  Camera,
  Shirt,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers3,
  HelpCircle,
  Upload,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Info,
  Clock,
  Wrench,
  Sun,
  Wind,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface Props {
  userName?: string;
  onSelectGarment?: (garment: any) => void;
}

const COMMON_FABRICS = [
  "100% Cotton",
  "100% Linen",
  "100% Merino Wool",
  "Cashmere",
  "100% Silk",
  "Denim (Cotton)",
  "98% Cotton + 2% Elastane",
  "Polyester",
  "Rayon / Viscose",
  "Nylon",
  "Spandex / Elastane",
  "Leather",
  "Suede",
  "Velvet",
  "Satin",
  "Chiffon",
  "Cotton + Polyester Blend",
  "Wool + Acrylic Blend",
];

const STAIN_TYPES = [
  { id: "oil_grease", name: "Oil & Grease" },
  { id: "blood", name: "Blood (Cold Water Only)" },
  { id: "coffee_tea", name: "Coffee & Tea" },
  { id: "sweat_deodorant", name: "Sweat & Deodorant Marks" },
  { id: "food_sauce", name: "Food Sauce / Curry / Tomato" },
  { id: "ink", name: "Ink & Pen" },
  { id: "wine", name: "Red Wine" },
  { id: "mud", name: "Mud & Dirt" },
  { id: "makeup", name: "Makeup & Lipstick" },
  { id: "grass", name: "Grass Stains" },
];

export default function ClothingCareDashboard({ userName = "User", onSelectGarment }: Props) {
  const [activeTab, setActiveTab] = useState<"garments" | "scanner" | "stains" | "maintenance">("garments");
  const [selectedGarmentId, setSelectedGarmentId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterFabric, setFilterFabric] = useState("ALL");

  // Scanner state
  const [scanGarmentId, setScanGarmentId] = useState<string>("");
  const [scannedImageBase64, setScannedImageBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stain Assistant state
  const [stainType, setStainType] = useState("oil_grease");
  const [stainFabric, setStainFabric] = useState("Cotton");
  const [isDriedStain, setIsDriedStain] = useState(false);

  // Maintenance log state
  const [maintenanceAction, setMaintenanceAction] = useState<"wash" | "iron" | "repair">("wash");
  const [maintenanceCondition, setMaintenanceCondition] = useState("Good");
  const [maintenanceNotes, setMaintenanceNotes] = useState("");

  // Queries
  const overviewQuery = trpc.clothingCare.getOverview.useQuery(undefined, { refetchOnWindowFocus: false });
  const wardrobeCareQuery = trpc.clothingCare.getWardrobeCareList.useQuery(undefined, { refetchOnWindowFocus: false });
  const selectedCareProfileQuery = trpc.clothingCare.getCareProfile.useQuery(
    { garmentId: selectedGarmentId || "" },
    { enabled: Boolean(selectedGarmentId), refetchOnWindowFocus: false }
  );
  const stainGuideQuery = trpc.clothingCare.getStainGuide.useQuery(
    { stainType, fabricType: stainFabric, isDried: isDriedStain },
    { refetchOnWindowFocus: false }
  );

  // Mutations
  const saveCareProfileMutation = trpc.clothingCare.saveCareProfile.useMutation({
    onSuccess: () => {
      toast.success("Garment care profile updated!");
      wardrobeCareQuery.refetch();
      selectedCareProfileQuery.refetch();
      overviewQuery.refetch();
    },
    onError: (err) => {
      toast.error(`Failed to save care profile: ${err.message}`);
    },
  });

  const scanLabelMutation = trpc.clothingCare.scanCareLabel.useMutation({
    onSuccess: (data) => {
      toast.success("Care label decoded & saved!");
      wardrobeCareQuery.refetch();
      overviewQuery.refetch();
      if (scanGarmentId === selectedGarmentId) {
        selectedCareProfileQuery.refetch();
      }
    },
    onError: (err) => {
      toast.error(`Care label scan failed: ${err.message}`);
    },
  });

  const logMaintenanceMutation = trpc.clothingCare.logMaintenance.useMutation({
    onSuccess: () => {
      toast.success("Maintenance activity recorded!");
      setMaintenanceNotes("");
      selectedCareProfileQuery.refetch();
      wardrobeCareQuery.refetch();
      overviewQuery.refetch();
    },
    onError: (err) => {
      toast.error(`Failed to log activity: ${err.message}`);
    },
  });

  const handlePhotoSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Label photo exceeds 10MB limit");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      setScannedImageBase64(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleExecuteScan = () => {
    if (!scanGarmentId) {
      toast.error("Please choose a garment from your wardrobe to link this care label to.");
      return;
    }
    if (!scannedImageBase64) {
      toast.error("Please upload or capture a care label photo.");
      return;
    }

    scanLabelMutation.mutate({
      garmentId: scanGarmentId,
      imageBase64: scannedImageBase64,
    });
  };

  const filteredItems = (wardrobeCareQuery.data || []).filter((item: any) => {
    const nameMatch = item.garment.name.toLowerCase().includes(searchQuery.toLowerCase());
    const fabricMatch =
      filterFabric === "ALL" ||
      (item.carePlan.fabric.value || "").toLowerCase().includes(filterFabric.toLowerCase());
    return nameMatch && fabricMatch;
  });

  return (
    <div className="page" style={{ padding: "0 0 60px 0" }}>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px" }}>
        <div>
          <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "#60a5fa", fontWeight: 700, marginBottom: "4px" }}>
            STAGE 08 / TEXTILE INTELLIGENCE
          </div>
          <h1 style={{ margin: "0 0 6px 0", fontSize: "1.8rem", color: "#f8fafc" }}>
            Intelligent Clothing Care
          </h1>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "#94a3b8", maxWidth: "600px" }}>
            Garment-specific washing, drying, ironing, and stain removal instructions tailored to the verified textiles in your collection.
          </p>
        </div>
      </div>

      {/* Care Overview Cards */}
      {overviewQuery.data && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px", marginBottom: "28px" }}>
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "10px", padding: "16px" }}>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase" }}>Total Garments</span>
            <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#f8fafc", marginTop: "4px" }}>
              {overviewQuery.data.totalGarments}
            </div>
            <span style={{ fontSize: "0.75rem", color: "#60a5fa" }}>
              {overviewQuery.data.totalWithCareProfile} verified profiles
            </span>
          </div>

          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "10px", padding: "16px" }}>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase" }}>Delicate Care</span>
            <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#a78bfa", marginTop: "4px" }}>
              {overviewQuery.data.totalDelicate}
            </div>
            <span style={{ fontSize: "0.75rem", color: "#c4b5fd" }}>Silk, wool & hand-wash</span>
          </div>

          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "10px", padding: "16px" }}>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase" }}>Dry Clean Only</span>
            <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#f59e0b", marginTop: "4px" }}>
              {overviewQuery.data.totalDryCleanOnly}
            </div>
            <span style={{ fontSize: "0.75rem", color: "#fcd34d" }}>Professional solvents</span>
          </div>

          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "10px", padding: "16px" }}>
            <span style={{ fontSize: "0.75rem", color: "#94a3b8", textTransform: "uppercase" }}>Action Required</span>
            <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#f87171", marginTop: "4px" }}>
              {overviewQuery.data.totalNeedingRepair + overviewQuery.data.totalNeedingWash}
            </div>
            <span style={{ fontSize: "0.75rem", color: "#fca5a5" }}>
              {overviewQuery.data.totalNeedingRepair} repair · {overviewQuery.data.totalNeedingWash} wash due
            </span>
          </div>
        </div>
      )}

      {/* Sub-Navigation Tabs */}
      <div style={{ display: "flex", gap: "8px", background: "#0f172a", padding: "6px", borderRadius: "10px", border: "1px solid #1e293b", width: "fit-content", marginBottom: "24px" }}>
        <button
          type="button"
          onClick={() => setActiveTab("garments")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            borderRadius: "6px",
            border: "none",
            background: activeTab === "garments" ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "transparent",
            color: activeTab === "garments" ? "#ffffff" : "#94a3b8",
            fontSize: "0.85rem",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Shirt size={16} /> My Clothing Care
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("scanner")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            borderRadius: "6px",
            border: "none",
            background: activeTab === "scanner" ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "transparent",
            color: activeTab === "scanner" ? "#ffffff" : "#94a3b8",
            fontSize: "0.85rem",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Camera size={16} /> Care Label Scanner
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("stains")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            borderRadius: "6px",
            border: "none",
            background: activeTab === "stains" ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "transparent",
            color: activeTab === "stains" ? "#ffffff" : "#94a3b8",
            fontSize: "0.85rem",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Droplets size={16} /> AI Stain Assistant
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("maintenance")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            borderRadius: "6px",
            border: "none",
            background: activeTab === "maintenance" ? "linear-gradient(135deg, #3b82f6, #6366f1)" : "transparent",
            color: activeTab === "maintenance" ? "#ffffff" : "#94a3b8",
            fontSize: "0.85rem",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <Wrench size={16} /> Lifespan & Alerts
        </button>
      </div>

      {/* TAB 1: MY CLOTHING CARE (GARMENT GRID) */}
      {activeTab === "garments" && (
        <div>
          {/* Filter Bar */}
          <div style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "20px", flexWrap: "wrap" }}>
            <div style={{ position: "relative", minWidth: "260px" }}>
              <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
              <input
                type="text"
                placeholder="Search garments by name or fabric..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  background: "#111827",
                  border: "1px solid #1f2937",
                  borderRadius: "8px",
                  padding: "8px 12px 8px 36px",
                  color: "#f8fafc",
                  fontSize: "0.85rem",
                  outline: "none",
                }}
              />
            </div>

            <select
              value={filterFabric}
              onChange={(e) => setFilterFabric(e.target.value)}
              style={{
                background: "#111827",
                border: "1px solid #1f2937",
                borderRadius: "8px",
                padding: "8px 14px",
                color: "#f8fafc",
                fontSize: "0.85rem",
              }}
            >
              <option value="ALL">All Fabrics</option>
              <option value="cotton">Cotton</option>
              <option value="wool">Wool / Cashmere</option>
              <option value="silk">Silk</option>
              <option value="linen">Linen</option>
              <option value="denim">Denim</option>
              <option value="polyester">Polyester / Synthetics</option>
            </select>
          </div>

          {/* Garments Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "18px" }}>
            {filteredItems.map(({ garment, careProfile, carePlan }: any) => {
              const isSelected = selectedGarmentId === garment.id;
              const isDelicate = carePlan.washing.isDelicate;
              const hasAlert = Boolean(carePlan.maintenance.maintenanceAlert);

              return (
                <div
                  key={garment.id}
                  style={{
                    background: isSelected ? "rgba(30, 41, 59, 0.8)" : "#111827",
                    border: "1px solid",
                    borderColor: isSelected ? "#3b82f6" : "#1f2937",
                    borderRadius: "12px",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    transition: "all 0.2s ease",
                  }}
                >
                  {/* Image Header */}
                  <div style={{ height: "180px", position: "relative", background: "#0f172a" }}>
                    {garment.imageUrl ? (
                      <img
                        src={garment.imageUrl}
                        alt={garment.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Shirt size={40} color="#475569" />
                      </div>
                    )}

                    {/* Status Badges */}
                    <div style={{ position: "absolute", top: "10px", right: "10px", display: "flex", gap: "6px" }}>
                      {carePlan.careLabelVerified ? (
                        <span style={{ background: "rgba(16, 185, 129, 0.85)", color: "#fff", fontSize: "0.7rem", padding: "2px 8px", borderRadius: "10px", fontWeight: 600 }}>
                          Label Verified
                        </span>
                      ) : (
                        <span style={{ background: "rgba(148, 163, 184, 0.85)", color: "#0f172a", fontSize: "0.7rem", padding: "2px 8px", borderRadius: "10px", fontWeight: 600 }}>
                          Fabric Rule
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div style={{ padding: "16px", display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
                    <div>
                      <h4 style={{ margin: "0 0 6px 0", fontSize: "1rem", color: "#f8fafc" }}>
                        {garment.name}
                      </h4>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "0.82rem", color: "#94a3b8", marginBottom: "12px" }}>
                        <span>{carePlan.fabric.value}</span>
                        <span>·</span>
                        <span style={{ color: "#cbd5e1" }}>{garment.category}</span>
                      </div>

                      {/* Care Snippets */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.8rem", color: "#cbd5e1" }}>
                          <Droplets size={14} color="#60a5fa" />
                          <span>{carePlan.washing.method} ({carePlan.washing.temperature})</span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.8rem", color: "#cbd5e1" }}>
                          <Sun size={14} color="#f59e0b" />
                          <span>{carePlan.drying.method}</span>
                        </div>
                      </div>

                      {hasAlert && (
                        <div style={{ background: "rgba(239, 68, 68, 0.15)", border: "1px solid rgba(239, 68, 68, 0.3)", borderRadius: "6px", padding: "6px 10px", display: "flex", gap: "8px", alignItems: "center", marginBottom: "12px" }}>
                          <AlertTriangle size={14} color="#f87171" style={{ flexShrink: 0 }} />
                          <span style={{ fontSize: "0.75rem", color: "#fca5a5" }}>{carePlan.maintenance.maintenanceAlert}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => setSelectedGarmentId(garment.id)}
                      style={{ width: "100%", padding: "8px", fontSize: "0.85rem" }}
                    >
                      View Care Instructions <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CARE LABEL SCANNER (MODULE 02) */}
      {activeTab === "scanner" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          {/* Upload & Select */}
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "12px", padding: "24px" }}>
            <h3 style={{ margin: "0 0 6px 0", color: "#f8fafc" }}>Scan Care Label</h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.85rem", color: "#94a3b8" }}>
              Upload or photograph the inner seam care label. Our OCR scanner extracts washing symbols, bleaching rules, and temperature limits.
            </p>

            {/* Select Wardrobe Garment */}
            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                Select Garment to Link Label:
              </label>
              <select
                value={scanGarmentId}
                onChange={(e) => setScanGarmentId(e.target.value)}
                style={{
                  width: "100%",
                  background: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  padding: "10px 12px",
                  color: "#f8fafc",
                  fontSize: "0.88rem",
                }}
              >
                <option value="">-- Choose a wardrobe item --</option>
                {wardrobeCareQuery.data?.map(({ garment }: any) => (
                  <option key={garment.id} value={garment.id}>
                    {garment.name} ({garment.category})
                  </option>
                ))}
              </select>
            </div>

            {/* Image Upload Area */}
            <div
              style={{
                border: "2px dashed #374151",
                borderRadius: "10px",
                padding: "24px",
                textAlign: "center",
                marginBottom: "20px",
                background: "rgba(15, 23, 42, 0.4)",
              }}
            >
              {scannedImageBase64 ? (
                <div>
                  <img
                    src={scannedImageBase64}
                    alt="Care Label"
                    style={{ maxHeight: "200px", borderRadius: "6px", objectFit: "contain", marginBottom: "12px" }}
                  />
                  <div>
                    <button
                      type="button"
                      onClick={() => setScannedImageBase64(null)}
                      style={{ background: "rgba(239, 68, 68, 0.2)", border: "1px solid rgba(239, 68, 68, 0.4)", color: "#fca5a5", borderRadius: "6px", padding: "4px 10px", fontSize: "0.78rem", cursor: "pointer" }}
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <Camera size={36} color="#60a5fa" style={{ marginBottom: "10px" }} />
                  <div style={{ fontSize: "0.9rem", color: "#f8fafc", marginBottom: "4px" }}>
                    Select or snap label photo
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "#94a3b8", display: "block", marginBottom: "14px" }}>
                    Ensure symbols and text are clear and legible (JPG/PNG &lt; 10MB)
                  </span>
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
                    Select Label Image
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="primary-button"
              onClick={handleExecuteScan}
              disabled={scanLabelMutation.isPending || !scanGarmentId || !scannedImageBase64}
              style={{ width: "100%", padding: "10px" }}
            >
              {scanLabelMutation.isPending ? (
                <>
                  <RefreshCw size={16} className="animate-spin" /> Decoding Care Symbols...
                </>
              ) : (
                <>
                  <Sparkles size={16} /> Scan & Save Label Data
                </>
              )}
            </button>
          </div>

          {/* Extracted Label Results */}
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "12px", padding: "24px" }}>
            <h3 style={{ margin: "0 0 6px 0", color: "#f8fafc" }}>Decoded Care Instructions</h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.85rem", color: "#94a3b8" }}>
              Confirmed care-label instructions take priority over generic fabric rules.
            </p>

            {scanLabelMutation.data ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ background: "#1f2937", borderRadius: "8px", padding: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#60a5fa", fontWeight: 700, textTransform: "uppercase" }}>Washing Method</span>
                  <p style={{ margin: "4px 0 0 0", fontSize: "0.95rem", color: "#f8fafc" }}>
                    {scanLabelMutation.data.parsed.washingMethod} ({scanLabelMutation.data.parsed.waterTemperature})
                  </p>
                </div>

                <div style={{ background: "#1f2937", borderRadius: "8px", padding: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: 700, textTransform: "uppercase" }}>Drying & Ironing</span>
                  <p style={{ margin: "4px 0 0 0", fontSize: "0.95rem", color: "#f8fafc" }}>
                    {scanLabelMutation.data.parsed.dryingInstruction} · {scanLabelMutation.data.parsed.ironingInstruction}
                  </p>
                </div>

                <div style={{ background: "#1f2937", borderRadius: "8px", padding: "14px" }}>
                  <span style={{ fontSize: "0.75rem", color: "#f59e0b", fontWeight: 700, textTransform: "uppercase" }}>Bleaching & Dry Clean</span>
                  <p style={{ margin: "4px 0 0 0", fontSize: "0.95rem", color: "#f8fafc" }}>
                    {scanLabelMutation.data.parsed.bleachInstruction} · {scanLabelMutation.data.parsed.dryCleanInstruction}
                  </p>
                </div>

                {/* Symbols Detected */}
                {scanLabelMutation.data.parsed.detectedSymbols.length > 0 && (
                  <div>
                    <span style={{ fontSize: "0.8rem", color: "#cbd5e1", display: "block", marginBottom: "8px" }}>
                      Detected Symbols ({scanLabelMutation.data.parsed.detectedSymbols.length}):
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {scanLabelMutation.data.parsed.detectedSymbols.map((sym: any, i: number) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.82rem", color: "#94a3b8" }}>
                          <CheckCircle2 size={14} color="#10b981" />
                          <strong style={{ color: "#e2e8f0" }}>{sym.name}:</strong> {sym.humanMeaning}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "40px 20px", color: "#64748b" }}>
                <Info size={32} style={{ marginBottom: "10px" }} />
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  Select a garment on the left and upload a label photo to inspect extracted symbols.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AI STAIN REMOVAL ASSISTANT (MODULE 06) */}
      {activeTab === "stains" && (
        <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "24px" }}>
          {/* Inputs Panel */}
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "12px", padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ margin: 0, color: "#f8fafc" }}>Stain Identification</h3>

            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                Select Stain Type:
              </label>
              <select
                value={stainType}
                onChange={(e) => setStainType(e.target.value)}
                style={{
                  width: "100%",
                  background: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  padding: "10px",
                  color: "#f8fafc",
                  fontSize: "0.88rem",
                }}
              >
                {STAIN_TYPES.map((stain) => (
                  <option key={stain.id} value={stain.id}>
                    {stain.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                Fabric of Garment:
              </label>
              <select
                value={stainFabric}
                onChange={(e) => setStainFabric(e.target.value)}
                style={{
                  width: "100%",
                  background: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "8px",
                  padding: "10px",
                  color: "#f8fafc",
                  fontSize: "0.88rem",
                }}
              >
                {COMMON_FABRICS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", marginTop: "4px" }}>
              <input
                type="checkbox"
                checked={isDriedStain}
                onChange={(e) => setIsDriedStain(e.target.checked)}
              />
              <span style={{ fontSize: "0.84rem", color: "#cbd5e1" }}>
                Stain is already dried (requires pre-soak)
              </span>
            </label>
          </div>

          {/* Stain Instructions Output */}
          {stainGuideQuery.data && (
            <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "12px", padding: "24px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div>
                  <h3 style={{ margin: "0 0 4px 0", color: "#f8fafc" }}>
                    Treatment Guide: {stainGuideQuery.data.stainType}
                  </h3>
                  <span style={{ fontSize: "0.85rem", color: "#60a5fa" }}>
                    Target Fabric: {stainGuideQuery.data.fabricType}
                  </span>
                </div>
                <span
                  style={{
                    background: stainGuideQuery.data.waterTemperature.includes("Cold") ? "rgba(59, 130, 246, 0.2)" : "rgba(245, 158, 11, 0.2)",
                    color: stainGuideQuery.data.waterTemperature.includes("Cold") ? "#93c5fd" : "#fcd34d",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "20px",
                    padding: "4px 12px",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                  }}
                >
                  {stainGuideQuery.data.waterTemperature}
                </span>
              </div>

              {/* Initial Action Alert */}
              <div style={{ background: "rgba(59, 130, 246, 0.1)", borderLeft: "3px solid #3b82f6", padding: "12px 16px", borderRadius: "0 8px 8px 0", color: "#e2e8f0", fontSize: "0.88rem", marginBottom: "20px" }}>
                <strong>Immediate Action:</strong> {stainGuideQuery.data.initialTreatment}
              </div>

              {/* Step by step */}
              <div style={{ marginBottom: "20px" }}>
                <h4 style={{ margin: "0 0 10px 0", color: "#f8fafc", fontSize: "0.95rem" }}>Step-by-Step Cleaning:</h4>
                <ol style={{ margin: 0, paddingLeft: "20px", color: "#cbd5e1", fontSize: "0.88rem", lineHeight: 1.6 }}>
                  {stainGuideQuery.data.stepByStepInstructions.map((step: string, idx: number) => (
                    <li key={idx} style={{ marginBottom: "6px" }}>{step}</li>
                  ))}
                </ol>
              </div>

              {/* Safe Products & Prohibited */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                <div style={{ background: "rgba(16, 185, 129, 0.08)", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "8px", padding: "12px" }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#34d399", textTransform: "uppercase" }}>Recommended Agents</span>
                  <ul style={{ margin: "6px 0 0 0", paddingLeft: "16px", color: "#cbd5e1", fontSize: "0.82rem" }}>
                    {stainGuideQuery.data.recommendedProducts.map((p: string, idx: number) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "8px", padding: "12px" }}>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#f87171", textTransform: "uppercase" }}>Actions to Avoid</span>
                  <ul style={{ margin: "6px 0 0 0", paddingLeft: "16px", color: "#cbd5e1", fontSize: "0.82rem" }}>
                    {stainGuideQuery.data.prohibitedActions.map((p: string, idx: number) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {stainGuideQuery.data.requiresProfessionalCleaning && (
                <div style={{ background: "rgba(245, 158, 11, 0.1)", border: "1px solid rgba(245, 158, 11, 0.3)", borderRadius: "8px", padding: "12px", display: "flex", gap: "10px", alignItems: "center" }}>
                  <AlertTriangle size={18} color="#f59e0b" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: "0.82rem", color: "#fcd34d" }}>
                    Professional dry cleaning strongly advised for this stain/fabric combination to prevent irreversible water ring or fiber distortion.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LIFESPAN & ALERTS (MODULE 07) */}
      {activeTab === "maintenance" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
          {/* Quick Maintenance Logger */}
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "12px", padding: "20px" }}>
            <h3 style={{ margin: "0 0 6px 0", color: "#f8fafc" }}>Log Maintenance Action</h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "0.85rem", color: "#94a3b8" }}>
              Keep track of washing, ironing, and repair dates to optimize clothing longevity.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                  Select Garment:
                </label>
                <select
                  value={scanGarmentId}
                  onChange={(e) => setScanGarmentId(e.target.value)}
                  style={{
                    width: "100%",
                    background: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    padding: "10px",
                    color: "#f8fafc",
                    fontSize: "0.88rem",
                  }}
                >
                  <option value="">-- Choose garment --</option>
                  {wardrobeCareQuery.data?.map(({ garment }: any) => (
                    <option key={garment.id} value={garment.id}>
                      {garment.name} ({garment.condition})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                  Action Performed:
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {(["wash", "iron", "repair"] as const).map((action) => (
                    <button
                      key={action}
                      type="button"
                      onClick={() => setMaintenanceAction(action)}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "6px",
                        border: "1px solid",
                        borderColor: maintenanceAction === action ? "#3b82f6" : "#374151",
                        background: maintenanceAction === action ? "rgba(59, 130, 246, 0.2)" : "#1f2937",
                        color: maintenanceAction === action ? "#ffffff" : "#94a3b8",
                        fontSize: "0.82rem",
                        textTransform: "capitalize",
                        cursor: "pointer",
                      }}
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                  Current Condition Status:
                </label>
                <select
                  value={maintenanceCondition}
                  onChange={(e) => setMaintenanceCondition(e.target.value)}
                  style={{
                    width: "100%",
                    background: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    padding: "10px",
                    color: "#f8fafc",
                    fontSize: "0.88rem",
                  }}
                >
                  <option value="New">New</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Needs repair">Needs repair</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "#cbd5e1", marginBottom: "6px" }}>
                  Notes (Optional):
                </label>
                <input
                  type="text"
                  placeholder="e.g., Mended pocket seam, soaked in mild vinegar"
                  value={maintenanceNotes}
                  onChange={(e) => setMaintenanceNotes(e.target.value)}
                  style={{
                    width: "100%",
                    background: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                    padding: "10px 12px",
                    color: "#f8fafc",
                    fontSize: "0.85rem",
                  }}
                />
              </div>

              <button
                type="button"
                className="primary-button"
                onClick={() => {
                  if (!scanGarmentId) {
                    toast.error("Please select a garment first");
                    return;
                  }
                  logMaintenanceMutation.mutate({
                    garmentId: scanGarmentId,
                    actionType: maintenanceAction,
                    newCondition: maintenanceCondition,
                    notes: maintenanceNotes,
                  });
                }}
                disabled={logMaintenanceMutation.isPending}
                style={{ padding: "10px", marginTop: "6px" }}
              >
                {logMaintenanceMutation.isPending ? "Logging..." : "Confirm Maintenance Log"}
              </button>
            </div>
          </div>

          {/* Longevity & Storage Best Practices */}
          <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: "12px", padding: "20px" }}>
            <h3 style={{ margin: "0 0 14px 0", color: "#f8fafc" }}>Textile Longevity Guidelines</h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ background: "#1f2937", borderRadius: "8px", padding: "12px" }}>
                <strong style={{ display: "block", fontSize: "0.85rem", color: "#f8fafc", marginBottom: "4px" }}>
                  Jeans & Denim Longevity
                </strong>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#94a3b8", lineHeight: 1.4 }}>
                  Wash every 5 to 10 wears only. Spot clean small stains and freeze/air-out to eliminate bacteria without washing out indigo dyes.
                </p>
              </div>

              <div style={{ background: "#1f2937", borderRadius: "8px", padding: "12px" }}>
                <strong style={{ display: "block", fontSize: "0.85rem", color: "#f8fafc", marginBottom: "4px" }}>
                  Knitwear & Wool Protection
                </strong>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#94a3b8", lineHeight: 1.4 }}>
                  Always store folded flat. Hanging wool garments causes heavy gravity distortion across the shoulders. Store with natural cedar.
                </p>
              </div>

              <div style={{ background: "#1f2937", borderRadius: "8px", padding: "12px" }}>
                <strong style={{ display: "block", fontSize: "0.85rem", color: "#f8fafc", marginBottom: "4px" }}>
                  Preserving Dark & Black Colors
                </strong>
                <p style={{ margin: 0, fontSize: "0.8rem", color: "#94a3b8", lineHeight: 1.4 }}>
                  Always turn black and dark garments inside out before washing in cold water. Dry in shade away from direct UV bleaching.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL MODAL / DRAWER FOR SELECTED GARMENT */}
      {selectedCareProfileQuery.data && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.75)",
            backdropFilter: "blur(4px)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setSelectedGarmentId(null)}
        >
          <div
            style={{
              background: "#111827",
              border: "1px solid #374151",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "700px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
              <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
                {selectedCareProfileQuery.data.garment.imageUrl && (
                  <img
                    src={selectedCareProfileQuery.data.garment.imageUrl}
                    alt={selectedCareProfileQuery.data.garment.name}
                    style={{ width: "60px", height: "60px", objectFit: "cover", borderRadius: "8px" }}
                  />
                )}
                <div>
                  <h3 style={{ margin: "0 0 4px 0", color: "#f8fafc" }}>
                    {selectedCareProfileQuery.data.garment.name}
                  </h3>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <span style={{ fontSize: "0.8rem", color: "#60a5fa" }}>
                      Fabric: {selectedCareProfileQuery.data.carePlan.fabric.value}
                    </span>
                    <span style={{ fontSize: "0.72rem", background: "rgba(255,255,255,0.1)", color: "#cbd5e1", padding: "2px 8px", borderRadius: "10px" }}>
                      Source: {selectedCareProfileQuery.data.carePlan.fabric.source}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedGarmentId(null)}
                style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Care Directives Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "20px" }}>
              <div style={{ background: "#1f2937", borderRadius: "10px", padding: "14px" }}>
                <span style={{ fontSize: "0.75rem", color: "#60a5fa", fontWeight: 700, textTransform: "uppercase" }}>Washing Method & Temp</span>
                <p style={{ margin: "6px 0 0 0", color: "#f8fafc", fontSize: "0.92rem", fontWeight: 600 }}>
                  {selectedCareProfileQuery.data.carePlan.washing.method}
                </p>
                <small style={{ color: "#94a3b8" }}>
                  Water Temp: {selectedCareProfileQuery.data.carePlan.washing.temperature}
                </small>
              </div>

              <div style={{ background: "#1f2937", borderRadius: "10px", padding: "14px" }}>
                <span style={{ fontSize: "0.75rem", color: "#34d399", fontWeight: 700, textTransform: "uppercase" }}>Drying Directive</span>
                <p style={{ margin: "6px 0 0 0", color: "#f8fafc", fontSize: "0.92rem", fontWeight: 600 }}>
                  {selectedCareProfileQuery.data.carePlan.drying.method}
                </p>
                <small style={{ color: "#94a3b8" }}>
                  {selectedCareProfileQuery.data.carePlan.drying.canTumbleDry ? "Tumble dry safe" : "Avoid machine drying"}
                </small>
              </div>

              <div style={{ background: "#1f2937", borderRadius: "10px", padding: "14px" }}>
                <span style={{ fontSize: "0.75rem", color: "#f59e0b", fontWeight: 700, textTransform: "uppercase" }}>Ironing Guidance</span>
                <p style={{ margin: "6px 0 0 0", color: "#f8fafc", fontSize: "0.92rem", fontWeight: 600 }}>
                  {selectedCareProfileQuery.data.carePlan.ironing.allowed ? selectedCareProfileQuery.data.carePlan.ironing.temperature : "Do Not Iron"}
                </p>
                <small style={{ color: "#94a3b8" }}>
                  {selectedCareProfileQuery.data.carePlan.ironing.instructions}
                </small>
              </div>

              <div style={{ background: "#1f2937", borderRadius: "10px", padding: "14px" }}>
                <span style={{ fontSize: "0.75rem", color: "#a78bfa", fontWeight: 700, textTransform: "uppercase" }}>Storage & Frequency</span>
                <p style={{ margin: "6px 0 0 0", color: "#f8fafc", fontSize: "0.92rem", fontWeight: 600 }}>
                  Store: {selectedCareProfileQuery.data.carePlan.maintenance.storageType === "fold" ? "Fold Flat" : "Hang on Hanger"}
                </p>
                <small style={{ color: "#94a3b8" }}>
                  {selectedCareProfileQuery.data.carePlan.maintenance.washFrequency}
                </small>
              </div>
            </div>

            {/* Precautions List */}
            <div style={{ background: "rgba(15, 23, 42, 0.6)", borderRadius: "10px", padding: "14px", marginBottom: "20px" }}>
              <span style={{ fontSize: "0.8rem", color: "#f8fafc", fontWeight: 600, display: "block", marginBottom: "8px" }}>
                Washing Precautions:
              </span>
              <ul style={{ margin: 0, paddingLeft: "18px", color: "#cbd5e1", fontSize: "0.82rem", lineHeight: 1.5 }}>
                {selectedCareProfileQuery.data.carePlan.washing.precautions.map((prec: string, idx: number) => (
                  <li key={idx}>{prec}</li>
                ))}
              </ul>
            </div>

            {/* Quick Manual Fabric Correction */}
            <div style={{ borderTop: "1px solid #1f2937", paddingTop: "16px", marginTop: "16px" }}>
              <span style={{ fontSize: "0.82rem", color: "#94a3b8", display: "block", marginBottom: "8px" }}>
                Manual Fabric Correction:
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <select
                  defaultValue={selectedCareProfileQuery.data.carePlan.fabric.value}
                  id="fabricCorrectionSelect"
                  style={{
                    flex: 1,
                    background: "#1f2937",
                    border: "1px solid #374151",
                    borderRadius: "6px",
                    padding: "8px",
                    color: "#f8fafc",
                    fontSize: "0.85rem",
                  }}
                >
                  {COMMON_FABRICS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    const el = document.getElementById("fabricCorrectionSelect") as HTMLSelectElement;
                    if (el && el.value) {
                      saveCareProfileMutation.mutate({
                        garmentId: selectedCareProfileQuery.data.garment.id,
                        fabric: el.value,
                        fabricSource: "user_confirmed",
                      });
                    }
                  }}
                  disabled={saveCareProfileMutation.isPending}
                  style={{ padding: "8px 16px" }}
                >
                  Save Fabric
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
