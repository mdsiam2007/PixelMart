"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "./ui";
import { useTheme } from "./theme";

const COLORS = ["#6c4cf1", "#ff6b4a", "#16142b", "#f59e0b", "#10b981", "#38bdf8"];
const DARK_COLORS = ["#8f71ff", "#ff7d5c", "#c6c1da", "#fbbf24", "#34d399", "#38bdf8"];

function useChartTheme() {
  const { dark } = useTheme();
  return {
    dark,
    colors: dark ? DARK_COLORS : COLORS,
    grid: dark ? "rgba(243,239,228,.12)" : "rgba(22,20,43,.08)",
    tick: { fontSize: 12, fill: dark ? "#aaa5c4" : "#64748b" },
    tooltip: {
      borderRadius: 14,
      border: dark ? "1px solid rgba(243,239,228,.14)" : "1px solid rgba(22,20,43,.08)",
      background: dark ? "#1d1a33" : "#ffffff",
      color: dark ? "#f3efe4" : "#16142b",
    },
  };
}

export function TrendChart({ data, dataKey, label }: { data: Array<Record<string, unknown>>; dataKey: string; label: string }) {
  const theme = useChartTheme();
  if (!data?.length) return <EmptyState title="No chart data yet" message="Real database activity will appear here as sales and registrations come in." />;
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="pixelGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6c4cf1" stopOpacity={0.38} />
              <stop offset="100%" stopColor="#6c4cf1" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.grid} />
          <XAxis dataKey="label" tick={theme.tick} axisLine={false} tickLine={false} />
          <YAxis tick={theme.tick} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => [value, label]} contentStyle={theme.tooltip} />
          <Area type="monotone" dataKey={dataKey} stroke="#6c4cf1" strokeWidth={3} fill="url(#pixelGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, dataKey, label }: { data: Array<Record<string, unknown>>; dataKey: string; label: string }) {
  const theme = useChartTheme();
  if (!data?.length) return <EmptyState title="No chart data yet" message="Real database activity will appear here." />;
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.grid} />
          <XAxis dataKey="label" tick={theme.tick} axisLine={false} tickLine={false} />
          <YAxis tick={theme.tick} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => [value, label]} contentStyle={theme.tooltip} />
          <Bar dataKey={dataKey} fill="#ff6b4a" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data }: { data: Array<{ label: string; value: number }> }) {
  const theme = useChartTheme();
  if (!data?.length) return <EmptyState title="No category data yet" message="Approved products will create the category distribution." />;
  return (
    <div className="grid items-center gap-4 sm:grid-cols-[1fr_auto]">
      <div className="h-64">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius={62} outerRadius={92} paddingAngle={3}>
              {data.map((_, index) => <Cell key={index} fill={theme.colors[index % theme.colors.length]} />)}
            </Pie>
            <Tooltip contentStyle={theme.tooltip} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="space-y-2 text-sm">
        {data.map((item, index) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ background: theme.colors[index % theme.colors.length] }} />
            <span className="font-semibold">{item.label}</span><span className="text-slate-500">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
