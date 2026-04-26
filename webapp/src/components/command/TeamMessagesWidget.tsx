import { Link } from "react-router-dom";
import { MessageSquare, ArrowRight } from "lucide-react";
import { useTeamConversations } from "@/hooks/useTeamMessages";
import { formatDistanceToNow } from "date-fns";

function Initials({ name }: { name: string }) {
  const parts = name.trim().split(" ");
  const letters = parts.length >= 2
    ? parts[0][0] + parts[parts.length - 1][0]
    : name.slice(0, 2);
  return (
    <div className="shrink-0 h-8 w-8 rounded-full bg-primary/15 flex items-center justify-center font-mono text-[11px] font-bold text-primary ring-1 ring-primary/20">
      {letters.toUpperCase()}
    </div>
  );
}

export function TeamMessagesWidget() {
  const { data: convs = [], isLoading } = useTeamConversations();
  const totalUnread = convs.reduce((s, c) => s + c.unread_count, 0);
  const preview = convs.slice(0, 4);

  return (
    <div className="glass rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground flex items-center gap-2">
            Team Messages
            {totalUnread > 0 ? (
              <span className="rounded-full bg-sky-500/15 px-1.5 py-0.5 font-mono text-[9px] text-sky-400 ring-1 ring-sky-500/20">
                {totalUnread} unread
              </span>
            ) : null}
          </h3>
          <p className="text-[11px] text-[#475569]">Direct messages &amp; task assignments</p>
        </div>
        <Link
          to="/messages"
          className="flex items-center gap-1 text-[11px] text-primary hover:text-primary/80 transition-colors"
        >
          Open <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      {/* List */}
      <div className="space-y-1">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-2 rounded-lg">
              <div className="h-8 w-8 rounded-full bg-foreground/[0.06] animate-pulse shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-1/2 rounded bg-foreground/[0.06] animate-pulse" />
                <div className="h-2.5 w-3/4 rounded bg-foreground/[0.04] animate-pulse" />
              </div>
            </div>
          ))
        ) : preview.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <MessageSquare className="h-7 w-7 text-foreground/20 mb-2" />
            <p className="text-[12px] text-[#475569]">No team messages yet</p>
            <Link
              to="/messages"
              className="mt-2 text-[11px] text-primary hover:underline"
            >
              Start a conversation
            </Link>
          </div>
        ) : (
          preview.map((conv) => {
            const senderName = conv.member_names[0] ?? "Team";
            const convTitle = conv.title ?? senderName;
            const time = conv.last_message_at
              ? formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true })
              : "";
            return (
              <Link
                key={conv.id}
                to={`/messages?conv=${conv.id}`}
                className="group flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-foreground/[0.04] min-h-[44px]"
              >
                <Initials name={convTitle} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-foreground truncate">{convTitle}</span>
                    <span className="shrink-0 text-[10px] text-[#475569]">{time}</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] truncate mt-0.5">{conv.last_message ?? "No messages yet"}</p>
                </div>
                {conv.unread_count > 0 ? (
                  <span className="shrink-0 mt-1 h-4 min-w-[16px] rounded-full bg-sky-500 text-white text-[9px] font-bold flex items-center justify-center px-1">
                    {conv.unread_count}
                  </span>
                ) : null}
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
