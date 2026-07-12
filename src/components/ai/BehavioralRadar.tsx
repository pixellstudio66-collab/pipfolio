import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import { BehavioralScores } from "@/utils/aiIntelligence";

export const BehavioralRadar = ({ scores, height = 340 }: { scores: BehavioralScores; height?: number }) => {
  const data = [
    { k: "Discipline", v: scores.discipline },
    { k: "Consistency", v: scores.consistency },
    { k: "Risk", v: scores.risk },
    { k: "Execution", v: scores.execution },
    { k: "Patience", v: scores.patience },
    { k: "Focus", v: scores.focus },
    { k: "Psychology", v: scores.psychology },
  ];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data}>
        <PolarGrid stroke="rgba(255,255,255,0.08)" />
        <PolarAngleAxis dataKey="k" tick={{ fill: "rgba(255,255,255,0.7)", fontSize: 11 }} />
        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "rgba(255,255,255,0.3)", fontSize: 10 }} axisLine={false} />
        <Radar name="You" dataKey="v" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.35} />
      </RadarChart>
    </ResponsiveContainer>
  );
};
