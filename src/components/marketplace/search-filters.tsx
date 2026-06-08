"use client";

import { useState, useEffect } from "react";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export interface SearchFilters {
  startDate: string;
  endDate: string;
  postcode: string;
  maxDistance: number;
  languages: string[];
  minExperience: number;
  nightCare: boolean;
  verified: boolean;
  specializations: string[];
  searchQuery?: string;
}

interface SearchFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  onSearch: () => void;
  onSearchWithFilters?: (filters: SearchFilters) => void;
  searchQuery?: string;
}

const languageOptions = [
  { value: "nl", label: "Dutch" },
  { value: "en", label: "English" },
  { value: "de", label: "German" },
  { value: "fr", label: "French" },
  { value: "es", label: "Spanish" },
];

const specializationOptions = [
  { value: "premature", label: "Premature Babies" },
  { value: "twins", label: "Twins/Multiples" },
  { value: "special_needs", label: "Special Needs" },
  { value: "breastfeeding", label: "Breastfeeding Support" },
  { value: "sleep_training", label: "Sleep Training" },
  { value: "postpartum", label: "Postpartum Care" },
];

export function SearchFiltersPanel({ filters, onFiltersChange, onSearch, onSearchWithFilters, searchQuery }: SearchFiltersProps) {
  const [localFilters, setLocalFilters] = useState<SearchFilters>(filters);
  const [showFilters, setShowFilters] = useState(false);

  const updateFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setLocalFilters((prev) => ({ ...prev, [key]: value }));
  };

  const toggleLanguage = (lang: string) => {
    const current = localFilters.languages;
    const updated = current.includes(lang)
      ? current.filter((l) => l !== lang)
      : [...current, lang];
    updateFilter("languages", updated);
  };

  const toggleSpecialization = (spec: string) => {
    const current = localFilters.specializations;
    const updated = current.includes(spec)
      ? current.filter((s) => s !== spec)
      : [...current, spec];
    updateFilter("specializations", updated);
  };

  const clearFilters = () => {
    const cleared: SearchFilters = {
      startDate: "",
      endDate: "",
      postcode: "",
      maxDistance: 50,
      languages: [],
      minExperience: 0,
      nightCare: false,
      verified: true,
      specializations: [],
    };
    setLocalFilters(cleared);
    onFiltersChange(cleared);
  };

  const applyFilters = () => {
    onFiltersChange(localFilters);
    // Pass filters directly to ensure fresh data is used, including searchQuery from parent
    if (onSearchWithFilters) {
      onSearchWithFilters({ ...localFilters, searchQuery });
    } else {
      onSearch();
    }
    setShowFilters(false);
  };

  const activeFilterCount = Object.entries(localFilters).filter(([key, value]) => {
    if (key === "verified") return false; // Default, don't count
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    return value !== "" && value !== null;
  }).length;

  return (
    <div className="space-y-4">
      {/* Mobile Filter Toggle */}
      <div className="lg:hidden flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
          className="w-full justify-between"
        >
          <span className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters
          </span>
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="h-5 w-5 p-0 items-center justify-center">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Filters Panel */}
      <Card className={`${showFilters ? "block" : "hidden"} lg:block`}>
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-baby-900">Search Filters</h3>
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-xs"
              >
                <X className="h-3 w-3 mr-1" />
                Clear
              </Button>
            )}
          </div>

          {/* Date Range */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Required Period</Label>
              <span className="text-xs text-baby-400">dd/mm/yyyy</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="start-date" className="text-xs text-baby-500">From</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={localFilters.startDate}
                  onChange={(e) => updateFilter("startDate", e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="end-date" className="text-xs text-baby-500">To</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={localFilters.endDate}
                  onChange={(e) => updateFilter("endDate", e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label>Location</Label>
            <Input
              type="text"
              placeholder="Postcode (e.g., 1012 AB)"
              value={localFilters.postcode}
              onChange={(e) => updateFilter("postcode", e.target.value)}
            />
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor="max-distance" className="text-xs text-baby-500">
                  Max distance: {localFilters.maxDistance} km
                </Label>
              </div>
              <Input
                id="max-distance"
                type="range"
                min="5"
                max="100"
                step="5"
                value={localFilters.maxDistance}
                onChange={(e) => updateFilter("maxDistance", parseInt(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Experience */}
          <div className="space-y-2">
            <Label htmlFor="experience">Minimum Experience</Label>
            <Select
              value={localFilters.minExperience.toString()}
              onValueChange={(value) => updateFilter("minExperience", parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Any experience" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Any experience</SelectItem>
                <SelectItem value="1">1+ years</SelectItem>
                <SelectItem value="3">3+ years</SelectItem>
                <SelectItem value="5">5+ years</SelectItem>
                <SelectItem value="10">10+ years</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Languages */}
          <div className="space-y-2">
            <Label>Languages</Label>
            <div className="flex flex-wrap gap-2">
              {languageOptions.map((lang) => (
                <Badge
                  key={lang.value}
                  variant={localFilters.languages.includes(lang.value) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => toggleLanguage(lang.value)}
                >
                  {lang.label}
                </Badge>
              ))}
            </div>
          </div>

          {/* Specializations */}
          <div className="space-y-2">
            <Label>Specializations</Label>
            <div className="flex flex-wrap gap-2">
              {specializationOptions.map((spec) => (
                <Badge
                  key={spec.value}
                  variant={localFilters.specializations.includes(spec.value) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => toggleSpecialization(spec.value)}
                >
                  {spec.label}
                </Badge>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-2 border-t">
            <div className="flex items-center justify-between">
              <Label htmlFor="night-care" className="cursor-pointer">
                Night care available
              </Label>
              <Switch
                id="night-care"
                checked={localFilters.nightCare}
                onCheckedChange={(checked) => updateFilter("nightCare", checked)}
              />
            </div>
          </div>

          <Button onClick={applyFilters} className="w-full">
            Search
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
