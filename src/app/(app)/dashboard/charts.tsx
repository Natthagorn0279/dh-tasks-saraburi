"use client";
import { Bar, BarChart, Cell, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Pt = Record<string, string | number>;
const axis = { fontSize: 12, fill: "var(--muted-foreground)" };
const tip = { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 4px 12px rgb(0 0 0 / 0.08)", color: "var(--card-foreground)", fontSize: 13 };
const th = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", timeZone: "UTC" });

/** Two-series daily volume: tickets (series 1) vs daily-work entries (series 2). */
export function DailyChart({ data }: { data: Pt[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} barGap={2}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="day" tickFormatter={th} tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
        <YAxis allowDecimals={false} tick={axis} tickLine={false} axisLine={false} width={32} />
        <Tooltip contentStyle={tip} labelFormatter={(l) => th(String(l))} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
        <Legend iconType="circle" iconSize={8} formatter={(v) => <span style={{ color: "var(--card-foreground)", fontSize: 13 }}>{v}</span>} />
        <Bar dataKey="tickets" name="คำขอใหม่" fill="var(--series-1)" maxBarSize={22} />
        <Bar dataKey="daily" name="งานปกติ" fill="var(--series-2)" maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Single-series horizontal bar; the card title names the series so no legend is needed. */
export function HBar({ data, color = "var(--series-1)", unit, varied = false }: { data: Pt[]; color?: string; unit: string; varied?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 38 + 24)}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 36 }}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={axis} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={140} />
        <Tooltip contentStyle={tip} formatter={(v) => [`${v} ${unit}`, ""]} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
        <Bar dataKey="value" fill={color} barSize={18}>
          {/* Shades of the theme colour: strongest first, fading toward the card background. */}
          {varied && data.map((_, i) => <Cell key={i} fill={`color-mix(in srgb, var(--primary) ${data.length < 2 ? 100 : Math.round(100 - (i * 60) / (data.length - 1))}%, var(--card))`} />)}
          <LabelList dataKey="value" position="right" style={{ fontSize: 12, fill: "var(--card-foreground)" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
