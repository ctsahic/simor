
'use client';

import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { HeightHistory } from '@/lib/data';
import { format } from 'date-fns';

interface HeightHistoryChartProps {
  data: HeightHistory[];
}

const chartConfig = {
  height: {
    label: 'גובה (ס"מ)',
    color: 'hsl(var(--primary))',
  },
};

export default function HeightHistoryChart({ data }: HeightHistoryChartProps) {
  const formattedData = data.map(entry => ({
    date: format(entry.date.toDate(), 'd/M/yy'),
    height: entry.height,
  }));

  const yDomain = formattedData.length > 0 ? [
    Math.floor(Math.min(...formattedData.map(d => d.height)) - 5),
    Math.ceil(Math.max(...formattedData.map(d => d.height)) + 5)
  ] : [0, 100];

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
            <LineChart
            data={formattedData}
            margin={{
                top: 5,
                right: 20,
                left: -10,
                bottom: 5,
            }}
            >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={yDomain} allowDataOverflow={true} />
            <Tooltip
                content={<ChartTooltipContent indicator="line" />}
                wrapperStyle={{ outline: "none" }}
             />
            <Line type="monotone" dataKey="height" stroke="var(--color-height)" strokeWidth={2} activeDot={{ r: 8 }} name="גובה" />
            </LineChart>
        </ResponsiveContainer>
    </ChartContainer>
  );
}
