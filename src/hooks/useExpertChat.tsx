import { useState, useCallback, useRef } from "react";

export type AgentType = "strategist" | "advanced_strategist" | "trading_expert" | "investment_expert" | "journal_expert";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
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
  const abortRef = useRef<AbortController | null>(null);
  const onCompleteRef = useRef(onAssistantComplete);
  onCompleteRef.current = onAssistantComplete;

  const sendMessage = useCallback(async (
    agent: AgentType,
    userInput: string,
    tradeContext?: any
  ) => {
    const userMsg: ChatMessage = { role: "user", content: userInput, timestamp: new Date() };

    // Snapshot prior history synchronously, then add user message
    let priorHistory: ChatMessage[] = [];
    setMessages(prev => {
      priorHistory = prev[agent];
      return { ...prev, [agent]: [...prev[agent], userMsg] };
    });

    setIsStreaming(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let assistantSoFar = "";
    const apiMessages = [...priorHistory, userMsg].map(m => ({ role: m.role, content: m.content }));

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: apiMessages, agent_type: agent, trade_context: tradeContext }),
        signal: controller.signal,
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
        throw new Error(errData.error || "Stream failed");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      const upsertAssistant = (chunk: string) => {
        assistantSoFar += chunk;
        setMessages(prev => {
          const agentMsgs = [...prev[agent]];
          const last = agentMsgs[agentMsgs.length - 1];
          if (last?.role === "assistant") {
            agentMsgs[agentMsgs.length - 1] = { ...last, content: assistantSoFar };
          } else {
            agentMsgs.push({ role: "assistant", content: assistantSoFar, timestamp: new Date() });
          }
          return { ...prev, [agent]: agentMsgs };
        });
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
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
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
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch { /* ignore */ }
        }
      }

      if (assistantSoFar && onCompleteRef.current) {
        onCompleteRef.current(agent, assistantSoFar);
      }
    } catch (err: any) {
      if (err.name === "AbortError") return;
      setMessages(prev => ({
        ...prev,
        [agent]: [...prev[agent], {
          role: "assistant",
          content: `❌ ${err.message || "Connection error"}`,
          timestamp: new Date(),
        }],
      }));
    } finally {
      setIsStreaming(false);
    }
  }, []);

  const clearChat = useCallback((agent: AgentType) => {
    setMessages(prev => ({ ...prev, [agent]: [] }));
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  return { messages, isStreaming, sendMessage, clearChat, stopStreaming };
};
