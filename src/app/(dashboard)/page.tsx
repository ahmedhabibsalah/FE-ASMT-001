import { LiveOperations } from "@/features/providers/live-operations";
import { RequestDashboard } from "@/features/requests/request-dashboard";

export default function DashboardPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
      <div className="space-y-8">
        <RequestDashboard />
        <LiveOperations />
      </div>
    </>
  );
}
