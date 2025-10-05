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
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronsUpDown } from "lucide-react";
import { useTrades } from "@/hooks/useTrades";
import { INSTRUMENTS, INSTRUMENT_LABELS, type InstrumentCategory } from "@/data/instruments";
import { cn } from "@/lib/utils";

const NewTrade = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { trades, createTrade, updateTrade } = useTrades();
  const isEdit = !!id;
  const editTrade = trades.find(t => t.id === id);

  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    instrument: "",
    entry_date: new Date().toISOString().split('T')[0],
    exit_date: "",
    entry_price: "",
    exit_price: "",
    position_size: "",
    notes: "",
    reason: "",
  });

  useEffect(() => {
    if (isEdit && editTrade) {
      setFormData({
        instrument: editTrade.instrument,
        entry_date: editTrade.entry_date,
        exit_date: editTrade.exit_date || "",
        entry_price: String(editTrade.entry_price),
        exit_price: editTrade.exit_price ? String(editTrade.exit_price) : "",
        position_size: String(editTrade.position_size),
        notes: editTrade.notes || "",
        reason: editTrade.reason || "",
      });
    }
  }, [isEdit, editTrade]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const tradeData = {
      instrument: formData.instrument,
      entry_date: formData.entry_date,
      exit_date: formData.exit_date || null,
      entry_price: parseFloat(formData.entry_price),
      exit_price: formData.exit_price ? parseFloat(formData.exit_price) : null,
      position_size: parseFloat(formData.position_size),
      notes: formData.notes || null,
      reason: formData.reason || null,
    };

    if (isEdit && id) {
      updateTrade.mutate(
        { id, ...tradeData },
        {
          onSuccess: () => {
            navigate("/journal");
          },
        }
      );
    } else {
      createTrade.mutate(tradeData, {
        onSuccess: () => {
          navigate("/journal");
        },
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <Link to="/journal" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Journal
          </Link>
        </div>
      </header>

      {/* Form */}
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">{isEdit ? "Edit" : "New"} Trade Entry</h1>
          <p className="text-muted-foreground">Log your trade details and performance</p>
        </div>

        <Card className="p-8 bg-card border-border">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Trade Details */}
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Trade Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                        {formData.instrument || "Select trading instrument..."}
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
                  <Label htmlFor="exit_date">Exit Date</Label>
                  <Input
                    id="exit_date"
                    type="date"
                    value={formData.exit_date}
                    onChange={(e) => setFormData({ ...formData, exit_date: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            {/* Submit Button */}
            <div className="pt-4 flex gap-4">
              <Button 
                type="submit" 
                variant="premium" 
                size="lg" 
                className="flex-1"
                disabled={createTrade.isPending || updateTrade.isPending}
              >
                {createTrade.isPending || updateTrade.isPending ? "Saving..." : isEdit ? "Update Trade" : "Add Trade"}
              </Button>
              <Link to="/journal" className="flex-1">
                <Button type="button" variant="outline" size="lg" className="w-full">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </Card>
      </main>
    </div>
  );
};

export default NewTrade;
