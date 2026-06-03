"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Clock, Calendar, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useKraamzorger } from "@/hooks/use-kraamzorger";
import { useVisits, type Visit } from "@/hooks/use-visits";
import type { VisitStatus } from "@/types/database";
import { VisitCheckInOut } from "@/components/kraamzorger/visit-checkin";

export default function KraamzorgerVisitsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { profile: kProfile } = useKraamzorger(user?.id);
  const { visits, loading, refreshVisits } = useVisits(user?.id, "kraamzorger");

  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);

  const getStatusBadge = (status: VisitStatus) => {
    const variants: Record<VisitStatus, "default" | "secondary" | "destructive" | "success" | "warning"> = {
      scheduled: "secondary",
      arrived: "warning",
      arrival_confirmed: "success",
      departed: "warning",
      departure_recorded: "warning",
      pending_approval: "warning",
      approved: "success",
      disputed: "destructive",
      cancelled: "secondary",
    };

    const labels: Record<VisitStatus, string> = {
      scheduled: "Scheduled",
      arrived: "Arrived",
      arrival_confirmed: "Arrival Confirmed",
      departed: "Departed",
      departure_recorded: "Departure Recorded",
      pending_approval: "Pending Approval",
      approved: "Approved",
      disputed: "Disputed",
      cancelled: "Cancelled",
    };

    return (
      <Badge variant={variants[status]}>
        {labels[status]}
      </Badge>
    );
  };

  const getDuration = (visit: Visit) => {
    if (visit.actual_duration_minutes) {
      const hours = Math.floor(visit.actual_duration_minutes / 60);
      const minutes = visit.actual_duration_minutes % 60;
      return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    }
    if (visit.arrival_time && visit.departure_time) {
      const arrival = new Date(visit.arrival_time);
      const departure = new Date(visit.departure_time);
      const elapsed = Math.floor((departure.getTime() - arrival.getTime()) / (1000 * 60));
      const hours = Math.floor(elapsed / 60);
      const minutes = elapsed % 60;
      return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    }
    return "—";
  };

  const filteredVisits = {
    active: visits.filter((v) =>
      ["scheduled", "arrived", "arrival_confirmed", "departed", "departure_recorded"].includes(v.status)
    ),
    pending: visits.filter((v) => v.status === "pending_approval"),
    completed: visits.filter((v) => v.status === "approved" || v.status === "disputed" || v.status === "cancelled"),
  };

  if (!user || !kProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-baby-50">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Profile Not Found</CardTitle>
            <CardDescription>
              Please complete your kraamzorger profile registration first.
            </CardDescription>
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
                <h1 className="text-xl font-semibold text-baby-900">Visits</h1>
                <p className="text-sm text-baby-500">Track and manage your care visits</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Selected Visit Detail */}
        {selectedVisit && (
          <VisitCheckInOut
            visit={selectedVisit}
            role="kraamzorger"
            onVisitUpdate={() => {
              refreshVisits();
              setSelectedVisit(null);
            }}
          />
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <Clock className="h-6 w-6 mx-auto mb-2 text-blue-600" />
            <p className="text-2xl font-bold text-baby-900">
              {filteredVisits.active.length}
            </p>
            <p className="text-xs text-baby-600">Active</p>
          </div>
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <AlertCircle className="h-6 w-6 mx-auto mb-2 text-amber-600" />
            <p className="text-2xl font-bold text-baby-900">
              {filteredVisits.pending.length}
            </p>
            <p className="text-xs text-baby-600">Pending Approval</p>
          </div>
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <CheckCircle className="h-6 w-6 mx-auto mb-2 text-green-600" />
            <p className="text-2xl font-bold text-baby-900">
              {filteredVisits.completed.length}
            </p>
            <p className="text-xs text-baby-600">Completed</p>
          </div>
        </div>

        {/* Visits Tabs */}
        <Tabs defaultValue="active" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="completed">History</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-3">
            {loading ? (
              <div className="text-center py-8 text-baby-600">Loading visits...</div>
            ) : filteredVisits.active.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <Calendar className="h-12 w-12 mx-auto mb-3 text-baby-300" />
                  <p className="text-baby-600">No active visits</p>
                  <p className="text-sm text-baby-500 mt-1">
                    Visits will appear here when bookings are accepted
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredVisits.active.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  getStatusBadge={getStatusBadge}
                  getDuration={getDuration}
                  onSelect={() => setSelectedVisit(visit)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="pending" className="space-y-3">
            {filteredVisits.pending.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No pending visits
                </CardContent>
              </Card>
            ) : (
              filteredVisits.pending.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  getStatusBadge={getStatusBadge}
                  getDuration={getDuration}
                  onSelect={() => setSelectedVisit(visit)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-3">
            {filteredVisits.completed.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No completed visits
                </CardContent>
              </Card>
            ) : (
              filteredVisits.completed.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  getStatusBadge={getStatusBadge}
                  getDuration={getDuration}
                  onSelect={() => setSelectedVisit(visit)}
                />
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
            <Link href="/kraamzorger/visits" className="flex flex-col items-center p-2 text-baby-500 bg-baby-50 rounded-lg">
              <Clock className="h-6 w-6" />
              <span className="text-xs mt-1">Visits</span>
            </Link>
            <Link href="/kraamzorger/bookings" className="flex flex-col items-center p-2 text-baby-600">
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

function VisitCard({
  visit,
  getStatusBadge,
  getDuration,
  onSelect,
}: {
  visit: Visit;
  getStatusBadge: (status: VisitStatus) => React.ReactNode;
  getDuration: (visit: Visit) => string;
  onSelect: () => void;
}) {
  return (
    <Card onClick={onSelect} className="cursor-pointer hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-baby-900">{visit.baby_name || "Baby"}</span>
              {getStatusBadge(visit.status)}
            </div>
            <div className="flex items-center gap-4 text-sm text-baby-600">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(visit.visit_date).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {getDuration(visit) !== "—" && getDuration(visit)}
              </span>
            </div>
            {/* Status hints */}
            {visit.status === "arrived" && (
              <p className="text-xs text-amber-600">Awaiting parent confirmation of arrival</p>
            )}
            {visit.status === "arrival_confirmed" && (
              <p className="text-xs text-green-600">Arrival confirmed - Record departure when leaving</p>
            )}
            {visit.status === "departure_recorded" && (
              <p className="text-xs text-amber-600">Awaiting parent confirmation of departure</p>
            )}
          </div>
          <Button variant="ghost" size="sm">
            Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
