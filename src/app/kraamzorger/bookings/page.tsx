"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Check, X, Euro, FileText, ArrowLeft, Baby } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useKraamzorger } from "@/hooks/use-kraamzorger";
import { useToast } from "@/hooks/use-toast";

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
  parent_name?: string;
  baby_name?: string;
}

export default function KraamzorgerBookingsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile: kProfile } = useKraamzorger(user?.id);
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const fetchBookings = async () => {
    if (!user?.id) return;

    try {
      const response = await fetch(`/api/kraamzorger/bookings?userId=${user.id}&role=kraamzorger`);
      const data = await response.json();
      setBookings(data.data || []);
    } catch (error) {
      console.error("Failed to fetch bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user?.id]);

  const handleAccept = async (bookingId: string) => {
    try {
      const response = await fetch(`/api/kraamzorger/bookings?id=${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "accepted",
          acceptedAt: new Date().toISOString(),
        }),
      });

      if (!response.ok) throw new Error("Failed to accept booking");

      toast({
        title: "Booking accepted",
        description: "The booking has been accepted",
        variant: "success",
      });

      fetchBookings();
    } catch (error) {
      toast({
        title: "Failed to accept booking",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleReject = async (bookingId: string) => {
    if (!rejectReason.trim()) {
      toast({
        title: "Rejection reason required",
        description: "Please provide a reason for rejection",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/kraamzorger/bookings?id=${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "rejected",
          rejectionReason: rejectReason,
        }),
      });

      if (!response.ok) throw new Error("Failed to reject booking");

      toast({
        title: "Booking rejected",
        description: "The booking has been rejected",
        variant: "default",
      });

      setRejectingId(null);
      setRejectReason("");
      fetchBookings();
    } catch (error) {
      toast({
        title: "Failed to reject booking",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    }
  };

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
    accepted: bookings.filter((b) => b.status === "accepted"),
    completed: bookings.filter((b) => b.status === "completed" || b.status === "rejected" || b.status === "cancelled"),
  };

  if (!user || !kProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-baby-50">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Profile Not Found</CardTitle>
            <CardDescription>Please complete your kraamzorger profile first.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/kraamzorger/profile">
              <Button className="w-full">Go to Profile</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-baby-50 pb-24 safe-bottom">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-baby-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/kraamzorger/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-baby-900">Bookings</h1>
                <p className="text-sm text-baby-500">Manage booking requests</p>
              </div>
            </div>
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
            <p className="text-2xl font-bold text-green-900">{filteredBookings.accepted.length}</p>
            <p className="text-xs text-baby-600">Accepted</p>
          </div>
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <p className="text-2xl font-bold text-baby-900">{filteredBookings.completed.length}</p>
            <p className="text-xs text-baby-600">Completed</p>
          </div>
        </div>

        {/* Bookings Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="accepted">Accepted</TabsTrigger>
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
                  <p className="text-sm text-baby-500 mt-1">New requests will appear here</p>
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
                          <span className="font-medium text-baby-900">{booking.baby_name || "Baby"}</span>
                        </div>
                        <p className="text-sm text-baby-600">
                          Requested by {booking.parent_name || "Parent"}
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
                        <p className="text-xs text-baby-500 mb-1">Parent's notes:</p>
                        <p className="text-sm text-baby-700">{booking.parent_notes}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex items-center gap-1 text-baby-900">
                        <Euro className="h-4 w-4" />
                        <span className="font-semibold">{booking.hourly_rate}/hour</span>
                        <span className="text-sm text-baby-500">
                          (est. {booking.total_hours_estimated}h)
                        </span>
                      </div>
                    </div>

                    {rejectingId === booking.id ? (
                      <div className="space-y-2 pt-2 border-t">
                        <Label htmlFor="reject-reason">Rejection reason</Label>
                        <Textarea
                          id="reject-reason"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Why are you rejecting this booking?"
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason("");
                            }}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() => handleReject(booking.id)}
                            className="flex-1"
                          >
                            Confirm Reject
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2 pt-2 border-t">
                        <Button
                          variant="outline"
                          onClick={() => setRejectingId(booking.id)}
                          className="flex-1"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Reject
                        </Button>
                        <Button
                          onClick={() => handleAccept(booking.id)}
                          className="flex-1"
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Accept
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="accepted" className="space-y-3">
            {filteredBookings.accepted.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No accepted bookings yet
                </CardContent>
              </Card>
            ) : (
              filteredBookings.accepted.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Baby className="h-4 w-4 text-baby-500" />
                          <span className="font-medium text-baby-900">{booking.baby_name || "Baby"}</span>
                        </div>
                        <p className="text-sm text-baby-600">
                          {booking.parent_name || "Parent"}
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

                    <div className="pt-2 border-t">
                      <div className="mb-3 p-3 bg-green-50 rounded-lg border border-green-100">
                        <p className="text-xs text-green-800 font-medium">Visit schedule created</p>
                        <p className="text-xs text-green-600 mt-1">
                          Visits have been scheduled for each day from {new Date(booking.start_date).toLocaleDateString()} to {new Date(booking.end_date).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => router.push(`/kraamzorger/visits`)}
                      >
                        <Clock className="h-4 w-4 mr-2" />
                        Track Visits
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
                          <span className="font-medium text-baby-900">{booking.baby_name || "Baby"}</span>
                        </div>
                        <p className="text-sm text-baby-600">
                          {booking.parent_name || "Parent"}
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
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-baby-100 safe-bottom">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-around py-2">
            <Link href="/kraamzorger/dashboard" className="flex flex-col items-center p-2 text-baby-600">
              <Calendar className="h-6 w-6" />
              <span className="text-xs mt-1">Dashboard</span>
            </Link>
            <Link href="/kraamzorger/visits" className="flex flex-col items-center p-2 text-baby-600">
              <Clock className="h-6 w-6" />
              <span className="text-xs mt-1">Visits</span>
            </Link>
            <Link href="/kraamzorger/bookings" className="flex flex-col items-center p-2 text-baby-500 bg-baby-50 rounded-lg">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-xs mt-1">Bookings</span>
            </Link>
            <Link href="/kraamzorger/availability" className="flex flex-col items-center p-2 text-baby-600">
              <Calendar className="h-6 w-6" />
              <span className="text-xs mt-1">Schedule</span>
            </Link>
            <Link href="/kraamzorger/profile" className="flex flex-col items-center p-2 text-baby-600">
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
