import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/kraamzorger/visits?userId=xxx&role=kraamzorger|parent
 * Fetch visits for a user
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const role = searchParams.get("role") || "kraamzorger";

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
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

    // Build query based on role
    let url: string;

    if (role === "kraamzorger") {
      url = `${supabaseUrl}/rest/v1/kraamzorger_visits?kraamzorger_id=eq.${userId}&order=created_at.desc`;
    } else {
      // For parents, join with bookings and filter by baby owner
      url = `${supabaseUrl}/rest/v1/kraamzorger_visits?booking.baby.owner_id=eq.${userId}&order=created_at.desc`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to fetch visits" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Visits fetch error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/kraamzorger/visits
 * Create a new visit
 * Body: { userId, bookingId, babyId, visitDate }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, bookingId, babyId, visitDate } = body;

    if (!userId || !bookingId || !babyId) {
      return NextResponse.json(
        { error: "userId, bookingId, and babyId are required" },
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
      "Prefer": "return=representation",
    };

    const visitData = {
      booking_id: bookingId,
      kraamzorger_id: userId,
      baby_id: babyId,
      visit_date: visitDate || new Date().toISOString().split("T")[0],
      start_time: new Date().toISOString(),
      status: "in_progress",
    };

    const response = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_visits`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(visitData),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to create visit" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ success: true, data: data[0] });
  } catch (error) {
    console.error("Visit creation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/kraamzorger/visits?id=xxx
 * Update a visit
 * Body: { endTime, durationMinutes, notes, activitiesPerformed, status }
 */
export async function PATCH(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const visitId = searchParams.get("id");

    if (!visitId) {
      return NextResponse.json(
        { error: "visit id is required" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      endTime,
      durationMinutes,
      notes,
      activitiesPerformed,
      status,
      parentApprovedAt,
      parentSignature,
      disputeReason,
      // New arrival/departure confirmation fields
      arrivalTime,
      arrivalConfirmedAt,
      departureTime,
      departureConfirmedAt,
      actualDurationMinutes,
      parentNotes,
    } = body;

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

    const updateData: Record<string, unknown> = {};
    if (endTime !== undefined) updateData.end_time = endTime;
    if (durationMinutes !== undefined) updateData.duration_minutes = durationMinutes;
    if (notes !== undefined) updateData.notes = notes;
    if (activitiesPerformed !== undefined) updateData.activities_performed = activitiesPerformed;
    if (status !== undefined) updateData.status = status;
    if (parentApprovedAt !== undefined) updateData.parent_approved_at = parentApprovedAt;
    if (parentSignature !== undefined) updateData.parent_signature = parentSignature;
    if (disputeReason !== undefined) updateData.dispute_reason = disputeReason;
    // New arrival/departure confirmation fields
    if (arrivalTime !== undefined) updateData.arrival_time = arrivalTime;
    if (arrivalConfirmedAt !== undefined) updateData.arrival_confirmed_at = arrivalConfirmedAt;
    if (departureTime !== undefined) updateData.departure_time = departureTime;
    if (departureConfirmedAt !== undefined) updateData.departure_confirmed_at = departureConfirmedAt;
    if (actualDurationMinutes !== undefined) updateData.actual_duration_minutes = actualDurationMinutes;
    if (parentNotes !== undefined) updateData.parent_notes = parentNotes;

    const response = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_visits?id=eq.${visitId}`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify(updateData),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to update visit" },
        { status: response.status }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Visit update error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/kraamzorger/visits?id=xxx
 * Delete a visit
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const visitId = searchParams.get("id");

    if (!visitId) {
      return NextResponse.json(
        { error: "visit id is required" },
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

    const response = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_visits?id=eq.${visitId}`,
      {
        method: "DELETE",
        headers,
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to delete visit" },
        { status: response.status }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Visit deletion error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
