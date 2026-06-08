"use client";

import { useState, useEffect } from "react";
import { Calendar, Clock, Euro, Baby, ArrowLeft, X, CheckCircle, Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { BookingRequestForm } from "@/components/bookings/booking-request-form";

interface Booking {
  id: string;
  kraamzorger_id: string;
  parent_id: string;
  baby_id: string;
  start_date: string;
  end_date: string;
  total_hours_estimated: number;
  hourly_rate: number;
  status: "pending" | "accepted" | "rejected" | "cancelled" | "completed";
  parent_notes: string | null;
  kraamzorger_notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  accepted_at: string | null;
  completed_at: string | null;
  kraamzorger_name?: string;
  baby_name?: string;
}

export default function ParentBookingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKraamzorger, setSelectedKraamzorger] = useState<{ id: string; name: string; hourlyRate?: number } | null>(null);
  const [babyOptions, setBabyOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [visits, setVisits] = useState<Array<{
    id: string;
    visit_date: string;
    status: string;
    start_time: string;
    end_time: string | null;
    notes: string | null;
  }>>([]);
  const [loadingVisits, setLoadingVisits] = useState(false);

  const fetchBookings = async () => {
    if (!user?.id) return;

    try {
      const response = await fetch(`/api/kraamzorger/bookings?userId=${user.id}&role=parent`);
      const data = await response.json();
      setBookings(data.data || []);
    } catch (error) {
      console.error("Failed to fetch bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVisits = async (bookingId: string) => {
    setLoadingVisits(true);
    try {
      const { createClientInstance } = await import("@/lib/supabase");
      const client = createClientInstance();

      const { data, error } = await client
        .from("kraamzorger_visits")
        .select("*")
        .eq("booking_id", bookingId)
        .order("visit_date", { ascending: true });

      if (error) throw error;
      setVisits(data || []);
    } catch (error) {
      console.error("Failed to fetch visits:", error);
      toast({
        title: "Failed to load visits",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setLoadingVisits(false);
    }
  };

  const handleViewCarePlan = async (booking: Booking) => {
    setSelectedBooking(booking);
    await fetchVisits(booking.id);
  };

  // Realtime subscription for booking updates
  useEffect(() => {
    if (!user?.id) return;

    const setupRealtime = async () => {
      const { createClientInstance } = await import("@/lib/supabase");
      const client = createClientInstance();

      const channel = client
        .channel(`bookings-${user.id}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "kraamzorger_bookings",
            filter: `parent_id=eq.${user.id}`,
          },
          (payload) => {
            const updatedBooking = payload.new as Booking;
            setBookings((prev) => {
              const exists = prev.find((b) => b.id === updatedBooking.id);
              if (exists) {
                return prev.map((b) => (b.id === updatedBooking.id ? { ...b, ...updatedBooking } : b));
              }
              return [updatedBooking, ...prev];
            });

            // Show toast notification for status changes
            if (updatedBooking.status === "accepted") {
              toast({
                title: "Booking Accepted! 🎉",
                description: "Your kraamzorger has accepted your booking request.",
                variant: "success",
              });
            } else if (updatedBooking.status === "rejected") {
              toast({
                title: "Booking Updated",
                description: "Your booking request has been updated.",
                variant: "destructive",
              });
            }
          }
        )
        .subscribe();

      return () => {
        client.removeChannel(channel);
      };
    };

    setupRealtime();
  }, [user?.id, toast]);

  const fetchBabies = async () => {
    if (!user?.id) return;

    try {
      const response = await fetch(`/api/babies?userId=${user.id}`);
      const data = await response.json();
      setBabyOptions(data.data || []);
    } catch (error) {
      console.error("Failed to fetch babies:", error);
    }
  };

  useEffect(() => {
    fetchBookings();
    fetchBabies();
  }, [user?.id]);

  const getStatusBadge = (status: Booking["status"]) => {
    const variants: Record<Booking["status"], "default" | "secondary" | "destructive" | "success" | "warning"> = {
      pending: "warning",
      accepted: "success",
      rejected: "destructive",
      cancelled: "secondary",
      completed: "default",
    };

    const labels: Record<Booking["status"], string> = {
      pending: "Pending",
      accepted: "Accepted",
      rejected: "Rejected",
      cancelled: "Cancelled",
      completed: "Completed",
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  const filteredBookings = {
    pending: bookings.filter((b) => b.status === "pending"),
    active: bookings.filter((b) => b.status === "accepted"),
    completed: bookings.filter((b) => b.status === "completed" || b.status === "rejected" || b.status === "cancelled"),
  };

  return (
    <div className="min-h-screen bg-baby-50 pb-24 safe-bottom">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-baby-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-baby-900">My Bookings</h1>
                <p className="text-sm text-baby-500">Manage your kraamzorger bookings</p>
              </div>
            </div>
            <Button onClick={() => setSelectedKraamzorger({ id: "", name: "Select Kraamzorger" })}>
              New Booking
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <p className="text-2xl font-bold text-amber-900">{filteredBookings.pending.length}</p>
            <p className="text-xs text-baby-600">Pending</p>
          </div>
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <p className="text-2xl font-bold text-green-900">{filteredBookings.active.length}</p>
            <p className="text-xs text-baby-600">Active</p>
          </div>
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <p className="text-2xl font-bold text-baby-900">{filteredBookings.completed.length}</p>
            <p className="text-xs text-baby-600">History</p>
          </div>
        </div>

        {/* Bookings Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="completed">History</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-3">
            {loading ? (
              <div className="text-center py-8 text-baby-600">Loading bookings...</div>
            ) : filteredBookings.pending.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <Calendar className="h-12 w-12 mx-auto mb-3 text-baby-300" />
                  <p className="text-baby-600">No pending booking requests</p>
                  <Button variant="outline" onClick={() => window.location.href = "/marketplace"}>
                    Find a Kraamzorger
                  </Button>
                </CardContent>
              </Card>
            ) : (
              filteredBookings.pending.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Baby className="h-4 w-4 text-baby-500" />
                          <span className="font-medium text-baby-900">
                            {booking.baby_name || "Baby (to be born)"}
                          </span>
                        </div>
                        <p className="text-sm text-baby-600">
                          Kraamzorger: {booking.kraamzorger_name || "Provider"}
                        </p>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1 text-baby-600">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(booking.start_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1 text-baby-600">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(booking.end_date).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {booking.parent_notes && (
                      <div className="p-3 bg-baby-50 rounded-lg">
                        <p className="text-xs text-baby-500 mb-1">Your notes:</p>
                        <p className="text-sm text-baby-700">{booking.parent_notes}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex items-center gap-1 text-baby-900">
                        <Euro className="h-4 w-4" />
                        <span className="font-semibold">{booking.hourly_rate}/hour</span>
                        <span className="text-sm text-baby-500">
                          (est. {booking.total_hours_estimated}h = €{(booking.total_hours_estimated * booking.hourly_rate).toFixed(0)})
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="active" className="space-y-3">
            {filteredBookings.active.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No active bookings
                </CardContent>
              </Card>
            ) : (
              filteredBookings.active.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Baby className="h-4 w-4 text-baby-500" />
                          <span className="font-medium text-baby-900">
                            {booking.baby_name || "Baby (to be born)"}
                          </span>
                        </div>
                        <p className="text-sm text-baby-600">
                          {booking.kraamzorger_name || "Provider"}
                        </p>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1 text-baby-600">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(booking.start_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1 text-baby-600">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(booking.end_date).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {booking.accepted_at && (
                      <p className="text-xs text-baby-500">
                        Accepted on {new Date(booking.accepted_at).toLocaleDateString()}
                      </p>
                    )}

                    <div className="pt-2 border-t">
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => handleViewCarePlan(booking)}
                      >
                        View Care Plan
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-3">
            {filteredBookings.completed.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No booking history
                </CardContent>
              </Card>
            ) : (
              filteredBookings.completed.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Baby className="h-4 w-4 text-baby-500" />
                          <span className="font-medium text-baby-900">
                            {booking.baby_name || "Baby (to be born)"}
                          </span>
                        </div>
                        <p className="text-sm text-baby-600">
                          {booking.kraamzorger_name || "Provider"}
                        </p>
                      </div>
                      {getStatusBadge(booking.status)}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-1 text-baby-600">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(booking.start_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1 text-baby-600">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(booking.end_date).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {booking.rejection_reason && (
                      <div className="p-3 bg-amber-50 rounded-lg">
                        <p className="text-xs text-amber-600 mb-1">Rejection reason:</p>
                        <p className="text-sm text-amber-800">{booking.rejection_reason}</p>
                      </div>
                    )}

                    {booking.status === "completed" && (
                      <div className="pt-2 border-t">
                        <Button variant="outline" className="w-full">
                          Write a Review
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Care Plan Dialog */}
      {selectedBooking && (
        <Dialog open={!!selectedBooking} onOpenChange={() => setSelectedBooking(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Care Plan
              </DialogTitle>
              <DialogDescription>
                Booking details and scheduled visits
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-4">
              {/* Booking Details */}
              <div className="space-y-3">
                <h3 className="font-semibold text-baby-900">Booking Details</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500">Kraamzorger</p>
                    <p className="font-medium text-baby-900">{selectedBooking.kraamzorger_name || "Provider"}</p>
                  </div>
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500">Baby</p>
                    <p className="font-medium text-baby-900">{selectedBooking.baby_name || "To be born"}</p>
                  </div>
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500">Start Date</p>
                    <p className="font-medium text-baby-900">{new Date(selectedBooking.start_date).toLocaleDateString()}</p>
                  </div>
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500">End Date</p>
                    <p className="font-medium text-baby-900">{new Date(selectedBooking.end_date).toLocaleDateString()}</p>
                  </div>
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500">Hourly Rate</p>
                    <p className="font-medium text-baby-900">€{selectedBooking.hourly_rate}/hour</p>
                  </div>
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500">Status</p>
                    <Badge variant={selectedBooking.status === "accepted" ? "success" : "default"}>
                      {selectedBooking.status}
                    </Badge>
                  </div>
                </div>
                {selectedBooking.parent_notes && (
                  <div className="p-3 bg-baby-50 rounded-lg">
                    <p className="text-xs text-baby-500 mb-1">Your notes:</p>
                    <p className="text-sm text-baby-700">{selectedBooking.parent_notes}</p>
                  </div>
                )}
              </div>

              {/* Scheduled Visits */}
              <div className="space-y-3">
                <h3 className="font-semibold text-baby-900 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Scheduled Visits
                </h3>
                {loadingVisits ? (
                  <div className="text-center py-8 text-baby-500">
                    <div className="h-8 w-8 border-2 border-baby-200 border-t-baby-500 rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-sm">Loading visits...</p>
                  </div>
                ) : visits.length === 0 ? (
                  <div className="p-4 bg-baby-50 rounded-lg text-center text-sm text-baby-600">
                    No visits scheduled yet. The kraamzorger will create visits soon.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {visits.map((visit) => (
                      <div
                        key={visit.id}
                        className="flex items-center justify-between p-3 bg-baby-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                            visit.status === "completed" ? "bg-green-100" :
                            visit.status === "scheduled" ? "bg-blue-100" :
                            visit.status === "in_progress" ? "bg-amber-100" :
                            "bg-gray-100"
                          }`}>
                            {visit.status === "completed" ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : visit.status === "in_progress" ? (
                              <Hourglass className="h-4 w-4 text-amber-600" />
                            ) : (
                              <Clock className="h-4 w-4 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-baby-900">
                              {new Date(visit.visit_date).toLocaleDateString('nl-NL', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short'
                              })}
                            </p>
                            {visit.start_time && (
                              <p className="text-xs text-baby-500">
                                Scheduled: {new Date(visit.start_time).toLocaleTimeString('nl-NL', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            )}
                          </div>
                        </div>
                        <Badge variant={
                          visit.status === "completed" ? "success" :
                          visit.status === "in_progress" ? "warning" :
                          "secondary"
                        }>
                          {visit.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button variant="outline" onClick={() => setSelectedBooking(null)}>
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Booking Request Modal */}
      {selectedKraamzorger && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full">
            <div className="flex justify-end mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedKraamzorger(null)}
                className="text-white"
              >
                Close
              </Button>
            </div>
            <BookingRequestForm
              kraamzorgerId={selectedKraamzorger.id}
              kraamzorgerName={selectedKraamzorger.name}
              hourlyRate={selectedKraamzorger.hourlyRate}
              babyOptions={babyOptions}
              onSubmitSuccess={() => {
                setSelectedKraamzorger(null);
                fetchBookings();
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-baby-100 safe-bottom">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-around py-2">
            <Link href="/dashboard" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span className="text-xs mt-1">Home</span>
            </Link>
            <Link href="/marketplace" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span className="text-xs mt-1">Search</span>
            </Link>
            <Link href="/bookings" className="flex flex-col items-center p-2 text-baby-500 bg-baby-50 rounded-lg">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs mt-1">Bookings</span>
            </Link>
            <Link href="/profile" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span className="text-xs mt-1">Profile</span>
            </Link>
          </div>
        </div>
      </nav>
    </div>
  );
}
