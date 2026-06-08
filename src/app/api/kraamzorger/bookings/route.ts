import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/kraamzorger/bookings?userId=xxx&role=parent|kraamzorger
 * Fetch bookings for a user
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

    let url: string;

    if (role === "kraamzorger") {
      url = `${supabaseUrl}/rest/v1/kraamzorger_bookings?kraamzorger_id=eq.${userId}&order=created_at.desc`;
    } else {
      url = `${supabaseUrl}/rest/v1/kraamzorger_bookings?parent_id=eq.${userId}&order=created_at.desc`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to fetch bookings" },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({ data });
  } catch (error) {
    console.error("Bookings fetch error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/kraamzorger/bookings
 * Create a new booking request
 * Body: { userId, kraamzorgerId, babyIds: string[] | null, startDate, endDate, hourlyRate, parentNotes }
 * Note: babyIds is optional - parents can book before baby is born and add details later
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      userId,
      kraamzorgerId,
      babyIds,
      babyId, // Support single babyId for backwards compatibility
      startDate,
      endDate,
      hourlyRate,
      parentNotes,
    } = body;

    // Support both single babyId and multiple babyIds
    const babies = babyIds || (babyId ? [babyId] : null);

    if (!userId || !kraamzorgerId || !startDate || !endDate) {
      return NextResponse.json(
        { error: "userId, kraamzorgerId, startDate, and endDate are required" },
        { status: 400 }
      );
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return NextResponse.json(
        { error: "End date must be after start date" },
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

    // Calculate estimated hours (assuming 8 hours per day as default)
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const totalHoursEstimated = days * 8;

    // Create a booking for each baby (important for twins/multiples)
    // If no baby IDs provided (booking before birth), create a single booking without baby_id
    const createdBookings = [];

    if (babies && babies.length > 0) {
      // Booking with specific baby(ies)
      for (const babyId of babies) {
        const bookingData = {
          kraamzorger_id: kraamzorgerId,
          parent_id: userId,
          baby_id: babyId,
          start_date: startDate,
          end_date: endDate,
          total_hours_estimated: totalHoursEstimated,
          hourly_rate: hourlyRate || 35.00,
          status: "pending",
          parent_notes: parentNotes || null,
        };

        const response = await fetch(
          `${supabaseUrl}/rest/v1/kraamzorger_bookings`,
          {
            method: "POST",
            headers,
            body: JSON.stringify(bookingData),
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          return NextResponse.json(
            { error: errorData.message || `Failed to create booking for baby ${babyId}` },
            { status: response.status }
          );
        }

        const data = await response.json();
        createdBookings.push(data[0]);
      }
    } else {
      // Booking before baby is born - no baby_id
      const bookingData = {
        kraamzorger_id: kraamzorgerId,
        parent_id: userId,
        baby_id: null,
        start_date: startDate,
        end_date: endDate,
        total_hours_estimated: totalHoursEstimated,
        hourly_rate: hourlyRate || 35.00,
        status: "pending",
        parent_notes: parentNotes || null,
      };

      const response = await fetch(
        `${supabaseUrl}/rest/v1/kraamzorger_bookings`,
        {
          method: "POST",
          headers,
          body: JSON.stringify(bookingData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return NextResponse.json(
          { error: errorData.message || "Failed to create booking" },
          { status: response.status }
        );
      }

      const data = await response.json();
      createdBookings.push(data[0]);
    }

    return NextResponse.json({
      success: true,
      data: createdBookings,
      bookingCount: createdBookings.length,
    });
  } catch (error) {
    console.error("Booking creation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/kraamzorger/bookings?id=xxx
 * Update a booking (accept/reject)
 * Body: { status, rejectionReason, kraamzorgerNotes, acceptedAt, completedAt }
 */
export async function PATCH(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookingId = searchParams.get("id");

    if (!bookingId) {
      return NextResponse.json(
        { error: "booking id is required" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      status,
      rejectionReason,
      kraamzorgerNotes,
      acceptedAt,
      completedAt,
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

    // First, fetch the booking to get details for visit creation and notification
    const bookingResponse = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_bookings?id=eq.${bookingId}&select=*,kraamzorger:profiles!kraamzorger_id(full_name)`,
      { headers }
    );

    if (!bookingResponse.ok) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    const bookingData = await bookingResponse.json();
    const booking = bookingData[0];

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};
    if (status !== undefined) updateData.status = status;
    if (rejectionReason !== undefined) updateData.rejection_reason = rejectionReason;
    if (kraamzorgerNotes !== undefined) updateData.kraamzorger_notes = kraamzorgerNotes;
    if (acceptedAt !== undefined) updateData.accepted_at = acceptedAt;
    if (completedAt !== undefined) updateData.completed_at = completedAt;

    // If accepting the booking, create visits for each day in the booking period
    if (status === "accepted" && booking.status === "pending") {
      const startDate = new Date(booking.start_date);
      const endDate = new Date(booking.end_date);
      const visits = [];

      // Create a visit for each day in the booking period
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const visitDate = d.toISOString().split("T")[0];
        visits.push({
          booking_id: bookingId,
          kraamzorger_id: booking.kraamzorger_id,
          baby_id: booking.baby_id,
          visit_date: visitDate,
          start_time: new Date().toISOString(),
          status: "scheduled",
        });
      }

      // Insert all visits
      const visitsResponse = await fetch(
        `${supabaseUrl}/rest/v1/kraamzorger_visits`,
        {
          method: "POST",
          headers: {
            ...headers,
            "Prefer": "return=representation",
          },
          body: JSON.stringify(visits),
        }
      );

      if (!visitsResponse.ok) {
        console.error("Failed to create visits:", await visitsResponse.text());
        // Continue anyway - visits can be created manually if needed
      }

      // Create notification for parent about accepted booking
      const kraamzorgerName = booking.kraamzorger?.full_name || "Your kraamzorger";
      const notificationResponse = await fetch(
        `${supabaseUrl}/rest/v1/notifications`,
        {
          method: "POST",
          headers: {
            ...headers,
            "Prefer": "return=representation",
          },
          body: JSON.stringify({
            user_id: booking.parent_id,
            baby_id: booking.baby_id,
            title: "Booking Accepted! 🎉",
            message: `${kraamzorgerName} has accepted your booking request for ${new Date(booking.start_date).toLocaleDateString()} - ${new Date(booking.end_date).toLocaleDateString()}.`,
            type: "appointment_reminder",
            is_read: false,
          }),
        }
      );

      if (!notificationResponse.ok) {
        console.error("Failed to create notification:", await notificationResponse.text());
      }
    }

    // If rejecting, also notify the parent
    if (status === "rejected" && booking.status === "pending") {
      const kraamzorgerName = booking.kraamzorger?.full_name || "Your kraamzorger";
      const notificationResponse = await fetch(
        `${supabaseUrl}/rest/v1/notifications`,
        {
          method: "POST",
          headers: {
            ...headers,
            "Prefer": "return=representation",
          },
          body: JSON.stringify({
            user_id: booking.parent_id,
            baby_id: booking.baby_id,
            title: "Booking Update",
            message: `${kraamzorgerName} has updated your booking request. ${rejectionReason ? `Reason: ${rejectionReason}` : "Please check your bookings for details."}`,
            type: "appointment_reminder",
            is_read: false,
          }),
        }
      );

      if (!notificationResponse.ok) {
        console.error("Failed to create notification:", await notificationResponse.text());
      }
    }

    const response = await fetch(
      `${supabaseUrl}/rest/v1/kraamzorger_bookings?id=eq.${bookingId}`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify(updateData),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to update booking" },
        { status: response.status }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Booking update error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/kraamzorger/bookings?id=xxx
 * Cancel/delete a booking
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookingId = searchParams.get("id");

    if (!bookingId) {
      return NextResponse.json(
        { error: "booking id is required" },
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
      `${supabaseUrl}/rest/v1/kraamzorger_bookings?id=eq.${bookingId}`,
      {
        method: "DELETE",
        headers,
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.message || "Failed to delete booking" },
        { status: response.status }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Booking deletion error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
