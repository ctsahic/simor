
'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { AggregateConsumptionData } from '@/lib/data';

interface ConsumptionSummaryChartProps {
  data: AggregateConsumptionData;
}

const chartConfig = {
  consumed: {
    label: 'נאכל',
    color: 'hsl(var(--primary))',
  },
  notConsumed: {
    label: 'לא נאכל',
    color: 'hsl(var(--destructive))',
  },
};

export default function ConsumptionSummaryChart({ data }: ConsumptionSummaryChartProps) {
  const total = data.consumed + data.notConsumed;
  const chartData = [
    {
      name: 'צריכה',
      consumed: data.consumed,
      notConsumed: data.notConsumed,
    },
  ];

  return (
    <ChartContainer config={chartConfig} className="h-[20px] w-full">
      <ResponsiveContainer>
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
        >
          <CartesianGrid horizontal={false} />
          <YAxis
            dataKey="name"
            type="category"
            tickLine={false}
            axisLine={false}
            hide
          />
          <XAxis type="number" hide domain={[0, total]} />
          <Tooltip
            cursor={{ fill: 'hsl(var(--muted))' }}
            content={<ChartTooltipContent indicator="dot" />}
          />
          <Bar dataKey="consumed" stackId="a" fill="var(--color-consumed)" radius={[5, 0, 0, 5]} />
          <Bar dataKey="notConsumed" stackId="a" fill="var(--color-notConsumed)" radius={[0, 5, 5, 0]}/>
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
