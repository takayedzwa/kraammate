"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useMarketplace } from "@/hooks/use-marketplace";
import { MarketplaceSearch } from "@/components/marketplace/search-results";
import type { SearchFilters } from "@/components/marketplace/search-filters";

export default function MarketplacePage() {
  const { user } = useAuth();
  const { profiles, loading, search } = useMarketplace();

  // Auto-search on mount with default filters
  useEffect(() => {
    // Could auto-search with default filters here if desired
    // For now, wait for user to apply filters
  }, []);

  const handleSearch = async (filters: SearchFilters) => {
    await search(filters);
  };

  return (
    <MarketplaceSearch
      profiles={profiles}
      loading={loading}
      onSearch={handleSearch}
    />
  );
}
