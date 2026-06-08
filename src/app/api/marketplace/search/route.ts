import { NextRequest, NextResponse } from "next/server";

/**
 * Search kraamzorgers with filters
 *
 * Query params:
 * - startDate: YYYY-MM-DD - Start of required availability
 * - endDate: YYYY-MM-DD - End of required availability
 * - postcode: string - For distance filtering
 * - maxDistance: number - Max distance in km
 * - languages: string[] - Required languages (comma-separated)
 * - minExperience: number - Minimum years of experience
 * - nightCare: boolean - Must offer night care
 * - verified: boolean - Must be verified
 * - specializations: string[] - Required specializations (comma-separated)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const postcode = searchParams.get("postcode");
    const maxDistance = searchParams.get("maxDistance");
    const languages = searchParams.get("languages")?.split(",").filter(l => l.trim());
    const minExperience = searchParams.get("minExperience");
    const nightCare = searchParams.get("nightCare") === "true";
    const verified = searchParams.get("verified") === "true";
    const specializations = searchParams.get("specializations")?.split(",").filter(s => s.trim());
    const searchQuery = searchParams.get("searchQuery");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!supabaseServiceRole) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    // Build filter query
    const filters: string[] = [];

    // Verification status filter - only filter if explicitly requested
    // For now, show all kraamzorgers (pending and verified) to allow testing
    // In production, you might want to only show verified ones
    if (verified) {
      filters.push(`verification_status=eq.verified`);
    }

    // Night care filter
    if (nightCare) {
      filters.push(`night_care_available=eq.true`);
    }

    // Minimum experience filter
    if (minExperience) {
      filters.push(`years_experience=gte.${minExperience}`);
    }

    // Languages filter (array contains)
    if (languages && languages.length > 0) {
      for (const lang of languages) {
        if (lang.trim()) {
          filters.push(`languages=cs.{${lang.trim()}}`);
        }
      }
    }

    // Specializations filter (array contains)
    if (specializations && specializations.length > 0) {
      for (const spec of specializations) {
        if (spec.trim()) {
          filters.push(`specializations=cs.{${spec.trim()}}`);
        }
      }
    }

    // Build the query string
    let queryString = filters.join("&");

    // Add select with profile relation
    const selectParam = "select=*,profiles(full_name,avatar_url)";

    // Add order by rating/reliability
    const orderParam = "order=years_experience.desc.nullslast";

    // Add pagination
    const rangeHeader = `${offset}-${offset + limit - 1}`;

    const fullQuery = `${supabaseUrl}/rest/v1/kraamzorger_profiles?${selectParam}&${queryString}&${orderParam}`;

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      "apikey": supabaseServiceRole,
      "Authorization": `Bearer ${supabaseServiceRole}`,
      "Range": rangeHeader,
      "Prefer": "count=exact"
    };

    const response = await fetch(fullQuery, { headers });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to search kraamzorgers" },
        { status: response.status }
      );
    }

    const data = await response.json();
    const totalCount = response.headers.get("content-range")?.split("/")[1] || data.length;

    // Post-process: filter by availability, distance, and search query
    let results = data.map((profile: any) => ({
      ...profile,
      full_name: profile.profiles?.full_name,
      avatar_url: profile.profiles?.avatar_url,
    }));

    // Filter by search query (name only - city field not available in profiles table)
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      results = results.filter((profile: any) => {
        const name = profile.full_name?.toLowerCase() || "";
        return name.includes(query);
      });
    }

    // Filter by date availability if dates provided
    if (startDate && endDate) {
      results = await filterByAvailability(
        results,
        startDate,
        endDate,
        supabaseUrl,
        supabaseServiceRole
      );
    }

    // Filter by distance if postcode provided
    if (postcode && maxDistance) {
      results = await filterByDistance(
        results,
        postcode,
        parseInt(maxDistance),
        supabaseUrl,
        supabaseServiceRole
      );
    }

    return NextResponse.json({
      results,
      totalCount: parseInt(totalCount),
      limit,
      offset,
    });
  } catch (error) {
    console.error("Marketplace search error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Search failed" },
      { status: 500 }
    );
  }
}

/**
 * Filter kraamzorgers by availability during the specified date range
 * A kraamzorger is available if:
 * - They don't have vacation or booked periods overlapping with the requested dates
 * - Their recurring availability covers the days in the range
 */
async function filterByAvailability(
  profiles: any[],
  startDate: string,
  endDate: string,
  supabaseUrl: string,
  supabaseServiceRole: string
): Promise<any[]> {
  if (profiles.length === 0) return [];

  const kraamzorgerIds = profiles.map((p) => p.id);

  // Fetch all availability records for these kraamzorgers
  const availabilityResponse = await fetch(
    `${supabaseUrl}/rest/v1/kraamzorger_availability?kraamzorger_id=in.(${kraamzorgerIds.join(",")})&select=*`,
    {
      headers: {
        "apikey": supabaseServiceRole,
        "Authorization": `Bearer ${supabaseServiceRole}`,
      }
    }
  );

  const availabilities: any[] = await availabilityResponse.json().catch(() => []);

  const start = new Date(startDate);
  const end = new Date(endDate);

  // Generate all dates in the requested range
  const requestedDates: string[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    requestedDates.push(d.toISOString().split("T")[0]);
  }

  // Get days of week in the range (0-6)
  const requestedDaysOfWeek = new Set<number>();
  for (const dateStr of requestedDates) {
    const day = new Date(dateStr).getDay();
    requestedDaysOfWeek.add(day);
  }

  return profiles.filter((profile) => {
    const profileAvailabilities = availabilities.filter(
      (a) => a.kraamzorger_id === profile.id
    );

    // Check for blocking periods (vacation or booked) that overlap with requested dates
    const blockingPeriods = profileAvailabilities.filter(
      (a) => a.specific_date !== null && !a.is_available
    );

    for (const blocking of blockingPeriods) {
      if (requestedDates.includes(blocking.specific_date)) {
        return false; // Kraamzorger is unavailable on this date
      }
    }

    // Check if recurring availability covers all required days
    const recurringAvailabilities = profileAvailabilities.filter(
      (a) => a.day_of_week !== null && a.is_available
    );

    const availableDays = new Set(
      recurringAvailabilities.map((a) => a.day_of_week)
    );

    // Check if all requested days of week are covered
    for (const day of requestedDaysOfWeek) {
      if (!availableDays.has(day)) {
        return false; // Not available on this day of week
      }
    }

    return true;
  });
}

/**
 * Filter kraamzorgers by distance from postcode
 * Uses simple distance calculation based on service regions
 */
async function filterByDistance(
  profiles: any[],
  postcode: string,
  maxDistanceKm: number,
  supabaseUrl: string,
  supabaseServiceRole: string
): Promise<any[]> {
  // For now, filter based on service_regions stored in profile
  // In production, you'd use a proper geocoding service

  return profiles.filter((profile) => {
    if (!profile.service_regions || profile.service_regions.length === 0) {
      return true; // No restriction set, include in results
    }

    // Simple postcode prefix matching (first 2-3 digits for NL postcodes)
    const postcodePrefix = postcode.substring(0, 4).trim();

    return profile.service_regions.some((region: any) => {
      if (region.postcode) {
        const regionPrefix = region.postcode.substring(0, 4).trim();
        return regionPrefix === postcodePrefix;
      }
      if (region.radius_km) {
        return region.radius_km >= maxDistanceKm;
      }
      return false;
    });
  });
}
