import { Trade } from "@/hooks/useTrades";

export const exportToCSV = (trades: Trade[]) => {
  if (trades.length === 0) {
    return;
  }

  // Define CSV headers
  const headers = [
    "Entry Date",
    "Exit Date",
    "Instrument",
    "Entry Price",
    "Exit Price",
    "Position Size",
    "P&L",
    "P&L %",
    "Notes",
  ];

  // Convert trades to CSV rows
  const rows = trades.map((trade) => {
    const pnl = trade.exit_price
      ? (trade.exit_price - trade.entry_price) * trade.position_size
      : 0;
    const pnlPercent = trade.exit_price
      ? ((trade.exit_price - trade.entry_price) / trade.entry_price) * 100
      : 0;

    return [
      trade.entry_date,
      trade.exit_date || "",
      trade.instrument,
      trade.entry_price,
      trade.exit_price || "",
      trade.position_size,
      pnl.toFixed(2),
      pnlPercent.toFixed(2),
      `"${(trade.notes || "").replace(/"/g, '""')}"`, // Escape quotes in notes
    ];
  });

  // Combine headers and rows
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  // Create and download the file
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  
  link.setAttribute("href", url);
  link.setAttribute("download", `trades_export_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = "hidden";
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
