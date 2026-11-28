import React, { useState } from "react";
import {
  Leaf,
  TrendingDown,
  TrendingUp,
  DollarSign,
  Shirt,
  Sparkles,
  Recycle,
  HeartHandshake,
  Wrench,
  Calendar,
  Layers3,
  HelpCircle,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Search,
  Filter,
  Send,
  PieChart,
  Tag,
  Clock,
  ShieldCheck,
  Check,
  X,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface Props {
  userName?: string;
  onSelectGarment?: (garment: any) => void;
}

type TabType = "overview" | "utilization" | "cost_per_wear" | "expenses" | "lifecycle" | "style_more" | "assistant";

export default function SustainabilityDashboard({ userName, onSelectGarment }: Props) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  // Cost per wear sorting & search
  const [cpwSort, setCpwSort] = useState<"highest_cpw" | "lowest_cpw" | "most_wears" | "least_wears" | "price">("highest_cpw");
  const [garmentSearch, setGarmentSearch] = useState("");

  // Modals state
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCategory, setExpenseCategory] = useState<"Clothing" | "Footwear" | "Accessories" | "Bags" | "Maintenance" | "Tailoring">("Clothing");
  const [expenseType, setExpenseType] = useState<"purchase" | "repair" | "alteration" | "dry_clean" | "maintenance">("purchase");
  const [expenseBrand, setExpenseBrand] = useState("");
  const [expenseGarmentId, setExpenseGarmentId] = useState("");

  const [priceModalGarment, setPriceModalGarment] = useState<any | null>(null);
  const [priceInput, setPriceInput] = useState("");

  const [disposalModalGarment, setDisposalModalGarment] = useState<any | null>(null);
  const [disposalType, setDisposalType] = useState<"donated" | "recycled" | "discarded">("donated");
  const [disposalDestination, setDisposalDestination] = useState("");
  const [disposalReason, setDisposalReason] = useState("");

  // Assistant query state
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "ai"; text: string; action?: string }>>([
    {
      sender: "ai",
      text: "Hello! I am your Fashion Sustainability & Wardrobe Intelligence Assistant. Ask me how to improve your wardrobe utilization, lower your Cost Per Wear, or restyle underutilized garments.",
    },
  ]);

  // tRPC Queries & Mutations
  const overviewQuery = trpc.sustainability.getOverview.useQuery(undefined, { refetchOnWindowFocus: false });
  const cpwQuery = trpc.sustainability.getCostPerWearList.useQuery({ sortBy: cpwSort }, { refetchOnWindowFocus: false });
  const expensesQuery = trpc.sustainability.getExpenses.useQuery(undefined, { refetchOnWindowFocus: false });
  const disposalsQuery = trpc.sustainability.getDisposals.useQuery(undefined, { refetchOnWindowFocus: false });
  const gapsQuery = trpc.sustainability.getGapAnalysis.useQuery(undefined, { refetchOnWindowFocus: false });
  const sustainableOutfitsQuery = trpc.sustainability.getSustainableOutfits.useQuery(undefined, { refetchOnWindowFocus: false });
  const wardrobeQuery = trpc.wardrobe.list.useQuery(undefined, { refetchOnWindowFocus: false });

  const logWearMutation = trpc.sustainability.logWear.useMutation({
    onSuccess: () => {
      toast.success("Garment wear logged! Wear count updated.");
      overviewQuery.refetch();
      cpwQuery.refetch();
      wardrobeQuery.refetch();
    },
  });

  const updatePriceMutation = trpc.sustainability.updatePurchasePrice.useMutation({
    onSuccess: () => {
      toast.success("Purchase price updated.");
      setPriceModalGarment(null);
      cpwQuery.refetch();
      overviewQuery.refetch();
    },
  });

  const addExpenseMutation = trpc.sustainability.addExpense.useMutation({
    onSuccess: () => {
      toast.success("Expense recorded successfully.");
      setIsExpenseModalOpen(false);
      setExpenseTitle("");
      setExpenseAmount("");
      setExpenseBrand("");
      setExpenseGarmentId("");
      expensesQuery.refetch();
      overviewQuery.refetch();
    },
  });

  const deleteExpenseMutation = trpc.sustainability.deleteExpense.useMutation({
    onSuccess: () => {
      toast.success("Expense deleted.");
      expensesQuery.refetch();
      overviewQuery.refetch();
    },
  });

  const recordDisposalMutation = trpc.sustainability.recordDisposal.useMutation({
    onSuccess: () => {
      toast.success("Garment disposal recorded. Excluded from active recommendations.");
      setDisposalModalGarment(null);
      disposalsQuery.refetch();
      overviewQuery.refetch();
      wardrobeQuery.refetch();
    },
  });

  const assistantMutation = trpc.sustainability.askAssistant.useMutation({
    onSuccess: (data) => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: data.replyMessage,
          action: data.suggestedAction,
        },
      ]);
    },
  });

  const handleSendAssistant = (promptText?: string) => {
    const q = promptText || assistantPrompt;
    if (!q.trim()) return;
    setChatMessages((prev) => [...prev, { sender: "user", text: q }]);
    setAssistantPrompt("");
    assistantMutation.mutate({ prompt: q });
  };

  const overview = overviewQuery.data;
  const cpwList = cpwQuery.data || [];
  const expenses = expensesQuery.data;
  const disposals = disposalsQuery.data || [];
  const gaps = gapsQuery.data || [];
  const sustainableOutfits = sustainableOutfitsQuery.data || [];
  const wardrobe = wardrobeQuery.data || [];

  const currencySymbol = overview?.goals?.currency === "INR" ? "₹" : overview?.goals?.currency === "USD" ? "$" : `${overview?.goals?.currency || "₹"} `;

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-7xl mx-auto pb-16">
      {/* HEADER HERO */}
      <div className="bg-gradient-to-r from-emerald-950/70 via-slate-900 to-teal-950/80 border border-emerald-500/30 rounded-2xl p-6 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-inner">
                <Leaf className="w-6 h-6 animate-pulse" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Sustainability & Wardrobe Analytics
              </h1>
            </div>
            <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
              Understand your clothing habits, maximize wardrobe utilization, track Cost Per Wear, and make sustainable fashion choices grounded in your actual data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab("style_more")}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 transition flex items-center gap-2 text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Style More, Buy Less
            </button>

            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700 transition flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Log Expense
            </button>
          </div>
        </div>

        {/* TOP SUMMARY STATS STRIP */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-400 block font-medium">Wardrobe Utilization</span>
            <span className="text-xl font-bold text-emerald-400 mt-0.5 block">
              {overview?.utilization?.utilizationRate ?? 0}%
            </span>
            <span className="text-[11px] text-slate-500">Active rotation rate</span>
          </div>

          <div>
            <span className="text-slate-400 block font-medium">Active Garments</span>
            <span className="text-xl font-bold text-white mt-0.5 block">
              {overview?.wardrobeCounts?.activeGarments ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">of {overview?.wardrobeCounts?.totalGarments ?? 0} total</span>
          </div>

          <div>
            <span className="text-slate-400 block font-medium">Underutilized Pieces</span>
            <span className="text-xl font-bold text-amber-400 mt-0.5 block">
              {overview?.wardrobeCounts?.underutilizedCount ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Worn ≤ 2 times</span>
          </div>

          <div>
            <span className="text-slate-400 block font-medium">Total Spending</span>
            <span className="text-xl font-bold text-white mt-0.5 block">
              {currencySymbol}{overview?.financials?.totalClothingSpending.toLocaleString() ?? 0}
            </span>
            <span className="text-[11px] text-slate-500">Purchases & care</span>
          </div>

          <div>
            <span className="text-slate-400 block font-medium">Average CPW</span>
            <span className="text-xl font-bold text-teal-300 mt-0.5 block">
              {overview?.financials?.averageCostPerWear ? `${currencySymbol}${overview.financials.averageCostPerWear}` : "N/A"}
            </span>
            <span className="text-[11px] text-slate-500">Per wear average</span>
          </div>

          <div>
            <span className="text-slate-400 block font-medium">Repairs & Disposals</span>
            <span className="text-xl font-bold text-purple-300 mt-0.5 block">
              {(overview?.wardrobeCounts?.donatedCount ?? 0) + (overview?.wardrobeCounts?.recycledCount ?? 0)}
            </span>
            <span className="text-[11px] text-slate-500">Donated / Recycled</span>
          </div>
        </div>
      </div>

      {/* DASHBOARD TAB NAVIGATION */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "overview"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Layers3 className="w-4 h-4" />
          Overview
        </button>

        <button
          onClick={() => setActiveTab("utilization")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "utilization"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Shirt className="w-4 h-4" />
          Wardrobe Usage
          {overview?.wardrobeCounts?.underutilizedCount ? (
            <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold">
              {overview.wardrobeCounts.underutilizedCount}
            </span>
          ) : null}
        </button>

        <button
          onClick={() => setActiveTab("cost_per_wear")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "cost_per_wear"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <DollarSign className="w-4 h-4" />
          Cost Per Wear
        </button>

        <button
          onClick={() => setActiveTab("expenses")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "expenses"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <PieChart className="w-4 h-4" />
          Financial Analytics
        </button>

        <button
          onClick={() => setActiveTab("lifecycle")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "lifecycle"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Recycle className="w-4 h-4" />
          Lifecycle & Disposal
        </button>

        <button
          onClick={() => setActiveTab("style_more")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "style_more"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Style More, Buy Less
        </button>

        <button
          onClick={() => setActiveTab("assistant")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "assistant"
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          AI Sustainability Assistant
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6 animate-in fade-in">
          {/* UTILIZATION PROGRESS & ENVIRONMENTAL INSIGHTS GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* WARDROBE UTILIZATION CARD */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    Wardrobe Utilization Score
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Calculated from your recorded garment wears vs total active collection.
                  </p>
                </div>
                <span className="text-3xl font-extrabold text-emerald-400">
                  {overview?.utilization?.utilizationRate ?? 0}%
                </span>
              </div>

              {/* PROGRESS BAR */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>0% (Dormant)</span>
                  <span>Target: {overview?.goals?.targetUtilizationRate ?? 70}%</span>
                  <span>100% (Fully Utilized)</span>
                </div>
                <div className="h-3 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, overview?.utilization?.utilizationRate ?? 0)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-800">
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Frequently Worn (5+ wears)</span>
                  <span className="text-lg font-bold text-white mt-0.5 block">
                    {overview?.utilization?.highUtilizationRate ?? 0}%
                  </span>
                </div>

                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-500 block">Underutilized (≤ 2 wears)</span>
                  <span className="text-lg font-bold text-amber-400 mt-0.5 block">
                    {overview?.wardrobeCounts?.underutilizedCount ?? 0} pieces
                  </span>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-300">
                <span className="font-semibold text-emerald-300 block mb-0.5">Methodology Rationale:</span>
                {overview?.utilization?.methodologyNote}
              </div>
            </div>

            {/* ENVIRONMENTAL IMPACT ESTIMATION CARD */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Leaf className="w-5 h-5 text-emerald-400" />
                    Evidence-Based Environmental Impact
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Modeled from peer-reviewed LCA benchmarks (WRAP UK & Ellen MacArthur Foundation).
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Empirical Model
                </span>
              </div>

              {overview?.environmental?.hasSufficientData ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-xs text-slate-400 block">CO₂e Displaced</span>
                      <span className="text-xl font-bold text-emerald-400 mt-1 block">
                        {overview.environmental.estimatedMetrics?.co2AvoidedKg ?? 0} kg
                      </span>
                      <span className="text-[10px] text-slate-500">Avoided production</span>
                    </div>

                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-xs text-slate-400 block">Water Saved</span>
                      <span className="text-xl font-bold text-teal-300 mt-1 block">
                        {overview.environmental.estimatedMetrics?.waterSavedLiters.toLocaleString() ?? 0} L
                      </span>
                      <span className="text-[10px] text-slate-500">Virtual water saved</span>
                    </div>

                    <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                      <span className="text-xs text-slate-400 block">Waste Diverted</span>
                      <span className="text-xl font-bold text-purple-300 mt-1 block">
                        {overview.environmental.estimatedMetrics?.wasteDivertedKg ?? 0} kg
                      </span>
                      <span className="text-[10px] text-slate-500">Kept from landfill</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400 space-y-1">
                    <span className="font-semibold text-slate-300 block">Transparent Assumptions:</span>
                    {overview.environmental.assumptions.map((assump, i) => (
                      <p key={i} className="text-[11px] leading-relaxed">• {assump}</p>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950/40 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-400 space-y-2">
                  <Info className="w-8 h-8 text-slate-600 mx-auto" />
                  <p className="text-xs font-medium text-slate-300">
                    {overview?.environmental?.disclaimer || "More recorded usage data is required to calculate this estimate accurately."}
                  </p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Log at least 5 garment wears or record maintenance/disposals to generate empirical impact analytics.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* SUSTAINABLE OUTFIT OPPORTUNITY STRIP */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-base">
                  Style More, Buy Less
                </h3>
                <p className="text-slate-400 text-sm">
                  {overview && overview.wardrobeCounts.underutilizedCount > 0
                    ? `You have ${overview.wardrobeCounts.underutilizedCount} rarely worn items. Explore fresh ways to style them with pieces you already own.`
                    : "Your active wardrobe has balanced rotation across your outfits!"}
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab("style_more")}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition text-sm flex items-center gap-2 whitespace-nowrap shadow"
            >
              View Sustainable Looks <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: WARDROBE USAGE */}
      {activeTab === "utilization" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Shirt className="w-5 h-5 text-emerald-400" />
                Garment Usage Rotation & Frequency
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Transparent usage tiers: Frequently Used (10+ wears), Occasionally Used (4–9 wears), Rarely Used (1–3 wears), Dormant (0 wears).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* MOST FREQUENTLY WORN */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Frequently Used Staples ({overview?.utilization?.frequentlyUsed.length ?? 0})
              </h3>

              {overview?.utilization?.frequentlyUsed.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No garments have reached 10+ wears yet. Continue logging wears as you dress!
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                  {overview?.utilization?.frequentlyUsed.map((p) => {
                    const garment = wardrobe.find((w) => w.id === p.garmentId);
                    return (
                      <div
                        key={p.garmentId}
                        onClick={() => garment && onSelectGarment?.(garment)}
                        className="bg-slate-950/60 border border-slate-800/80 hover:border-emerald-500/40 rounded-xl p-3 flex items-center justify-between gap-3 cursor-pointer transition text-xs"
                      >
                        <div className="flex items-center gap-3 overflow-hidden">
                          {garment && (
                            <img
                              src={garment.imageUrl}
                              alt={p.name}
                              className="w-10 h-10 rounded-lg object-cover bg-slate-800 flex-shrink-0"
                            />
                          )}
                          <div className="overflow-hidden">
                            <span className="font-semibold text-white truncate block">{p.name}</span>
                            <span className="text-[11px] text-slate-400 block">{p.explanation}</span>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <span className="text-base font-bold text-emerald-400 block">{p.wearCount} wears</span>
                          <span className="text-[10px] text-slate-500">Core Staple</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* UNDERUTILIZED & DORMANT ITEMS */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-base flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Underutilized Garments ({overview?.utilization?.underutilized.length ?? 0})
                </h3>
                <span className="text-xs text-amber-400 font-medium">Opportunities to restyle</span>
              </div>

              {overview?.utilization?.underutilized.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  All active garments have regular recorded usage!
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                  {overview?.utilization?.underutilized.map((p) => {
                    const garment = wardrobe.find((w) => w.id === p.garmentId);
                    return (
                      <div
                        key={p.garmentId}
                        className="bg-slate-950/60 border border-slate-800/80 hover:border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-3 transition text-xs"
                      >
                        <div
                          onClick={() => garment && onSelectGarment?.(garment)}
                          className="flex items-center gap-3 overflow-hidden cursor-pointer"
                        >
                          {garment && (
                            <img
                              src={garment.imageUrl}
                              alt={p.name}
                              className="w-10 h-10 rounded-lg object-cover bg-slate-800 flex-shrink-0"
                            />
                          )}
                          <div className="overflow-hidden">
                            <span className="font-semibold text-white truncate block">{p.name}</span>
                            <span className="text-[11px] text-amber-400/80 block">{p.explanation}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={() => logWearMutation.mutate({ garmentId: p.garmentId })}
                            className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 font-semibold border border-teal-500/40 transition text-[11px]"
                          >
                            + Log Wear
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COST PER WEAR (CPW) */}
      {activeTab === "cost_per_wear" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-teal-400" />
                Cost Per Wear (CPW) Calculator
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Formula: <span className="text-teal-300 font-mono">CPW = Purchase Price ÷ Recorded Wears</span>. Every wear brings down your true cost!
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Sort by:</span>
              <select
                value={cpwSort}
                onChange={(e) => setCpwSort(e.target.value as any)}
                className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-teal-500"
              >
                <option value="highest_cpw">Highest Cost / Wear</option>
                <option value="lowest_cpw">Best Value (Lowest CPW)</option>
                <option value="most_wears">Most Wears</option>
                <option value="least_wears">Least Wears</option>
                <option value="price">Highest Purchase Price</option>
              </select>
            </div>
          </div>

          {/* CPW GARMENT GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {cpwList.map(({ garment, analysis }) => (
              <div
                key={garment.id}
                className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 space-y-3 transition flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <img
                      src={garment.imageUrl}
                      alt={garment.name}
                      className="w-14 h-14 rounded-xl object-cover bg-slate-800 flex-shrink-0"
                    />
                    <div className="overflow-hidden">
                      <h4 className="font-semibold text-white text-sm truncate">{garment.name}</h4>
                      <span className="text-xs text-slate-400 block mt-0.5">
                        {garment.primaryColor} • {garment.fabric || "Cotton"}
                      </span>
                      <span className="text-xs text-slate-500 block">
                        Wears: <strong className="text-slate-200">{garment.wearCount ?? 0}</strong>
                      </span>
                    </div>
                  </div>

                  {/* CPW DISPLAY BADGE */}
                  <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Cost Per Wear</span>
                      <span className="font-bold text-teal-300 text-sm">
                        {analysis.formattedCostPerWear}
                      </span>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        analysis.valueTier === "Exceptional Value"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : analysis.valueTier === "Good Value"
                          ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                          : analysis.valueTier === "High Investment"
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {analysis.valueTier}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                  <button
                    onClick={() => {
                      setPriceModalGarment(garment);
                      setPriceInput(garment.purchasePrice || "");
                    }}
                    className="text-slate-400 hover:text-white flex items-center gap-1 text-[11px]"
                  >
                    <Edit2 className="w-3 h-3" />
                    {garment.purchasePrice ? `${currencySymbol}${garment.purchasePrice}` : "Set Price"}
                  </button>

                  <button
                    onClick={() => logWearMutation.mutate({ garmentId: garment.id })}
                    className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 font-semibold transition text-[11px]"
                  >
                    + Log Wear
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: FINANCIAL ANALYTICS */}
      {activeTab === "expenses" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <PieChart className="w-5 h-5 text-purple-400" />
                Clothing Expense Management & Financial Trends
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Track new purchases vs care and maintenance spending (repairs, tailoring, dry cleaning).
              </p>
            </div>

            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs sm:text-sm flex items-center gap-2 transition shadow"
            >
              <Plus className="w-4 h-4" /> Add Expense
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* SPENDING METRICS CARDS */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-white text-base">Spending Breakdown</h3>
              <div className="space-y-3">
                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-400">Garment Purchases:</span>
                  <span className="text-base font-bold text-white">
                    {currencySymbol}{expenses?.totalPurchaseSpending.toLocaleString() ?? 0}
                  </span>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-400">Repairs & Maintenance:</span>
                  <span className="text-base font-bold text-purple-300">
                    {currencySymbol}{expenses?.totalMaintenanceSpending.toLocaleString() ?? 0}
                  </span>
                </div>

                <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-semibold">Total Recorded Spend:</span>
                  <span className="text-lg font-extrabold text-emerald-400">
                    {currencySymbol}{expenses?.totalClothingSpending.toLocaleString() ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {/* EXPENSE LOG LIST */}
            <div className="md:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-white text-base">Recorded Clothing Expenses</h3>

              {expenses?.recentExpenses.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No expenses logged yet. Click "Add Expense" to start tracking your fashion budget.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                  {expenses?.recentExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-white block">{exp.title}</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {exp.category} • {exp.expenseType.replace("_", " ")} • {exp.expenseDate}
                          {exp.brand ? ` • ${exp.brand}` : ""}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-white">
                          {currencySymbol}{parseFloat(exp.amount).toLocaleString()}
                        </span>
                        <button
                          onClick={() => deleteExpenseMutation.mutate({ id: exp.id })}
                          className="p-1 text-slate-500 hover:text-rose-400 transition"
                          title="Delete expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: LIFECYCLE & DISPOSAL */}
      {activeTab === "lifecycle" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Recycle className="w-5 h-5 text-emerald-400" />
              Garment Lifecycle, Repairs, Donations & Recycling
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Track your clothing through its entire life. Donated and recycled garments are preserved in your history but excluded from active outfit suggestions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* ACTIVE WARDROBE LIFECYCLE STATUSES */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-white text-base">Active Wardrobe Lifecycle</h3>
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {wardrobe
                  .filter((w) => !["donated", "recycled", "discarded"].includes((w.lifecycleStatus || "").toLowerCase()))
                  .map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-800 flex-shrink-0"
                        />
                        <div className="overflow-hidden">
                          <span className="font-semibold text-white truncate block">{item.name}</span>
                          <span className="text-[11px] text-slate-400 block">{item.primaryColor} • {item.fabric || "Cotton"}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {item.lifecycleStatus || "Active"}
                        </span>
                        <button
                          onClick={() => setDisposalModalGarment(item)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition text-[11px]"
                        >
                          Pass On...
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            {/* RECORDED DONATIONS & RECYCLING HISTORY */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-purple-400" />
                Donated & Recycled Clothes ({disposals.length})
              </h3>

              {disposals.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  No garments recorded as donated or recycled yet. When you pass on clothing, record it here to keep your active closet curated.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                  {disposals.map((d) => {
                    const garment = wardrobe.find((w) => w.id === d.garmentId);
                    return (
                      <div
                        key={d.id}
                        className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-white block">
                            {garment ? garment.name : `Garment ID: ${d.garmentId}`}
                          </span>
                          <span className="text-[11px] text-slate-400 block mt-0.5">
                            {d.destination ? `Destination: ${d.destination} • ` : ""}
                            Date: {d.disposalDate}
                            {d.reason ? ` • ${d.reason}` : ""}
                          </span>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                            d.disposalType === "donated"
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                              : d.disposalType === "recycled"
                              ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {d.disposalType}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: STYLE MORE, BUY LESS */}
      {activeTab === "style_more" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              Style More, Buy Less: Sustainable Wardrobe Rotations
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Before purchasing new clothes, discover new ways to wear underutilized garments from your existing collection.
            </p>
          </div>

          {/* SUSTAINABLE OUTFIT PAIRINGS */}
          <div className="space-y-4">
            <h3 className="font-bold text-white text-base">Underutilized Spotlight Looks</h3>
            {sustainableOutfits.length === 0 ? (
              <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-xs">
                No underutilized garments requiring pairing assistance. Your closet is well rotated!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sustainableOutfits.map((pairing) => (
                  <div
                    key={pairing.id}
                    className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow"
                  >
                    <div className="space-y-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {pairing.occasion}
                        </span>
                        <h4 className="font-bold text-white text-base mt-1.5">{pairing.title}</h4>
                      </div>

                      {/* GARMENTS PREVIEW */}
                      <div className="flex items-center gap-2.5">
                        <div className="relative">
                          <img
                            src={pairing.anchorGarment.imageUrl}
                            alt={pairing.anchorGarment.name}
                            className="w-16 h-16 rounded-xl object-cover bg-slate-800 border-2 border-emerald-500/60"
                          />
                          <span className="absolute -bottom-1.5 -right-1 text-[9px] font-bold bg-emerald-500 text-slate-950 px-1 rounded">
                            Focus
                          </span>
                        </div>

                        <span className="text-slate-500 font-bold">+</span>

                        {pairing.pairedGarments.map((pg) => (
                          <img
                            key={pg.id}
                            src={pg.imageUrl}
                            alt={pg.name}
                            className="w-14 h-14 rounded-xl object-cover bg-slate-800 border border-slate-700"
                            title={pg.name}
                          />
                        ))}
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{pairing.rationale}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-emerald-400 font-semibold">{pairing.wearCountImpact}</span>
                      <button
                        onClick={() => logWearMutation.mutate({ garmentId: pairing.anchorGarment.id })}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition text-xs flex items-center gap-1 shadow"
                      >
                        <Check className="w-3.5 h-3.5" /> Wear This Look
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WARDROBE GAP ANALYSIS SECTION */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-white text-base">Wardrobe Gaps vs Restyling Opportunities</h3>
            <div className="space-y-3">
              {gaps.map((gap) => (
                <div
                  key={gap.id}
                  className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          gap.type === "gap"
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : gap.type === "maintenance_alert"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                        }`}
                      >
                        {gap.type.replace("_", " ")}
                      </span>
                      <h4 className="font-bold text-white text-sm">{gap.title}</h4>
                    </div>
                    <p className="text-slate-400">{gap.reason}</p>
                  </div>

                  <span className="text-teal-300 font-medium whitespace-nowrap self-start sm:self-auto">
                    {gap.suggestedAction}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: AI SUSTAINABILITY ASSISTANT */}
      {activeTab === "assistant" && (
        <div className="space-y-6 animate-in fade-in max-w-3xl mx-auto">
          <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              AI Fashion Sustainability Assistant
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Ask questions about your clothing usage, high Cost Per Wear items, or how to avoid unnecessary fashion expenses.
            </p>
          </div>

          {/* PRESET PROMPT PILLS */}
          <div className="flex flex-wrap gap-2">
            {[
              "Which clothes do I rarely wear?",
              "Which garments have the highest cost per wear?",
              "How much did I spend on clothes?",
              "Suggest outfits using my least-used garments",
            ].map((pill, idx) => (
              <button
                key={idx}
                onClick={() => handleSendAssistant(pill)}
                className="px-3 py-1.5 rounded-full text-xs bg-slate-900 hover:bg-slate-800 text-emerald-300 border border-emerald-500/30 transition shadow-sm"
              >
                {pill}
              </button>
            ))}
          </div>

          {/* CHAT MESSAGES WINDOW */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 max-h-[460px] overflow-y-auto">
            {chatMessages.map((msg, i) => (
              <div
                key={i}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-emerald-600 text-white rounded-br-none"
                      : "bg-slate-950/80 text-slate-200 border border-slate-800 rounded-bl-none shadow"
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* INPUT BAR */}
          <div className="flex gap-2">
            <input
              type="text"
              value={assistantPrompt}
              onChange={(e) => setAssistantPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendAssistant()}
              placeholder="Ask about your wardrobe utilization, CPW, or expenses..."
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => handleSendAssistant()}
              disabled={assistantMutation.isPending || !assistantPrompt.trim()}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition flex items-center gap-2 text-sm disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* LOG EXPENSE MODAL */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Record Clothing Expense</h3>
              <button
                onClick={() => setIsExpenseModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Expense Title</label>
                <input
                  type="text"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  placeholder="e.g. Navy Oxford Shirt or Denim Hem Alteration"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Amount ({currencySymbol})</label>
                  <input
                    type="number"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    placeholder="1500"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Type</label>
                  <select
                    value={expenseType}
                    onChange={(e) => setExpenseType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="purchase">New Purchase</option>
                    <option value="repair">Garment Repair</option>
                    <option value="alteration">Tailoring / Alteration</option>
                    <option value="dry_clean">Dry Cleaning</option>
                    <option value="maintenance">Care & Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Category</label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Clothing">Clothing</option>
                  <option value="Footwear">Footwear</option>
                  <option value="Accessories">Accessories</option>
                  <option value="Bags">Bags</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Tailoring">Tailoring</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Brand / Store (Optional)</label>
                <input
                  type="text"
                  value={expenseBrand}
                  onChange={(e) => setExpenseBrand(e.target.value)}
                  placeholder="e.g. Zara, Uniqlo, Local Tailor"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsExpenseModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!expenseTitle.trim() || !expenseAmount.trim()) {
                    toast.error("Please enter expense title and amount");
                    return;
                  }
                  addExpenseMutation.mutate({
                    title: expenseTitle,
                    amount: expenseAmount,
                    category: expenseCategory,
                    expenseType,
                    brand: expenseBrand || undefined,
                  });
                }}
                disabled={addExpenseMutation.isPending}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition disabled:opacity-50"
              >
                Save Expense
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PRICE MODAL */}
      {priceModalGarment && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-5 space-y-4 animate-in fade-in zoom-in-95 shadow-2xl">
            <h3 className="font-bold text-white text-base">Set Purchase Price</h3>
            <p className="text-xs text-slate-400">
              Entering the purchase price for <strong className="text-white">{priceModalGarment.name}</strong> enables accurate Cost Per Wear analysis.
            </p>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Purchase Price ({currencySymbol})</label>
              <input
                type="number"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="e.g. 1500"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setPriceModalGarment(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  updatePriceMutation.mutate({
                    garmentId: priceModalGarment.id,
                    purchasePrice: priceInput,
                  });
                }}
                disabled={updatePriceMutation.isPending}
                className="flex-1 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Save Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DISPOSAL MODAL */}
      {disposalModalGarment && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 shadow-2xl">
            <h3 className="font-bold text-white text-base">Pass On or Retire Garment</h3>
            <p className="text-xs text-slate-400">
              Record passing on <strong className="text-white">{disposalModalGarment.name}</strong>. It will be archived from active outfit suggestions while preserving your wear history.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Lifecycle Action</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["donated", "recycled", "discarded"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDisposalType(type)}
                      className={`py-2 rounded-xl border text-center font-medium capitalize transition ${
                        disposalType === type
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Destination / Organization</label>
                <input
                  type="text"
                  value={disposalDestination}
                  onChange={(e) => setDisposalDestination(e.target.value)}
                  placeholder="e.g. Goonj NGO, H&M Recycling Box, Family friend"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Reason (Optional)</label>
                <input
                  type="text"
                  value={disposalReason}
                  onChange={(e) => setDisposalReason(e.target.value)}
                  placeholder="e.g. Outgrown size, styling refresh"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setDisposalModalGarment(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  recordDisposalMutation.mutate({
                    garmentId: disposalModalGarment.id,
                    disposalType,
                    destination: disposalDestination || undefined,
                    reason: disposalReason || undefined,
                  });
                }}
                disabled={recordDisposalMutation.isPending}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Confirm Lifecycle Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
