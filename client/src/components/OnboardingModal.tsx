import React, { useState } from "react";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  X,
  Palette,
  Ruler,
  Shirt,
  Layers3,
  CalendarDays,
  Droplets,
  Bell,
  HeartHandshake,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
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

const COLOR_OPTIONS = [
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
];

export default function OnboardingModal({ isOpen, onClose, onComplete }: OnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedStyles, setSelectedStyles] = useState<string[]>(["Casual", "Smart casual"]);
  const [preferredColors, setPreferredColors] = useState<string[]>(["Navy", "White"]);
  const [avoidedColors, setAvoidedColors] = useState<string[]>([]);
  const [preferredFits, setPreferredFits] = useState<string[]>(["Regular"]);
  const [preferredOccasions, setPreferredOccasions] = useState<string[]>(["Daily wear", "Office"]);
  const [machineWash, setMachineWash] = useState(true);
  const [handWashDelicates, setHandWashDelicates] = useState(true);
  const [ecoMode, setEcoMode] = useState(true);
  const [preferredDays, setPreferredDays] = useState<string[]>(["Sunday", "Wednesday"]);
  const [notifyLaundry, setNotifyLaundry] = useState(true);
  const [notifyCare, setNotifyCare] = useState(true);
  const [notifyOutfits, setNotifyOutfits] = useState(true);

  const savePreferences = trpc.personalization.savePreferences.useMutation();
  const saveStep = trpc.personalization.saveOnboardingStep.useMutation();
  const finishOnboarding = trpc.personalization.completeOnboarding.useMutation();
  const utils = trpc.useUtils();

  if (!isOpen) return null;

  const handleNext = async (skip = false) => {
    try {
      if (currentStep < 10) {
        await saveStep.mutateAsync({
          currentStep: currentStep + 1,
          isCompleted: false,
        });
        setCurrentStep(prev => prev + 1);
      } else {
        // Final completion: commit preferences and mark done
        await savePreferences.mutateAsync({
          fashionStyles: selectedStyles,
          preferredColors,
          avoidedColors,
          preferredFits,
          preferredOccasions,
          clothingCarePreferences: {
            machineWash,
            handWashDelicates,
            ecoMode,
            preferredDays,
          },
          currency: "INR",
          measurementUnit: "metric",
          timezone: "Asia/Kolkata",
          personalizationEnabled: true,
        });

        await finishOnboarding.mutateAsync({});
        utils.personalization.getPreferences.invalidate();
        utils.personalization.getOnboarding.invalidate();
        utils.dashboard.summary.invalidate();
        toast.success("Welcome! Your personalized fashion intelligence is now active.");
        onComplete();
        onClose();
      }
    } catch {
      // Allow progression even if offline
      if (currentStep < 10) setCurrentStep(prev => prev + 1);
      else {
        onComplete();
        onClose();
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(prev => prev - 1);
  };

  const toggleItem = (list: string[], setList: (l: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter(i => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header with progress */}
        <div className="p-6 border-b border-border bg-muted/20 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                Step {currentStep} of 10
              </span>
              <span className="text-xs text-muted-foreground">Personalized Onboarding</span>
            </div>
            <div className="w-48 bg-muted h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-300 rounded-full"
                style={{ width: `${(currentStep / 10) * 100}%` }}
              />
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
            title="Complete later"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 md:p-8 overflow-y-auto flex-1 text-card-foreground">
          {/* STEP 1: WELCOME */}
          {currentStep === 1 && (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-4 border border-primary/20 shadow-inner">
                <Sparkles className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Welcome to THREADSENSE AI</h2>
              <p className="text-muted-foreground max-w-md mx-auto text-sm leading-relaxed">
                Your personal fashion, digital wardrobe, styling, and clothing-care intelligence platform.
                We help you organize what you already own, dress confidently, and care for garments sustainably.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 text-left">
                <div className="p-4 rounded-xl border border-border bg-card/60">
                  <Layers3 className="w-5 h-5 text-primary mb-2" />
                  <h4 className="text-sm font-semibold">Digital Closet</h4>
                  <p className="text-xs text-muted-foreground mt-1">Track fabrics, colors, wears, and condition.</p>
                </div>
                <div className="p-4 rounded-xl border border-border bg-card/60">
                  <Shirt className="w-5 h-5 text-indigo-500 mb-2" />
                  <h4 className="text-sm font-semibold">Smart Styling</h4>
                  <p className="text-xs text-muted-foreground mt-1">Get weather-aware combinations from real items.</p>
                </div>
                <div className="p-4 rounded-xl border border-border bg-card/60">
                  <Droplets className="w-5 h-5 text-cyan-500 mb-2" />
                  <h4 className="text-sm font-semibold">Intelligent Care</h4>
                  <p className="text-xs text-muted-foreground mt-1">Fabric-based laundry loads & gentle cycles.</p>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: DIGITAL WARDROBE INTRO */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                  <Layers3 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Your Digital Wardrobe</h3>
                  <p className="text-xs text-muted-foreground">The central source of truth for your actual clothing collection</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed pt-2">
                Unlike generic fashion apps that ask you to buy new clothes, THREADSENSE AI connects your actual
                wardrobe items. You can upload photos of your shirts, trousers, jackets, and shoes.
              </p>
              <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-start gap-2.5 text-xs text-card-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>AI classifies fabric, weave, primary color, pattern, and occasion automatically.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-card-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Garments currently in the laundry basket are automatically excluded from outfit picks.</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs text-card-foreground">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Full user control: edit any attribute, add purchase price, or archive dormant items anytime.</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: COLOUR PROFILE (OPTIONAL) */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500">
                    <Palette className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Personal Colour Profile</h3>
                    <p className="text-xs text-muted-foreground">Discover shades that complement your natural undertones</p>
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium">Optional</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Select your preferred base colors and any colors you prefer to avoid:
              </p>
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preferred Colors</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {COLOR_OPTIONS.map(c => {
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
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Colors to Avoid</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {COLOR_OPTIONS.map(c => {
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
              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Face photos are 100% optional. We never require biometric selfie uploads.</span>
              </div>
            </div>
          )}

          {/* STEP 4: BODY & FIT PREFERENCES (OPTIONAL) */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500">
                    <Ruler className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Body & Fit Preferences</h3>
                    <p className="text-xs text-muted-foreground">How do you prefer your garments to drape?</p>
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-medium">Optional</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Choose the fit silhouettes you feel most comfortable in. Zero mandatory measurements required.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {FIT_OPTIONS.map(fit => {
                  const active = preferredFits.includes(fit);
                  return (
                    <button
                      key={fit}
                      onClick={() => toggleItem(preferredFits, setPreferredFits, fit)}
                      className={`p-3 rounded-xl border text-left text-sm font-medium transition-all ${
                        active
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-card border-border hover:border-primary/50 text-card-foreground"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{fit}</span>
                        {active && <Check className="w-4 h-4 text-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 5: FASHION STYLES */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-pink-500/10 text-pink-500">
                  <Shirt className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Signature Fashion Aesthetics</h3>
                  <p className="text-xs text-muted-foreground">Select styles that match your everyday personality</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {STYLES_OPTIONS.map(style => {
                  const active = selectedStyles.includes(style);
                  return (
                    <button
                      key={style}
                      onClick={() => toggleItem(selectedStyles, setSelectedStyles, style)}
                      className={`p-3 rounded-xl border text-left text-sm font-medium transition-all ${
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border hover:border-primary/50 text-card-foreground"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{style}</span>
                        {active && <Check className="w-4 h-4" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 6: CATEGORIES */}
          {currentStep === 6 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500">
                  <Layers3 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Primary Wardrobe Categories</h3>
                  <p className="text-xs text-muted-foreground">What pieces form the backbone of your rotation?</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {[
                  { name: "Upper Wear", desc: "Shirts, T-shirts, Polo, Sweaters, Hoodies" },
                  { name: "Lower Wear", desc: "Jeans, Trousers, Chinos, Shorts, Cargo" },
                  { name: "Outerwear", desc: "Jackets, Blazers, Coats, Overcoats" },
                  { name: "Footwear", desc: "Sneakers, Boots, Loafers, Formals, Sandals" },
                  { name: "Ethnic / Traditional", desc: "Kurtas, Nehru jackets, Festive wear" },
                  { name: "Accessories", desc: "Watches, Belts, Sunglasses, Bags" },
                ].map(cat => (
                  <div key={cat.name} className="p-3.5 rounded-xl border border-border bg-card/60">
                    <h5 className="text-sm font-semibold">{cat.name}</h5>
                    <p className="text-xs text-muted-foreground mt-0.5">{cat.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 7: OCCASIONS */}
          {currentStep === 7 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <CalendarDays className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Daily Routines & Occasions</h3>
                  <p className="text-xs text-muted-foreground">Tell us where you dress up most often</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                {OCCASIONS_OPTIONS.map(occ => {
                  const active = preferredOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      onClick={() => toggleItem(preferredOccasions, setPreferredOccasions, occ)}
                      className={`p-3 rounded-xl border text-left text-sm font-medium transition-all ${
                        active
                          ? "bg-primary/10 border-primary text-primary"
                          : "bg-card border-border hover:border-primary/50 text-card-foreground"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{occ}</span>
                        {active && <Check className="w-4 h-4 text-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 8: CLOTHING CARE & LAUNDRY HABITS */}
          {currentStep === 8 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-500">
                  <Droplets className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Clothing-Care Habits</h3>
                  <p className="text-xs text-muted-foreground">Smart settings for automated laundry load planning</p>
                </div>
              </div>
              <div className="space-y-3 pt-2">
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold block">Personal Washing Machine</span>
                    <span className="text-xs text-muted-foreground">Allow bundling compatible garments into automated wash loads</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={machineWash}
                    onChange={e => setMachineWash(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold block">Eco-Wash Priority (30°C / Cold)</span>
                    <span className="text-xs text-muted-foreground">Prioritizes fabric preservation and lower energy consumption</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={ecoMode}
                    onChange={e => setEcoMode(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold block">Separate Delicates & Hand Wash</span>
                    <span className="text-xs text-muted-foreground">Protects silk, wool, and embroidery from high-friction garments like denim</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={handWashDelicates}
                    onChange={e => setHandWashDelicates(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 9: NOTIFICATIONS & REMINDERS */}
          {currentStep === 9 && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                  <Bell className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Smart Reminders & Alerts</h3>
                  <p className="text-xs text-muted-foreground">Only real, scheduled notifications when relevant</p>
                </div>
              </div>
              <div className="space-y-3 pt-2">
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold block">Laundry Cycle Reminders</span>
                    <span className="text-xs text-muted-foreground">Alerts when clothes are ready for drying or ironing</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyLaundry}
                    onChange={e => setNotifyLaundry(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold block">Garment Wear & Care Alerts</span>
                    <span className="text-xs text-muted-foreground">Notifies when garments worn 3+ times need maintenance</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyCare}
                    onChange={e => setNotifyCare(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </label>
                <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold block">Weekly Outfit Suggestions</span>
                    <span className="text-xs text-muted-foreground">Personalized combinations for upcoming planned occasions</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifyOutfits}
                    onChange={e => setNotifyOutfits(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded"
                  />
                </label>
              </div>
            </div>
          )}

          {/* STEP 10: COMPLETION */}
          {currentStep === 10 && (
            <div className="space-y-4 text-center py-4">
              <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-500/20 shadow-inner">
                <HeartHandshake className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">You're All Set!</h2>
              <p className="text-muted-foreground max-w-md mx-auto text-sm leading-relaxed">
                Your personalized fashion assistant is ready. You can explore your unified dashboard,
                digitize your wardrobe, or generate personalized looks right away.
              </p>
              <div className="p-4 rounded-xl border border-border bg-muted/30 max-w-sm mx-auto text-xs text-left space-y-1.5 text-card-foreground">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Styles:</span>
                  <span className="font-semibold">{selectedStyles.slice(0, 3).join(", ")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Colors:</span>
                  <span className="font-semibold">{preferredColors.join(", ") || "All"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fit:</span>
                  <span className="font-semibold">{preferredFits.join(", ")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Eco-Care Mode:</span>
                  <span className="font-semibold text-emerald-500">{ecoMode ? "Enabled (Cold)" : "Standard"}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer controls */}
        <div className="p-6 border-t border-border bg-muted/20 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              onClick={handleBack}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-border hover:bg-muted text-card-foreground transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {currentStep > 1 && currentStep < 10 && (
              <button
                onClick={() => handleNext(true)}
                className="px-4 py-2 rounded-xl text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Skip Step
              </button>
            )}
            <button
              onClick={() => handleNext(false)}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-all"
            >
              <span>{currentStep === 10 ? "Launch Dashboard" : "Continue"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
