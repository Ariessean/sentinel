import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export interface TeamConversation {
  id: string;
  title: string | null;
  type: "direct" | "group" | "task";
  created_by: string;
  created_at: string;
  updated_at: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
  member_names: string[];
}

export interface TeamMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_initials: string;
  body: string;
  message_type: "message" | "task_assignment" | "system";
  task_id: string | null;
  created_at: string;
}

const MOCK_CONVERSATIONS: TeamConversation[] = [
  {
    id: "conv-1",
    title: "Proposal Team",
    type: "group",
    created_by: "user-1",
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 60000).toISOString(),
    last_message: "Section 3 draft is ready for review — please check before EOD",
    last_message_at: new Date(Date.now() - 12 * 60000).toISOString(),
    unread_count: 3,
    member_names: ["Marcus T.", "Priya K.", "Jordan L."],
  },
  {
    id: "conv-2",
    title: null,
    type: "direct",
    created_by: "user-2",
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 45 * 60000).toISOString(),
    last_message: "Can you assign me the compliance checklist task?",
    last_message_at: new Date(Date.now() - 45 * 60000).toISOString(),
    unread_count: 1,
    member_names: ["Priya K."],
  },
  {
    id: "conv-3",
    title: "NAVSEA Bid — Task Assignments",
    type: "task",
    created_by: "user-1",
    created_at: new Date(Date.now() - 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    last_message: "Jordan has been assigned: Cost Volume analysis",
    last_message_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    unread_count: 0,
    member_names: ["Jordan L.", "Sam R."],
  },
  {
    id: "conv-4",
    title: null,
    type: "direct",
    created_by: "user-3",
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    last_message: "Deadline extended to Friday — update the pipeline.",
    last_message_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    unread_count: 0,
    member_names: ["Marcus T."],
  },
];

const MOCK_MESSAGES: Record<string, TeamMessage[]> = {
  "conv-1": [
    { id: "m1", conversation_id: "conv-1", sender_id: "u1", sender_name: "Marcus T.", sender_initials: "MT", body: "Hey team — kicking off the NAVSEA proposal thread here.", message_type: "message", task_id: null, created_at: new Date(Date.now() - 3 * 86400000).toISOString() },
    { id: "m2", conversation_id: "conv-1", sender_id: "u2", sender_name: "Priya K.", sender_initials: "PK", body: "On it. I'll start with the executive summary.", message_type: "message", task_id: null, created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
    { id: "m3", conversation_id: "conv-1", sender_id: "u3", sender_name: "Jordan L.", sender_initials: "JL", body: "Section 3 draft is ready for review — please check before EOD", message_type: "message", task_id: null, created_at: new Date(Date.now() - 12 * 60000).toISOString() },
  ],
  "conv-2": [
    { id: "m4", conversation_id: "conv-2", sender_id: "u2", sender_name: "Priya K.", sender_initials: "PK", body: "Hi — quick question about the compliance checklist.", message_type: "message", task_id: null, created_at: new Date(Date.now() - 90 * 60000).toISOString() },
    { id: "m5", conversation_id: "conv-2", sender_id: "u2", sender_name: "Priya K.", sender_initials: "PK", body: "Can you assign me the compliance checklist task?", message_type: "message", task_id: null, created_at: new Date(Date.now() - 45 * 60000).toISOString() },
  ],
  "conv-3": [
    { id: "m6", conversation_id: "conv-3", sender_id: "u1", sender_name: "System", sender_initials: "SY", body: "Jordan has been assigned: Cost Volume analysis", message_type: "task_assignment", task_id: "task-1", created_at: new Date(Date.now() - 2 * 3600000).toISOString() },
  ],
  "conv-4": [
    { id: "m7", conversation_id: "conv-4", sender_id: "u3", sender_name: "Marcus T.", sender_initials: "MT", body: "Deadline extended to Friday — update the pipeline.", message_type: "message", task_id: null, created_at: new Date(Date.now() - 5 * 3600000).toISOString() },
  ],
};

async function fetchConversations(): Promise<TeamConversation[]> {
  if (!isSupabaseConfigured || !supabase) return MOCK_CONVERSATIONS;
  try {
    const { data, error } = await supabase
      .from("team_conversations")
      .select("*, team_conversation_members(user_id), team_messages(body, created_at, sender_id)")
      .order("updated_at", { ascending: false });
    if (error || !data) return MOCK_CONVERSATIONS;
    return data as TeamConversation[];
  } catch {
    return MOCK_CONVERSATIONS;
  }
}

async function fetchMessages(conversationId: string): Promise<TeamMessage[]> {
  if (!isSupabaseConfigured || !supabase) return MOCK_MESSAGES[conversationId] ?? [];
  try {
    const { data, error } = await supabase
      .from("team_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });
    if (error || !data) return MOCK_MESSAGES[conversationId] ?? [];
    return data as TeamMessage[];
  } catch {
    return MOCK_MESSAGES[conversationId] ?? [];
  }
}

export function useTeamConversations() {
  return useQuery({
    queryKey: ["team-conversations"],
    queryFn: fetchConversations,
    staleTime: 30_000,
  });
}

export function useTeamMessages(conversationId: string | null) {
  return useQuery({
    queryKey: ["team-messages", conversationId],
    queryFn: () => fetchMessages(conversationId!),
    enabled: !!conversationId,
    staleTime: 15_000,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ conversationId, body, senderId }: { conversationId: string; body: string; senderId: string }) => {
      if (!isSupabaseConfigured || !supabase) {
        const newMsg: TeamMessage = {
          id: `m-${Date.now()}`,
          conversation_id: conversationId,
          sender_id: senderId,
          sender_name: "You",
          sender_initials: "YO",
          body,
          message_type: "message",
          task_id: null,
          created_at: new Date().toISOString(),
        };
        return newMsg;
      }
      const { data, error } = await supabase
        .from("team_messages")
        .insert({ conversation_id: conversationId, sender_id: senderId, body })
        .select()
        .single();
      if (error) throw error;
      return data as TeamMessage;
    },
    onSuccess: (_, { conversationId }) => {
      qc.invalidateQueries({ queryKey: ["team-messages", conversationId] });
      qc.invalidateQueries({ queryKey: ["team-conversations"] });
    },
  });
}
