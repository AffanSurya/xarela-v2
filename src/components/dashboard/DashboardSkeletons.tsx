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

// ---------------------------------------------------------
// PAGE-LEVEL SKELETONS
// ---------------------------------------------------------

export function PageHeaderSkeleton() {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
      <div className="space-y-2">
        <div className="h-8 w-64 bg-zinc-800 rounded-lg animate-pulse"></div>
        <div className="h-4 w-96 max-w-full bg-zinc-800 rounded animate-pulse"></div>
      </div>
      <div className="h-10 w-32 bg-zinc-800 rounded-xl animate-pulse"></div>
    </div>
  );
}

export function WalletGridSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <BentoCard className="md:col-span-2 min-h-[250px] animate-pulse">
        <div className="h-6 w-32 bg-zinc-800 rounded mb-8"></div>
        <div className="h-12 w-48 bg-zinc-800 rounded-lg mb-4"></div>
        <div className="h-4 w-64 bg-zinc-800 rounded"></div>
      </BentoCard>
      
      {[1, 2, 3].map((i) => (
        <BentoCard key={i} className="min-h-[200px] animate-pulse flex flex-col justify-between">
          <div className="flex gap-3">
            <div className="h-10 w-10 bg-zinc-800 rounded-xl"></div>
            <div className="space-y-2 flex-1">
              <div className="h-5 w-2/3 bg-zinc-800 rounded"></div>
              <div className="h-3 w-1/3 bg-zinc-800 rounded"></div>
            </div>
          </div>
          <div>
            <div className="h-3 w-24 bg-zinc-800 rounded mb-2"></div>
            <div className="h-6 w-32 bg-zinc-800 rounded"></div>
          </div>
        </BentoCard>
      ))}
    </div>
  );
}

export function SubscriptionListSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 space-y-6">
        <BentoCard className="min-h-[150px] animate-pulse">
          <div className="h-4 w-32 bg-zinc-800 rounded mb-4"></div>
          <div className="h-10 w-48 bg-zinc-800 rounded-lg"></div>
        </BentoCard>
        <BentoCard className="min-h-[150px] animate-pulse space-y-4">
          <div className="h-4 w-32 bg-zinc-800 rounded mb-6"></div>
          <div className="h-4 w-full bg-zinc-800 rounded"></div>
          <div className="h-4 w-full bg-zinc-800 rounded"></div>
        </BentoCard>
      </div>
      <div className="lg:col-span-2">
        <GenericListSkeleton />
      </div>
    </div>
  );
}

export function CryptoPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <BentoCard className="col-span-1 lg:col-span-2 min-h-[200px] animate-pulse">
          <div className="h-4 w-32 bg-zinc-800 rounded mb-4"></div>
          <div className="h-12 w-64 bg-zinc-800 rounded-lg"></div>
        </BentoCard>
        <BentoCard className="min-h-[200px] animate-pulse">
          <div className="h-4 w-32 bg-zinc-800 rounded mb-4"></div>
          <div className="h-24 w-24 rounded-full bg-zinc-800 mx-auto mt-6"></div>
        </BentoCard>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <GenericListSkeleton />
        </div>
        <div className="lg:col-span-1">
          <BentoCard className="min-h-[300px] animate-pulse">
            <div className="h-4 w-32 bg-zinc-800 rounded mb-6"></div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-12 w-full bg-zinc-800 rounded-lg"></div>)}
            </div>
          </BentoCard>
        </div>
      </div>
    </div>
  );
}

export function StockPageSkeleton() {
  return <CryptoPageSkeleton />;
}

export function SettingsFormSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <BentoCard className="lg:col-span-2 min-h-[400px] animate-pulse">
        <div className="h-6 w-48 bg-zinc-800 rounded mb-8"></div>
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-24 bg-zinc-800 rounded"></div>
              <div className="h-10 w-full bg-zinc-800 rounded-lg"></div>
            </div>
          ))}
          <div className="h-10 w-32 bg-zinc-800 rounded-lg mt-8"></div>
        </div>
      </BentoCard>
      <BentoCard className="min-h-[200px] animate-pulse">
        <div className="h-6 w-32 bg-zinc-800 rounded mb-6"></div>
        <div className="space-y-4">
          <div className="h-4 w-full bg-zinc-800 rounded"></div>
          <div className="h-4 w-full bg-zinc-800 rounded"></div>
        </div>
      </BentoCard>
    </div>
  );
}

export function CategoryListSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6">
      <GenericListSkeleton />
    </div>
  );
}
