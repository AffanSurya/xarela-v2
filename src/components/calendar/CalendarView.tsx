"use client";

import { useState, useTransition, useEffect } from "react";
import type { DayCalendarData, MonthCalendarData, YearCalendarData } from "@/actions/calendar";
import {
  getCalendarDailyDataAction,
  getCalendarMonthlyDataAction,
  getCalendarYearlyDataAction,
} from "@/actions/calendar";
import { CalendarHeader } from "./CalendarHeader";
import { CalendarSummaryBar } from "./CalendarSummaryBar";
import { CalendarMonthGrid } from "./CalendarMonthGrid";
import { CalendarYearGrid } from "./CalendarYearGrid";
import { CalendarMultiYearGrid } from "./CalendarMultiYearGrid";
import { CalendarDayDetail } from "./CalendarDayDetail";

interface InitialCalendarData {
  days: Record<string, DayCalendarData>;
  summary: {
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
  };
}

interface CalendarViewProps {
  initialData?: InitialCalendarData;
}

export function CalendarView({ initialData }: CalendarViewProps) {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth() + 1); // 1-indexed (1-12)
  const [view, setView] = useState<"day" | "month" | "year">("day");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Data states
  const [daysData, setDaysData] = useState<Record<string, DayCalendarData>>(
    initialData?.days || {}
  );
  const [monthsData, setMonthsData] = useState<MonthCalendarData[]>([]);
  const [yearsData, setYearsData] = useState<YearCalendarData[]>([]);
  const [summary, setSummary] = useState(
    initialData?.summary || { totalIncome: 0, totalExpense: 0, netBalance: 0 }
  );

  const [isPending, startTransition] = useTransition();

  // Load Daily Data when year/month changes in "day" view
  useEffect(() => {
    if (view !== "day") return;

    startTransition(async () => {
      const res = await getCalendarDailyDataAction(currentYear, currentMonth);
      if (res.success && res.data) {
        setDaysData(res.data.days);
        setSummary(res.data.summary);
      }
    });
  }, [currentYear, currentMonth, view]);

  // Load Monthly Data when year changes in "month" view
  useEffect(() => {
    if (view !== "month") return;

    startTransition(async () => {
      const res = await getCalendarMonthlyDataAction(currentYear);
      if (res.success && res.data) {
        setMonthsData(res.data.months);
        setSummary(res.data.summary);
      }
    });
  }, [currentYear, view]);

  // Load Yearly Data in "year" view
  useEffect(() => {
    if (view !== "year") return;

    startTransition(async () => {
      const res = await getCalendarYearlyDataAction(currentYear - 4, currentYear + 1);
      if (res.success && res.data) {
        setYearsData(res.data.years);
        setSummary(res.data.summary);
      }
    });
  }, [currentYear, view]);

  // Navigation handlers
  const handlePrev = () => {
    if (view === "day") {
      if (currentMonth === 1) {
        setCurrentMonth(12);
        setCurrentYear((prev) => prev - 1);
      } else {
        setCurrentMonth((prev) => prev - 1);
      }
    } else if (view === "month") {
      setCurrentYear((prev) => prev - 1);
    } else {
      setCurrentYear((prev) => prev - 5);
    }
  };

  const handleNext = () => {
    if (view === "day") {
      if (currentMonth === 12) {
        setCurrentMonth(1);
        setCurrentYear((prev) => prev + 1);
      } else {
        setCurrentMonth((prev) => prev + 1);
      }
    } else if (view === "month") {
      setCurrentYear((prev) => prev + 1);
    } else {
      setCurrentYear((prev) => prev + 5);
    }
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth() + 1);
  };

  const handleSelectMonth = (month: number) => {
    setCurrentMonth(month);
    setView("day");
  };

  const handleSelectYear = (year: number) => {
    setCurrentYear(year);
    setView("month");
  };

  return (
    <div className="relative">
      {/* Top Header */}
      <CalendarHeader
        view={view}
        onViewChange={(newView) => {
          setView(newView);
          setSelectedDate(null);
        }}
        year={currentYear}
        month={currentMonth}
        onPrev={handlePrev}
        onNext={handleNext}
        onToday={handleToday}
        isPending={isPending}
      />

      {/* Summary Metrics Bar */}
      <CalendarSummaryBar
        totalIncome={summary.totalIncome}
        totalExpense={summary.totalExpense}
        netBalance={summary.netBalance}
      />

      {/* View Grids */}
      <div className="bg-zinc-950/80 rounded-2xl border border-white/10 p-3 sm:p-5 backdrop-blur-sm">
        {view === "day" && (
          <CalendarMonthGrid
            year={currentYear}
            month={currentMonth}
            daysData={daysData}
            selectedDate={selectedDate}
            onSelectDate={(dKey) => setSelectedDate(dKey)}
          />
        )}

        {view === "month" && (
          <CalendarYearGrid
            year={currentYear}
            monthsData={monthsData}
            onSelectMonth={handleSelectMonth}
          />
        )}

        {view === "year" && (
          <CalendarMultiYearGrid
            yearsData={yearsData}
            onSelectYear={handleSelectYear}
          />
        )}
      </div>

      {/* Slide-in Details for Day Cell */}
      {selectedDate && (
        <>
          <div
            className="fixed inset-0 z-40 bg-zinc-950/60 backdrop-blur-xs"
            onClick={() => setSelectedDate(null)}
          />
          <CalendarDayDetail
            dateKey={selectedDate}
            dayData={daysData[selectedDate]}
            onClose={() => setSelectedDate(null)}
          />
        </>
      )}
    </div>
  );
}
