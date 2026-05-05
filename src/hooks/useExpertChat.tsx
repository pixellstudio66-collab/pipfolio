import { useState, useCallback, useRef } from "react";

export type AgentType = "strategist" | "advanced_strategist" | "trading_expert" | "investment_expert" | "journal_expert";

export type ModelId =
  | "auto"
  | "gemini-flash"
  | "gemini-pro"
  | "gpt-5"
  | "gpt-5-reasoning"
  | "kimi-k2.6";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  thinking?: string;
  model?: ModelId;
  timestamp: Date;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-expert-panel`;

const EMPTY_STATE: Record<AgentType, ChatMessage[]> = {
  strategist: [],
  advanced_strategist: [],
  trading_expert: [],
  investment_expert: [],
  journal_expert: [],
};

export const useExpertChat = (onAssistantComplete?: (agent: AgentType, text: string) => void) => {
  const [messages, setMessages] = useState<Record<AgentType, ChatMessage[]>>(EMPTY_STATE);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingAgent, setStreamingAgent] = useState<AgentType | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<Record<AgentType, ChatMessage[]>>(EMPTY_STATE);
  const onCompleteRef = useRef(onAssistantComplete);
  onCompleteRef.current = onAssistantComplete;

  const updateMessages = useCallback((updater: (prev: Record<AgentType, ChatMessage[]>) => Record<AgentType, ChatMessage[]>) => {
    const next = updater(messagesRef.current);
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const sendMessage = useCallback(async (
    agent: AgentType,
    userInput: string,
    tradeContext?: any,
    model: ModelId = "auto",
  ) => {
    const userMsg: ChatMessage = { role: "user", content: userInput, timestamp: new Date() };
    const priorHistory = messagesRef.current[agent] ?? [];
    const requestId = crypto.randomUUID();

    updateMessages(prev => ({ ...prev, [agent]: [...prev[agent], userMsg] }));

    setIsStreaming(true);
    setStreamingAgent(agent);
    abortRef.current?.abort();
    const controller = new AbortController();
    (controller as AbortController & { requestId?: string }).requestId = requestId;
    abortRef.current = controller;

    let assistantSoFar = "";
    let thinkingSoFar = "";
    const apiMessages = [...priorHistory, userMsg].map(m => ({ role: m.role, content: m.content }));

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: apiMessages, agent_type: agent, trade_context: tradeContext, model }),
        signal: controller.signal,
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
        throw new Error(errData.error || "Stream failed");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      const upsertAssistant = (chunk: string, kind: "content" | "thinking") => {
        if (kind === "content") assistantSoFar += chunk;
        else thinkingSoFar += chunk;
        updateMessages(prev => {
          const agentMsgs = [...prev[agent]];
          const last = agentMsgs[agentMsgs.length - 1];
          const updated: ChatMessage = {
            role: "assistant",
            content: assistantSoFar,
            thinking: thinkingSoFar || undefined,
            model,
            timestamp: last?.role === "assistant" ? last.timestamp : new Date(),
          };
          if (last?.role === "assistant") {
            agentMsgs[agentMsgs.length - 1] = updated;
          } else {
            agentMsgs.push(updated);
          }
          return { ...prev, [agent]: agentMsgs };
        });
      };

      const handleDelta = (delta: any) => {
        if (!delta) return;
        // Standard text chunk
        const c = delta.content;
        if (typeof c === "string" && c) upsertAssistant(c, "content");
        // Reasoning / thinking chunk — providers vary in field name
        const r =
          delta.reasoning_content ??
          delta.reasoning ??
          delta.thinking ??
          (delta.message && (delta.message.reasoning_content || delta.message.thinking));
        if (typeof r === "string" && r) upsertAssistant(r, "thinking");
      };

      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            handleDelta(parsed.choices?.[0]?.delta);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw) continue;
          if (raw.endsWith("\r")) raw = raw.slice(0, -1);
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            handleDelta(parsed.choices?.[0]?.delta);
          } catch { /* ignore */ }
        }
      }

      if (assistantSoFar && onCompleteRef.current) {
        onCompleteRef.current(agent, assistantSoFar);
      }
    } catch (err: any) {
      if (err.name === "AbortError") return;
      updateMessages(prev => ({
        ...prev,
        [agent]: [...prev[agent], {
          role: "assistant",
          content: `❌ ${err.message || "Connection error"}`,
          timestamp: new Date(),
        }],
      }));
    } finally {
      if ((abortRef.current as (AbortController & { requestId?: string }) | null)?.requestId === requestId) {
        setIsStreaming(false);
        setStreamingAgent(null);
      }
    }
  }, [updateMessages]);

  const clearChat = useCallback((agent: AgentType) => {
    updateMessages(prev => ({ ...prev, [agent]: [] }));
  }, [updateMessages]);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  return { messages, isStreaming, streamingAgent, sendMessage, clearChat, stopStreaming };
};
