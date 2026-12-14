import { NewsDashboard } from "@/components/NewsDashboard";
import { getDailyFeed } from "@/lib/news/aggregator";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialFeed = await getDailyFeed(false);
  return <NewsDashboard initialFeed={initialFeed} />;
}
