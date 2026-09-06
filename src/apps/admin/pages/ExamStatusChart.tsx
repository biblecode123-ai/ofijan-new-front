"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

interface ExamStatusChartProps {
  activeExams: number;
  inactiveExams: number;
}

const COLORS = ["#DC2626", "#3B82F6", "#10B981", "#F59E0B"];

export default function ExamStatusChart({ activeExams, inactiveExams }: ExamStatusChartProps) {
  const data = [
    { name: "Active", value: activeExams },
    { name: "Inactive", value: inactiveExams },
  ];

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
          outerRadius={100}
          fill="#8884d8"
          dataKey="value"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}
