import MainLayout from "@/components/layout/MainLayout";
import AnalyticsDashboard from "@/components/analytics/AnalyticsDashboard";
import ReorderReport from "@/components/reports/ReorderReport";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, PackageSearch } from "lucide-react";

const ReportsPage = () => (
  <MainLayout>
    <Tabs defaultValue="analytics" className="space-y-4">
      <TabsList>
        <TabsTrigger value="analytics" className="gap-1.5">
          <BarChart3 className="h-4 w-4" /> Analytics
        </TabsTrigger>
        <TabsTrigger value="reorder" className="gap-1.5">
          <PackageSearch className="h-4 w-4" /> Reorder Report
        </TabsTrigger>
      </TabsList>
      <TabsContent value="analytics">
        <AnalyticsDashboard />
      </TabsContent>
      <TabsContent value="reorder">
        <ReorderReport />
      </TabsContent>
    </Tabs>
  </MainLayout>
);

export default ReportsPage;
