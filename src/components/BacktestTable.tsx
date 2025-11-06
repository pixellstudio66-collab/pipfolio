import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { BacktestTrade } from "@/hooks/useBacktestTrades";
import { Trash2, Filter, Download } from "lucide-react";
import { format } from "date-fns";
import { exportToCSV } from "@/utils/csvExport";

interface BacktestTableProps {
  trades: BacktestTrade[];
  onDelete: (id: string) => void;
}

export const BacktestTable = ({ trades, onDelete }: BacktestTableProps) => {
  const [filterSetup, setFilterSetup] = useState<string>('all');
  const [filterResult, setFilterResult] = useState<string>('all');

  const filteredTrades = trades.filter(trade => {
    if (filterSetup !== 'all' && trade.setup_type !== filterSetup) return false;
    if (filterResult !== 'all' && trade.result !== filterResult) return false;
    return true;
  });

  const handleExport = () => {
    const csvData = filteredTrades.map(trade => ({
      ...trade,
      entry_date: trade.trade_date,
      exit_date: trade.trade_date,
      instrument: trade.symbol,
      position_type: trade.direction,
      notes: trade.notes || '',
    }));
    exportToCSV(csvData as any);
  };

  const setupTypes = Array.from(new Set(trades.map(t => t.setup_type).filter(Boolean)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4" />
          <span className="text-sm">Filters:</span>
        </div>
        
        <select
          value={filterSetup}
          onChange={(e) => setFilterSetup(e.target.value)}
          className="px-3 py-2 rounded-md border bg-background"
        >
          <option value="all">All Setups</option>
          {setupTypes.map(setup => (
            <option key={setup} value={setup}>{setup}</option>
          ))}
        </select>

        <select
          value={filterResult}
          onChange={(e) => setFilterResult(e.target.value)}
          className="px-3 py-2 rounded-md border bg-background"
        >
          <option value="all">All Results</option>
          <option value="win">Wins</option>
          <option value="loss">Losses</option>
          <option value="breakeven">Breakeven</option>
        </select>

        <Button variant="outline" onClick={handleExport} className="ml-auto">
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Symbol</TableHead>
              <TableHead>Setup</TableHead>
              <TableHead>Direction</TableHead>
              <TableHead>Entry</TableHead>
              <TableHead>Exit</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>P&L</TableHead>
              <TableHead>R:R</TableHead>
              <TableHead>Result</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTrades.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="text-center text-muted-foreground py-8">
                  No trades found. Add your first backtest trade above.
                </TableCell>
              </TableRow>
            ) : (
              filteredTrades.map((trade) => (
                <TableRow key={trade.id}>
                  <TableCell>{format(new Date(trade.trade_date), 'MMM dd, yyyy')}</TableCell>
                  <TableCell className="font-medium">{trade.symbol}</TableCell>
                  <TableCell>{trade.setup_type || '-'}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded text-xs ${
                      trade.direction === 'buy' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
                    }`}>
                      {trade.direction.toUpperCase()}
                    </span>
                  </TableCell>
                  <TableCell>${trade.entry_price.toFixed(2)}</TableCell>
                  <TableCell>{trade.exit_price ? `$${trade.exit_price.toFixed(2)}` : '-'}</TableCell>
                  <TableCell>{trade.position_size}</TableCell>
                  <TableCell className={`font-bold ${
                    trade.pnl && trade.pnl > 0 ? 'text-success' : trade.pnl && trade.pnl < 0 ? 'text-destructive' : ''
                  }`}>
                    {trade.pnl ? `$${trade.pnl.toFixed(2)}` : '-'}
                  </TableCell>
                  <TableCell>{trade.rr_ratio ? trade.rr_ratio.toFixed(2) : '-'}</TableCell>
                  <TableCell>
                    {trade.result === 'win' && <span className="text-success">✅ Win</span>}
                    {trade.result === 'loss' && <span className="text-destructive">❌ Loss</span>}
                    {trade.result === 'breakeven' && <span className="text-muted-foreground">➖ B/E</span>}
                    {!trade.result && '-'}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(trade.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
