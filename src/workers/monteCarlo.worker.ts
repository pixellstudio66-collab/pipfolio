// Monte Carlo trading simulation worker
export interface MCInput {
  winRate: number; // 0..1
  avgWin: number;
  avgLoss: number; // positive number
  trades: number;
  runs: number;
  startingBalance: number;
  ruinThreshold: number; // e.g. 0 or -50% of balance
}

export interface MCResult {
  p5: number[];
  p50: number[];
  p95: number[];
  ruinPct: number;
  maxDDDist: number[]; // one max DD per run
  finalDist: number[]; // final equity per run
}

self.onmessage = (e: MessageEvent<MCInput>) => {
  const { winRate, avgWin, avgLoss, trades, runs, startingBalance, ruinThreshold } = e.data;
  const equities: number[][] = [];
  const maxDDs: number[] = [];
  const finals: number[] = [];
  let ruinCount = 0;

  for (let r = 0; r < runs; r++) {
    let bal = startingBalance;
    let peak = startingBalance;
    let maxDD = 0;
    let ruined = false;
    const curve: number[] = [bal];
    for (let t = 0; t < trades; t++) {
      const win = Math.random() < winRate;
      bal += win ? avgWin : -avgLoss;
      if (bal > peak) peak = bal;
      const dd = peak - bal;
      if (dd > maxDD) maxDD = dd;
      if (!ruined && bal <= ruinThreshold) { ruined = true; }
      curve.push(bal);
    }
    equities.push(curve);
    maxDDs.push(maxDD);
    finals.push(bal);
    if (ruined) ruinCount++;
  }

  const steps = trades + 1;
  const p5: number[] = [], p50: number[] = [], p95: number[] = [];
  for (let i = 0; i < steps; i++) {
    const col = equities.map(e => e[i]).sort((a, b) => a - b);
    p5.push(col[Math.floor(runs * 0.05)]);
    p50.push(col[Math.floor(runs * 0.5)]);
    p95.push(col[Math.floor(runs * 0.95)]);
  }

  const result: MCResult = {
    p5, p50, p95,
    ruinPct: (ruinCount / runs) * 100,
    maxDDDist: maxDDs,
    finalDist: finals,
  };
  (self as unknown as Worker).postMessage(result);
};
