import { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Send, Search, Plus, MessageSquare, CheckSquare, Paperclip,
  AtSign, MoreHorizontal, ArrowLeft, Users, User, ClipboardList,
  Phone, Video, Star, Filter,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { useTeamConversations, useTeamMessages, useSendMessage } from "@/hooks/useTeamMessages";
import type { TeamConversation } from "@/hooks/useTeamMessages";
import { PageHeader } from "@/components/shared/PageHeader";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";

/* ── Types ──────────────────────────────────────────────────────────── */
type ConvFilter = "all" | "direct" | "group" | "task" | "unread";

const FILTER_CHIPS: { key: ConvFilter; label: string; icon: typeof MessageSquare }[] = [
  { key: "all",    label: "All",    icon: MessageSquare },
  { key: "direct", label: "Direct", icon: User },
  { key: "group",  label: "Groups", icon: Users },
  { key: "task",   label: "Tasks",  icon: ClipboardList },
  { key: "unread", label: "Unread", icon: Filter },
];

/* ── Initials Avatar ────────────────────────────────────────────────── */
function Initials({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const parts = name.trim().split(" ");
  const letters = parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : name.slice(0, 2);
  const sz = size === "lg" ? "h-10 w-10 text-[13px]" : size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-[11px]";
  return (
    <div className={cn("shrink-0 rounded-full bg-primary/15 flex items-center justify-center font-mono font-bold text-primary ring-1 ring-primary/20", sz)}>
      {letters.toUpperCase()}
    </div>
  );
}

/* ── Conversation Row ───────────────────────────────────────────────── */
function ConvRow({ conv, active, onClick }: { conv: TeamConversation; active: boolean; onClick: () => void }) {
  const title = conv.title ?? conv.member_names[0] ?? "Direct Message";
  const time = conv.last_message_at ? formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true }) : "";
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-3 px-3.5 py-3 rounded-lg text-left transition-all group",
        active ? "bg-primary/[0.08] ring-1 ring-primary/20" : "hover:bg-muted/50"
      )}
    >
      <Initials name={title} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("text-[13px] font-semibold truncate leading-tight", active ? "text-primary" : "text-foreground")}>{title}</span>
          <span className="shrink-0 text-[10px] text-muted-foreground whitespace-nowrap">{time}</span>
        </div>
        {conv.last_message && (
          <p className="text-[12px] text-muted-foreground truncate mt-0.5 leading-snug">{conv.last_message}</p>
        )}
        <span className={cn(
          "inline-block mt-1 text-[9px] font-mono font-semibold rounded px-1.5 py-0.5 uppercase tracking-wide",
          conv.type === "task" ? "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20"
          : conv.type === "group" ? "bg-primary/10 text-primary ring-1 ring-primary/20"
          : "bg-muted text-muted-foreground"
        )}>{conv.type}</span>
      </div>
      {conv.unread_count > 0 && (
        <span className="shrink-0 mt-0.5 h-5 min-w-[20px] rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center px-1.5 ring-2 ring-background">
          {conv.unread_count}
        </span>
      )}
    </button>
  );
}

/* ── Thread / Chat View ─────────────────────────────────────────────── */
function ThreadView({ conv, onBack }: { conv: TeamConversation; onBack: () => void }) {
  const { data: messages = [] } = useTeamMessages(conv.id);
  const { mutate: sendMessage, isPending } = useSendMessage();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  const title = conv.title ?? conv.member_names[0] ?? "Direct Message";

  function handleSend() {
    const body = draft.trim();
    if (!body) return;
    sendMessage({ conversationId: conv.id, body, senderId: "current-user" });
    setDraft("");
  }

  return (
    <div className="flex flex-col h-full">
      {/* ── Chat Header — padded inside panel ── */}
      <div className="shrink-0 flex items-center gap-3 px-6 py-3.5 border-b border-border bg-card">
        <button onClick={onBack} className="md:hidden shrink-0 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition -ml-1">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Initials name={title} size="lg" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[15px] text-foreground truncate">{title}</p>
          <p className="text-[12px] text-muted-foreground truncate">
            {conv.member_names.join(", ")}
            {conv.type !== "direct" && <span className="ml-1.5 text-[10px] font-mono uppercase opacity-60">· {conv.type}</span>}
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-0.5">
          {[Phone, Video, Search, Star, MoreHorizontal].map((Icon, i) => (
            <button key={i} className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition">
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      {/* ── Messages Body — centered readable column ── */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-background/50">
        <div className="max-w-[720px] mx-auto px-6 py-5 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <MessageSquare className="h-7 w-7 text-primary/50" />
              </div>
              <p className="text-[15px] font-semibold text-foreground">No messages yet</p>
              <p className="text-[13px] text-muted-foreground mt-1.5 max-w-xs">Start the conversation below.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender_id === "current-user";
              const isTask = msg.message_type === "task_assignment";
              return (
                <div key={msg.id} className={cn("flex gap-3", isMe ? "flex-row-reverse" : "flex-row")}>
                  {!isMe && <Initials name={msg.sender_name} size="sm" />}
                  <div className={cn("max-w-[75%] flex flex-col gap-1", isMe ? "items-end" : "items-start")}>
                    {!isMe && <span className="text-[11px] text-muted-foreground font-medium px-1">{msg.sender_name}</span>}
                    {isTask ? (
                      <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 ring-1 ring-amber-500/20 px-4 py-3 text-[14px] text-amber-700 dark:text-amber-400">
                        <CheckSquare className="h-4 w-4 shrink-0 mt-0.5" /><span>{msg.body}</span>
                      </div>
                    ) : (
                      <div className={cn(
                        "rounded-2xl px-4 py-3 text-[15px] leading-relaxed",
                        isMe ? "bg-primary text-primary-foreground rounded-tr-md" : "bg-card ring-1 ring-border text-foreground rounded-tl-md shadow-sm"
                      )}>{msg.body}</div>
                    )}
                    <span className="text-[11px] text-muted-foreground/70 px-1">
                      {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Composer — pinned bottom, centered matching messages ── */}
      <div className="shrink-0 border-t border-border bg-card">
        <div className="max-w-[720px] mx-auto px-6 py-3">
          <div className="flex items-center gap-1 mb-2">
            {[
              { icon: Paperclip, label: "Attach" },
              { icon: ClipboardList, label: "Assign Task" },
              { icon: AtSign, label: "Mention" },
            ].map(a => (
              <button key={a.label} className="h-7 px-2 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 transition flex items-center gap-1.5">
                <a.icon className="h-3.5 w-3.5" /> {a.label}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2.5 rounded-2xl bg-background ring-1 ring-border focus-within:ring-primary/40 focus-within:ring-2 px-4 py-2.5 transition-all shadow-sm">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Type a message…"
              rows={1}
              className="flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground/50 resize-none outline-none py-0.5 min-h-[24px] max-h-[120px] leading-relaxed"
            />
            <button
              onClick={handleSend}
              disabled={!draft.trim() || isPending}
              className="shrink-0 flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-30 transition-all shadow-sm"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="text-[10px] text-muted-foreground/50 mt-1.5 text-center font-mono">Enter to send · Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  );
}

/* ── Empty Thread State — centered in full-height readable area ────── */
function EmptyThread() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8 bg-background/30">
      <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5 ring-1 ring-primary/20">
        <MessageSquare className="h-8 w-8 text-primary/50" />
      </div>
      <p className="font-semibold text-[16px] text-foreground">Select a conversation</p>
      <p className="text-[13px] text-muted-foreground mt-2 max-w-[280px] leading-relaxed">
        Choose a thread from your inbox to read messages and reply to your team.
      </p>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════════════ */
export default function MessagesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ConvFilter>("all");
  const { data: convs = [], isLoading } = useTeamConversations();
  const [mobileChat, setMobileChat] = useState(false);

  const activeId = searchParams.get("conv");
  const activeConv = convs.find((c) => c.id === activeId) ?? null;

  const filtered = convs.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch = !q || (c.title ?? "").toLowerCase().includes(q) || c.member_names.some(n => n.toLowerCase().includes(q)) || (c.last_message ?? "").toLowerCase().includes(q);
    const matchesFilter = filter === "all" || (filter === "unread" && c.unread_count > 0) || filter === c.type;
    return matchesSearch && matchesFilter;
  });

  const totalUnread = convs.reduce((s, c) => s + c.unread_count, 0);

  function selectConv(id: string) { setSearchParams({ conv: id }); setMobileChat(true); }
  function goBack() { setSearchParams({}); setMobileChat(false); }

  /* ── Inbox Panel ── */
  const inboxPanel = (
    <div className="flex flex-col h-full bg-card rounded-xl border border-border overflow-hidden">
      {/* Search + Filters — generous inner padding */}
      <div className="shrink-0 px-5 pt-4 pb-3 border-b border-border space-y-2.5">
        <div className="flex items-center gap-2.5 rounded-lg bg-background ring-1 ring-border focus-within:ring-primary/40 focus-within:ring-2 px-3.5 py-2.5 transition-all">
          <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations…"
            className="flex-1 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground/50 outline-none"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {FILTER_CHIPS.map(({ key, label, icon: Icon }) => (
            <button
              key={key} onClick={() => setFilter(key)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-all",
                filter === key ? "bg-primary/10 text-primary ring-1 ring-primary/20 font-semibold" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
              )}
            >
              <Icon className="h-3 w-3" /> {label}
              {key === "unread" && totalUnread > 0 && <span className="ml-0.5 text-[10px] font-bold text-primary">{totalUnread}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Unread badge */}
      {totalUnread > 0 && filter !== "unread" && (
        <div className="shrink-0 mx-5 mt-3 px-3.5 py-2 rounded-lg bg-primary/[0.06] ring-1 ring-primary/15 text-[11px] text-primary font-medium">
          {totalUnread} unread message{totalUnread !== 1 ? "s" : ""}
        </div>
      )}

      {/* Conversation list — scrolls internally, padded rows */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5 min-h-0">
        {isLoading ? (
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3.5 py-3 rounded-lg">
              <div className="h-9 w-9 rounded-full bg-muted animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-2/3 rounded bg-muted animate-pulse" />
                <div className="h-2.5 w-4/5 rounded bg-muted/60 animate-pulse" />
              </div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-14">
            <MessageSquare className="h-10 w-10 text-muted-foreground/20 mb-3" />
            <p className="text-[13px] text-muted-foreground">{search ? "No matches" : "No conversations"}</p>
          </div>
        ) : (
          filtered.map((conv) => (
            <ConvRow key={conv.id} conv={conv} active={conv.id === activeId} onClick={() => selectConv(conv.id)} />
          ))
        )}
      </div>
    </div>
  );

  /* ── Chat Panel ── */
  const chatPanel = (
    <div className="flex flex-col h-full bg-card rounded-xl border border-border overflow-hidden">
      {activeConv ? <ThreadView conv={activeConv} onBack={goBack} /> : <EmptyThread />}
    </div>
  );

  return (
    <div className="flex flex-col -mx-4 md:-mx-6 -mt-4 md:-mt-6 -mb-4 md:-mb-6 h-[calc(100dvh-3.5rem)]">
      {/* ── Header row — padded inside the full-bleed container ── */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 px-5 md:px-6 pt-4 md:pt-5 pb-3">
        <PageHeader
          eyebrow="Mission · Messages"
          title="Team Messages"
          description="Direct messages, group threads, and task assignments."
        />
        <button className="shrink-0 flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm self-start sm:self-auto">
          <Plus className="h-3.5 w-3.5" /> New Message
        </button>
      </div>

      {/* ── Desktop: full-height 33/67 panels ── */}
      <div className="hidden md:flex flex-1 min-h-0 px-6 pb-5 gap-0">
        <ResizablePanelGroup
          direction="horizontal"
          autoSaveId="sentinel-messages-v4"
        >
          <ResizablePanel defaultSize={33} minSize={24} maxSize={42} className="pr-2.5">
            {inboxPanel}
          </ResizablePanel>
          <ResizableHandle className="w-[5px] rounded-full bg-transparent hover:bg-primary/20 active:bg-primary/30 transition-colors cursor-col-resize" />
          <ResizablePanel defaultSize={67} minSize={50} className="pl-2.5">
            {chatPanel}
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* ── Mobile: full-height single panel ── */}
      <div className="md:hidden flex-1 min-h-0 px-4 pb-20">
        {mobileChat && activeConv ? chatPanel : inboxPanel}
      </div>
    </div>
  );
}
