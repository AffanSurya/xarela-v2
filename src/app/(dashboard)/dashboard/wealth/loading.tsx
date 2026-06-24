import { 
  PageHeaderSkeleton,
  GenericListSkeleton,
  NetWorthChartSkeleton
} from "@/components/dashboard/DashboardSkeletons";

export default function WealthLoading() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <NetWorthChartSkeleton />
        </div>
        <div className="lg:col-span-1 space-y-6">
          <GenericListSkeleton />
        </div>
      </div>
    </div>
  );
}
