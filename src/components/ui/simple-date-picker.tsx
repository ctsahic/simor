
"use client"

import * as React from "react"
import { isValid, parse, format } from "date-fns"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface SimpleDatePickerProps {
    date: Date | undefined;
    onDateChange: (date: Date | undefined) => void;
    disabled?: boolean;
    className?: string;
}

export function SimpleDatePicker({ date, onDateChange, disabled, className }: SimpleDatePickerProps) {
  const [day, setDay] = React.useState<string>(date ? format(date, 'dd') : '');
  const [month, setMonth] = React.useState<string>(date ? format(date, 'MM') : '');
  const [year, setYear] = React.useState<string>(date ? format(date, 'yyyy') : '');

  React.useEffect(() => {
    setDay(date ? format(date, 'dd') : '');
    setMonth(date ? format(date, 'MM') : '');
    setYear(date ? format(date, 'yyyy') : '');
  }, [date]);

  const handleDateChange = (newDay: string, newMonth: string, newYear: string) => {
    setDay(newDay);
    setMonth(newMonth);
    setYear(newYear);

    if (newDay.length === 2 && newMonth.length === 2 && newYear.length === 4) {
      const parsedDate = parse(`${newYear}-${newMonth}-${newDay}`, 'yyyy-MM-dd', new Date());
      if (isValid(parsedDate)) {
        onDateChange(parsedDate);
      } else {
        onDateChange(undefined); // Or handle invalid date case
      }
    }
  };

  return (
    <div className={cn("grid grid-cols-3 gap-2", className)}>
        <div className="space-y-1">
            <Label htmlFor="year" className="text-xs">שנה</Label>
            <Input
                id="year"
                type="number"
                placeholder="YYYY"
                value={year}
                onChange={(e) => handleDateChange(day, month, e.target.value)}
                disabled={disabled}
                maxLength={4}
            />
        </div>
      <div className="space-y-1">
        <Label htmlFor="month" className="text-xs">חודש</Label>
        <Input
            id="month"
            type="number"
            placeholder="MM"
            value={month}
            onChange={(e) => handleDateChange(day, e.target.value, year)}
            disabled={disabled}
            maxLength={2}
        />
      </div>
       <div className="space-y-1">
        <Label htmlFor="day" className="text-xs">יום</Label>
        <Input
            id="day"
            type="number"
            placeholder="DD"
            value={day}
            onChange={(e) => handleDateChange(e.target.value, month, year)}
            disabled={disabled}
            maxLength={2}
        />
      </div>
    </div>
  )
}
