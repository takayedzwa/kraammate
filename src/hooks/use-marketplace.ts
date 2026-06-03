"use client";

import { useState, useCallback } from "react";
import { useToast } from "./use-toast";
import type { SearchFilters } from "@/components/marketplace/search-filters";
import type { KraamzorgerCardData } from "@/components/marketplace/kraamzorger-card";

interface UseMarketplaceReturn {
  profiles: KraamzorgerCardData[];
  loading: boolean;
  error: string | null;
  totalCount: number;
  search: (filters: SearchFilters) => Promise<void>;
  loadMore: () => Promise<void>;
}

export function useMarketplace(): UseMarketplaceReturn {
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<KraamzorgerCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [offset, setOffset] = useState(0);
  const [currentFilters, setCurrentFilters] = useState<SearchFilters | null>(null);

  const buildQueryString = useCallback((filters: SearchFilters, offset: number, limit: number = 20) => {
    const params = new URLSearchParams();
    params.set("limit", limit.toString());
    params.set("offset", offset.toString());

    if (filters.startDate) params.set("startDate", filters.startDate);
    if (filters.endDate) params.set("endDate", filters.endDate);
    if (filters.postcode) params.set("postcode", filters.postcode);
    if (filters.maxDistance) params.set("maxDistance", filters.maxDistance.toString());
    if (filters.languages?.length > 0) params.set("languages", filters.languages.join(","));
    if (filters.minExperience) params.set("minExperience", filters.minExperience.toString());
    if (filters.nightCare) params.set("nightCare", "true");
    if (filters.verified) params.set("verified", "true");
    if (filters.specializations?.length > 0) params.set("specializations", filters.specializations.join(","));
    if (filters.searchQuery) params.set("searchQuery", filters.searchQuery);

    return params.toString();
  }, []);

  const search = useCallback(async (filters: SearchFilters) => {
    setLoading(true);
    setError(null);
    setCurrentFilters(filters);
    setOffset(0);

    try {
      const queryString = buildQueryString(filters, 0);
      const response = await fetch(`/api/marketplace/search?${queryString}`);

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Search failed");
      }

      const data = await response.json();
      setProfiles(data.results || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Search failed";
      setError(message);
      toast({
        title: "Search failed",
        description: message,
        variant: "destructive",
      });
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, [buildQueryString, toast]);

  const loadMore = useCallback(async () => {
    if (!currentFilters || loading) return;

    const newOffset = offset + 20;
    setOffset(newOffset);

    try {
      const queryString = buildQueryString(currentFilters, newOffset);
      const response = await fetch(`/api/marketplace/search?${queryString}`);

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to load more");
      }

      const data = await response.json();
      setProfiles((prev) => [...prev, ...(data.results || [])]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load more";
      toast({
        title: "Load failed",
        description: message,
        variant: "destructive",
      });
    }
  }, [currentFilters, offset, loading, buildQueryString, toast]);

  return {
    profiles,
    loading,
    error,
    totalCount,
    search,
    loadMore,
  };
}
