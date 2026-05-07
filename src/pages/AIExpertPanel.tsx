import { useState, useRef, useEffect, type ComponentType } from "react";
import { Brain, Rocket, BarChart3, Briefcase, BookOpen, Send, Volume2, Square, Trash2, Calculator, Mic, MicOff, Headphones, MessageSquare, Waves, Sparkles, Cpu, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useExpertChat, AgentType, ChatMessage, ModelId } from "@/hooks/useExpertChat";
import { usePuterSpeech, VOICE_POOL, LockedVoiceId } from "@/hooks/usePuterSpeech";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { toast } from "sonner";
import { useTrades } from "@/hooks/useTrades";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { PipCalculatorInline } from "@/components/expert-panel/PipCalculatorInline";
import { PromptInputBox } from "@/components/ui/ai-prompt-box";
import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

const MODEL_OPTIONS: { id: ModelId; label: string; tag: string; group: "fast" | "reasoning" }[] = [
  { id: "auto",            label: "Auto · Gemini Flash",     tag: "Fast",         group: "fast" },
  { id: "gemini-flash",    label: "Gemini 3 Flash",          tag: "Fast",         group: "fast" },
  { id: "gemini-pro",      label: "Gemini 2.5 Pro",          tag: "Reasoning",    group: "reasoning" },
  { id: "gpt-5",           label: "GPT-5",                   tag: "Reasoning",    group: "reasoning" },
  { id: "gpt-5-reasoning", label: "GPT-5.4 · High Reason",   tag: "Deep",         group: "reasoning" },
  { id: "kimi-k2.6",       label: "Kimi K2.6 · Thinking",    tag: "Deep",         group: "reasoning" },
];


type AgentConfig = {
  id: AgentType;
  label: string;
  windowTitle: string;
  icon: ComponentType<{ className?: string }>;
  tone: string;
  desc: string;
  expertise: string[];
};

const AGENTS: AgentConfig[] = [
  { id: "strategist", label: "AI Agent", windowTitle: "AI Agent Window", icon: Brain, tone: "text-primary bg-primary/10 border-primary/20", desc: "Clean strategy blueprints and setup decisions.", expertise: ["Strategy Builder", "Setup Rules", "Execution Plan"] },
  { id: "advanced_strategist", label: "Advanced Strategist", windowTitle: "Advanced Strategist Window", icon: Rocket, tone: "text-accent-foreground bg-accent/40 border-accent", desc: "ICT, SMC, liquidity, FVG and institutional order-flow logic.", expertise: ["ICT / SMC", "Liquidity Mapping", "Order Flow"] },
  { id: "trading_expert", label: "Trading Expert", windowTitle: "Trading Expert Window", icon: BarChart3, tone: "text-success bg-success/10 border-success/20", desc: "Pip value, lot size, margin, risk and execution calculations.", expertise: ["Lot Sizing", "Risk Engine", "Pip Calculator"] },
  { id: "investment_expert", label: "Investment Expert", windowTitle: "Investment Expert Window", icon: Briefcase, tone: "text-secondary-foreground bg-secondary border-border", desc: "Macro outlook, portfolio construction and asset allocation.", expertise: ["Macro", "Portfolio", "Asset Allocation"] },
  { id: "journal_expert", label: "Journal Expert", windowTitle: "Journal Expert Window", icon: BookOpen, tone: "text-destructive bg-destructive/10 border-destructive/20", desc: "Trade review, psychology, mistake tracking and discipline coaching.", expertise: ["Trade Review", "Psychology", "Performance Leaks"] },
];

const MessageBubble = ({ msg, speak, stop }: { msg: ChatMessage; speak: (t: string) => void | Promise<void>; stop: () => void }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showThinking, setShowThinking] = useState(false);

  const handleSpeak = async () => {
    if (isSpeaking) {
      stop();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      try { await speak(msg.content); } finally {
        setTimeout(() => setIsSpeaking(false), 500);
      }
    }
  };

  const modelLabel = msg.model ? (MODEL_OPTIONS.find(m => m.id === msg.model)?.label ?? msg.model) : null;

  return (
    <div className={cn("flex mb-4", msg.role === "user" ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[92%] sm:max-w-[82%] rounded-lg px-4 py-3 shadow-sm",
        msg.role === "user"
          ? "bg-primary text-primary-foreground"
          : "bg-card border border-border/50"
      )}>
        {msg.role === "assistant" ? (
          <>
            {msg.thinking && (
              <Collapsible open={showThinking} onOpenChange={setShowThinking}>
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className="mb-2 flex items-center gap-1.5 rounded-md border border-border/40 bg-muted/30 px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted/60 transition"
                  >
                    {showThinking ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                    <Brain className="h-3 w-3" />
                    Reasoning trace
                  </button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <pre className="mb-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-border/40 bg-muted/30 p-2 text-[11px] leading-5 text-muted-foreground">
                    {msg.thinking}
                  </pre>
                </CollapsibleContent>
              </Collapsible>
            )}
            <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-foreground/90 prose-li:text-foreground/90 prose-strong:text-foreground">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/30">
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleSpeak}>
                {isSpeaking ? <><Square className="h-3 w-3 mr-1" /> Stop</> : <><Volume2 className="h-3 w-3 mr-1" /> Speak</>}
              </Button>
              {modelLabel && (
                <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Cpu className="h-3 w-3" />
                  {modelLabel}
                </span>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
        )}
      </div>
    </div>
  );
};

const AIExpertPanelContent = () => {
  const { speak, stop } = usePuterSpeech();
  const [lockedVoice, setLockedVoice] = useState<LockedVoiceId>(() => {
    if (typeof window === "undefined") return "random";
    return (localStorage.getItem("ai-panel-locked-voice") as LockedVoiceId) || "random";
  });
  const [autoSpeak, setAutoSpeak] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("ai-panel-auto-speak") === "1";
  });
  const [voiceMode, setVoiceMode] = useState(false);
  const [model, setModel] = useState<ModelId>(() => {
    if (typeof window === "undefined") return "auto";
    return ((localStorage.getItem("ai-panel-model") as ModelId) || "auto");
  });
  const lockedRef = useRef(lockedVoice);
  lockedRef.current = lockedVoice;
  const autoSpeakRef = useRef(autoSpeak);
  autoSpeakRef.current = autoSpeak;
  const modelRef = useRef(model);
  modelRef.current = model;
  const { messages, isStreaming, streamingAgent, sendMessage, clearChat, stopStreaming } = useExpertChat(
    (_agent, text) => { if (autoSpeakRef.current) speak(text, lockedRef.current); }
  );
  const { trades } = useTrades();
  const { isCollapsed, setIsCollapsed } = useSidebarState();
  const isMobile = useIsMobile();
  const [activeAgent, setActiveAgent] = useState<AgentType>("strategist");
  const [input, setInput] = useState("");
  const [showCalc, setShowCalc] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sidebarWidth = isMobile ? "64px" : isCollapsed ? "64px" : "256px";
  const activeConfig = AGENTS.find(agent => agent.id === activeAgent) ?? AGENTS[0];
  const ActiveIcon = activeConfig.icon;

  useEffect(() => {
    if (isMobile) setIsCollapsed(true);
  }, [isMobile, setIsCollapsed]);

  const voiceInput = useVoiceInput((finalText) => {
    if (!finalText) return;
    const tradeContext = activeAgent === "journal_expert" ? trades.slice(0, 20) : undefined;
    sendMessage(activeAgent, finalText, tradeContext, modelRef.current);
    setInput("");
  });

  const toggleMic = () => {
    if (!voiceInput.supported) {
      toast.error("Voice input not supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (voiceInput.isListening) voiceInput.stop();
    else { stop(); voiceInput.start(); }
  };

  const toggleVoiceMode = () => {
    const next = !voiceMode;
    setVoiceMode(next);
    setAutoSpeak(next);
    if (next) toast.success("Voice Conversation mode enabled — speak after each reply");
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages[activeAgent]?.length, activeAgent, isStreaming]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    const tradeContext = activeAgent === "journal_expert" ? trades.slice(0, 20) : undefined;
    sendMessage(activeAgent, input.trim(), tradeContext, model);
    setInput("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="ai-expert-panel transition-all duration-300 min-h-screen flex flex-col overflow-hidden">
        <header className="shrink-0 border-b border-border/60 bg-background/95 backdrop-blur-xl px-4 sm:px-6 py-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-normal text-muted-foreground">
                <Sparkles className="h-4 w-4" />
                Lucerra AI Command Center
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-normal">AI Expert Panel</h1>
              <p className="text-sm text-muted-foreground max-w-2xl">Five separate expert windows. Pick one specialist, talk by text or voice, and keep every conversation isolated.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <Select
                value={model}
                onValueChange={(v) => {
                  setModel(v as ModelId);
                  try { localStorage.setItem("ai-panel-model", v); } catch { /* noop */ }
                }}
              >
                <SelectTrigger className="h-10 w-[210px]">
                  <Cpu className="h-4 w-4 mr-1.5 text-muted-foreground" />
                  <SelectValue placeholder="Model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Fast</SelectLabel>
                    {MODEL_OPTIONS.filter(m => m.group === "fast").map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                    ))}
                  </SelectGroup>
                  <SelectGroup>
                    <SelectLabel>Reasoning · Thinking</SelectLabel>
                    {MODEL_OPTIONS.filter(m => m.group === "reasoning").map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                <Volume2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">Auto-speak</span>
                <Switch
                  checked={autoSpeak}
                  onCheckedChange={(v) => {
                    setAutoSpeak(v);
                    try { localStorage.setItem("ai-panel-auto-speak", v ? "1" : "0"); } catch { /* noop */ }
                    if (!v) stop();
                  }}
                />
              </div>
              <Select
                value={lockedVoice}
                onValueChange={(v) => {
                  setLockedVoice(v as LockedVoiceId);
                  try { localStorage.setItem("ai-panel-locked-voice", v); } catch { /* noop */ }
                }}
              >
                <SelectTrigger className="h-10 w-[180px]">
                  <SelectValue placeholder="Voice" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="random">🎲 Random Premium</SelectItem>
                  {VOICE_POOL.map(v => (
                    <SelectItem key={v.voice} value={v.voice}>
                      {v.voice} · Premium
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => speak("This is a preview of the selected voice for the Lucerra AI Expert Panel.", lockedVoice)} className="gap-2 h-10">
                <Volume2 className="h-4 w-4" />
                Preview
              </Button>
              <Button variant={voiceMode ? "premium" : "outline"} size="sm" onClick={toggleVoiceMode} className="gap-2 h-10">
                <Headphones className="h-4 w-4" />
                {voiceMode ? "Voice Mode ON" : "Voice Mode"}
              </Button>
            </div>
          </div>
        </header>

        <section className="grid flex-1 min-h-0 grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] bg-muted/20">
          <aside className="border-b xl:border-b-0 xl:border-r border-border/60 bg-card/55 p-3 sm:p-4 overflow-x-auto xl:overflow-y-auto">
            <div className="flex xl:flex-col gap-3 min-w-max xl:min-w-0 pb-1">
              {AGENTS.map(agent => {
                const Icon = agent.icon;
                const isActive = activeAgent === agent.id;
                const count = messages[agent.id]?.length ?? 0;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setActiveAgent(agent.id)}
                    className={cn(
                      "w-[230px] sm:w-[260px] xl:w-full text-left rounded-lg border p-4 transition-all duration-200",
                      isActive ? "border-primary bg-background shadow-sm" : "border-border/70 bg-background/60 hover:bg-background hover:border-primary/30"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn("rounded-lg border p-2", agent.tone)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="truncate text-sm font-semibold">{agent.windowTitle}</h2>
                          {streamingAgent === agent.id && <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{agent.desc}</p>
                        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {count === 0 ? "Ready" : `${count} messages`}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="min-h-0 flex flex-col">
            <div className="shrink-0 border-b border-border/60 bg-background px-4 sm:px-6 py-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={cn("rounded-lg border p-3", activeConfig.tone)}>
                    <ActiveIcon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl sm:text-2xl font-semibold tracking-normal">{activeConfig.windowTitle}</h2>
                      <Badge variant="outline" className="rounded-md">Separate Workspace</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{activeConfig.desc}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {activeConfig.expertise.map(item => <Badge key={item} variant="secondary" className="rounded-md bg-secondary text-secondary-foreground">{item}</Badge>)}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeAgent === "trading_expert" && (
                    <Button variant="outline" size="sm" onClick={() => setShowCalc(prev => !prev)} className="gap-2">
                      <Calculator className="h-4 w-4" />
                      Pip Calculator
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => clearChat(activeAgent)} className="gap-2">
                    <Trash2 className="h-4 w-4" />
                    Clear Window
                  </Button>
                </div>
              </div>
            </div>

            {activeAgent === "trading_expert" && showCalc && (
              <div className="shrink-0 border-b border-border/60 bg-background px-4 sm:px-6 py-4">
                <PipCalculatorInline />
              </div>
            )}

            <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5">
              {messages[activeAgent].length === 0 ? (
                <div className="mx-auto flex min-h-full max-w-4xl items-center justify-center py-8">
                  <div className="w-full rounded-lg border border-border bg-card p-5 sm:p-8 shadow-sm">
                    <div className="flex flex-col gap-5 md:flex-row md:items-start">
                      <div className={cn("rounded-lg border p-4", activeConfig.tone)}>
                        <ActiveIcon className="h-10 w-10" />
                      </div>
                      <div className="flex-1 space-y-4">
                        <div>
                          <h3 className="text-2xl font-semibold tracking-normal">Start with {activeConfig.label}</h3>
                          <p className="mt-2 text-sm leading-6 text-muted-foreground">Use this separate window for focused, expert-level guidance. Voice mode and text chat both send to the selected specialist only.</p>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {getQuickPrompts(activeAgent).map((prompt, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setInput(prompt)}
                              className="rounded-lg border border-border bg-background p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-muted/40"
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-5xl">
                  {messages[activeAgent].map((msg, i) => (
                    <MessageBubble key={`${activeAgent}-${i}`} msg={msg} speak={(t) => speak(t, lockedVoice)} stop={stop} />
                  ))}
                </div>
              )}
              {isStreaming && streamingAgent === activeAgent && (
                <div className="mx-auto max-w-5xl flex justify-start mb-4">
                  <div className="bg-card border border-border/50 rounded-lg px-4 py-3 shadow-sm">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Waves className="h-4 w-4 animate-pulse text-primary" />
                      {activeConfig.label} is thinking
                      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-border/60 bg-background/95 p-3 sm:p-4 backdrop-blur-xl">
              <div className="mx-auto max-w-5xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>Active window: <strong className="text-foreground">{activeConfig.label}</strong></span>
                  {voiceInput.isListening && (
                    <span className="flex items-center gap-2 text-primary animate-pulse">
                      <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-primary" /></span>
                      Listening{voiceInput.transcript ? `: ${voiceInput.transcript}` : "…"}
                    </span>
                  )}
                </div>
                <div className="flex gap-2 rounded-lg border border-border bg-card p-2 shadow-sm">
                  <Button onClick={toggleMic} size="icon" variant={voiceInput.isListening ? "destructive" : "outline"} className="shrink-0 h-11 w-11" title={voiceInput.supported ? "Voice input" : "Voice input needs Chrome or Edge"}>
                    {voiceInput.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </Button>
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={voiceInput.isListening ? "Speak now…" : `Ask ${activeConfig.label}...`}
                    className="min-h-11 max-h-32 resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                  />
                  {isStreaming ? (
                    <Button onClick={stopStreaming} size="icon" variant="destructive" className="shrink-0 h-11 w-11">
                      <Square className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button onClick={handleSend} disabled={!input.trim()} size="icon" className="shrink-0 h-11 w-11">
                      <Send className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

function getQuickPrompts(agent: AgentType): string[] {
  switch (agent) {
    case "strategist":
      return ["Give me a high-probability Forex scalping strategy", "Analyze a breakout setup on EURUSD H1", "What's the best trend-following strategy for Gold?"];
    case "advanced_strategist":
      return ["Explain ICT Optimal Trade Entry with an example", "How do I identify fair value gaps on a 15m chart?", "Describe a Smart Money reversal setup"];
    case "trading_expert":
      return ["Calculate lot size: $10K account, 1% risk, 30 pip SL on EURUSD", "What's the pip value for GBPJPY?", "How much margin do I need for 1 lot XAUUSD?"];
    case "investment_expert":
      return ["How will the Fed rate decision affect USD pairs?", "Suggest a balanced portfolio across Forex, Crypto, and Stocks", "What's the macro outlook for Gold this quarter?"];
    case "journal_expert":
      return ["Review my last 10 trades and identify patterns", "Am I showing signs of revenge trading?", "Create a weekly performance report from my journal"];
  }
}

const AIExpertPanel = () => (
  <SidebarStateProvider>
    <AIExpertPanelContent />
  </SidebarStateProvider>
);

export default AIExpertPanel;
