import { NextRequest, NextResponse } from "next/server";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Kraamzorger ID is required" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseServiceRole = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!supabaseServiceRole) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const headers = {
      "Content-Type": "application/json",
      "apikey": supabaseServiceRole,
      "Authorization": `Bearer ${supabaseServiceRole}`,
    };

    // Fetch profile with related data
    const profileResponse = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_profiles?id=eq.${id}&select=*,profiles(full_name,avatar_url)`,
      { headers }
    );

    if (!profileResponse.ok) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 }
      );
    }

    const profileData = await profileResponse.json();
    const profile = profileData[0];

    if (!profile) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 }
      );
    }

    // Fetch reviews
    const reviewsResponse = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_reviews?kraamzorger_id=eq.${id}&select=*,profiles(full_name)&order=created_at.desc`,
      { headers }
    );

    const reviewsData = await reviewsResponse.json().catch(() => []);
    const reviewsArray = Array.isArray(reviewsData) ? reviewsData : [];
    const reviews = reviewsArray.map((r: any) => ({
      id: r.id,
      rating: r.rating,
      review_text: r.review_text,
      parent_name: r.profiles?.full_name?.split(" ")[0] || "Parent",
      created_at: r.created_at,
    }));

    // Calculate average rating
    const averageRating = reviewsArray.length > 0
      ? reviewsArray.reduce((sum: number, r: any) => sum + r.rating, 0) / reviewsArray.length
      : undefined;

    // Fetch availability for display
    const availabilityResponse = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_availability?kraamzorger_id=eq.${id}&day_of_week=not.null&is_available=eq.true&select=*`,
      { headers }
    );

    const availabilityData = await availabilityResponse.json().catch(() => []);

    const result = {
      ...profile,
      full_name: profile.profiles?.full_name,
      avatar_url: profile.profiles?.avatar_url,
      average_rating: averageRating,
      review_count: reviewsArray.length,
      reviews: reviewsArray.slice(0, 5), // Show latest 5 reviews
      availability: availabilityData,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch profile" },
      { status: 500 }
    );
  }
}
