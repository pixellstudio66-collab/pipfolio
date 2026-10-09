import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronsUpDown, Upload, Star, Zap, Settings2, LineChart, TrendingUp, TrendingDown, Clock, Activity, Brain, Award, Camera, Target, Sparkles } from "lucide-react";
import { OptionTile, SectionCard, haptic } from "@/components/trade/OptionTile";
import { useTrades } from "@/hooks/useTrades";
import { supabase } from "@/integrations/supabase/client";
import { INSTRUMENTS, INSTRUMENT_LABELS, type InstrumentCategory } from "@/data/instruments";
import { cn } from "@/lib/utils";
import { MotivationalQuote } from "@/components/MotivationalQuote";
import { TradeShareDialog } from "@/components/TradeShareDialog";
import type { TradeCardData } from "@/components/TradeCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { QuickTradeEntry } from "@/components/QuickTradeEntry";
import { VisualTradeEntry } from "@/components/VisualTradeEntry";
import { PositionSizerDialog } from "@/components/PositionSizerDialog";
import { calculatePnL } from "@/utils/pnlCalculator";
import { useAuth } from "@/hooks/useAuth";
import { useRiskSettings } from "@/hooks/useRiskSettings";
import { useRiskLockdown } from "@/hooks/useRiskLockdown";
import { Lock } from "lucide-react";
import { toast } from "sonner";

const NewTrade = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { trades, createTrade, updateTrade } = useTrades();
  const { user } = useAuth();
  const { settings: riskSettings } = useRiskSettings();
  const username = (user?.user_metadata as any)?.full_name || (user?.user_metadata as any)?.username || user?.email?.split("@")[0] || "Trader";
  const accountBalance = riskSettings?.account_balance ?? null;
  const accountLeverage = riskSettings?.leverage ?? null;
  const isEdit = !!id;
  const editTrade = trades.find(t => t.id === id);

  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareTrade, setShareTrade] = useState<TradeCardData | null>(null);
  const [formData, setFormData] = useState({
    instrument: "",
    position_type: "",
    entry_date: new Date().toISOString().split('T')[0],
    entry_time: "",
    exit_date: "",
    exit_time: "",
    entry_price: "",
    exit_price: "",
    stop_loss: "",
    target: "",
    position_size: "",
    fees: "0",
    strategy_tag: "",
    session_tag: "",
    market_condition: "",
    emotion_tag: "",
    trade_grade: "",
    screenshot_before: "",
    screenshot_after: "",
    notes: "",
    reason: "",
    mistake_tags: [] as string[],
    trade_quality_rating: 0,
    setup_description: "",
    lessons_learned: "",
  });

  useEffect(() => {
    if (isEdit && editTrade) {
      setFormData({
        instrument: editTrade.instrument,
        position_type: editTrade.position_type || "",
        entry_date: editTrade.entry_date,
        entry_time: editTrade.entry_time || "",
        exit_date: editTrade.exit_date || "",
        exit_time: editTrade.exit_time || "",
        entry_price: String(editTrade.entry_price),
        exit_price: editTrade.exit_price ? String(editTrade.exit_price) : "",
        stop_loss: editTrade.stop_loss ? String(editTrade.stop_loss) : "",
        target: editTrade.target ? String(editTrade.target) : "",
        position_size: String(editTrade.position_size),
        fees: String(editTrade.fees || 0),
        strategy_tag: editTrade.strategy_tag || "",
        session_tag: editTrade.session_tag || "",
        market_condition: editTrade.market_condition || "",
        emotion_tag: editTrade.emotion_tag || "",
        trade_grade: editTrade.trade_grade || "",
        screenshot_before: editTrade.screenshot_before || "",
        screenshot_after: editTrade.screenshot_after || "",
        notes: editTrade.notes || "",
        reason: editTrade.reason || "",
        mistake_tags: (editTrade as any).mistake_tags || [],
        trade_quality_rating: (editTrade as any).trade_quality_rating || 0,
        setup_description: (editTrade as any).setup_description || "",
        lessons_learned: (editTrade as any).lessons_learned || "",
      });
    }
  }, [isEdit, editTrade]);

  const handleFileUpload = async (file: File, type: 'before' | 'after') => {
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}_${type}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('trade-screenshots')
        .upload(fileName, file, { upsert: false });

      if (uploadError) throw uploadError;

      if (type === 'before') {
        setFormData((prev) => ({ ...prev, screenshot_before: fileName }));
      } else {
        setFormData((prev) => ({ ...prev, screenshot_after: fileName }));
      }
      toast.success(`${type === 'before' ? 'Setup' : 'Result'} chart uploaded`);
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error?.message || 'Chart upload failed');
    } finally {
      setUploading(false);
    }
  };

  const { locked: riskLocked, remainingLabel: lockdownRemaining } = useRiskLockdown();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (riskLocked) {
      toast.error("Risk Lockdown Mode is active. Trade entry is blocked until you release lockdown.");
      return;
    }
    
    
    const tradeData = {
      instrument: formData.instrument,
      position_type: (formData.position_type as 'long' | 'short') || null,
      entry_date: formData.entry_date,
      entry_time: formData.entry_time || null,
      exit_date: formData.exit_date || null,
      exit_time: formData.exit_time || null,
      entry_price: parseFloat(formData.entry_price),
      exit_price: formData.exit_price ? parseFloat(formData.exit_price) : null,
      stop_loss: formData.stop_loss ? parseFloat(formData.stop_loss) : null,
      target: formData.target ? parseFloat(formData.target) : null,
      position_size: parseFloat(formData.position_size),
      fees: parseFloat(formData.fees) || 0,
      strategy_tag: formData.strategy_tag || null,
      session_tag: (formData.session_tag as any) || null,
      market_condition: (formData.market_condition as any) || null,
      emotion_tag: (formData.emotion_tag as any) || null,
      trade_grade: (formData.trade_grade as any) || null,
      screenshot_before: formData.screenshot_before || null,
      screenshot_after: formData.screenshot_after || null,
      notes: formData.notes || null,
      reason: formData.reason || null,
    };

    const showCard = (resourceId?: string) => {
      if (!tradeData.exit_price) return false;
      const r = calculatePnL({
        instrument: tradeData.instrument,
        direction: (tradeData.position_type as any) || "long",
        entryPrice: tradeData.entry_price,
        exitPrice: tradeData.exit_price,
        stopLoss: tradeData.stop_loss,
        target: tradeData.target,
        lots: tradeData.position_size,
        fees: tradeData.fees || 0,
        leverage: accountLeverage,
      });
      setShareTrade({
        resourceId,
        date: tradeData.entry_date,
        symbol: tradeData.instrument,
        direction: tradeData.position_type ?? null,
        entryPrice: tradeData.entry_price,
        exitPrice: tradeData.exit_price,
        stopLoss: tradeData.stop_loss,
        target: tradeData.target,
        positionSize: tradeData.position_size,
        pnl: r.netPnL,
        pnlPercent: r.percentGain,
        rr: r.rrPlanned,
        strategy: tradeData.strategy_tag,
        emotion: tradeData.emotion_tag,
        grade: tradeData.trade_grade,
        username,
        openTime: tradeData.entry_time ? `${tradeData.entry_date} ${tradeData.entry_time}` : tradeData.entry_date,
        closeTime: tradeData.exit_date ? `${tradeData.exit_date}${tradeData.exit_time ? " " + tradeData.exit_time : ""}` : null,
        balance: accountBalance,
        equity: accountBalance != null ? accountBalance + r.netPnL : null,
        margin: r.margin,
        freeMargin: accountBalance != null && r.margin != null ? accountBalance + r.netPnL - r.margin : null,
        notes: tradeData.notes,
        reason: tradeData.reason,
        mistakes: formData.mistake_tags,
        lesson: formData.lessons_learned,
      });
      setShareOpen(true);
      return true;
    };

    if (isEdit && id) {
      updateTrade.mutate(
        { id, ...tradeData },
        {
          onSuccess: () => {
            if (!showCard(id)) navigate("/journal");
          },
        }
      );
    } else {
      createTrade.mutate(tradeData, {
        onSuccess: (saved) => {
          if (!showCard(saved.id)) navigate("/journal");
        },
      });
    }
  };

  return (
    <div className="min-h-screen bg-background/80">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/journal" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Back to Journal
            </Link>
            <div className="flex gap-2">
              <Link to="/dashboard"><Button variant="ghost" size="sm">Dashboard</Button></Link>
              <Link to="/calendar"><Button variant="ghost" size="sm">Calendar</Button></Link>
              <Link to="/goals"><Button variant="ghost" size="sm">Goals</Button></Link>
              <Link to="/notes"><Button variant="ghost" size="sm">Notes</Button></Link>
              <Link to="/cars"><Button variant="ghost" size="sm">Cars</Button></Link>
            </div>
          </div>
        </div>
      </header>

      {/* Form */}
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <MotivationalQuote />
        
        <div className="mb-6 mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-4xl font-bold mb-1">{isEdit ? "Edit" : "New"} Trade Entry</h1>
            <p className="text-muted-foreground">Log your trade — Quick for speed, Pro for full analysis</p>
          </div>
          <PositionSizerDialog
            defaultInstrument={formData.instrument || "EURUSD"}
            defaultEntry={parseFloat(formData.entry_price) || undefined}
            defaultStop={parseFloat(formData.stop_loss) || undefined}
            onApply={(lots) => setFormData({ ...formData, position_size: lots.toFixed(2) })}
          />
        </div>

        {!isEdit ? (
          <Tabs defaultValue="visual" className="w-full">
            <TabsList className="grid w-full grid-cols-3 max-w-lg mb-4">
              <TabsTrigger value="visual" className="gap-2"><LineChart className="w-4 h-4" /> Visual</TabsTrigger>
              <TabsTrigger value="quick" className="gap-2"><Zap className="w-4 h-4" /> Quick</TabsTrigger>
              <TabsTrigger value="pro" className="gap-2"><Settings2 className="w-4 h-4" /> Pro</TabsTrigger>
            </TabsList>
            <TabsContent value="visual">
              <VisualTradeEntry onSaved={() => navigate("/journal")} />
            </TabsContent>
            <TabsContent value="quick">
              <QuickTradeEntry onSaved={(p) => {
                if (p && p.exit_price != null) {
                  const r = calculatePnL({
                    instrument: p.instrument,
                    direction: p.direction,
                    entryPrice: p.entry_price,
                    exitPrice: p.exit_price,
                    stopLoss: p.stop_loss,
                    target: p.target,
                    lots: p.lots,
                    fees: p.fees,
                    leverage: accountLeverage,
                  });
                  const today = new Date();
                  setShareTrade({
                    resourceId: p.resourceId,
                    date: today.toISOString().split("T")[0],
                    symbol: p.instrument,
                    direction: p.direction,
                    entryPrice: p.entry_price,
                    exitPrice: p.exit_price,
                    stopLoss: p.stop_loss,
                    target: p.target,
                    positionSize: p.lots,
                    pnl: r.netPnL,
                    pnlPercent: r.percentGain,
                    rr: r.rrPlanned,
                    username,
                    openTime: today.toLocaleString(),
                    closeTime: today.toLocaleString(),
                    balance: accountBalance,
                    equity: accountBalance != null ? accountBalance + r.netPnL : null,
                    margin: r.margin,
                    freeMargin: accountBalance != null && r.margin != null ? accountBalance + r.netPnL - r.margin : null,
                  });
                  setShareOpen(true);
                } else {
                  navigate("/journal");
                }
              }} />
            </TabsContent>
            <TabsContent value="pro">
              {ProForm()}
            </TabsContent>
          </Tabs>
        ) : (
          ProForm()
        )}
      </main>

      <TradeShareDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        trade={shareTrade}
        onContinue={() => navigate("/journal")}
      />
    </div>
  );

  function ProForm() { return (
        <Card className="p-8 bg-card border-border">


          {riskLocked && (
            <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-start gap-3">
              <Lock className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-red-300">Risk Lockdown Mode is active</div>
                <div className="text-white/70">
                  New trades cannot be saved{lockdownRemaining ? ` for ${lockdownRemaining}` : ""}. Release lockdown from the AI Intelligence · Tilt tab.
                </div>
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit} className={`space-y-6 ${riskLocked ? "opacity-60 pointer-events-none" : ""}`}>
            {/* Trade Details */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Trade Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="instrument">Instrument *</Label>
                  <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between"
                      >
                        {formData.instrument || "Select instrument..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command>
                        <CommandInput placeholder="Search instrument..." />
                        <CommandList>
                          <CommandEmpty>No instrument found.</CommandEmpty>
                          {Object.entries(INSTRUMENTS).map(([category, instruments]) => (
                            <CommandGroup key={category} heading={INSTRUMENT_LABELS[category as InstrumentCategory]}>
                              {instruments.map((instrument) => (
                                <CommandItem
                                  key={instrument}
                                  value={instrument}
                                  onSelect={(currentValue) => {
                                    setFormData({ ...formData, instrument: currentValue });
                                    setOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      formData.instrument === instrument ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {instrument}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          ))}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="position_type">Position Type *</Label>
                  <Select value={formData.position_type} onValueChange={(value) => setFormData({ ...formData, position_type: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="long">Long</SelectItem>
                      <SelectItem value="short">Short</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="position_size">Position Size *</Label>
                  <Input
                    id="position_size"
                    type="number"
                    step="0.0001"
                    placeholder="100"
                    value={formData.position_size}
                    onChange={(e) => setFormData({ ...formData, position_size: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="entry_date">Entry Date *</Label>
                  <Input
                    id="entry_date"
                    type="date"
                    value={formData.entry_date}
                    onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="entry_time">Entry Time</Label>
                  <Input
                    id="entry_time"
                    type="time"
                    value={formData.entry_time}
                    onChange={(e) => setFormData({ ...formData, entry_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="exit_date">Exit Date</Label>
                  <Input
                    id="exit_date"
                    type="date"
                    value={formData.exit_date}
                    onChange={(e) => setFormData({ ...formData, exit_date: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="exit_time">Exit Time</Label>
                  <Input
                    id="exit_time"
                    type="time"
                    value={formData.exit_time}
                    onChange={(e) => setFormData({ ...formData, exit_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="entry_price">Entry Price *</Label>
                  <Input
                    id="entry_price"
                    type="number"
                    step="0.0001"
                    placeholder="150.00"
                    value={formData.entry_price}
                    onChange={(e) => setFormData({ ...formData, entry_price: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stop_loss">Stop Loss</Label>
                  <Input
                    id="stop_loss"
                    type="number"
                    step="0.0001"
                    placeholder="145.00"
                    value={formData.stop_loss}
                    onChange={(e) => setFormData({ ...formData, stop_loss: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="target">Target</Label>
                  <Input
                    id="target"
                    type="number"
                    step="0.0001"
                    placeholder="160.00"
                    value={formData.target}
                    onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="exit_price">Exit Price</Label>
                  <Input
                    id="exit_price"
                    type="number"
                    step="0.0001"
                    placeholder="155.00"
                    value={formData.exit_price}
                    onChange={(e) => setFormData({ ...formData, exit_price: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fees">Fees/Commissions</Label>
                <Input
                  id="fees"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.fees}
                  onChange={(e) => setFormData({ ...formData, fees: e.target.value })}
                />
              </div>
            </div>

            {/* Trade P&L Summary */}
            {formData.exit_price && formData.entry_price && formData.position_size && formData.instrument && (() => {
              const r = calculatePnL({
                instrument: formData.instrument,
                direction: (formData.position_type as any) || "long",
                entryPrice: parseFloat(formData.entry_price),
                exitPrice: parseFloat(formData.exit_price),
                stopLoss: parseFloat(formData.stop_loss) || null,
                target: parseFloat(formData.target) || null,
                lots: parseFloat(formData.position_size),
                fees: parseFloat(formData.fees) || 0,
              });
              return (
                <div className="space-y-4 pt-4 border-t border-border">
                  <h2 className="text-xl font-semibold">Trade Result</h2>
                  <Card className={`p-6 ${r.netPnL > 0 ? 'bg-success/10 border-success/50' : r.netPnL < 0 ? 'bg-destructive/10 border-destructive/50' : 'bg-muted border-border'}`}>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Status</p>
                        <p className="text-lg font-bold">{r.netPnL > 0 ? '✅ Profit' : r.netPnL < 0 ? '❌ Loss' : '➖ Breakeven'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Gross P&L</p>
                        <p className={`text-lg font-bold ${r.grossPnL > 0 ? 'text-success' : r.grossPnL < 0 ? 'text-destructive' : ''}`}>${r.grossPnL.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Fees</p>
                        <p className="text-lg font-bold text-destructive">-${(parseFloat(formData.fees) || 0).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Net P&L</p>
                        <p className={`text-lg font-bold ${r.netPnL > 0 ? 'text-success' : r.netPnL < 0 ? 'text-destructive' : ''}`}>${r.netPnL.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Pips · R:R</p>
                        <p className="text-lg font-bold">{r.pips != null ? `${r.pips.toFixed(1)}` : '—'} {r.rrRealized != null && <span className="text-xs text-muted-foreground">· {r.rrRealized.toFixed(2)}R</span>}</p>
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })()}

            {/* Trade Context */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h2 className="text-xl font-semibold">Trade Context</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="strategy_tag">Strategy/Setup</Label>
                  <Input
                    id="strategy_tag"
                    placeholder="e.g., Breakout, Reversal, Trend Following"
                    value={formData.strategy_tag}
                    onChange={(e) => setFormData({ ...formData, strategy_tag: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Trading Session</Label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { v: "asia", l: "Asia", h: "00–08 UTC" },
                      { v: "london", l: "London", h: "07–16 UTC" },
                      { v: "ny", l: "New York", h: "12–21 UTC" },
                      { v: "other", l: "Other", h: "Off-session" },
                    ].map((o) => (
                      <OptionTile
                        key={o.v}
                        label={o.l}
                        hint={o.h}
                        icon={<Clock className="h-4 w-4" />}
                        selected={formData.session_tag === o.v}
                        onClick={() => setFormData({ ...formData, session_tag: formData.session_tag === o.v ? "" : o.v })}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Market Condition</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {[
                    { v: "trending", l: "Trending" },
                    { v: "range", l: "Range-bound" },
                    { v: "news", l: "News Event" },
                    { v: "volatile", l: "Volatile" },
                    { v: "calm", l: "Calm" },
                  ].map((o) => (
                    <OptionTile
                      key={o.v}
                      label={o.l}
                      icon={<Activity className="h-4 w-4" />}
                      selected={formData.market_condition === o.v}
                      onClick={() => setFormData({ ...formData, market_condition: formData.market_condition === o.v ? "" : o.v })}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Emotion During Trade</Label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { v: "calm", l: "😌 Calm", tone: "success" },
                    { v: "confident", l: "💪 Confident", tone: "success" },
                    { v: "discipline", l: "🎯 Discipline", tone: "success" },
                    { v: "fear", l: "😨 Fear", tone: "warning" },
                    { v: "greed", l: "🤑 Greed", tone: "warning" },
                    { v: "fomo", l: "⚡ FOMO", tone: "danger" },
                    { v: "revenge", l: "🔥 Revenge", tone: "danger" },
                  ].map((o) => (
                    <OptionTile
                      key={o.v}
                      label={o.l}
                      tone={o.tone as any}
                      className="w-auto flex-none px-4"
                      selected={formData.emotion_tag === o.v}
                      onClick={() => setFormData({ ...formData, emotion_tag: formData.emotion_tag === o.v ? "" : o.v })}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Trade Grade</Label>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {[
                    { v: "A+", h: "Perfect", tone: "success" },
                    { v: "A", h: "Great", tone: "success" },
                    { v: "B", h: "Good", tone: "default" },
                    { v: "C", h: "Average", tone: "warning" },
                    { v: "D", h: "Poor", tone: "danger" },
                    { v: "F", h: "Failed", tone: "danger" },
                  ].map((o) => (
                    <OptionTile
                      key={o.v}
                      label={o.v}
                      hint={o.h}
                      tone={o.tone as any}
                      selected={formData.trade_grade === o.v}
                      onClick={() => setFormData({ ...formData, trade_grade: formData.trade_grade === o.v ? "" : o.v })}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Screenshots */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h2 className="text-xl font-semibold">Trade Screenshots</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Before (Entry)</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'before');
                      }}
                      className="hidden"
                      id="screenshot_before"
                    />
                    <label htmlFor="screenshot_before" className="cursor-pointer">
                      <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        {formData.screenshot_before ? 'Image uploaded' : 'Click to upload'}
                      </p>
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>After (Exit)</Label>
                  <div className="border-2 border-dashed border-border rounded-lg p-4 text-center">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'after');
                      }}
                      className="hidden"
                      id="screenshot_after"
                    />
                    <label htmlFor="screenshot_after" className="cursor-pointer">
                      <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        {formData.screenshot_after ? 'Image uploaded' : 'Click to upload'}
                      </p>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Reason & Notes */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h2 className="text-xl font-semibold">Additional Information</h2>
              
              <div className="space-y-2">
                <Label htmlFor="reason">Trade Reason</Label>
                <Textarea
                  id="reason"
                  placeholder="Why did you enter this trade? What was your thesis?"
                  rows={3}
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Trade Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Strategy, emotions, market conditions, lessons learned..."
                  rows={4}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </div>
            </div>

            {/* Trade Review & Learning */}
            <div className="space-y-4 pt-4 border-t border-border">
              <h2 className="text-xl font-semibold">Trade Review & Learning</h2>
              
              <div className="space-y-2">
                <Label>Trade Quality Rating</Label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      type="button"
                      onClick={() => setFormData({ ...formData, trade_quality_rating: rating })}
                      className={cn(
                        "p-2 transition-colors",
                        formData.trade_quality_rating >= rating
                          ? "text-yellow-500"
                          : "text-muted-foreground"
                      )}
                    >
                      <Star className="h-6 w-6" fill={formData.trade_quality_rating >= rating ? "currentColor" : "none"} />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-muted-foreground self-center">
                    {formData.trade_quality_rating === 0 ? "Rate this trade" : `${formData.trade_quality_rating} stars`}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Mistake Tags (if any)</Label>
                <div className="flex flex-wrap gap-2">
                  {["FOMO", "Early Exit", "Late Entry", "Overtrading", "Revenge Trade", "Poor Risk Management", "Ignored Stop Loss", "Overleveraged"].map((mistake) => (
                    <button
                      key={mistake}
                      type="button"
                      onClick={() => {
                        const tags = formData.mistake_tags.includes(mistake)
                          ? formData.mistake_tags.filter((t) => t !== mistake)
                          : [...formData.mistake_tags, mistake];
                        setFormData({ ...formData, mistake_tags: tags });
                      }}
                      className={cn(
                        "px-3 py-1 rounded-full text-sm border transition-colors",
                        formData.mistake_tags.includes(mistake)
                          ? "bg-destructive/20 border-destructive text-destructive"
                          : "border-border hover:bg-muted"
                      )}
                    >
                      {mistake}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="setup_description">Setup Description</Label>
                <Textarea
                  id="setup_description"
                  placeholder="Describe the trade setup in detail (chart pattern, indicators, confluence, etc.)"
                  rows={3}
                  value={formData.setup_description}
                  onChange={(e) => setFormData({ ...formData, setup_description: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lessons_learned">Lessons Learned</Label>
                <Textarea
                  id="lessons_learned"
                  placeholder="What did you learn from this trade? What would you do differently?"
                  rows={3}
                  value={formData.lessons_learned}
                  onChange={(e) => setFormData({ ...formData, lessons_learned: e.target.value })}
                />
              </div>
            </div>

            {/* Submit Button */}
            {(() => {
              const checks = [
                formData.instrument, formData.position_type, formData.position_size, formData.entry_price,
                formData.stop_loss, formData.target, formData.exit_price, formData.session_tag,
                formData.emotion_tag, formData.trade_grade, formData.reason, formData.setup_description,
              ];
              const done = checks.filter((v) => v && String(v).length > 0).length;
              const pct = Math.round((done / checks.length) * 100);
              return (
                <div className="sticky bottom-3 z-20 mt-2 rounded-2xl border border-border/60 bg-background/80 p-3 backdrop-blur-xl shadow-[0_20px_60px_-20px_hsl(var(--primary)/0.45)]">
                  <div className="mb-3 flex items-center gap-3">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="text-xs font-medium text-muted-foreground">Journal quality</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-primary/50 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold tabular-nums text-primary">{pct}%</span>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="submit"
                      variant="premium"
                      size="lg"
                      onClick={() => haptic(18)}
                      className="flex-1 transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                      disabled={createTrade.isPending || updateTrade.isPending}
                    >
                      {createTrade.isPending || updateTrade.isPending ? "Saving..." : isEdit ? "Update Trade" : "Add Trade"}
                    </Button>
                    <Link to="/journal" className="flex-1">
                      <Button type="button" variant="outline" size="lg" className="w-full active:scale-[0.98]">
                        Cancel
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })()}
          </form>
        </Card>
  ); }
};

export default NewTrade;
