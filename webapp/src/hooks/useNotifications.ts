import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export interface AppNotification {
  id: string;
  user_id: string;
  type: "opportunity" | "proposal" | "approval" | "compliance" | "system" | "agent";
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

const TYPE_COLORS: Record<string, string> = {
  opportunity: "text-blue-400 bg-blue-400/10",
  proposal: "text-sky-400 bg-sky-400/10",
  approval: "text-amber-400 bg-amber-400/10",
  compliance: "text-indigo-400 bg-indigo-400/10",
  system: "text-slate-400 bg-slate-400/10",
  agent: "text-emerald-400 bg-emerald-400/10",
};

export function getNotificationColor(type: string) {
  return TYPE_COLORS[type] || TYPE_COLORS.system;
}

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const fetchNotifications = useCallback(async () => {
    if (!supabase || !user) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) console.error("Notifications fetch error:", error);
      setNotifications((data as AppNotification[]) || []);
    } catch (err) {
      console.error("Notifications fetch failed:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markAsRead = useCallback(
    async (id: string) => {
      if (!supabase || !user) return;
      await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", id)
        .eq("user_id", user.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    },
    [user]
  );

  const markAllAsRead = useCallback(async () => {
    if (!supabase || !user) return;
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [user]);

  // Fetch on mount / user change
  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Realtime subscription
  useEffect(() => {
    if (!supabase || !user) return;

    const channel = supabase
      .channel("notifications-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as AppNotification, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [user]);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refresh: fetchNotifications,
  };
}
