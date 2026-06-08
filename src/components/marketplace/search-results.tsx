"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, MapPin, Calendar, X, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchFiltersPanel, type SearchFilters } from "./search-filters";
import { KraamzorgerCard, type KraamzorgerCardData } from "./kraamzorger-card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface SearchResultsProps {
  profiles: KraamzorgerCardData[];
  loading: boolean;
  onSearch: (filters: SearchFilters) => Promise<void>;
}

export function MarketplaceSearch({ profiles, loading, onSearch }: SearchResultsProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    startDate: "",
    endDate: "",
    postcode: "",
    maxDistance: 50,
    languages: [],
    minExperience: 0,
    nightCare: false,
    verified: false,
    specializations: [],
  });

  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = async () => {
    await onSearch({ ...filters, searchQuery });
  };

  const handleFiltersChange = (newFilters: SearchFilters) => {
    setFilters(newFilters);
  };

  const clearDateFilters = () => {
    setFilters((prev) => ({ ...prev, startDate: "", endDate: "" }));
  };

  return (
    <div className="min-h-screen bg-baby-50 pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-baby-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-baby-900">Find Your Kraamzorger</h1>
              <p className="text-sm text-baby-500">
                Search verified kraamzorgers by availability, location, and expertise
              </p>
            </div>
          </div>

          {/* Quick Search Bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-baby-400" />
              <Input
                type="text"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="pl-9"
              />
            </div>
            <Button onClick={handleSearch}>Search</Button>
          </div>

          {/* Active Filters Summary */}
          {(filters.startDate || filters.postcode) && (
            <div className="flex flex-wrap items-center gap-2 p-2 bg-baby-50 rounded-lg mt-2">
              {filters.startDate && filters.endDate && (
                <Badge variant="secondary" className="gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(filters.startDate).toLocaleDateString()} - {new Date(filters.endDate).toLocaleDateString()}
                  <button onClick={clearDateFilters} className="ml-1 hover:text-baby-900">
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
              {filters.postcode && (
                <Badge variant="secondary" className="gap-1">
                  <MapPin className="h-3 w-3" />
                  {filters.postcode} ({filters.maxDistance}km)
                  <button
                    onClick={() => setFilters((prev) => ({ ...prev, postcode: "", maxDistance: 50 }))}
                    className="ml-1 hover:text-baby-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Sidebar Filters - Desktop */}
          <aside className="hidden lg:block w-72 flex-shrink-0">
            <div className="sticky top-48">
              <SearchFiltersPanel
                filters={filters}
                onFiltersChange={handleFiltersChange}
                onSearch={handleSearch}
                onSearchWithFilters={(newFilters) => onSearch({ ...newFilters, searchQuery })}
                searchQuery={searchQuery}
              />
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="bg-white rounded-lg p-4 animate-pulse">
                    <div className="flex gap-3">
                      <div className="h-16 w-16 bg-baby-100 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-baby-100 rounded w-1/3" />
                        <div className="h-3 bg-baby-100 rounded w-1/4" />
                        <div className="h-3 bg-baby-100 rounded w-1/2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : profiles.length === 0 ? (
              <div className="text-center py-12">
                <div className="h-24 w-24 bg-baby-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <SlidersHorizontal className="h-12 w-12 text-baby-400" />
                </div>
                <h3 className="text-lg font-semibold text-baby-900 mb-2">No kraamzorgers found</h3>
                <p className="text-baby-600 mb-4">
                  Try adjusting your filters or date range
                </p>
                <Button
                  variant="outline"
                  onClick={() =>
                    setFilters({
                      startDate: "",
                      endDate: "",
                      postcode: "",
                      maxDistance: 50,
                      languages: [],
                      minExperience: 0,
                      nightCare: false,
                      verified: true,
                      specializations: [],
                    })
                  }
                >
                  Clear all filters
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-baby-600">
                  {profiles.length} kraamzorgers found
                </p>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {profiles.map((profile) => (
                    <KraamzorgerCard key={profile.id} profile={profile} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Navigation - Parent */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-baby-100 safe-bottom lg:hidden">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-around py-2">
            <a href="/dashboard" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span className="text-xs mt-1">Home</span>
            </a>
            <a href="/marketplace" className="flex flex-col items-center p-2 text-baby-500 bg-baby-50 rounded-lg">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span className="text-xs mt-1">Search</span>
            </a>
            <a href="/bookings" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs mt-1">Bookings</span>
            </a>
            <a href="/profile" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className="text-xs mt-1">Profile</span>
            </a>
          </div>
        </div>
      </nav>
    </div>
  );
}
