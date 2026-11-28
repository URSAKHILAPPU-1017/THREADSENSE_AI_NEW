import React, { useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  X,
  Droplets,
  Sparkles,
  Shirt,
  Calendar,
  AlertCircle,
  ExternalLink,
  Info,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
  userId?: string;
}

export default function NotificationCenter({
  isOpen,
  onClose,
  onNavigate,
  userId = "guest",
}: NotificationCenterProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const notifsQuery = trpc.notifications.list.useQuery({
    userId,
    category: selectedCategory === "all" ? undefined : selectedCategory,
  });

  const markRead = trpc.notifications.markRead.useMutation();
  const markAllRead = trpc.notifications.markAllRead.useMutation();
  const dismiss = trpc.notifications.dismiss.useMutation();
  const utils = trpc.useUtils();

  if (!isOpen) return null;

  const notifications = notifsQuery.data || [];
  const unreadCount = notifications.filter(n => n.isRead === 0).length;

  const handleMarkAllRead = async () => {
    try {
      await markAllRead.mutateAsync({ userId });
      utils.notifications.list.invalidate();
      toast.success("All notifications marked as read.");
    } catch {
      toast.error("Failed to mark all as read.");
    }
  };

  const handleActionClick = async (notifId: string, actionRoute?: string | null) => {
    try {
      await markRead.mutateAsync({ id: notifId, userId });
      utils.notifications.list.invalidate();
      if (actionRoute) {
        onNavigate(actionRoute);
        onClose();
      }
    } catch {
      // ignore
    }
  };

  const handleDismiss = async (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    try {
      await dismiss.mutateAsync({ id: notifId, userId });
      utils.notifications.list.invalidate();
    } catch {
      // ignore
    }
  };

  const getCategoryIcon = (category: string) => {
    if (category.startsWith("laundry") || category.includes("wash")) {
      return <Droplets className="w-4 h-4 text-cyan-500" />;
    }
    if (category.includes("care") || category.includes("maintenance")) {
      return <Shirt className="w-4 h-4 text-emerald-500" />;
    }
    if (category.includes("outfit") || category.includes("plan")) {
      return <Calendar className="w-4 h-4 text-purple-500" />;
    }
    return <Sparkles className="w-4 h-4 text-primary" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-card-foreground">
        {/* Header */}
        <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Notifications & Reminders</h3>
              <span className="text-[11px] text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="p-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            )}
            <button onClick={onClose} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-2.5 border-b border-border bg-card/60 overflow-x-auto text-[11px]">
          {[
            { id: "all", label: "All" },
            { id: "laundry", label: "Laundry" },
            { id: "care_maintenance", label: "Care" },
            { id: "outfit_plan", label: "Outfits" },
            { id: "wardrobe_activity", label: "Wardrobe" },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setSelectedCategory(f.id)}
              className={`px-3 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                selectedCategory === f.id
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="overflow-y-auto flex-1 divide-y divide-border p-2 space-y-1">
          {notifications.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-xs space-y-2">
              <Bell className="w-8 h-8 mx-auto text-muted-foreground/30 mb-1" />
              <p className="font-semibold text-foreground">No active notifications</p>
              <p className="max-w-xs mx-auto text-[11px]">
                You'll receive alerts for laundry loads in progress, garments needing wash, and scheduled outfit reminders.
              </p>
            </div>
          ) : (
            notifications.map(n => {
              const isUnread = n.isRead === 0;
              return (
                <div
                  key={n.id}
                  onClick={() => handleActionClick(n.id, n.actionRoute)}
                  className={`p-3 rounded-xl transition-all cursor-pointer flex items-start gap-3 text-left group ${
                    isUnread ? "bg-primary/5 hover:bg-primary/10 border border-primary/15" : "hover:bg-muted/50"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-card border border-border shrink-0 mt-0.5">
                    {getCategoryIcon(n.category)}
                  </div>
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xs font-semibold block truncate ${isUnread ? "text-foreground font-bold" : "text-muted-foreground"}`}>
                        {n.title}
                      </span>
                      {isUnread && (
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                      {n.message}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                      <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      {n.actionRoute && (
                        <span className="text-primary font-medium flex items-center gap-1 hover:underline">
                          View details <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={e => handleDismiss(e, n.id)}
                    className="p-1 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
