import React from "react";
import { ArticleDetailClient } from "@/components/ArticleDetailClient";
import { getInstantOrCachedFeed } from "@/lib/news/aggregator";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    c?: string;
    id?: string;
    title?: string;
    url?: string;
    source?: string;
  }>;
}

export default async function ArticleDetailPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { feed } = getInstantOrCachedFeed();

  return (
    <ArticleDetailClient
      categoryParam={params.c || "tech"}
      idParam={params.id || ""}
      titleParam={params.title || ""}
      urlParam={params.url || ""}
      sourceParam={params.source || ""}
      initialFeed={feed}
    />
  );
}
