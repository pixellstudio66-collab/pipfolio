import { useEffect, useState } from "react";

const quotes = [
  "In trading, patience pays more than prediction.",
  "A good trader doesn't chase the market; they wait for the market to come to them.",
  "Discipline is the bridge between your strategy and your success.",
  "The market rewards consistency, not emotions.",
  "Losses are tuition fees for becoming a better trader.",
  "Protect your capital like your life depends on it—because in trading, it does.",
  "Trading is not about being right; it's about making money.",
  "A small daily edge compounds into a lifetime of success.",
  "Your biggest enemy in trading is not the market—it's your own fear and greed.",
  "Stay calm in chaos; the best opportunities hide there.",
];

export const MotivationalQuote = () => {
  const [quote, setQuote] = useState("");

  useEffect(() => {
    // Set initial random quote
    setQuote(quotes[Math.floor(Math.random() * quotes.length)]);

    // Change quote every 10 seconds
    const interval = setInterval(() => {
      setQuote(quotes[Math.floor(Math.random() * quotes.length)]);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="text-center py-4 px-6 bg-gradient-premium rounded-lg border border-border">
      <p className="text-sm italic text-muted-foreground transition-all duration-500">
        "{quote}"
      </p>
    </div>
  );
};
