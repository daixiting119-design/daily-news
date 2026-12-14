import { NewsDashboard } from "@/components/NewsDashboard";
import { getInstantOrCachedFeed } from "@/lib/news/aggregator";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { feed, needsLiveSync } = getInstantOrCachedFeed();
  return <NewsDashboard initialFeed={feed} initialNeedsSync={needsLiveSync} />;
}
