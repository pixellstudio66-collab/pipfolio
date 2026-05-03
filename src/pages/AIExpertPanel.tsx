import { useState, useRef, useEffect } from "react";
import { Brain, Rocket, BarChart3, Briefcase, BookOpen, Send, Volume2, Square, Trash2, Calculator, Mic, MicOff, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useExpertChat, AgentType, ChatMessage } from "@/hooks/useExpertChat";
import { useVoiceSpeech } from "@/hooks/useVoiceSpeech";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { toast } from "sonner";
import { useTrades } from "@/hooks/useTrades";
import { SidebarStateProvider, useSidebarState } from "@/hooks/useSidebarState";
import { NotionSidebar } from "@/components/dashboard/NotionSidebar";
import { PipCalculatorInline } from "@/components/expert-panel/PipCalculatorInline";
import ReactMarkdown from "react-markdown";

const AGENTS = [
  { id: "strategist" as AgentType, label: "AI Strategist", icon: Brain, color: "text-cyan-400", desc: "Strategy blueprints & trade setup analysis" },
  { id: "advanced_strategist" as AgentType, label: "Advanced Strategist", icon: Rocket, color: "text-violet-400", desc: "SMC, ICT, institutional order flow" },
  { id: "trading_expert" as AgentType, label: "Trading Expert", icon: BarChart3, color: "text-emerald-400", desc: "Pip calc, lot sizing, risk management" },
  { id: "investment_expert" as AgentType, label: "Investment Expert", icon: Briefcase, color: "text-amber-400", desc: "Macro analysis, portfolio allocation" },
  { id: "journal_expert" as AgentType, label: "Journal Expert", icon: BookOpen, color: "text-rose-400", desc: "Trade review, psychology, coaching" },
];

const MessageBubble = ({ msg, speak, stop }: { msg: ChatMessage; speak: (t: string) => void; stop: () => void }) => {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleSpeak = () => {
    if (isSpeaking) {
      stop();
      setIsSpeaking(false);
    } else {
      speak(msg.content);
      setIsSpeaking(true);
      const check = setInterval(() => {
        if (!window.speechSynthesis.speaking) {
          setIsSpeaking(false);
          clearInterval(check);
        }
      }, 300);
    }
  };

  return (
    <div className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} mb-3`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
        msg.role === "user"
          ? "bg-primary text-primary-foreground"
          : "bg-card border border-border/50"
      }`}>
        {msg.role === "assistant" ? (
          <>
            <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:text-foreground prose-p:text-foreground/90 prose-li:text-foreground/90">
              <ReactMarkdown>{msg.content}</ReactMarkdown>
            </div>
            <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/30">
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleSpeak}>
                {isSpeaking ? <><Square className="h-3 w-3 mr-1" /> Stop</> : <><Volume2 className="h-3 w-3 mr-1" /> Speak</>}
              </Button>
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
  const { speak, stop } = useVoiceSpeech();
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const { messages, isStreaming, sendMessage, clearChat, stopStreaming } = useExpertChat(
    (_agent, text) => { if (autoSpeak) speak(text); }
  );
  const { trades } = useTrades();
  const { isCollapsed } = useSidebarState();
  const [activeAgent, setActiveAgent] = useState<AgentType>("strategist");
  const [input, setInput] = useState("");
  const [showCalc, setShowCalc] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sidebarWidth = isCollapsed ? "64px" : "256px";

  const voiceInput = useVoiceInput((finalText) => {
    if (!finalText) return;
    const tradeContext = activeAgent === "journal_expert" ? trades.slice(0, 20) : undefined;
    sendMessage(activeAgent, finalText, tradeContext);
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
  }, [messages, activeAgent]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    const tradeContext = activeAgent === "journal_expert" ? trades.slice(0, 20) : undefined;
    sendMessage(activeAgent, input.trim(), tradeContext);
    setInput("");
  };

  return (
    <div className="min-h-screen bg-background">
      <NotionSidebar />
      <main style={{ marginLeft: sidebarWidth }} className="transition-all duration-300 flex flex-col h-screen">
        {/* Header */}
        <div className="border-b border-border/50 bg-card/60 backdrop-blur-xl px-6 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-bold">🤖 AI Expert Panel</h1>
              <p className="text-sm text-muted-foreground">5 specialized AI trading agents at your service</p>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Volume2 className="h-4 w-4 text-muted-foreground" />
                <span className="hidden sm:inline">Auto-speak</span>
                <Switch checked={autoSpeak} onCheckedChange={setAutoSpeak} />
              </label>
              <Button
                variant={voiceMode ? "premium" : "outline"}
                size="sm"
                onClick={toggleVoiceMode}
                className="gap-2"
              >
                <Headphones className="h-4 w-4" />
                {voiceMode ? "Voice Mode ON" : "Voice Mode"}
              </Button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeAgent} onValueChange={(v) => setActiveAgent(v as AgentType)} className="flex-1 flex flex-col overflow-hidden">
          <div className="border-b border-border/50 bg-card/40 px-4">
            <TabsList className="bg-transparent h-auto p-0 gap-0">
              {AGENTS.map(a => (
                <TabsTrigger
                  key={a.id}
                  value={a.id}
                  className="data-[state=active]:bg-primary/10 data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-4 py-3 gap-2"
                >
                  <a.icon className={`h-4 w-4 ${a.color}`} />
                  <span className="hidden md:inline text-sm">{a.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {AGENTS.map(a => (
            <TabsContent key={a.id} value={a.id} className="flex-1 flex flex-col overflow-hidden m-0 p-0">
              {/* Agent header */}
              <div className="px-6 py-3 flex items-center justify-between bg-card/30">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl bg-card border border-border/50`}>
                    <a.icon className={`h-5 w-5 ${a.color}`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{a.label}</h3>
                    <p className="text-xs text-muted-foreground">{a.desc}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {a.id === "trading_expert" && (
                    <Button variant="outline" size="sm" onClick={() => setShowCalc(!showCalc)} className="gap-1">
                      <Calculator className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Pip Calculator</span>
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => clearChat(a.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Pip Calculator */}
              {a.id === "trading_expert" && showCalc && (
                <div className="px-6 pb-3">
                  <PipCalculatorInline />
                </div>
              )}

              {/* Messages */}
              <ScrollArea className="flex-1 px-6 py-4" ref={scrollRef}>
                {messages[a.id].length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center py-20">
                    <a.icon className={`h-16 w-16 ${a.color} opacity-30 mb-4`} />
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">Chat with {a.label}</h3>
                    <p className="text-sm text-muted-foreground max-w-md">{a.desc}</p>
                    <div className="flex flex-wrap gap-2 mt-6 justify-center">
                      {getQuickPrompts(a.id).map((prompt, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          className="cursor-pointer hover:bg-primary/10 transition-colors py-1.5 px-3"
                          onClick={() => {
                            setActiveAgent(a.id);
                            setInput(prompt);
                          }}
                        >
                          {prompt.slice(0, 50)}{prompt.length > 50 ? "..." : ""}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages[a.id].map((msg, i) => (
                    <MessageBubble key={i} msg={msg} speak={speak} stop={stop} />
                  ))
                )}
                {isStreaming && activeAgent === a.id && (
                  <div className="flex justify-start mb-3">
                    <div className="bg-card border border-border/50 rounded-2xl px-4 py-3">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    </div>
                  </div>
                )}
              </ScrollArea>

              {/* Input */}
              <div className="border-t border-border/50 bg-card/60 backdrop-blur-xl p-4">
                <div className="max-w-4xl mx-auto space-y-2">
                  {voiceInput.isListening && (
                    <div className="flex items-center gap-2 text-xs text-primary animate-pulse">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                      </span>
                      Listening… {voiceInput.transcript && <span className="text-muted-foreground">"{voiceInput.transcript}"</span>}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      onClick={toggleMic}
                      size="icon"
                      variant={voiceInput.isListening ? "destructive" : "outline"}
                      className="shrink-0 h-[44px] w-[44px]"
                      title={voiceInput.supported ? "Voice input" : "Not supported in this browser"}
                    >
                      {voiceInput.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </Button>
                    <Textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={voiceInput.isListening ? "Speak now…" : `Ask ${a.label}...`}
                      className="min-h-[44px] max-h-[120px] resize-none bg-background"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                    />
                    {isStreaming ? (
                      <Button onClick={stopStreaming} size="icon" variant="destructive" className="shrink-0 h-[44px] w-[44px]">
                        <Square className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button onClick={handleSend} disabled={!input.trim()} size="icon" className="shrink-0 h-[44px] w-[44px]">
                        <Send className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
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
