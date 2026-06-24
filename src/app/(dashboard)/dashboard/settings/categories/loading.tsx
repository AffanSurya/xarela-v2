import { 
  PageHeaderSkeleton,
  CategoryListSkeleton
} from "@/components/dashboard/DashboardSkeletons";

export default function CategoriesSettingsLoading() {
  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      <PageHeaderSkeleton />
      <CategoryListSkeleton />
    </div>
  );
}
