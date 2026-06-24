import { 
  PageHeaderSkeleton,
  BalanceSkeleton, 
  QuickSyncSkeleton, 
  BudgetTrackerSkeleton,
} from "@/components/dashboard/DashboardSkeletons";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeaderSkeleton />
      
      <div className="flex flex-col xl:flex-row gap-4">
        {/* Left Side: Tabbed Bento Grid */}
        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <BalanceSkeleton />
            <QuickSyncSkeleton />
            <BudgetTrackerSkeleton />
          </div>
        </div>

        {/* Right Side: AiChat Skeleton */}
        <div className="w-full xl:w-[400px] shrink-0">
          <div className="sticky top-6">
            <div className="h-[600px] bg-zinc-900/50 rounded-2xl border border-white/5 animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
