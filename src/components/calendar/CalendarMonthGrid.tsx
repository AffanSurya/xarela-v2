"use client";

import type { DayCalendarData } from "@/actions/calendar";
import { CalendarDayCell } from "./CalendarDayCell";

interface CalendarMonthGridProps {
  year: number;
  month: number;
  daysData: Record<string, DayCalendarData>;
  selectedDate: string | null;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function CalendarMonthGrid({
  year,
  month,
  daysData,
  selectedDate,
  onSelectDate,
}: CalendarMonthGridProps) {
  // First day of month (0 = Sun, 1 = Mon, etc.)
  const firstDayOfMonth = new Date(year, month - 1, 1).getDay();
  // Number of days in current month
  const totalDaysInMonth = new Date(year, month, 0).getDate();
  // Number of days in previous month
  const totalDaysInPrevMonth = new Date(year, month - 1, 0).getDate();

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // Build grid items
  const gridCells = [];

  // Previous month trailing days
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const dayNum = totalDaysInPrevMonth - i;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const dateKey = `${prevYear}-${String(prevMonth).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;

    gridCells.push(
      <CalendarDayCell
        key={dateKey}
        dayNumber={dayNum}
        dateKey={dateKey}
        isCurrentMonth={false}
        isToday={dateKey === todayKey}
        isSelected={selectedDate === dateKey}
        data={daysData[dateKey]}
        onClick={() => onSelectDate(dateKey)}
      />
    );
  }

  // Current month days
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    gridCells.push(
      <CalendarDayCell
        key={dateKey}
        dayNumber={d}
        dateKey={dateKey}
        isCurrentMonth={true}
        isToday={dateKey === todayKey}
        isSelected={selectedDate === dateKey}
        data={daysData[dateKey]}
        onClick={() => onSelectDate(dateKey)}
      />
    );
  }

  // Next month leading days to complete full 35 or 42 grid
  const remainingCells = (7 - (gridCells.length % 7)) % 7;
  for (let d = 1; d <= remainingCells; d++) {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const dateKey = `${nextYear}-${String(nextMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

    gridCells.push(
      <CalendarDayCell
        key={dateKey}
        dayNumber={d}
        dateKey={dateKey}
        isCurrentMonth={false}
        isToday={dateKey === todayKey}
        isSelected={selectedDate === dateKey}
        data={daysData[dateKey]}
        onClick={() => onSelectDate(dateKey)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center py-2 border-b border-white/5">
        {WEEKDAYS.map((wd, index) => (
          <div
            key={wd}
            className={`text-[11px] sm:text-xs font-semibold uppercase tracking-wider ${
              index === 0 ? "text-rose-400" : index === 6 ? "text-blue-400" : "text-zinc-400"
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Grid of days */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {gridCells}
      </div>
    </div>
  );
}
