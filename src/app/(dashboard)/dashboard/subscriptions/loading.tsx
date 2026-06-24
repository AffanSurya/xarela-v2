import { 
  PageHeaderSkeleton,
  SubscriptionListSkeleton
} from "@/components/dashboard/DashboardSkeletons";

export default function SubscriptionsLoading() {
  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <PageHeaderSkeleton />
      <SubscriptionListSkeleton />
    </div>
  );
}
