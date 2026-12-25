import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LeadDashboard } from "@/components/LeadDashboard";

export default function HomePage() {
  return (
    <ErrorBoundary>
      <LeadDashboard />
    </ErrorBoundary>
  );
}
