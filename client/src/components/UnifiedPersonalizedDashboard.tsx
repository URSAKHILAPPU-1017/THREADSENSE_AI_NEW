import React from "react";
import {
  Sparkles,
  Layers3,
  Shirt,
  Droplets,
  Leaf,
  Calendar,
  ArrowRight,
  TrendingUp,
  Clock,
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FolderHeart,
  ChevronRight,
  Sliders,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

interface UnifiedPersonalizedDashboardProps {
  userId?: string;
  onNavigate: (route: string) => void;
  onOpenOnboarding: () => void;
}

export default function UnifiedPersonalizedDashboard({
  userId = "guest",
  onNavigate,
  onOpenOnboarding,
}: UnifiedPersonalizedDashboardProps) {
  const summaryQuery = trpc.dashboard.summary.useQuery({ userId });

  if (summaryQuery.isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 bg-muted/40 rounded-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 bg-muted/30 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-muted/30 rounded-2xl" />
          <div className="h-72 bg-muted/30 rounded-2xl" />
        </div>
      </div>
    );
  }

  const data = summaryQuery.data;
  if (!data) return null;

  const {
    userGreeting,
    wardrobeOverview,
    recentGarments,
    personalizedRecommendations,
    upcomingOutfitPlans,
    reminders,
    sustainabilityHighlights,
    preferencesSummary,
    emptyStates,
  } = data;

  return (
    <div className="space-y-6">
      {/* 1. HERO GREETING BANNER */}
      <div className="p-6 md:p-8 rounded-3xl border border-border bg-gradient-to-br from-card via-card to-muted/30 shadow-sm relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {userGreeting.personalizationActive ? "Smart Personalization Active" : "Neutral Standard Mode"}
              </span>
              {preferencesSummary.primaryStyles.length > 0 && (
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  • {preferencesSummary.primaryStyles.slice(0, 2).join(", ")}
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
              {userGreeting.salutation}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {userGreeting.message}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigate("wardrobe")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Garment
            </button>
            <button
              onClick={() => onNavigate("stylelab")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-muted text-card-foreground transition-all"
            >
              <Sparkles className="w-4 h-4 text-indigo-500" />
              Stylist Lab
            </button>
          </div>
        </div>
      </div>

      {/* 2. REAL METRIC TILES */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Closet */}
        <div
          onClick={() => onNavigate("wardrobe")}
          className="p-5 rounded-2xl border border-border bg-card hover:border-primary/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Wardrobe Total</span>
            <Layers3 className="w-4 h-4 group-hover:text-primary transition-colors" />
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-foreground">
            {wardrobeOverview.totalItems}
          </div>
          <span className="text-xs text-muted-foreground mt-1 block">
            {wardrobeOverview.activeItems} active pieces in rotation
          </span>
        </div>

        {/* Laundry Basket */}
        <div
          onClick={() => onNavigate("laundry")}
          className="p-5 rounded-2xl border border-border bg-card hover:border-cyan-500/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">In Laundry</span>
            <Droplets className="w-4 h-4 group-hover:text-cyan-500 transition-colors" />
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-foreground">
            {wardrobeOverview.inLaundryItems}
          </div>
          <span className="text-xs text-muted-foreground mt-1 block">
            {sustainabilityHighlights.activeLoadsCount} active load{sustainabilityHighlights.activeLoadsCount !== 1 ? "s" : ""} in cycle
          </span>
        </div>

        {/* Utilization Score */}
        <div
          onClick={() => onNavigate("sustainability")}
          className="p-5 rounded-2xl border border-border bg-card hover:border-emerald-500/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Wardrobe Utilization</span>
            <Leaf className="w-4 h-4 group-hover:text-emerald-500 transition-colors" />
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-foreground">
            {sustainabilityHighlights.utilizationScore}%
          </div>
          <span className="text-xs text-muted-foreground mt-1 block">
            {wardrobeOverview.dormantItems} dormant item{wardrobeOverview.dormantItems !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Care & Maintenance */}
        <div
          onClick={() => onNavigate("care")}
          className="p-5 rounded-2xl border border-border bg-card hover:border-purple-500/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-muted-foreground mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Reminders</span>
            <Clock className="w-4 h-4 group-hover:text-purple-500 transition-colors" />
          </div>
          <div className="text-2xl md:text-3xl font-extrabold text-foreground">
            {reminders.laundryAlertsCount + reminders.careMaintenanceCount}
          </div>
          <span className="text-xs text-muted-foreground mt-1 block">
            {reminders.laundryAlertsCount} laundry, {reminders.careMaintenanceCount} care alerts
          </span>
        </div>
      </div>

      {/* 3. MAIN DASHBOARD GRIDS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN (2 COLS): Top Recommendation & Recently Added */}
        <div className="lg:col-span-2 space-y-6">
          {/* Top Recommendation Highlight */}
          <div className="p-6 rounded-3xl border border-border bg-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <h3 className="text-base font-bold text-foreground">Personalized Outfit of the Day</h3>
              </div>
              <button
                onClick={() => onNavigate("stylelab")}
                className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
              >
                View all combinations <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {personalizedRecommendations.topPick ? (
              <div className="p-4 rounded-2xl bg-muted/30 border border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                      {personalizedRecommendations.topPick.score}% Harmony Score
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {personalizedRecommendations.topPick.occasion} • {personalizedRecommendations.topPick.stylingApproach}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-foreground">
                    {personalizedRecommendations.topPick.title}
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-lg">
                    {personalizedRecommendations.topPick.reason}
                  </p>
                </div>
                <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    onClick={() => onNavigate("threadview")}
                    className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-all text-center"
                  >
                    Try on 3D Avatar
                  </button>
                  <button
                    onClick={() => onNavigate("stylelab")}
                    className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-muted text-card-foreground transition-all text-center"
                  >
                    View Breakdown
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-border rounded-2xl text-muted-foreground text-xs space-y-2">
                <Shirt className="w-8 h-8 mx-auto text-muted-foreground/30 mb-1" />
                <p className="font-semibold text-foreground">No active outfit recommendations yet</p>
                <p className="max-w-md mx-auto">
                  {emptyStates.isWardrobeEmpty
                    ? "Add clothing pieces to your wardrobe to receive tailored outfit recommendations."
                    : "Generate your first look with the AI Fashion Stylist."}
                </p>
                <button
                  onClick={() => onNavigate(emptyStates.isWardrobeEmpty ? "wardrobe" : "stylelab")}
                  className="mt-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground"
                >
                  {emptyStates.isWardrobeEmpty ? "Upload Garments" : "Generate Looks"}
                </button>
              </div>
            )}
          </div>

          {/* Recently Added Garments */}
          <div className="p-6 rounded-3xl border border-border bg-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers3 className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">Recently Added Pieces</h3>
              </div>
              <button
                onClick={() => onNavigate("wardrobe")}
                className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"
              >
                Browse closet <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentGarments.recentlyAdded.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {recentGarments.recentlyAdded.map(item => (
                  <div
                    key={item.id}
                    onClick={() => onNavigate("wardrobe")}
                    className="p-3 rounded-2xl border border-border bg-muted/20 hover:border-primary/50 transition-all cursor-pointer group text-left"
                  >
                    <div className="aspect-square rounded-xl bg-muted overflow-hidden mb-2 relative">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                          <Shirt className="w-6 h-6" />
                        </div>
                      )}
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/60 text-white backdrop-blur-xs">
                        {item.primaryColor}
                      </span>
                    </div>
                    <h5 className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                      {item.name}
                    </h5>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      {item.category} • {item.fabric || "Cotton"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-border rounded-2xl text-muted-foreground text-xs space-y-2">
                <p>Your wardrobe has no clothing pieces yet.</p>
                <button
                  onClick={() => onNavigate("wardrobe")}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground"
                >
                  Upload First Garment
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (1 COL): Weekly Plans, Reminders & Sustainability */}
        <div className="space-y-6">
          {/* Upcoming Outfit Plans */}
          <div className="p-6 rounded-3xl border border-border bg-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-500" />
                <h3 className="text-sm font-bold text-foreground">Weekly Outfit Schedule</h3>
              </div>
              <button
                onClick={() => onNavigate("planner")}
                className="text-xs text-primary font-semibold hover:underline"
              >
                Calendar
              </button>
            </div>

            {upcomingOutfitPlans.length > 0 ? (
              <div className="space-y-2">
                {upcomingOutfitPlans.map(plan => (
                  <div key={plan.id} className="p-3 rounded-xl border border-border bg-muted/20 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-foreground block">{plan.title}</span>
                      <span className="text-[11px] text-muted-foreground">
                        {plan.plannedDate} • {plan.occasion}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-500/10 text-purple-500">
                      Planned
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl space-y-1">
                <p>No outfits scheduled for this week.</p>
                <button
                  onClick={() => onNavigate("planner")}
                  className="text-xs text-primary font-semibold hover:underline block mx-auto pt-1"
                >
                  Schedule an outfit
                </button>
              </div>
            )}
          </div>

          {/* Active Notifications & Reminders */}
          <div className="p-6 rounded-3xl border border-border bg-card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-500" />
                <h3 className="text-sm font-bold text-foreground">Recent Activity & Reminders</h3>
              </div>
            </div>

            {reminders.notifications.length > 0 ? (
              <div className="space-y-2">
                {reminders.notifications.slice(0, 4).map(n => (
                  <div
                    key={n.id}
                    onClick={() => n.actionRoute && onNavigate(n.actionRoute)}
                    className="p-3 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground truncate pr-2">{n.title}</span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                      {n.message}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                All caught up. No urgent care or laundry tasks.
              </div>
            )}
          </div>

          {/* Sustainability & Style More Buy Less */}
          <div className="p-6 rounded-3xl border border-emerald-500/20 bg-emerald-500/5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Leaf className="w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Style More, Buy Less</h4>
              </div>
              <button
                onClick={() => onNavigate("sustainability")}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Analytics
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You have <strong className="text-foreground">{wardrobeOverview.dormantItems} unworn pieces</strong>.
              Pair them with staple items to raise your wardrobe utilization above {sustainabilityHighlights.utilizationScore}%.
            </p>
            <button
              onClick={() => onNavigate("sustainability")}
              className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
            >
              Explore Restyling Combinations
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
