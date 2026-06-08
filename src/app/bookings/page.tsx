"use client";

import { useState, useEffect } from "react";
import { Calendar, Clock, Euro, Baby, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
                      <Button variant="outline" className="w-full">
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
