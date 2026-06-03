"use client";

import { useState, useEffect, useCallback } from "react";
import { createClientInstance } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";
import type { VisitStatus } from "@/types/database";

export interface Visit {
  id: string;
  booking_id: string;
  kraamzorger_id: string;
  baby_id: string;
  visit_date: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  travel_time_minutes: number | null;
  activities_performed: Array<{ type: string; description: string; duration?: number }> | null;
  notes: string | null;
  status: VisitStatus;
  parent_approved_at: string | null;
  parent_signature: string | null;
  dispute_reason: string | null;
  created_at: string;
  updated_at: string;
  // New fields for arrival/departure confirmation flow
  arrival_time: string | null;
  arrival_confirmed_at: string | null;
  departure_time: string | null;
  departure_confirmed_at: string | null;
  actual_duration_minutes: number | null;
  parent_notes: string | null;
  baby_name?: string;
  parent_name?: string;
}

interface UseVisitsReturn {
  visits: Visit[];
  loading: boolean;
  recordArrival: (visitId: string, arrivalTime: string) => Promise<void>;
  recordDeparture: (visitId: string, departureTime: string) => Promise<void>;
  confirmArrival: (visitId: string) => Promise<void>;
  confirmDeparture: (visitId: string) => Promise<void>;
  submitForApproval: (visitId: string) => Promise<void>;
  approveVisit: (visitId: string, signature?: string) => Promise<void>;
  disputeVisit: (visitId: string, reason: string) => Promise<void>;
  refreshVisits: () => Promise<void>;
}

export function useVisits(userId?: string, role?: "parent" | "kraamzorger"): UseVisitsReturn {
  const { toast } = useToast();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchVisits = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      const client = createClientInstance() as any;

      let query = client
        .from("kraamzorger_visits")
        .select(`
          *,
          booking:kraamzorger_bookings!inner (
            id,
            baby_id,
            parent_id,
            kraamzorger_id,
            baby:babies (
              id,
              name,
              owner_id
            ),
            parent:profiles!parent_id (
              id,
              full_name
            )
          )
        `);

      if (role === "kraamzorger") {
        query = query.eq("kraamzorger_id", userId);
      } else {
        // For parents, filter by babies they own
        query = query.filter("booking.baby.owner_id", "eq", userId);
      }

      const { data, error } = await query.order("visit_date", { ascending: false });

      if (error) throw error;

      const processedVisits: Visit[] = (data || []).map((v: any) => ({
        ...v,
        baby_name: v.booking?.baby?.name,
        parent_name: v.booking?.parent?.full_name,
      }));

      setVisits(processedVisits);
    } catch (error) {
      console.error("Error fetching visits:", error);
      setVisits([]);
    } finally {
      setLoading(false);
    }
  }, [userId, role]);

  useEffect(() => {
    fetchVisits();
  }, [fetchVisits]);

  const recordArrival = async (visitId: string, arrivalTime: string) => {
    try {
      const client = createClientInstance() as any;

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          arrival_time: arrivalTime,
          status: "arrived",
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Arrival recorded",
        description: `Arrival time set to ${new Date(arrivalTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. Waiting for parent confirmation.`,
        variant: "success",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to record arrival",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const recordDeparture = async (visitId: string, departureTime: string) => {
    try {
      const client = createClientInstance() as any;
      const visit = visits.find((v) => v.id === visitId);

      if (!visit?.arrival_time) {
        throw new Error("Arrival time not recorded");
      }

      // Calculate actual duration
      const arrival = new Date(visit.arrival_time);
      const departure = new Date(departureTime);
      const actualDurationMinutes = Math.floor((departure.getTime() - arrival.getTime()) / (1000 * 60));

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          departure_time: departureTime,
          actual_duration_minutes: actualDurationMinutes,
          status: "departure_recorded",
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Departure recorded",
        description: `Visit duration: ${Math.floor(actualDurationMinutes / 60)}h ${actualDurationMinutes % 60}m. Waiting for parent confirmation.`,
        variant: "success",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to record departure",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const confirmArrival = async (visitId: string) => {
    try {
      const client = createClientInstance() as any;

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          arrival_confirmed_at: new Date().toISOString(),
          status: "arrival_confirmed",
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Arrival confirmed",
        description: "You have confirmed the kraamzorger's arrival time.",
        variant: "success",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to confirm arrival",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const confirmDeparture = async (visitId: string) => {
    try {
      const client = createClientInstance() as any;
      const visit = visits.find((v) => v.id === visitId);

      if (!visit) throw new Error("Visit not found");

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          departure_confirmed_at: new Date().toISOString(),
          status: "pending_approval",
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Departure confirmed",
        description: `Visit duration: ${Math.floor((visit.actual_duration_minutes || 0) / 60)}h ${visit.actual_duration_minutes || 0}m. Submitted for final approval.`,
        variant: "success",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to confirm departure",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const submitForApproval = async (visitId: string) => {
    try {
      const client = createClientInstance() as any;

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          status: "pending_approval",
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Submitted for approval",
        description: "The parent will be notified to review and approve this visit.",
        variant: "success",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to submit for approval",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const approveVisit = async (visitId: string, signature?: string) => {
    try {
      const client = createClientInstance() as any;

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          status: "approved",
          parent_approved_at: new Date().toISOString(),
          parent_signature: signature || null,
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Visit approved",
        description: "The visit has been approved successfully.",
        variant: "success",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to approve visit",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  const disputeVisit = async (visitId: string, reason: string) => {
    try {
      const client = createClientInstance() as any;

      const { error } = await client
        .from("kraamzorger_visits")
        .update({
          status: "disputed",
          dispute_reason: reason,
        })
        .eq("id", visitId);

      if (error) throw error;

      toast({
        title: "Visit disputed",
        description: "The visit has been marked as disputed.",
        variant: "default",
      });

      await fetchVisits();
    } catch (error) {
      toast({
        title: "Failed to dispute visit",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    visits,
    loading,
    recordArrival,
    recordDeparture,
    confirmArrival,
    confirmDeparture,
    submitForApproval,
    approveVisit,
    disputeVisit,
    refreshVisits: fetchVisits,
  };
}
