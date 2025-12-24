import { useState } from "react";
import { format } from "date-fns";
import { Plus, Trash2, BookOpen, Calendar as CalendarIcon, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useJournalEntries } from "@/hooks/useJournalEntries";
import { Link } from "react-router-dom";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ShaderSelector } from "@/components/ShaderSelector";
import { MotivationalQuote } from "@/components/MotivationalQuote";

export default function Notes() {
  const { entries, isLoading, createEntry, deleteEntry } = useJournalEntries();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date>(new Date());
  const [content, setContent] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createEntry.mutate({
      entry_date: format(date, "yyyy-MM-dd"),
      content,
      attachments: [],
    });
    setOpen(false);
    setContent("");
    setDate(new Date());
  };

  return (
    <div className="min-h-screen bg-background/80 p-6">
      <div className="max-w-7xl mx-auto">
        <MotivationalQuote />
        
        <div className="mb-6 flex items-center justify-between mt-6">
          <div className="flex items-center gap-4">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold mb-2">Trading Journal</h1>
              <p className="text-muted-foreground">Daily reflections and psychology notes</p>
            </div>
          </div>
          <div className="flex gap-2">
            <ShaderSelector />
            <ThemeToggle />
            <Link to="/dashboard">
              <Button variant="outline">Dashboard</Button>
            </Link>
            <Link to="/journal">
              <Button variant="outline">Journal</Button>
            </Link>
            <Link to="/calendar">
              <Button variant="outline">Calendar</Button>
            </Link>
            <Link to="/goals">
              <Button variant="outline">Goals</Button>
            </Link>
            <Link to="/cars">
              <Button variant="outline">Cars</Button>
            </Link>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  New Entry
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>New Journal Entry</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label>Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal",
                            !date && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {date ? format(date, "PPP") : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={date}
                          onSelect={(newDate) => newDate && setDate(newDate)}
                          initialFocus
                          className="pointer-events-auto"
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div>
                    <Label>Content</Label>
                    <Textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Write your thoughts, emotions, lessons learned..."
                      className="min-h-[200px]"
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full">
                    Save Entry
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <div>Loading entries...</div>
          ) : entries.length === 0 ? (
            <Card className="p-12 text-center">
              <BookOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No journal entries yet</h3>
              <p className="text-muted-foreground mb-4">
                Start documenting your trading journey and psychology
              </p>
            </Card>
          ) : (
            entries.map((entry) => (
              <Card key={entry.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(entry.entry_date), "EEEE, MMMM d, yyyy")}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteEntry.mutate(entry.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="prose dark:prose-invert max-w-none">
                  <p className="whitespace-pre-wrap">{entry.content}</p>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
