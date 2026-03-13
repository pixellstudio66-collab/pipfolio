import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ParsedTrade {
  open_time: string;
  close_time: string | null;
  symbol: string;
  type: string; // buy or sell
  volume: number;
  open_price: number;
  close_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  profit: number;
  swap: number;
  commission: number;
  magic_number: string;
  comment: string;
}

function parseMT4HTML(html: string): ParsedTrade[] {
  const trades: ParsedTrade[] = [];
  
  // MT4 reports have tables with specific structure
  // Look for "Closed Transactions" or order rows
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
  
  const rows: string[] = [];
  let match;
  while ((match = rowRegex.exec(html)) !== null) {
    rows.push(match[1]);
  }
  
  let inClosedSection = false;
  
  for (const row of rows) {
    const rowLower = row.toLowerCase();
    
    // Detect "Closed Transactions" section
    if (rowLower.includes('closed transaction') || rowLower.includes('closed trades')) {
      inClosedSection = true;
      continue;
    }
    
    // Stop at summary sections
    if (inClosedSection && (rowLower.includes('open trades') || rowLower.includes('working orders') || rowLower.includes('cancelled'))) {
      inClosedSection = false;
      continue;
    }
    
    if (!inClosedSection) continue;
    
    // Extract cells
    const cells: string[] = [];
    let cellMatch;
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    while ((cellMatch = cellRe.exec(row)) !== null) {
      cells.push(cellMatch[1].replace(/<[^>]*>/g, '').trim());
    }
    
    // MT4 detailed report columns (typical):
    // Ticket | Open Time | Type | Size | Item | Price | S/L | T/P | Close Time | Price | Commission | Taxes | Swap | Profit
    if (cells.length >= 10) {
      const typeStr = cells[2]?.toLowerCase() || '';
      if (typeStr !== 'buy' && typeStr !== 'sell') continue;
      
      const volume = parseFloat(cells[3]) || 0;
      if (volume <= 0) continue;
      
      try {
        const trade: ParsedTrade = {
          open_time: cells[1] || '',
          type: typeStr,
          volume: volume,
          symbol: (cells[4] || '').toUpperCase(),
          open_price: parseFloat(cells[5]) || 0,
          stop_loss: parseFloat(cells[6]) || null,
          take_profit: parseFloat(cells[7]) || null,
          close_time: cells[8] || null,
          close_price: parseFloat(cells[9]) || null,
          commission: parseFloat(cells[10]) || 0,
          swap: cells.length > 12 ? parseFloat(cells[12]) || 0 : 0,
          profit: cells.length > 13 ? parseFloat(cells[13]) || 0 : parseFloat(cells[cells.length - 1]) || 0,
          magic_number: cells[0] || '',
          comment: '',
        };
        
        if (trade.symbol && trade.open_price > 0) {
          trades.push(trade);
        }
      } catch {
        // Skip malformed rows
      }
    }
  }
  
  return trades;
}

function parseMT5HTML(html: string): ParsedTrade[] {
  const trades: ParsedTrade[] = [];
  
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const rows: string[] = [];
  let match;
  while ((match = rowRegex.exec(html)) !== null) {
    rows.push(match[1]);
  }
  
  let inDealsSection = false;
  
  for (const row of rows) {
    const rowLower = row.toLowerCase();
    
    // MT5 uses "Deals" section
    if (rowLower.includes('>deals<') || rowLower.includes('deals</')) {
      inDealsSection = true;
      continue;
    }
    
    if (inDealsSection && (rowLower.includes('>orders<') || rowLower.includes('summary') || rowLower.includes('positions'))) {
      inDealsSection = false;
      continue;
    }
    
    if (!inDealsSection) continue;
    
    const cells: string[] = [];
    const cellRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let cellMatch;
    while ((cellMatch = cellRe.exec(row)) !== null) {
      cells.push(cellMatch[1].replace(/<[^>]*>/g, '').trim());
    }
    
    // MT5 deal columns: Time | Deal | Symbol | Type | Direction | Volume | Price | Order | Commission | Fee | Swap | Profit | Balance | Comment
    if (cells.length >= 8) {
      const dirStr = (cells[4] || cells[3] || '').toLowerCase();
      if (!dirStr.includes('in') && !dirStr.includes('out')) {
        // Try standard buy/sell
        const typeStr = (cells[3] || '').toLowerCase();
        if (typeStr !== 'buy' && typeStr !== 'sell') continue;
      }
      
      const volume = parseFloat(cells[5]) || 0;
      if (volume <= 0) continue;
      
      try {
        const typeRaw = (cells[3] || '').toLowerCase();
        const trade: ParsedTrade = {
          open_time: cells[0] || '',
          type: typeRaw.includes('buy') ? 'buy' : 'sell',
          volume: volume,
          symbol: (cells[2] || '').toUpperCase(),
          open_price: parseFloat(cells[6]) || 0,
          close_price: null,
          stop_loss: null,
          take_profit: null,
          close_time: null,
          commission: parseFloat(cells[8]) || 0,
          swap: cells.length > 10 ? parseFloat(cells[10]) || 0 : 0,
          profit: cells.length > 11 ? parseFloat(cells[11]) || 0 : 0,
          magic_number: cells[1] || '',
          comment: cells.length > 13 ? cells[13] || '' : '',
        };
        
        if (trade.symbol && trade.open_price > 0) {
          trades.push(trade);
        }
      } catch {
        // Skip
      }
    }
  }
  
  // MT5 deals come in pairs (in/out), merge them
  const mergedTrades: ParsedTrade[] = [];
  const openTrades = new Map<string, ParsedTrade>();
  
  for (const deal of trades) {
    const key = `${deal.symbol}_${deal.type}_${deal.volume}`;
    if (!openTrades.has(key)) {
      openTrades.set(key, deal);
    } else {
      const openDeal = openTrades.get(key)!;
      mergedTrades.push({
        ...openDeal,
        close_time: deal.open_time,
        close_price: deal.open_price,
        profit: openDeal.profit + deal.profit,
        swap: openDeal.swap + deal.swap,
        commission: openDeal.commission + deal.commission,
      });
      openTrades.delete(key);
    }
  }
  
  // If no merging worked, return raw trades
  return mergedTrades.length > 0 ? mergedTrades : trades;
}

function parseDateTime(dtStr: string): { date: string; time: string | null } {
  // Handles formats: "2024.01.15 14:30:00" or "2024-01-15 14:30" or "01/15/2024 2:30 PM"
  if (!dtStr) return { date: new Date().toISOString().split('T')[0], time: null };
  
  const cleaned = dtStr.replace(/\s+/g, ' ').trim();
  
  // Try ISO-like: 2024.01.15 14:30:00
  const dotMatch = cleaned.match(/(\d{4})[.\-/](\d{2})[.\-/](\d{2})\s*(\d{2}:\d{2}(?::\d{2})?)?/);
  if (dotMatch) {
    return {
      date: `${dotMatch[1]}-${dotMatch[2]}-${dotMatch[3]}`,
      time: dotMatch[4] || null,
    };
  }
  
  // Try mm/dd/yyyy
  const usMatch = cleaned.match(/(\d{2})[.\-/](\d{2})[.\-/](\d{4})\s*(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)?/i);
  if (usMatch) {
    return {
      date: `${usMatch[3]}-${usMatch[1]}-${usMatch[2]}`,
      time: usMatch[4] || null,
    };
  }
  
  return { date: new Date().toISOString().split('T')[0], time: null };
}

function calculateDurationMinutes(openTime: string, closeTime: string | null): number | null {
  if (!closeTime) return null;
  try {
    const open = new Date(openTime.replace(/\./g, '-'));
    const close = new Date(closeTime.replace(/\./g, '-'));
    return Math.round((close.getTime() - open.getTime()) / 60000);
  } catch {
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const platform = (formData.get("platform") as string) || "mt5";
    const accountName = (formData.get("account_name") as string) || "Imported Account";
    const brokerName = formData.get("broker_name") as string || null;
    
    if (!file) {
      return new Response(JSON.stringify({ error: "No file provided" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const html = await file.text();
    
    // Parse based on platform
    let parsedTrades: ParsedTrade[];
    if (platform === "mt4") {
      parsedTrades = parseMT4HTML(html);
    } else {
      parsedTrades = parseMT5HTML(html);
    }
    
    // Fallback: try both parsers if one returns nothing
    if (parsedTrades.length === 0) {
      parsedTrades = platform === "mt4" ? parseMT5HTML(html) : parseMT4HTML(html);
    }

    if (parsedTrades.length === 0) {
      return new Response(JSON.stringify({ 
        error: "No trades found in the report. Please ensure the file is an HTML report exported from MT4/MT5 Account History in English." 
      }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Create or find broker account
    const { data: existingAccount } = await supabase
      .from("broker_accounts")
      .select("id")
      .eq("user_id", user.id)
      .eq("account_name", accountName)
      .maybeSingle();

    let accountId: string;
    if (existingAccount) {
      accountId = existingAccount.id;
    } else {
      const { data: newAccount, error: accountError } = await supabase
        .from("broker_accounts")
        .insert({
          user_id: user.id,
          account_name: accountName,
          broker_name: brokerName,
          platform,
        })
        .select("id")
        .single();
      
      if (accountError) throw accountError;
      accountId = newAccount.id;
    }

    // Convert parsed trades to DB format
    const dbTrades = parsedTrades.map(t => {
      const openDt = parseDateTime(t.open_time);
      const closeDt = t.close_time ? parseDateTime(t.close_time) : null;
      const duration = calculateDurationMinutes(t.open_time, t.close_time);
      
      return {
        user_id: user.id,
        broker_account_id: accountId,
        instrument: t.symbol,
        position_type: t.type === 'buy' ? 'long' : 'short',
        entry_date: openDt.date,
        entry_time: openDt.time,
        entry_price: t.open_price,
        exit_date: closeDt?.date || null,
        exit_time: closeDt?.time || null,
        exit_price: t.close_price,
        stop_loss: t.stop_loss,
        target: t.take_profit,
        position_size: t.volume,
        fees: Math.abs(t.commission),
        swap: t.swap,
        commission: t.commission,
        magic_number: t.magic_number,
        notes: t.comment || null,
        trade_duration_minutes: duration,
        source: 'mt_import',
      };
    });

    // Insert trades in batches
    const batchSize = 50;
    let insertedCount = 0;
    for (let i = 0; i < dbTrades.length; i += batchSize) {
      const batch = dbTrades.slice(i, i + batchSize);
      const { error: insertError } = await supabase
        .from("trades")
        .insert(batch);
      
      if (insertError) {
        console.error("Insert error:", insertError);
        throw insertError;
      }
      insertedCount += batch.length;
    }

    // Update broker account stats
    await supabase
      .from("broker_accounts")
      .update({ 
        last_sync_at: new Date().toISOString(),
        total_trades_imported: insertedCount,
      })
      .eq("id", accountId);

    return new Response(JSON.stringify({
      success: true,
      trades_imported: insertedCount,
      account_id: accountId,
      account_name: accountName,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error("Error parsing MT report:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Failed to parse report" 
    }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
