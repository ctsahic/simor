
'use client';

import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { WeightHistory } from '@/lib/data';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

interface WeightHistoryChartProps {
  data: WeightHistory[];
}

const chartConfig = {
  weight: {
    label: 'משקל (ק"ג)',
    color: 'hsl(var(--primary))',
  },
};

export default function WeightHistoryChart({ data }: WeightHistoryChartProps) {
  const formattedData = data.map(entry => ({
    date: format(entry.date.toDate(), 'd/M/yy'),
    weight: entry.weight,
  }));

  const yDomain = [
    Math.floor(Math.min(...formattedData.map(d => d.weight)) - 5),
    Math.ceil(Math.max(...formattedData.map(d => d.weight)) + 5)
  ];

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
            <Line type="monotone" dataKey="weight" stroke="var(--color-weight)" strokeWidth={2} activeDot={{ r: 8 }} name="משקל" />
            </LineChart>
        </ResponsiveContainer>
    </ChartContainer>
  );
}
