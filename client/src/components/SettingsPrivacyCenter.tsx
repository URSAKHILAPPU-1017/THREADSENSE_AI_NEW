import React, { useState, useEffect } from "react";
import {
  Settings,
  Shield,
  Palette,
  Ruler,
  Shirt,
  Bell,
  Download,
  Trash2,
  RotateCcw,
  Check,
  AlertTriangle,
  Info,
  CheckCircle2,
  Lock,
  Globe,
  Sliders,
  Droplets,
  Leaf,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface SettingsPrivacyCenterProps {
  userId?: string;
  onOpenOnboarding?: () => void;
}

const STYLES_OPTIONS = [
  "Casual",
  "Minimalist",
  "Streetwear",
  "Smart casual",
  "Formal",
  "Traditional",
  "Ethnic",
  "Indo-Western",
  "Classic",
  "Vintage",
  "Sporty",
  "Elegant",
];

const FIT_OPTIONS = ["Slim", "Regular", "Relaxed", "Oversized", "Loose", "Tailored"];

const OCCASIONS_OPTIONS = [
  "College",
  "Daily wear",
  "Office",
  "Interviews",
  "Meetings",
  "Parties",
  "Weddings",
  "Festivals",
  "Travel",
  "Special occasions",
];

const COLOR_PALETTE = [
  { name: "Navy", hex: "#1e3a8a" },
  { name: "White", hex: "#ffffff" },
  { name: "Black", hex: "#0f172a" },
  { name: "Olive", hex: "#4d7c0f" },
  { name: "Burgundy", hex: "#831843" },
  { name: "Beige", hex: "#d6d3d1" },
  { name: "Pastel Blue", hex: "#93c5fd" },
  { name: "Charcoal", hex: "#334155" },
  { name: "Rust / Terracotta", hex: "#c2410c" },
  { name: "Emerald Green", hex: "#047857" },
  { name: "Mustard Yellow", hex: "#ca8a04" },
  { name: "Lavender", hex: "#c084fc" },
];

export default function SettingsPrivacyCenter({ userId = "guest", onOpenOnboarding }: SettingsPrivacyCenterProps) {
  const [activeTab, setActiveTab] = useState<"preferences" | "privacy" | "account" | "notifications">("preferences");

  const preferencesQuery = trpc.personalization.getPreferences.useQuery({ userId });
  const privacyQuery = trpc.personalization.getPrivacySettings.useQuery({ userId });
  const savePreferences = trpc.personalization.savePreferences.useMutation();
  const resetPreferences = trpc.personalization.resetPreferences.useMutation();
  const updatePrivacy = trpc.personalization.updatePrivacySettings.useMutation();
  const exportData = trpc.personalization.exportData.useMutation();
  const deleteOptionalData = trpc.personalization.deleteOptionalData.useMutation();
  const utils = trpc.useUtils();

  // Form states
  const [personalizationEnabled, setPersonalizationEnabled] = useState(true);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [preferredColors, setPreferredColors] = useState<string[]>([]);
  const [avoidedColors, setAvoidedColors] = useState<string[]>([]);
  const [preferredFits, setPreferredFits] = useState<string[]>([]);
  const [preferredOccasions, setPreferredOccasions] = useState<string[]>([]);
  const [currency, setCurrency] = useState("INR");
  const [measurementUnit, setMeasurementUnit] = useState("metric");
  const [timezone, setTimezone] = useState("Asia/Kolkata");

  // Privacy states
  const [facePhotoConsent, setFacePhotoConsent] = useState(false);
  const [bodyProfileConsent, setBodyProfileConsent] = useState(true);
  const [imageRetentionDays, setImageRetentionDays] = useState(90);
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [aiProcessingConsent, setAiProcessingConsent] = useState(true);

  // Modals
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletionResults, setDeletionResults] = useState<{ deleted: string[]; preserved: string[] } | null>(null);

  // Sync loaded preferences
  useEffect(() => {
    if (preferencesQuery.data) {
      const p = preferencesQuery.data;
      setPersonalizationEnabled(p.personalizationEnabled === 1);
      setCurrency(p.currency || "INR");
      setMeasurementUnit(p.measurementUnit || "metric");
      setTimezone(p.timezone || "Asia/Kolkata");
      try {
        if (p.fashionStyles) setSelectedStyles(JSON.parse(p.fashionStyles));
        if (p.preferredColors) setPreferredColors(JSON.parse(p.preferredColors));
        if (p.avoidedColors) setAvoidedColors(JSON.parse(p.avoidedColors));
        if (p.preferredFits) setPreferredFits(JSON.parse(p.preferredFits));
        if (p.preferredOccasions) setPreferredOccasions(JSON.parse(p.preferredOccasions));
      } catch {
        // ignore JSON parse error
      }
    }
  }, [preferencesQuery.data]);

  // Sync loaded privacy
  useEffect(() => {
    if (privacyQuery.data) {
      const s = privacyQuery.data;
      setFacePhotoConsent(s.facePhotoConsent === 1);
      setBodyProfileConsent(s.bodyProfileConsent === 1);
      setImageRetentionDays(s.imageRetentionDays || 90);
      setAnalyticsConsent(s.analyticsConsent === 1);
      setAiProcessingConsent(s.aiProcessingConsent === 1);
    }
  }, [privacyQuery.data]);

  const toggleItem = (list: string[], setList: (l: string[]) => void, item: string) => {
    if (list.includes(item)) setList(list.filter(i => i !== item));
    else setList([...list, item]);
  };

  const handleSavePreferences = async () => {
    try {
      await savePreferences.mutateAsync({
        userId,
        fashionStyles: selectedStyles,
        preferredColors,
        avoidedColors,
        preferredFits,
        preferredOccasions,
        currency,
        measurementUnit,
        timezone,
        personalizationEnabled,
      });
      utils.personalization.getPreferences.invalidate();
      utils.dashboard.summary.invalidate();
      toast.success("Preferences updated successfully.");
    } catch {
      toast.error("Failed to save preferences.");
    }
  };

  const handleSavePrivacy = async () => {
    try {
      await updatePrivacy.mutateAsync({
        userId,
        facePhotoConsent,
        bodyProfileConsent,
        imageRetentionDays,
        analyticsConsent,
        aiProcessingConsent,
      });
      utils.personalization.getPrivacySettings.invalidate();
      toast.success("Privacy settings updated.");
    } catch {
      toast.error("Failed to update privacy settings.");
    }
  };

  const handleResetPreferences = async () => {
    if (confirm("Reset all fashion, color, and fit preferences to sensible defaults?")) {
      try {
        await resetPreferences.mutateAsync({ userId });
        utils.personalization.getPreferences.invalidate();
        utils.dashboard.summary.invalidate();
        toast.success("Preferences reset to defaults.");
      } catch {
        toast.error("Failed to reset preferences.");
      }
    }
  };

  const handleExportData = async () => {
    try {
      const data = await exportData.mutateAsync({ userId });
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `threadsense-data-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Complete JSON data export downloaded.");
    } catch {
      toast.error("Data export failed.");
    }
  };

  const handleDeleteOptionalData = async () => {
    try {
      const res = await deleteOptionalData.mutateAsync({ userId });
      setDeletionResults(res);
      setShowDeleteConfirm(false);
      utils.personalization.getPreferences.invalidate();
      utils.personalization.getPrivacySettings.invalidate();
      utils.colourProfile.getProfile.invalidate();
      utils.bodyProfile.getProfile.invalidate();
      utils.virtualStyling.getAvatarProfile.invalidate();
      toast.success("Optional personal data successfully removed.");
    } catch {
      toast.error("Failed to delete optional personal data.");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 md:p-8 rounded-2xl border border-border bg-gradient-to-br from-card to-muted/30 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shadow-inner">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight">User Settings & Privacy Control Center</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Centralized management of your styling preferences, privacy consents, and data export.
              </p>
            </div>
          </div>
          {onOpenOnboarding && (
            <button
              onClick={onOpenOnboarding}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-muted text-card-foreground transition-colors shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Re-run Onboarding Wizard
            </button>
          )}
        </div>

        {/* Tab selection */}
        <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-border">
          {[
            { id: "preferences", label: "Styling Preferences", icon: Sliders },
            { id: "privacy", label: "Privacy & Data Rights", icon: Shield },
            { id: "account", label: "Account & Regional", icon: Globe },
            { id: "notifications", label: "Notification Rules", icon: Bell },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                  active
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-card border-border hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: STYLING PREFERENCES */}
      {activeTab === "preferences" && (
        <div className="space-y-6">
          {/* Master Personalization Switch */}
          <div className="p-5 rounded-2xl border border-border bg-card flex items-center justify-between">
            <div className="space-y-0.5 pr-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">Enable Smart Personalization</span>
                {personalizationEnabled && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    Active
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                When enabled, outfit recommendations adapt to your selected styles, favored colors, and avoided colors.
                Disabling returns recommendations to neutral wardrobe-only ranking.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={personalizationEnabled}
                onChange={e => setPersonalizationEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          {/* Signature Aesthetics */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4">
            <div className="flex items-center gap-2">
              <Shirt className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Preferred Fashion Styles</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {STYLES_OPTIONS.map(style => {
                const active = selectedStyles.includes(style);
                return (
                  <button
                    key={style}
                    onClick={() => toggleItem(selectedStyles, setSelectedStyles, style)}
                    className={`p-3 rounded-xl border text-xs font-medium text-left transition-all ${
                      active
                        ? "bg-primary/10 border-primary text-primary"
                        : "bg-card border-border hover:border-primary/50 text-card-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{style}</span>
                      {active && <Check className="w-3.5 h-3.5 text-primary" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Preferences */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Color Intelligence Tuning</h3>
            </div>

            <div>
              <label className="text-xs font-semibold text-card-foreground block mb-2">Preferred Shades (Prioritized in Recommendations)</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTE.map(c => {
                  const active = preferredColors.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      onClick={() => toggleItem(preferredColors, setPreferredColors, c.name)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border hover:border-primary/50 text-card-foreground"
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full border border-black/20" style={{ backgroundColor: c.hex }} />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <label className="text-xs font-semibold text-card-foreground block mb-2">Avoided Shades (Penalized or Filtered Out)</label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PALETTE.map(c => {
                  const active = avoidedColors.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      onClick={() => toggleItem(avoidedColors, setAvoidedColors, c.name)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                        active
                          ? "bg-destructive text-destructive-foreground border-destructive"
                          : "bg-card border-border hover:border-destructive/50 text-card-foreground"
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full border border-black/20" style={{ backgroundColor: c.hex }} />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Fit & Occasion */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-border bg-card space-y-3">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-purple-500" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Preferred Fits</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {FIT_OPTIONS.map(fit => {
                  const active = preferredFits.includes(fit);
                  return (
                    <button
                      key={fit}
                      onClick={() => toggleItem(preferredFits, setPreferredFits, fit)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${
                        active
                          ? "bg-purple-500/10 border-purple-500 text-purple-500"
                          : "bg-card border-border hover:border-purple-500/50 text-card-foreground"
                      }`}
                    >
                      {fit}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-card space-y-3">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Frequent Occasions</h3>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {OCCASIONS_OPTIONS.slice(0, 6).map(occ => {
                  const active = preferredOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      onClick={() => toggleItem(preferredOccasions, setPreferredOccasions, occ)}
                      className={`p-2.5 rounded-xl border text-xs font-medium text-left transition-all ${
                        active
                          ? "bg-emerald-500/10 border-emerald-500 text-emerald-500"
                          : "bg-card border-border hover:border-emerald-500/50 text-card-foreground"
                      }`}
                    >
                      {occ}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={handleResetPreferences}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted border border-border transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Defaults
            </button>
            <button
              onClick={handleSavePreferences}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-all"
            >
              <Check className="w-4 h-4" />
              Save Styling Preferences
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: PRIVACY & DATA RIGHTS */}
      {activeTab === "privacy" && (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Privacy-First Architecture</h3>
                <p className="text-xs text-muted-foreground">
                  THREADSENSE AI does not train public models on your photos, never forces biometric uploads, and provides genuine data deletion.
                </p>
              </div>
            </div>
          </div>

          {/* Consents list */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Consent & Permissions</h4>

            <div className="space-y-4 divide-y divide-border">
              <div className="flex items-start justify-between pt-3">
                <div className="pr-4">
                  <span className="text-sm font-semibold block">Face Photo Processing Consent</span>
                  <span className="text-xs text-muted-foreground">
                    Required only if you choose to scan a portrait for personal colour season analysis. Default is disabled.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={facePhotoConsent}
                  onChange={e => setFacePhotoConsent(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded mt-1 cursor-pointer"
                />
              </div>

              <div className="flex items-start justify-between pt-3">
                <div className="pr-4">
                  <span className="text-sm font-semibold block">Body Fit Profile Consent</span>
                  <span className="text-xs text-muted-foreground">
                    Allows recommendation engine to consider your preferred drape (Slim, Regular, Oversized). Voluntary and non-biometric.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={bodyProfileConsent}
                  onChange={e => setBodyProfileConsent(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded mt-1 cursor-pointer"
                />
              </div>

              <div className="flex items-start justify-between pt-3">
                <div className="pr-4">
                  <span className="text-sm font-semibold block">Anonymous Analytics for Utilization Research</span>
                  <span className="text-xs text-muted-foreground">
                    Contributes aggregated, non-personally identifiable wear statistics to environmental textile impact studies.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsConsent}
                  onChange={e => setAnalyticsConsent(e.target.checked)}
                  className="w-4 h-4 accent-primary rounded mt-1 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-border flex justify-end">
              <button
                onClick={handleSavePrivacy}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                Update Consents
              </button>
            </div>
          </div>

          {/* Data Export & Deletion */}
          <div className="p-6 rounded-2xl border border-border bg-card space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Data Portability & Erasure</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Download className="w-4 h-4 text-primary" />
                  <span>Export All Data (JSON)</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Download a structured copy of your wardrobe, outfits, laundry logs, expenses, and styling preferences.
                </p>
                <button
                  onClick={handleExportData}
                  className="w-full mt-2 py-2 px-4 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-muted text-card-foreground transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download JSON Export
                </button>
              </div>

              <div className="p-4 rounded-xl border border-destructive/20 bg-destructive/5 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Optional Personal Data</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Permanently erases face photos, body measurements, avatar settings, and feedback history while keeping core wardrobe items.
                </p>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full mt-2 py-2 px-4 rounded-xl text-xs font-semibold bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground border border-destructive/30 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Optional Data
                </button>
              </div>
            </div>
          </div>

          {/* Third-party AI Disclosure */}
          <div className="p-5 rounded-2xl border border-border bg-muted/20 text-xs text-muted-foreground space-y-2">
            <div className="flex items-center gap-2 font-semibold text-card-foreground">
              <Info className="w-4 h-4 text-primary" />
              <span>Third-Party AI & Vision Processing Transparency</span>
            </div>
            <p>
              When you upload clothing photos or care labels, images are processed server-side through secure AI APIs for textile recognition and OCR parsing.
              No uploaded personal images are retained by AI models for public model training. You maintain ownership of all wardrobe assets.
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: ACCOUNT & REGIONAL */}
      {activeTab === "account" && (
        <div className="p-6 rounded-2xl border border-border bg-card space-y-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Localization & Regional Settings</h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Currency</label>
              <select
                value={currency}
                onChange={e => setCurrency(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-border bg-background text-sm font-medium"
              >
                <option value="INR">INR (₹ - Indian Rupee)</option>
                <option value="USD">USD ($ - US Dollar)</option>
                <option value="EUR">EUR (€ - Euro)</option>
                <option value="GBP">GBP (£ - British Pound)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Measurement Units</label>
              <select
                value={measurementUnit}
                onChange={e => setMeasurementUnit(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-border bg-background text-sm font-medium"
              >
                <option value="metric">Metric (cm / kg)</option>
                <option value="imperial">Imperial (inches / lbs)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Timezone</label>
              <select
                value={timezone}
                onChange={e => setTimezone(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-border bg-background text-sm font-medium"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                <option value="UTC">UTC (Universal Coordinated Time)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex justify-end">
            <button
              onClick={handleSavePreferences}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-all"
            >
              <Check className="w-4 h-4" />
              Save Account Settings
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: NOTIFICATIONS */}
      {activeTab === "notifications" && (
        <div className="p-6 rounded-2xl border border-border bg-card space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Notification Channels & Triggers</h4>

          <div className="space-y-3">
            {[
              { title: "Laundry Cycle Reminders", desc: "Notify when washing, drying, or ironing tasks require attention" },
              { title: "Clothing Maintenance Alerts", desc: "Suggest laundering for pieces worn 3 or more times" },
              { title: "Dormant Garment Suggestions", desc: "Revitalization tips for pieces unworn in the past 60 days" },
              { title: "Upcoming Planned Outfit Reminders", desc: "Daily morning briefing for outfits planned on your weekly calendar" },
            ].map(item => (
              <label key={item.title} className="flex items-start justify-between p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer">
                <div className="pr-4">
                  <span className="text-sm font-semibold block">{item.title}</span>
                  <span className="text-xs text-muted-foreground">{item.desc}</span>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 accent-primary rounded mt-1" />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* DELETION CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 text-card-foreground">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-bold">Confirm Optional Data Erasure</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              This will permanently delete:
            </p>
            <ul className="text-xs space-y-1.5 list-disc list-inside text-card-foreground bg-muted/40 p-3 rounded-xl">
              <li>Optional portrait photo & facial biometrics</li>
              <li>Body measurements & custom silhouette notes</li>
              <li>3D avatar customization settings</li>
              <li>Past recommendation likes, dislikes & style tuning</li>
            </ul>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Your actual wardrobe garments, recorded wear counts, purchase history, and laundry loads will remain completely safe.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-border hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteOptionalData}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-destructive text-destructive-foreground hover:opacity-90"
              >
                Confirm & Erase Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETION RESULTS MODAL */}
      {deletionResults && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 text-card-foreground">
            <div className="flex items-center gap-3 text-emerald-500">
              <CheckCircle2 className="w-6 h-6" />
              <h3 className="text-lg font-bold">Data Successfully Removed</h3>
            </div>
            <div className="space-y-2 text-xs">
              <span className="font-semibold block text-destructive">Items Erased:</span>
              <ul className="list-disc list-inside space-y-1 bg-destructive/5 p-3 rounded-xl border border-destructive/20 text-muted-foreground">
                {deletionResults.deleted.map(d => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <span className="font-semibold block text-emerald-600 dark:text-emerald-400 pt-2">Items Preserved:</span>
              <ul className="list-disc list-inside space-y-1 bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/20 text-muted-foreground">
                {deletionResults.preserved.map(p => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div className="flex justify-end pt-3">
              <button
                onClick={() => setDeletionResults(null)}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
