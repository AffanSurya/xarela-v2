import { BentoCard } from "@/components/shared/BentoCard";

export function BalanceSkeleton() {
  return (
    <BentoCard className="md:col-span-2 min-h-[200px] flex flex-col justify-between animate-pulse">
      <div className="flex justify-between items-start">
        <div className="space-y-2">
          <div className="h-4 w-24 bg-zinc-800 rounded"></div>
          <div className="h-3 w-32 bg-zinc-800 rounded"></div>
        </div>
        <div className="h-8 w-24 bg-zinc-800 rounded-xl"></div>
      </div>
      <div className="pt-8">
        <div className="h-10 w-48 bg-zinc-800 rounded-lg"></div>
      </div>
    </BentoCard>
  );
}

export function QuickSyncSkeleton() {
  return (
    <BentoCard className="flex flex-col justify-between min-h-[200px] animate-pulse">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 bg-zinc-800 rounded-full"></div>
          <div className="h-4 w-24 bg-zinc-800 rounded"></div>
        </div>
        <div className="h-8 w-full bg-zinc-800 rounded"></div>
      </div>
      <div className="pt-4">
        <div className="h-8 w-full bg-zinc-800 rounded-xl"></div>
      </div>
    </BentoCard>
  );
}

export function BudgetTrackerSkeleton() {
  return (
    <BentoCard className="md:col-span-3 flex flex-col min-h-[200px] animate-pulse">
      <div className="h-4 w-32 bg-zinc-800 rounded mb-4"></div>
      <div className="h-12 w-full bg-zinc-800 rounded-xl mb-4"></div>
      <div className="h-4 w-full bg-zinc-800 rounded"></div>
    </BentoCard>
  );
}

export function NetWorthChartSkeleton() {
  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 min-h-[350px] flex flex-col animate-pulse">
      <div className="h-6 w-48 bg-zinc-800 rounded mb-8"></div>
      <div className="flex-1 w-full bg-zinc-800/50 rounded-xl"></div>
    </BentoCard>
  );
}

export function ExpenseBarChartSkeleton() {
  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 min-h-[300px] flex flex-col animate-pulse">
      <div className="h-6 w-48 bg-zinc-800 rounded mb-8"></div>
      <div className="flex-1 w-full bg-zinc-800/50 rounded-xl"></div>
    </BentoCard>
  );
}

export function DonutChartSkeleton() {
  return (
    <BentoCard className="min-h-[300px] flex flex-col items-center justify-center animate-pulse">
      <div className="h-6 w-32 bg-zinc-800 rounded mb-8 self-start"></div>
      <div className="h-40 w-40 bg-zinc-800 rounded-full border-[16px] border-zinc-900"></div>
    </BentoCard>
  );
}

export function GenericListSkeleton() {
  return (
    <BentoCard className="sm:col-span-2 lg:col-span-3 min-h-[350px] flex flex-col animate-pulse">
      <div className="h-6 w-32 bg-zinc-800 rounded mb-6"></div>
      <div className="space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex justify-between items-center">
            <div className="flex gap-3">
              <div className="h-10 w-10 bg-zinc-800 rounded-lg"></div>
              <div className="space-y-2">
                <div className="h-4 w-32 bg-zinc-800 rounded"></div>
                <div className="h-3 w-24 bg-zinc-800 rounded"></div>
              </div>
            </div>
            <div className="h-4 w-20 bg-zinc-800 rounded"></div>
          </div>
        ))}
      </div>
    </BentoCard>
  );
}
