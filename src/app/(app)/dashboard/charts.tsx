"use client";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Pt = Record<string, string | number>;
const axis = { fontSize: 12, fill: "var(--ink-2)" };
const tip = { background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 8, color: "var(--ink)" };
const th = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", timeZone: "UTC" });

/** Two-series daily volume: tickets (series 1) vs daily-work entries (series 2). */
export function DailyChart({ data }: { data: Pt[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} barGap={2}>
        <CartesianGrid stroke="var(--line)" vertical={false} />
        <XAxis dataKey="day" tickFormatter={th} tick={axis} interval="preserveStartEnd" minTickGap={24} />
        <YAxis allowDecimals={false} tick={axis} width={32} />
        <Tooltip contentStyle={tip} labelFormatter={(l) => th(String(l))} cursor={{ fill: "var(--line)", opacity: 0.4 }} />
        <Legend formatter={(v) => <span style={{ color: "var(--ink)" }}>{v}</span>} />
        <Bar dataKey="tickets" name="Ticket ใหม่" fill="var(--series-1)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="daily" name="งานประจำวัน" fill="var(--series-2)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Single-series horizontal bar; the card title names the series so no legend is needed. */
export function HBar({ data, color = "var(--series-1)", unit }: { data: Pt[]; color?: string; unit: string }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 36 + 24)}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid stroke="var(--line)" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={axis} />
        <YAxis type="category" dataKey="name" tick={axis} width={150} />
        <Tooltip contentStyle={tip} formatter={(v) => [`${v} ${unit}`, ""]} cursor={{ fill: "var(--line)", opacity: 0.4 }} />
        <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}
