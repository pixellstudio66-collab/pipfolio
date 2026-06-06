import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Send, Loader2, Bot, User, Sparkles, Trash2,
  Mic, MicOff, Paperclip, Image, FileText, Volume2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAutoResizeTextarea } from "@/hooks/use-auto-resize-textarea";
import { toast } from "sonner";

type Message = {
  role: "user" | "assistant";
  content: string;
  attachments?: AttachedFile[];
};

type AttachedFile = {
  name: string;
  type: string;
  size: number;
  file: File;
};

const AGENT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/trading-agent`;

export function AgentChatBubble() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [interimText, setInterimText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const navigate = useNavigate();

  const { textareaRef, adjustHeight } = useAutoResizeTextarea({
    minHeight: 40,
    maxHeight: 120,
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (open && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [open]);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  // Voice recording via Web Speech API with visual feedback
  const startVoiceRecording = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Voice input not supported in this browser. Try Chrome.");
      return;
    }

    // Stop any existing recognition
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.maxAlternatives = 1;

    let finalTranscript = input; // preserve existing text

    recognition.onresult = (event: any) => {
      let interim = "";
      let newFinal = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          newFinal += transcript;
        } else {
          interim += transcript;
        }
      }
      if (newFinal) {
        finalTranscript += (finalTranscript ? " " : "") + newFinal.trim();
        setInput(finalTranscript);
      }
      setInterimText(interim);
      // Simulate voice level from text length changes
      setVoiceLevel(Math.min(1, interim.length / 20));
    };

    recognition.onaudiostart = () => {
      setVoiceLevel(0.3);
    };

    recognition.onspeechstart = () => {
      setVoiceLevel(0.6);
    };

    recognition.onspeechend = () => {
      setVoiceLevel(0.1);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event.error);
      if (event.error === "not-allowed") {
        toast.error("Microphone access denied. Please allow microphone permissions.");
      } else if (event.error !== "aborted") {
        toast.error("Voice input error. Please try again.");
      }
      setIsRecording(false);
      setVoiceLevel(0);
      setInterimText("");
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsRecording(false);
      setVoiceLevel(0);
      setInterimText("");
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
    toast.success("🎙️ Listening... Speak now");
  }, [input]);

  const stopVoiceRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
    setVoiceLevel(0);
    setInterimText("");
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles: AttachedFile[] = Array.from(files).map((f) => ({
      name: f.name,
      type: f.type,
      size: f.size,
      file: f,
    }));
    setAttachedFiles((prev) => [...prev, ...newFiles]);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.success(`📎 ${newFiles.length} file(s) attached`);
  }, []);

  const removeAttachment = useCallback((idx: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleStream = useCallback(
    async (userMessages: Message[]) => {
      setIsLoading(true);
      let assistantContent = "";

      const updateAssistant = (chunk: string) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant") {
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: assistantContent } : m
            );
          }
          return [...prev, { role: "assistant", content: assistantContent }];
        });
      };

      try {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;
        if (!token) {
          updateAssistant("⚠️ Please sign in to use Pipfolio AI.");
          setIsLoading(false);
          return;
        }

        const apiMessages = userMessages.map((m) => {
          if (m.attachments?.length) {
            const fileList = m.attachments.map((a) =>
              `[Attached file: ${a.name} (${a.type}, ${(a.size / 1024).toFixed(1)}KB)]`
            ).join("\n");
            return { role: m.role, content: `${m.content}\n\n${fileList}` };
          }
          return { role: m.role, content: m.content };
        });

        const resp = await fetch(AGENT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
          body: JSON.stringify({ messages: apiMessages }),
        });

        if (!resp.ok) {
          const err = await resp.json().catch(() => ({ error: "Request failed" }));
          updateAssistant(`⚠️ ${err.error || "Something went wrong."}`);
          setIsLoading(false);
          return;
        }

        if (!resp.body) {
          updateAssistant("⚠️ No response received.");
          setIsLoading(false);
          return;
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let newlineIdx: number;
          while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
            let line = buffer.slice(0, newlineIdx);
            buffer = buffer.slice(newlineIdx + 1);

            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (line.startsWith(":") || line.trim() === "") continue;
            if (!line.startsWith("data: ")) continue;

            const jsonStr = line.slice(6).trim();
            if (jsonStr === "[DONE]") continue;

            try {
              const parsed = JSON.parse(jsonStr);

              if (parsed.actions) {
                for (const action of parsed.actions) {
                  if (action.action === "navigate" && action.page) {
                    setTimeout(() => navigate(action.page), 500);
                  }
                  if (action.action === "upload_to_gallery") {
                    toast.success(`📸 Ready to upload "${action.title}" to Gallery`);
                  }
                  if (action.action === "upload_to_strategy_vault") {
                    toast.success(`📁 Ready to upload "${action.title}" to Strategy Vault`);
                  }
                }
                continue;
              }

              const content = parsed.choices?.[0]?.delta?.content;
              if (content) updateAssistant(content);
            } catch {
              buffer = line + "\n" + buffer;
              break;
            }
          }
        }

        if (buffer.trim()) {
          for (let raw of buffer.split("\n")) {
            if (!raw) continue;
            if (raw.endsWith("\r")) raw = raw.slice(0, -1);
            if (!raw.startsWith("data: ")) continue;
            const jsonStr = raw.slice(6).trim();
            if (jsonStr === "[DONE]") continue;
            try {
              const parsed = JSON.parse(jsonStr);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) updateAssistant(content);
            } catch { /* ignore */ }
          }
        }
      } catch (e) {
        console.error("Agent stream error:", e);
        updateAssistant("⚠️ Connection error. Please try again.");
      }

      setIsLoading(false);
    },
    [navigate]
  );

  const handleSend = useCallback(async () => {
    // Stop voice if recording
    if (isRecording) stopVoiceRecording();

    const trimmed = input.trim();
    if ((!trimmed && attachedFiles.length === 0) || isLoading) return;

    const content = trimmed || (attachedFiles.length > 0 ? "I'm attaching files for you." : "");
    const userMsg: Message = {
      role: "user",
      content,
      attachments: attachedFiles.length > 0 ? [...attachedFiles] : undefined,
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setAttachedFiles([]);
    setInterimText("");
    adjustHeight(true);

    await handleStream(newMessages);
  }, [input, isLoading, messages, attachedFiles, handleStream, adjustHeight, isRecording, stopVoiceRecording]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setAttachedFiles([]);
    setInterimText("");
  };

  const suggestions = [
    "Show my stats this month",
    "Log a buy on EURUSD",
    "Open my calendar",
    "What's my win rate?",
    "Calculate position size",
    "Show my risk settings",
  ];

  return (
    <>
      {/* Hidden file input */}
      <input
        type="file"
        multiple
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        accept="image/*,video/*,.pdf,.txt,.csv"
      />

      {/* Floating bubble */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-foreground text-background shadow-2xl flex items-center justify-center hover:shadow-foreground/20 transition-shadow"
          >
            <Sparkles className="h-6 w-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-6 right-6 z-50 w-[420px] h-[600px] max-h-[80vh] rounded-2xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-foreground/10 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-foreground" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Pipfolio AI</p>
                  <p className="text-[10px] text-muted-foreground">
                    {isRecording ? (
                      <span className="text-destructive font-medium flex items-center gap-1">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-destructive animate-pulse" />
                        Listening...
                      </span>
                    ) : (
                      "Agent • Voice + Files"
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={clearChat}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 px-4 py-3" ref={scrollRef}>
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="h-16 w-16 rounded-2xl bg-foreground/5 flex items-center justify-center mb-4">
                    <Sparkles className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium mb-1">What can I help with?</p>
                  <p className="text-xs text-muted-foreground max-w-[280px]">
                    Log trades, query stats, upload to gallery or strategy vault, manage risk — type or use voice.
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2 w-full max-w-[300px]">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => {
                          const userMsg: Message = { role: "user", content: suggestion };
                          const newMessages = [userMsg];
                          setMessages(newMessages);
                          handleStream(newMessages);
                        }}
                        className="text-[11px] px-3 py-2 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition-colors text-left text-muted-foreground hover:text-foreground"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="h-6 w-6 rounded-full bg-foreground/10 flex items-center justify-center shrink-0 mt-1">
                        <Bot className="h-3 w-3" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        msg.role === "user"
                          ? "bg-foreground text-background rounded-br-md"
                          : "bg-muted/50 text-foreground rounded-bl-md"
                      }`}
                    >
                      {msg.role === "assistant" ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_table]:text-xs [&_th]:px-2 [&_td]:px-2 [&_p]:my-1">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <>
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {msg.attachments.map((a, idx) => (
                                <span key={idx} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-background/20">
                                  <Paperclip className="h-2.5 w-2.5" />
                                  {a.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    {msg.role === "user" && (
                      <div className="h-6 w-6 rounded-full bg-foreground flex items-center justify-center shrink-0 mt-1">
                        <User className="h-3 w-3 text-background" />
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
                  <div className="flex gap-2 items-center">
                    <div className="h-6 w-6 rounded-full bg-foreground/10 flex items-center justify-center">
                      <Bot className="h-3 w-3" />
                    </div>
                    <div className="bg-muted/50 rounded-2xl rounded-bl-md px-4 py-3">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Voice visualizer bar */}
            <AnimatePresence>
              {isRecording && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-3 py-2 border-t border-border bg-destructive/5 overflow-hidden"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="w-1 bg-destructive rounded-full"
                          animate={{
                            height: [4, 4 + voiceLevel * 16 * Math.random(), 4],
                          }}
                          transition={{
                            duration: 0.4,
                            repeat: Infinity,
                            delay: i * 0.1,
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex-1 min-w-0">
                      {interimText ? (
                        <p className="text-xs text-muted-foreground truncate italic">
                          "{interimText}"
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">Listening for speech...</p>
                      )}
                    </div>
                    <button
                      onClick={stopVoiceRecording}
                      className="text-[10px] px-2 py-1 rounded-md bg-destructive text-destructive-foreground font-medium hover:bg-destructive/90 transition-colors"
                    >
                      Stop
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Attached files preview */}
            {attachedFiles.length > 0 && (
              <div className="px-3 py-2 border-t border-border bg-muted/10 flex flex-wrap gap-1.5">
                {attachedFiles.map((f, i) => (
                  <div key={i} className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-muted/50 border border-border">
                    {f.type.startsWith("image/") ? <Image className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                    <span className="max-w-[100px] truncate">{f.name}</span>
                    <button onClick={() => removeAttachment(i)} className="hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input area */}
            <div className="p-3 border-t border-border bg-muted/20">
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  placeholder={isRecording ? "Speaking..." : "Ask anything..."}
                  value={isRecording && interimText ? input + (input ? " " : "") + interimText : input}
                  onChange={(e) => {
                    if (!isRecording) {
                      setInput(e.target.value);
                      adjustHeight();
                    }
                  }}
                  onKeyDown={handleKeyDown}
                  readOnly={isRecording}
                  className="w-full resize-none text-sm rounded-xl bg-background border border-border px-3 py-2.5 pr-28 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring transition-all"
                  style={{ minHeight: "40px", maxHeight: "120px" }}
                />
                <div className="absolute bottom-2 right-2 flex items-center gap-1">
                  {/* Voice button */}
                  <button
                    type="button"
                    onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                    className={`p-1.5 rounded-full transition-all ${
                      isRecording
                        ? "bg-destructive text-destructive-foreground shadow-lg shadow-destructive/30 scale-110"
                        : "bg-muted hover:bg-muted/80 text-muted-foreground"
                    }`}
                  >
                    {isRecording ? (
                      <MicOff className="h-3.5 w-3.5 animate-pulse" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {/* Attach file */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 rounded-full bg-muted hover:bg-muted/80 text-muted-foreground transition-colors"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                  </button>

                  {/* Send button */}
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={(!input.trim() && attachedFiles.length === 0 && !isRecording) || isLoading}
                    className={`p-1.5 rounded-full transition-all ${
                      (input.trim() || attachedFiles.length > 0) && !isLoading
                        ? "bg-foreground text-background"
                        : "bg-muted text-muted-foreground cursor-not-allowed"
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
