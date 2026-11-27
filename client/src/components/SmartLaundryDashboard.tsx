import React, { useState } from "react";
import {
  Sparkles,
  Droplets,
  Shirt,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers3,
  HelpCircle,
  RefreshCw,
  Search,
  Filter,
  Check,
  X,
  Info,
  Clock,
  Wind,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  Plus,
  Play,
  Trash2,
  CalendarDays,
  Bell,
  Sliders,
  Send,
  Leaf,
  Layers,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface Props {
  userName?: string;
  onSelectGarment?: (garment: any) => void;
}

type TabType = "overview" | "planner" | "ready_to_wash" | "manual_builder" | "active_loads" | "history" | "assistant";

export default function SmartLaundryDashboard({ userName, onSelectGarment }: Props) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  // Filter & Search states
  const [garmentSearch, setGarmentSearch] = useState("");
  const [garmentFilter, setGarmentFilter] = useState<"all" | "needs_washing" | "in_laundry" | "clean">("all");
  const [selectedGarmentIds, setSelectedGarmentIds] = useState<string[]>([]);

  // Manual builder state
  const [manualSelectedIds, setManualSelectedIds] = useState<string[]>([]);
  const [manualTitle, setManualTitle] = useState("Custom Laundry Load");
  const [manualFacility, setManualFacility] = useState<"personal_machine" | "shared_machine" | "hand_wash" | "external_service">("personal_machine");
  const [manualScheduledDate, setManualScheduledDate] = useState("");

  // Assistant query state
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [chatMessages, setChatMessages] = useState<Array<{ sender: "user" | "ai"; text: string; action?: string }>>([
    {
      sender: "ai",
      text: "Hello! I am your AI Laundry Assistant. Ask me anything about clothing care compatibility, wash schedules, or why certain garments shouldn't be washed together.",
    },
  ]);

  // Modals
  const [schedulingLoad, setSchedulingLoad] = useState<any | null>(null);
  const [scheduleDateChoice, setScheduleDateChoice] = useState("Today");
  const [customScheduleDate, setCustomScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("10:00 AM");
  const [scheduleFacility, setScheduleFacility] = useState<"personal_machine" | "shared_machine" | "hand_wash" | "external_service">("personal_machine");

  // tRPC Queries & Mutations
  const overviewQuery = trpc.laundry.getOverview.useQuery(undefined, { refetchOnWindowFocus: false });
  const garmentsQuery = trpc.laundry.getGarments.useQuery({ filter: garmentFilter }, { refetchOnWindowFocus: false });
  const loadsQuery = trpc.laundry.getLoads.useQuery(undefined, { refetchOnWindowFocus: false });
  const remindersQuery = trpc.laundry.getReminders.useQuery(undefined, { refetchOnWindowFocus: false });
  const preferencesQuery = trpc.laundry.getPreferences.useQuery(undefined, { refetchOnWindowFocus: false });

  const generatePlanMutation = trpc.laundry.generatePlan.useMutation({
    onSuccess: () => {
      toast.success("Smart laundry plan generated!");
    },
    onError: (err) => {
      toast.error(`Plan generation failed: ${err.message}`);
    },
  });

  const validateManualMutation = trpc.laundry.validateManualLoad.useMutation();

  const createLoadMutation = trpc.laundry.createLoad.useMutation({
    onSuccess: () => {
      toast.success("Laundry load scheduled successfully!");
      loadsQuery.refetch();
      overviewQuery.refetch();
      garmentsQuery.refetch();
      setSchedulingLoad(null);
      setManualSelectedIds([]);
    },
    onError: (err) => {
      toast.error(`Failed to create load: ${err.message}`);
    },
  });

  const updateStatusMutation = trpc.laundry.updateLoadStatus.useMutation({
    onSuccess: (updated) => {
      toast.success(`Load updated to: ${updated?.status}`);
      loadsQuery.refetch();
      overviewQuery.refetch();
      garmentsQuery.refetch();
    },
    onError: (err) => {
      toast.error(`Status update failed: ${err.message}`);
    },
  });

  const deleteLoadMutation = trpc.laundry.deleteLoad.useMutation({
    onSuccess: () => {
      toast.success("Laundry load removed");
      loadsQuery.refetch();
      overviewQuery.refetch();
      garmentsQuery.refetch();
    },
  });

  const updateGarmentStatusMutation = trpc.laundry.updateGarmentStatus.useMutation({
    onSuccess: () => {
      toast.success("Garment laundry status updated");
      garmentsQuery.refetch();
      overviewQuery.refetch();
    },
  });

  const bulkUpdateStatusMutation = trpc.laundry.bulkUpdateGarmentStatus.useMutation({
    onSuccess: (data) => {
      toast.success(`Updated status for ${data.count} garments`);
      setSelectedGarmentIds([]);
      garmentsQuery.refetch();
      overviewQuery.refetch();
    },
  });

  const dismissReminderMutation = trpc.laundry.dismissReminder.useMutation({
    onSuccess: () => {
      remindersQuery.refetch();
    },
  });

  const assistantMutation = trpc.laundry.askAssistant.useMutation({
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
    onError: (err) => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: `Sorry, I couldn't process that query: ${err.message}`,
        },
      ]);
    },
  });

  // Generated plan state
  const [plannedLoads, setPlannedLoads] = useState<any[]>([]);

  const handleGeneratePlan = async () => {
    try {
      const res = await generatePlanMutation.mutateAsync({});
      setPlannedLoads(res.loads);
      setActiveTab("planner");
    } catch {}
  };

  const handleSchedulePlannedLoad = (load: any) => {
    setSchedulingLoad(load);
  };

  const confirmScheduleLoad = async () => {
    if (!schedulingLoad) return;
    const finalDate =
      scheduleDateChoice === "Custom"
        ? customScheduleDate || new Date().toISOString().split("T")[0]
        : scheduleDateChoice;

    await createLoadMutation.mutateAsync({
      title: schedulingLoad.title,
      loadType: schedulingLoad.loadType || "custom",
      washingMethod: schedulingLoad.washingMethod,
      temperature: schedulingLoad.temperature,
      recommendedCycle: schedulingLoad.recommendedCycle,
      spinSpeed: schedulingLoad.spinSpeed,
      detergentRecommendation: schedulingLoad.detergentRecommendation,
      fabricSoftener: schedulingLoad.fabricSoftener,
      bleaching: schedulingLoad.bleaching,
      dryingMethod: schedulingLoad.dryingMethod,
      specialPrecautions: schedulingLoad.specialPrecautions,
      explanation: schedulingLoad.explanation,
      scheduledDate: finalDate,
      scheduledTime: scheduleTime,
      laundryFacility: scheduleFacility,
      garmentIds: schedulingLoad.garments ? schedulingLoad.garments.map((g: any) => g.id) : manualSelectedIds,
    });
  };

  const handleManualSelectToggle = (id: string) => {
    const next = manualSelectedIds.includes(id)
      ? manualSelectedIds.filter((item) => item !== id)
      : [...manualSelectedIds, id];
    setManualSelectedIds(next);
    if (next.length > 0) {
      validateManualMutation.mutate({ garmentIds: next });
    }
  };

  const handleSendAssistant = (promptText?: string) => {
    const q = promptText || assistantPrompt;
    if (!q.trim()) return;
    setChatMessages((prev) => [...prev, { sender: "user", text: q }]);
    setAssistantPrompt("");
    assistantMutation.mutate({ prompt: q });
  };

  const overview = overviewQuery.data;
  const garments = garmentsQuery.data || [];
  const allLoads = loadsQuery.data || [];
  const activeLoads = allLoads.filter((l) => l.status !== "Completed" && l.status !== "Cancelled");
  const completedLoads = allLoads.filter((l) => l.status === "Completed");
  const reminders = remindersQuery.data || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-7xl mx-auto pb-16">
      {/* HEADER SECTION */}
      <div className="bg-gradient-to-r from-teal-900/60 via-slate-900 to-indigo-950/80 border border-teal-500/30 rounded-2xl p-6 sm:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="p-2.5 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30 shadow-inner">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Smart Laundry Planner & Management
              </h1>
            </div>
            <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
              Automated load sorting with real textile compatibility rules, color bleed prevention, temperature optimization, and schedule tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleGeneratePlan}
              disabled={generatePlanMutation.isPending}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white font-medium shadow-lg shadow-teal-500/20 transition flex items-center gap-2 text-sm disabled:opacity-50"
            >
              {generatePlanMutation.isPending ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Generate Smart Laundry Plan
            </button>

            <button
              onClick={() => setActiveTab("manual_builder")}
              className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-700 transition flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              Manual Load Builder
            </button>
          </div>
        </div>

        {/* IN-APP REMINDERS BANNER */}
        {reminders.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-700/60 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Bell className="w-3.5 h-3.5" />
              Active Laundry Reminders ({reminders.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {reminders.slice(0, 3).map((rem) => (
                <div
                  key={rem.id}
                  className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 flex items-start justify-between gap-3 text-xs text-amber-200"
                >
                  <div>
                    <span className="font-semibold block text-amber-100">{rem.title}</span>
                    <span>{rem.message}</span>
                  </div>
                  <button
                    onClick={() => dismissReminderMutation.mutate({ id: rem.id })}
                    className="p-1 rounded hover:bg-amber-800/40 text-amber-400"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* DASHBOARD TAB NAVIGATION */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab("overview")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "overview"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Layers3 className="w-4 h-4" />
          Overview
        </button>

        <button
          onClick={() => setActiveTab("planner")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "planner"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Smart Planner
          {plannedLoads.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-teal-500 text-slate-950 font-bold">
              {plannedLoads.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("ready_to_wash")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "ready_to_wash"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Shirt className="w-4 h-4" />
          Ready for Laundry
          {overview && overview.totalNeedingWash > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold">
              {overview.totalNeedingWash}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("manual_builder")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "manual_builder"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Sliders className="w-4 h-4" />
          Manual Builder
          {manualSelectedIds.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-indigo-500 text-white font-bold">
              {manualSelectedIds.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("active_loads")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "active_loads"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Clock className="w-4 h-4" />
          Active & Scheduled Loads
          {activeLoads.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full text-xs bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-bold">
              {activeLoads.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("history")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "history"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          History & Analytics
        </button>

        <button
          onClick={() => setActiveTab("assistant")}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 ${
            activeTab === "assistant"
              ? "bg-teal-500/20 text-teal-300 border border-teal-500/40"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          AI Laundry Assistant
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-8 animate-in fade-in">
          {/* METRIC OVERVIEW CARDS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 shadow-sm">
              <span className="text-xs text-slate-400 block font-medium">Total Wardrobe</span>
              <span className="text-2xl font-bold text-white mt-1 block">
                {overview?.totalWardrobeGarments ?? 0}
              </span>
              <span className="text-xs text-slate-500 mt-1 block">Registered items</span>
            </div>

            <div className="bg-slate-900/80 border border-amber-500/30 rounded-xl p-4 shadow-sm">
              <span className="text-xs text-amber-400 block font-medium">Needs Washing</span>
              <span className="text-2xl font-bold text-amber-300 mt-1 block">
                {overview?.totalNeedingWash ?? 0}
              </span>
              <span className="text-xs text-amber-500/80 mt-1 block">Ready for sorting</span>
            </div>

            <div className="bg-slate-900/80 border border-teal-500/30 rounded-xl p-4 shadow-sm">
              <span className="text-xs text-teal-400 block font-medium">Scheduled / In Load</span>
              <span className="text-2xl font-bold text-teal-300 mt-1 block">
                {overview?.totalReadyForWash ?? 0}
              </span>
              <span className="text-xs text-teal-500/80 mt-1 block">Allocated to loads</span>
            </div>

            <div className="bg-slate-900/80 border border-purple-500/30 rounded-xl p-4 shadow-sm">
              <span className="text-xs text-purple-400 block font-medium">Delicate Care</span>
              <span className="text-2xl font-bold text-purple-300 mt-1 block">
                {overview?.totalDelicate ?? 0}
              </span>
              <span className="text-xs text-purple-500/80 mt-1 block">Silk, wool, lace</span>
            </div>

            <div className="bg-slate-900/80 border border-rose-500/30 rounded-xl p-4 shadow-sm">
              <span className="text-xs text-rose-400 block font-medium">Dry Clean Only</span>
              <span className="text-2xl font-bold text-rose-300 mt-1 block">
                {overview?.totalDryCleanOnly ?? 0}
              </span>
              <span className="text-xs text-rose-500/80 mt-1 block">No water wash</span>
            </div>

            <div className="bg-slate-900/80 border border-emerald-500/30 rounded-xl p-4 shadow-sm">
              <span className="text-xs text-emerald-400 block font-medium">Active Loads</span>
              <span className="text-2xl font-bold text-emerald-300 mt-1 block">
                {overview?.totalActiveLoads ?? 0}
              </span>
              <span className="text-xs text-emerald-500/80 mt-1 block">In progress</span>
            </div>
          </div>

          {/* QUICK ACTION BANNER */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-teal-500/20 text-teal-400 rounded-xl border border-teal-500/30">
                <Shirt className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-base">
                  Ready to wash dirty clothes?
                </h3>
                <p className="text-slate-400 text-sm">
                  {overview && overview.totalNeedingWash > 0
                    ? `You have ${overview.totalNeedingWash} garment${overview.totalNeedingWash > 1 ? "s" : ""} waiting. Automatically group them into safe, fiber-compatible loads.`
                    : "No clothes are currently marked as needing washing. Update any worn garments in 'Ready for Laundry'."}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleGeneratePlan}
                className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold transition text-sm flex items-center gap-2 shadow"
              >
                <Sparkles className="w-4 h-4" />
                Generate Smart Plan
              </button>
              <button
                onClick={() => setActiveTab("ready_to_wash")}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition text-sm"
              >
                Manage Wardrobe Status
              </button>
            </div>
          </div>

          {/* ACTIVE LOADS PROGRESS TRACKER */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-400" />
                Current Laundry Progress ({activeLoads.length})
              </h2>
              {activeLoads.length > 0 && (
                <button
                  onClick={() => setActiveTab("active_loads")}
                  className="text-xs text-teal-400 hover:underline flex items-center gap-1"
                >
                  View All Loads <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {activeLoads.length === 0 ? (
              <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-2xl p-8 text-center text-slate-400">
                <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="font-medium text-slate-300">No active laundry loads in progress.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Run "Generate Smart Laundry Plan" or build a manual load to start tracking.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeLoads.map((load) => (
                  <div
                    key={load.id}
                    className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 space-y-4 transition shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-teal-500/20 text-teal-300 border border-teal-500/30">
                          {load.loadType.replace("_", " ")}
                        </span>
                        <h4 className="font-semibold text-white text-base mt-1.5">{load.title}</h4>
                        <span className="text-xs text-slate-400 block mt-0.5">
                          {load.items?.length || 0} items • {load.washingMethod} • {load.temperature}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                        {load.status}
                      </span>
                    </div>

                    {/* PROGRESS BAR STEPS */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-slate-400 font-medium">
                        <span>Planned</span>
                        <span>Washing</span>
                        <span>Drying</span>
                        <span>Complete</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden flex">
                        <div
                          className={`h-full transition-all duration-300 ${
                            load.status === "Planned"
                              ? "w-1/4 bg-teal-500"
                              : load.status === "Ready" || load.status === "Washing"
                              ? "w-1/2 bg-cyan-500"
                              : load.status === "Washing Completed" || load.status === "Drying"
                              ? "w-3/4 bg-blue-500"
                              : "w-full bg-emerald-500"
                          }`}
                        />
                      </div>
                    </div>

                    {/* ACTION CONTROLS */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                      <span className="text-slate-500">
                        {load.scheduledDate ? `Scheduled: ${load.scheduledDate}` : "Active Load"}
                      </span>
                      <div className="flex gap-2">
                        {load.status === "Planned" && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Washing" })}
                            className="px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 font-medium flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" /> Start Washing
                          </button>
                        )}
                        {load.status === "Washing" && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Washing Completed" })}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-medium flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Mark Wash Complete
                          </button>
                        )}
                        {load.status === "Washing Completed" && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Drying" })}
                            className="px-3 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 font-medium flex items-center gap-1"
                          >
                            <Wind className="w-3 h-3" /> Start Drying
                          </button>
                        )}
                        {load.status === "Drying" && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Completed" })}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-medium flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Complete Load
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SMART PLANNER */}
      {activeTab === "planner" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-400" />
                AI Generated Smart Laundry Plan
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Each load is segregated strictly by textile durability, dye release potential, and safe heat tolerances.
              </p>
            </div>

            <button
              onClick={handleGeneratePlan}
              disabled={generatePlanMutation.isPending}
              className="px-4 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 font-medium transition text-sm flex items-center gap-2 self-start sm:self-auto"
            >
              <RefreshCw className={`w-4 h-4 ${generatePlanMutation.isPending ? "animate-spin" : ""}`} />
              Re-evaluate Wardrobe
            </button>
          </div>

          {plannedLoads.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center space-y-4">
              <Shirt className="w-12 h-12 text-slate-600 mx-auto" />
              <div className="max-w-md mx-auto">
                <h3 className="font-semibold text-white text-base">No active plan generated yet</h3>
                <p className="text-sm text-slate-400 mt-1">
                  Click the button below to inspect your wardrobe garments and automatically sort all items needing laundry into safe batches.
                </p>
              </div>
              <button
                onClick={handleGeneratePlan}
                className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold transition text-sm inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Generate Smart Plan Now
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {plannedLoads.map((load, index) => (
                <div
                  key={load.id || index}
                  className="bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-6 space-y-5 transition shadow-lg"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-500/30">
                          Load 0{index + 1}
                        </span>
                        <span className="text-xs text-slate-400">
                          {load.garments?.length || load.itemCount} Garments Included
                        </span>
                        {load.requiresMeshBag && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            Mesh Bag Required
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <Leaf className="w-3 h-3" /> {load.energyRating}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mt-1.5">{load.title}</h3>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSchedulePlannedLoad(load)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white font-medium text-xs sm:text-sm flex items-center gap-2 shadow"
                      >
                        <CalendarDays className="w-4 h-4" /> Schedule / Start Load
                      </button>
                    </div>
                  </div>

                  {/* EXPLANATION BADGE */}
                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 flex items-start gap-3 text-xs text-slate-300">
                    <Info className="w-4 h-4 text-teal-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-slate-200 block mb-0.5">Grouping Rationale</span>
                      {load.explanation}
                    </div>
                  </div>

                  {/* RECOMMENDED WASH SETTINGS GRID */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3">
                      <span className="text-slate-500 block mb-1">Washing Method</span>
                      <span className="font-semibold text-slate-200">{load.washingMethod}</span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3">
                      <span className="text-slate-500 block mb-1">Temperature</span>
                      <span className="font-semibold text-teal-300">{load.temperature}</span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3">
                      <span className="text-slate-500 block mb-1">Machine Cycle</span>
                      <span className="font-semibold text-slate-200">{load.recommendedCycle}</span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3">
                      <span className="text-slate-500 block mb-1">Spin Speed</span>
                      <span className="font-semibold text-slate-200">{load.spinSpeed}</span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3">
                      <span className="text-slate-500 block mb-1">Detergent</span>
                      <span className="font-semibold text-slate-200 truncate block" title={load.detergentRecommendation}>
                        {load.detergentRecommendation || "Standard liquid"}
                      </span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-3">
                      <span className="text-slate-500 block mb-1">Drying</span>
                      <span className="font-semibold text-slate-200 truncate block" title={load.dryingMethod}>
                        {load.dryingMethod}
                      </span>
                    </div>
                  </div>

                  {/* PRECAUTIONS */}
                  {load.specialPrecautions && load.specialPrecautions.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-slate-400 block">Precautions:</span>
                      <div className="flex flex-wrap gap-2">
                        {load.specialPrecautions.map((p: string, i: number) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg text-xs bg-slate-800/80 text-slate-300 border border-slate-700/60"
                          >
                            • {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* GARMENT PREVIEW THUMBNAILS */}
                  {load.garments && load.garments.length > 0 && (
                    <div className="space-y-2 pt-2">
                      <span className="text-xs font-semibold text-slate-400 block">Included Garments:</span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                        {load.garments.map((g: any) => (
                          <div
                            key={g.id}
                            onClick={() => onSelectGarment?.(g)}
                            className="bg-slate-950/60 border border-slate-800 hover:border-teal-500/40 rounded-xl p-2.5 flex items-center gap-2.5 cursor-pointer transition text-xs"
                          >
                            <img
                              src={g.imageUrl}
                              alt={g.name}
                              className="w-9 h-9 rounded-lg object-cover bg-slate-800 flex-shrink-0"
                            />
                            <div className="overflow-hidden">
                              <span className="font-medium text-slate-200 truncate block">{g.name}</span>
                              <span className="text-[11px] text-slate-500 block">{g.fabric || "Cotton"}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: READY FOR LAUNDRY */}
      {activeTab === "ready_to_wash" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Shirt className="w-5 h-5 text-teal-400" />
                Wardrobe Laundry Status Tracker
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Inspect and manually toggle the laundry status of your clothes.
              </p>
            </div>

            {/* BULK ACTION BAR */}
            {selectedGarmentIds.length > 0 && (
              <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl">
                <span className="text-xs text-slate-300 font-medium">
                  {selectedGarmentIds.length} selected
                </span>
                <button
                  onClick={() =>
                    bulkUpdateStatusMutation.mutate({
                      garmentIds: selectedGarmentIds,
                      status: "Needs Washing",
                    })
                  }
                  className="px-2.5 py-1 rounded-lg text-xs bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 transition"
                >
                  Mark Needs Wash
                </button>
                <button
                  onClick={() =>
                    bulkUpdateStatusMutation.mutate({
                      garmentIds: selectedGarmentIds,
                      status: "Clean",
                    })
                  }
                  className="px-2.5 py-1 rounded-lg text-xs bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 transition"
                >
                  Mark Clean
                </button>
              </div>
            )}
          </div>

          {/* FILTER & SEARCH */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={garmentSearch}
                onChange={(e) => setGarmentSearch(e.target.value)}
                placeholder="Search by name, fabric, or color..."
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs">
              {(["all", "needs_washing", "in_laundry", "clean"] as const).map((filterOpt) => (
                <button
                  key={filterOpt}
                  onClick={() => setGarmentFilter(filterOpt)}
                  className={`px-3 py-1.5 rounded-lg capitalize font-medium transition ${
                    garmentFilter === filterOpt
                      ? "bg-teal-500 text-slate-950 font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {filterOpt.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {/* GARMENTS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {garments
              .filter(
                (g) =>
                  !garmentSearch ||
                  g.name.toLowerCase().includes(garmentSearch.toLowerCase()) ||
                  (g.fabric || "").toLowerCase().includes(garmentSearch.toLowerCase()) ||
                  g.primaryColor.toLowerCase().includes(garmentSearch.toLowerCase())
              )
              .map((g) => {
                const isSelected = selectedGarmentIds.includes(g.id);
                const isDirty =
                  g.laundryStatus === "Needs Washing" ||
                  (g.condition || "").toLowerCase().includes("wash");

                return (
                  <div
                    key={g.id}
                    className={`bg-slate-900/80 border rounded-2xl p-4 space-y-3 transition relative group ${
                      isSelected
                        ? "border-teal-500 bg-teal-950/20 shadow-md"
                        : "border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex gap-3">
                      <div className="relative">
                        <img
                          src={g.imageUrl}
                          alt={g.name}
                          className="w-16 h-16 rounded-xl object-cover bg-slate-800"
                        />
                        <button
                          onClick={() => {
                            setSelectedGarmentIds((prev) =>
                              prev.includes(g.id) ? prev.filter((id) => id !== g.id) : [...prev, g.id]
                            );
                          }}
                          className={`absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full flex items-center justify-center text-xs border ${
                            isSelected
                              ? "bg-teal-500 border-teal-400 text-slate-950"
                              : "bg-slate-900/90 border-slate-700 text-transparent group-hover:border-slate-500"
                          }`}
                        >
                          ✓
                        </button>
                      </div>

                      <div className="flex-1 overflow-hidden">
                        <h4 className="font-semibold text-white text-sm truncate">{g.name}</h4>
                        <span className="text-xs text-slate-400 block mt-0.5">
                          {g.primaryColor} • {g.fabric || "Cotton"}
                        </span>
                        <span className="text-xs text-slate-500 block">
                          Worn: {g.wearCount ?? 0} time{(g.wearCount ?? 0) !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>

                    {/* STATUS BADGE */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span
                        className={`px-2 py-0.5 rounded-md font-semibold ${
                          g.laundryStatus === "Clean"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : g.laundryStatus === "Needs Washing"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                            : "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                        }`}
                      >
                        {g.laundryStatus || "Clean"}
                      </span>

                      {/* QUICK STATUS SWITCH */}
                      {isDirty ? (
                        <button
                          onClick={() =>
                            updateGarmentStatusMutation.mutate({ garmentId: g.id, status: "Clean" })
                          }
                          className="text-[11px] text-teal-400 hover:underline"
                        >
                          Mark Clean
                        </button>
                      ) : (
                        <button
                          onClick={() =>
                            updateGarmentStatusMutation.mutate({ garmentId: g.id, status: "Needs Washing" })
                          }
                          className="text-[11px] text-amber-400 hover:underline"
                        >
                          Send to Wash
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 4: MANUAL LOAD BUILDER */}
      {activeTab === "manual_builder" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-indigo-400" />
              Manual Laundry Load Builder & Conflict Detector
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Select arbitrary garments to build a custom load. The compatibility engine will test fiber agitation, dye risk, and heat thresholds in real time.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* LEFT 2 COLS: WARDROBE SELECTION */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-300">
                  Select Garments to Combine ({manualSelectedIds.length} chosen)
                </span>
                {manualSelectedIds.length > 0 && (
                  <button
                    onClick={() => setManualSelectedIds([])}
                    className="text-xs text-rose-400 hover:underline"
                  >
                    Clear selection
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {garments.map((g) => {
                  const isChecked = manualSelectedIds.includes(g.id);
                  return (
                    <div
                      key={g.id}
                      onClick={() => handleManualSelectToggle(g.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-3 ${
                        isChecked
                          ? "bg-indigo-950/40 border-indigo-500 shadow-md"
                          : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      <img
                        src={g.imageUrl}
                        alt={g.name}
                        className="w-11 h-11 rounded-lg object-cover bg-slate-800 flex-shrink-0"
                      />
                      <div className="overflow-hidden text-xs">
                        <span className="font-semibold text-white truncate block">{g.name}</span>
                        <span className="text-slate-400 block">{g.primaryColor} • {g.fabric || "Cotton"}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COL: REAL-TIME COMPATIBILITY & ACTIONS */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-5">
              <h3 className="font-bold text-white text-base">Compatibility Inspection</h3>

              {manualSelectedIds.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs">
                  Select at least 2 garments to evaluate washing compatibility.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* COMPATIBILITY SCORE */}
                  {validateManualMutation.data && (
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-300">Safety Score:</span>
                        <span
                          className={
                            validateManualMutation.data.isValid
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          {validateManualMutation.data.overallScore}/100
                        </span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            validateManualMutation.data.isValid
                              ? "bg-emerald-500"
                              : "bg-rose-500"
                          }`}
                          style={{ width: `${validateManualMutation.data.overallScore}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* CONFLICTS LIST */}
                  {validateManualMutation.data?.conflicts &&
                    validateManualMutation.data.conflicts.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs font-semibold text-amber-400 block">
                          Detected Conflicts ({validateManualMutation.data.conflicts.length}):
                        </span>
                        <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                          {validateManualMutation.data.conflicts.map((c, i) => (
                            <div
                              key={i}
                              className={`p-2.5 rounded-xl border text-xs ${
                                c.severity === "critical"
                                  ? "bg-rose-950/30 border-rose-500/40 text-rose-200"
                                  : "bg-amber-950/30 border-amber-500/40 text-amber-200"
                              }`}
                            >
                              <span className="font-semibold block">{c.reason}</span>
                              <span className="text-[11px] opacity-80 block mt-0.5">{c.suggestion}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* LOAD TITLE INPUT */}
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 font-medium">Load Title</label>
                    <input
                      type="text"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  {/* FACILITY SELECTION */}
                  <div className="space-y-1">
                    <label className="text-xs text-slate-400 font-medium">Washing Facility</label>
                    <select
                      value={manualFacility}
                      onChange={(e) => setManualFacility(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="personal_machine">Personal Washing Machine</option>
                      <option value="shared_machine">Shared / Building Laundry</option>
                      <option value="hand_wash">Hand Wash Basin</option>
                      <option value="external_service">External Laundry Service</option>
                    </select>
                  </div>

                  <button
                    onClick={() => {
                      const settings = validateManualMutation.data?.recommendedSettings;
                      createLoadMutation.mutate({
                        title: manualTitle,
                        loadType: "custom",
                        washingMethod: settings?.washingMethod || "Machine wash",
                        temperature: settings?.temperature || "30°C",
                        recommendedCycle: settings?.cycle || "Daily Cottons",
                        spinSpeed: settings?.spinSpeed || "800 RPM",
                        detergentRecommendation: settings?.detergent || "Liquid detergent",
                        fabricSoftener: settings?.fabricSoftener || "Safe to use",
                        laundryFacility: manualFacility,
                        garmentIds: manualSelectedIds,
                      });
                    }}
                    disabled={manualSelectedIds.length === 0 || createLoadMutation.isPending}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition disabled:opacity-50"
                  >
                    Save & Schedule Custom Load
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: ACTIVE & SCHEDULED LOADS */}
      {activeTab === "active_loads" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-400" />
              Active & Scheduled Laundry Loads ({activeLoads.length})
            </h2>
          </div>

          {activeLoads.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <p>No active laundry sessions.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeLoads.map((load) => (
                <div
                  key={load.id}
                  className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-teal-500/20 text-teal-300">
                        {load.loadType.replace("_", " ")}
                      </span>
                      <h4 className="font-semibold text-white text-base mt-1">{load.title}</h4>
                      <span className="text-xs text-slate-400 block mt-0.5">
                        {load.washingMethod} • {load.temperature} • {load.recommendedCycle}
                      </span>
                    </div>
                    <button
                      onClick={() => deleteLoadMutation.mutate({ loadId: load.id })}
                      className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                      title="Delete load"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* STAGES STEPPER */}
                  <div className="flex items-center justify-between text-xs bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400">Current Phase:</span>
                    <span className="font-bold text-cyan-300">{load.status}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800 text-xs">
                    <button
                      onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Washing" })}
                      className="px-3 py-1.5 rounded-lg bg-teal-500/20 text-teal-300 hover:bg-teal-500/30"
                    >
                      1. Washing
                    </button>
                    <button
                      onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Washing Completed" })}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30"
                    >
                      2. Wash Finished
                    </button>
                    <button
                      onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Drying" })}
                      className="px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 hover:bg-blue-500/30"
                    >
                      3. Drying
                    </button>
                    <button
                      onClick={() => updateStatusMutation.mutate({ loadId: load.id, status: "Completed" })}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                    >
                      4. Mark Complete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: HISTORY & ANALYTICS */}
      {activeTab === "history" && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                Completed Laundry History & Maintenance Audit
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                Verified records of completed wash cycles, fabric maintenance logs, and fiber wear tracking.
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-emerald-400">{completedLoads.length}</span>
              <span className="text-xs text-slate-400 block">Cycles Completed</span>
            </div>
          </div>

          {completedLoads.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center text-slate-500">
              No completed laundry sessions recorded yet. Completed loads will automatically log here and sync with your clothing maintenance history.
            </div>
          ) : (
            <div className="space-y-3">
              {completedLoads.map((load) => (
                <div
                  key={load.id}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div>
                    <h4 className="font-semibold text-white text-sm">{load.title}</h4>
                    <span className="text-slate-400 block mt-0.5">
                      {load.washingMethod} • {load.temperature} • {load.items?.length || 0} garments
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-slate-500">
                      Completed: {load.completedAt ? new Date(load.completedAt).toLocaleDateString() : "Finished"}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                      Completed
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 7: AI LAUNDRY ASSISTANT */}
      {activeTab === "assistant" && (
        <div className="space-y-6 animate-in fade-in max-w-3xl mx-auto">
          <div className="bg-slate-900/60 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-teal-400" />
              AI Textile & Laundry Assistant
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Ask questions about fabric combinations, water temperature safety, or care label interpretation grounded in your actual wardrobe.
            </p>
          </div>

          {/* PRESET PROMPT PILLS */}
          <div className="flex flex-wrap gap-2">
            {[
              "Which clothes should I wash today?",
              "Can I wash my cotton shirt with denim?",
              "Which garments need hand washing?",
              "Why were these garments separated?",
            ].map((pill, idx) => (
              <button
                key={idx}
                onClick={() => handleSendAssistant(pill)}
                className="px-3 py-1.5 rounded-full text-xs bg-slate-900 hover:bg-slate-800 text-teal-300 border border-teal-500/30 transition shadow-sm"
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
                      ? "bg-teal-600 text-white rounded-br-none"
                      : "bg-slate-950/80 text-slate-200 border border-slate-800 rounded-bl-none shadow"
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.action === "generate_plan" && (
                    <button
                      onClick={handleGeneratePlan}
                      className="mt-3 px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Open Smart Planner
                    </button>
                  )}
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
              placeholder="Ask a question about washing your clothes..."
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500"
            />
            <button
              onClick={() => handleSendAssistant()}
              disabled={assistantMutation.isPending || !assistantPrompt.trim()}
              className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold transition flex items-center gap-2 text-sm disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* SCHEDULE MODAL */}
      {schedulingLoad && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 animate-in fade-in zoom-in-95 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Schedule Laundry Load</h3>
              <button
                onClick={() => setSchedulingLoad(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-slate-400 block mb-1">Target Load</span>
                <span className="font-bold text-white text-sm">{schedulingLoad.title}</span>
              </div>

              {/* DATE SELECTION */}
              <div className="space-y-1.5">
                <label className="text-slate-400 block">Select Date</label>
                <div className="grid grid-cols-4 gap-2">
                  {["Today", "Tomorrow", "Weekend", "Custom"].map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setScheduleDateChoice(choice)}
                      className={`py-2 rounded-xl border text-center font-medium transition ${
                        scheduleDateChoice === choice
                          ? "bg-teal-500/20 border-teal-500 text-teal-300"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {choice}
                    </button>
                  ))}
                </div>

                {scheduleDateChoice === "Custom" && (
                  <input
                    type="date"
                    value={customScheduleDate}
                    onChange={(e) => setCustomScheduleDate(e.target.value)}
                    className="w-full mt-2 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-teal-500"
                  />
                )}
              </div>

              {/* TIME SELECTION */}
              <div className="space-y-1">
                <label className="text-slate-400 block">Preferred Time</label>
                <input
                  type="text"
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  placeholder="e.g. 10:00 AM"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              {/* FACILITY SELECTION */}
              <div className="space-y-1">
                <label className="text-slate-400 block">Washing Facility</label>
                <select
                  value={scheduleFacility}
                  onChange={(e) => setScheduleFacility(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-teal-500"
                >
                  <option value="personal_machine">Personal Machine</option>
                  <option value="shared_machine">Shared / Building Laundry</option>
                  <option value="hand_wash">Hand Wash Basin</option>
                  <option value="external_service">External Laundry Service</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setSchedulingLoad(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmScheduleLoad}
                disabled={createLoadMutation.isPending}
                className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition disabled:opacity-50"
              >
                Confirm & Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
