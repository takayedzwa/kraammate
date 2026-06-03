"use client";

import { useState } from "react";
import { Clock, Calendar, CheckCircle, AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useVisits, type Visit } from "@/hooks/use-visits";
import type { VisitStatus } from "@/types/database";
import { VisitCheckInOut } from "@/components/kraamzorger/visit-checkin";

export default function ParentVisitsPage() {
  const { user } = useAuth();
  const { visits, loading, refreshVisits } = useVisits(user?.id, "parent");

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
      arrived: "Arrived - Needs Confirmation",
      arrival_confirmed: "Arrival Confirmed",
      departed: "Departed - Needs Confirmation",
      departure_recorded: "Departure Recorded",
      pending_approval: "Pending Final Approval",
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
    needsConfirmation: visits.filter((v) =>
      ["arrived", "departure_recorded"].includes(v.status)
    ),
    active: visits.filter((v) =>
      ["arrival_confirmed", "departed", "pending_approval"].includes(v.status)
    ),
    completed: visits.filter((v) => v.status === "approved" || v.status === "disputed" || v.status === "cancelled"),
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
                <h1 className="text-xl font-semibold text-baby-900">Visit Tracking</h1>
                <p className="text-sm text-baby-500">Confirm arrival and departure times</p>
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
            role="parent"
            onVisitUpdate={() => {
              refreshVisits();
              setSelectedVisit(null);
            }}
          />
        )}

        {/* Alert for visits needing confirmation */}
        {filteredVisits.needsConfirmation.length > 0 && !selectedVisit && (
          <Card className="border-2 border-amber-200 bg-amber-50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-6 w-6 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-900">
                    {filteredVisits.needsConfirmation.length} visit(s) need your confirmation
                  </p>
                  <p className="text-sm text-amber-700">
                    Please confirm the arrival/departure times recorded by your kraamzorger
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <AlertCircle className="h-6 w-6 mx-auto mb-2 text-amber-600" />
            <p className="text-2xl font-bold text-baby-900">
              {filteredVisits.needsConfirmation.length}
            </p>
            <p className="text-xs text-baby-600">Needs Action</p>
          </div>
          <div className="text-center p-4 bg-white rounded-xl shadow-sm">
            <Clock className="h-6 w-6 mx-auto mb-2 text-blue-600" />
            <p className="text-2xl font-bold text-baby-900">
              {filteredVisits.active.length}
            </p>
            <p className="text-xs text-baby-600">In Progress</p>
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
        <Tabs defaultValue="needsAction" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="needsAction">Needs Action</TabsTrigger>
            <TabsTrigger value="active">In Progress</TabsTrigger>
            <TabsTrigger value="completed">History</TabsTrigger>
          </TabsList>

          <TabsContent value="needsAction" className="space-y-3">
            {loading ? (
              <div className="text-center py-8 text-baby-600">Loading visits...</div>
            ) : filteredVisits.needsConfirmation.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-300" />
                  <p className="text-baby-600">All caught up!</p>
                  <p className="text-sm text-baby-500 mt-1">
                    No visits need your confirmation right now
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredVisits.needsConfirmation.map((visit) => (
                <VisitCard
                  key={visit.id}
                  visit={visit}
                  getStatusBadge={getStatusBadge}
                  getDuration={getDuration}
                  onSelect={() => setSelectedVisit(visit)}
                  needsAction={true}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="active" className="space-y-3">
            {filteredVisits.active.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No active visits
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

          <TabsContent value="completed" className="space-y-3">
            {filteredVisits.completed.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No visit history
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
            <Link href="/dashboard" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span className="text-xs mt-1">Home</span>
            </Link>
            <Link href="/bookings" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs mt-1">Bookings</span>
            </Link>
            <Link href="/visits" className="flex flex-col items-center p-2 text-baby-500 bg-baby-50 rounded-lg">
              <Clock className="h-6 w-6" />
              <span className="text-xs mt-1">Visits</span>
            </Link>
            <Link href="/marketplace" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span className="text-xs mt-1">Search</span>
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

function VisitCard({
  visit,
  getStatusBadge,
  getDuration,
  onSelect,
  needsAction,
}: {
  visit: Visit;
  getStatusBadge: (status: VisitStatus) => React.ReactNode;
  getDuration: (visit: Visit) => string;
  onSelect: () => void;
  needsAction?: boolean;
}) {
  return (
    <Card onClick={onSelect} className={`cursor-pointer hover:shadow-md transition-shadow ${needsAction ? "border-2 border-amber-200" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1 flex-1">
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
            {/* Status-specific messages */}
            {visit.status === "arrived" && (
              <p className="text-xs text-amber-600 font-medium">
                Action needed: Confirm arrival time of {visit.arrival_time ? new Date(visit.arrival_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
              </p>
            )}
            {visit.status === "departure_recorded" && (
              <p className="text-xs text-amber-600 font-medium">
                Action needed: Confirm departure time
              </p>
            )}
            {visit.status === "arrival_confirmed" && (
              <p className="text-xs text-green-600">
                Arrival confirmed - Waiting for departure
              </p>
            )}
            {visit.status === "pending_approval" && (
              <p className="text-xs text-blue-600">
                Ready for final approval
              </p>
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
