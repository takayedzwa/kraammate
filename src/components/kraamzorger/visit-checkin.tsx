"use client";

import { useState } from "react";
import { Clock, Check, X, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useVisits, type Visit } from "@/hooks/use-visits";
import type { VisitStatus } from "@/types/database";
import { useToast } from "@/hooks/use-toast";

interface VisitCheckInProps {
  visit: Visit;
  role: "parent" | "kraamzorger";
  onVisitUpdate: () => void;
}

export function VisitCheckInOut({ visit, role, onVisitUpdate }: VisitCheckInProps) {
  const { toast } = useToast();
  const { recordArrival, recordDeparture, confirmArrival, confirmDeparture } = useVisits();

  const [showArrivalForm, setShowArrivalForm] = useState(false);
  const [showDepartureForm, setShowDepartureForm] = useState(false);
  const [arrivalTime, setArrivalTime] = useState("");
  const [departureTime, setDepartureTime] = useState("");

  // Get current time for default values
  const now = new Date();
  const currentTimeString = now.toISOString().slice(0, 16); // YYYY-MM-DDTHH:mm format

  const handleRecordArrival = async () => {
    if (!arrivalTime) {
      toast({
        title: "Time required",
        description: "Please enter the arrival time",
        variant: "destructive",
      });
      return;
    }

    try {
      await recordArrival(visit.id, new Date(arrivalTime).toISOString());
      setShowArrivalForm(false);
      setArrivalTime("");
      onVisitUpdate();
    } catch (error) {
      // Error already handled in hook
    }
  };

  const handleRecordDeparture = async () => {
    if (!departureTime) {
      toast({
        title: "Time required",
        description: "Please enter the departure time",
        variant: "destructive",
      });
      return;
    }

    const departureDate = new Date(departureTime);
    const arrivalDate = visit.arrival_time ? new Date(visit.arrival_time) : null;

    if (arrivalDate && departureDate < arrivalDate) {
      toast({
        title: "Invalid time",
        description: "Departure time must be after arrival time",
        variant: "destructive",
      });
      return;
    }

    try {
      await recordDeparture(visit.id, departureDate.toISOString());
      setShowDepartureForm(false);
      setDepartureTime("");
      onVisitUpdate();
    } catch (error) {
      // Error already handled in hook
    }
  };

  const formatTime = (dateString: string | null) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString();
  };

  const calculateDuration = () => {
    if (!visit.arrival_time || !visit.departure_time) return null;
    const arrival = new Date(visit.arrival_time);
    const departure = new Date(visit.departure_time);
    const minutes = Math.floor((departure.getTime() - arrival.getTime()) / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getStatusInfo = () => {
    switch (visit.status) {
      case "scheduled":
        return { label: "Scheduled", variant: "secondary" as const, color: "text-baby-600" };
      case "arrived":
        return { label: "Arrived - Awaiting Parent Confirmation", variant: "warning" as const, color: "text-amber-600" };
      case "arrival_confirmed":
        return { label: "Arrival Confirmed", variant: "success" as const, color: "text-green-600" };
      case "departed":
        return { label: "Departed - Awaiting Parent Confirmation", variant: "warning" as const, color: "text-amber-600" };
      case "departure_recorded":
        return { label: "Departure Recorded - Awaiting Confirmation", variant: "warning" as const, color: "text-amber-600" };
      case "pending_approval":
        return { label: "Pending Final Approval", variant: "default" as const, color: "text-blue-600" };
      case "approved":
        return { label: "Approved", variant: "success" as const, color: "text-green-600" };
      case "disputed":
        return { label: "Disputed", variant: "destructive" as const, color: "text-red-600" };
      case "cancelled":
        return { label: "Cancelled", variant: "secondary" as const, color: "text-baby-400" };
      default:
        return { label: visit.status, variant: "secondary" as const, color: "text-baby-600" };
    }
  };

  const statusInfo = getStatusInfo();
  const duration = calculateDuration();

  return (
    <Card className="border-2 border-baby-200">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Visit Time Tracking
          </span>
          <Badge variant={statusInfo.variant} className={statusInfo.color}>
            {statusInfo.label}
          </Badge>
        </CardTitle>
        <CardDescription>
          Record and confirm arrival/departure times for accurate billing
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Time Summary */}
        <div className="grid grid-cols-2 gap-4 p-4 bg-baby-50 rounded-xl">
          <div className="space-y-1">
            <p className="text-xs text-baby-500">Arrival Time</p>
            <p className="text-lg font-semibold text-baby-900">
              {formatTime(visit.arrival_time)}
            </p>
            {visit.arrival_confirmed_at && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <Check className="h-3 w-3" />
                Confirmed at {formatTime(visit.arrival_confirmed_at)}
              </p>
            )}
            {!visit.arrival_confirmed_at && visit.arrival_time && (
              <p className="text-xs text-amber-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Awaiting parent confirmation
              </p>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-xs text-baby-500">Departure Time</p>
            <p className="text-lg font-semibold text-baby-900">
              {formatTime(visit.departure_time)}
            </p>
            {visit.departure_confirmed_at && (
              <p className="text-xs text-green-600 flex items-center gap-1">
                <Check className="h-3 w-3" />
                Confirmed at {formatTime(visit.departure_confirmed_at)}
              </p>
            )}
            {!visit.departure_confirmed_at && visit.departure_time && (
              <p className="text-xs text-amber-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                Awaiting parent confirmation
              </p>
            )}
          </div>
        </div>

        {/* Duration Display */}
        {duration && (
          <div className="text-center p-4 bg-white rounded-xl border">
            <p className="text-sm text-baby-500">Total Duration</p>
            <p className="text-2xl font-bold text-baby-900">{duration}</p>
            {visit.actual_duration_minutes && (
              <p className="text-xs text-baby-600 mt-1">
                {Math.floor(visit.actual_duration_minutes / 60)} hours, {visit.actual_duration_minutes % 60} minutes
              </p>
            )}
          </div>
        )}

        {/* Kraamzorger Actions */}
        {role === "kraamzorger" && (
          <>
            {/* Record Arrival */}
            {!visit.arrival_time && visit.status === "scheduled" && (
              <div className="space-y-3">
                {showArrivalForm ? (
                  <div className="p-4 bg-baby-50 rounded-lg space-y-3">
                    <Label htmlFor="arrival-time">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        What time did you arrive?
                      </div>
                    </Label>
                    <input
                      id="arrival-time"
                      type="datetime-local"
                      value={arrivalTime || currentTimeString}
                      onChange={(e) => setArrivalTime(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-baby-200 bg-white px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowArrivalForm(false);
                          setArrivalTime("");
                        }}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleRecordArrival} className="flex-1">
                        <Check className="h-4 w-4 mr-2" />
                        Record Arrival
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button onClick={() => setShowArrivalForm(true)} className="w-full">
                    <Clock className="h-4 w-4 mr-2" />
                    Record Arrival
                  </Button>
                )}
              </div>
            )}

            {/* Record Departure */}
            {visit.arrival_time && !visit.departure_time &&
             (visit.status === "arrival_confirmed" || visit.status === "arrived") && (
              <div className="space-y-3">
                {showDepartureForm ? (
                  <div className="p-4 bg-baby-50 rounded-lg space-y-3">
                    <Label htmlFor="departure-time">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        What time are you leaving?
                      </div>
                    </Label>
                    <input
                      id="departure-time"
                      type="datetime-local"
                      value={departureTime || currentTimeString}
                      onChange={(e) => setDepartureTime(e.target.value)}
                      className="flex h-10 w-full rounded-md border border-baby-200 bg-white px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowDepartureForm(false);
                          setDepartureTime("");
                        }}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleRecordDeparture} className="flex-1">
                        <Check className="h-4 w-4 mr-2" />
                        Record Departure
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button onClick={() => setShowDepartureForm(true)} className="w-full">
                    <Clock className="h-4 w-4 mr-2" />
                    Record Departure
                  </Button>
                )}
              </div>
            )}
          </>
        )}

        {/* Parent Actions */}
        {role === "parent" && (
          <>
            {/* Confirm Arrival */}
            {visit.arrival_time && !visit.arrival_confirmed_at && (
              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 space-y-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-900">Confirm Arrival Time</p>
                    <p className="text-sm text-amber-700">
                      Kraamzorger arrived at{" "}
                      <span className="font-semibold">{formatTime(visit.arrival_time)}</span>
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        await confirmArrival(visit.id);
                        onVisitUpdate();
                      } catch (error) {
                        // Error handled in hook
                      }
                    }}
                    className="flex-1"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Dispute
                  </Button>
                  <Button
                    onClick={async () => {
                      try {
                        await confirmArrival(visit.id);
                        onVisitUpdate();
                      } catch (error) {
                        // Error handled in hook
                      }
                    }}
                    className="flex-1"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Confirm Arrival
                  </Button>
                </div>
              </div>
            )}

            {/* Confirm Departure */}
            {visit.departure_time && !visit.departure_confirmed_at &&
             visit.arrival_confirmed_at && (
              <div className="p-4 bg-amber-50 rounded-lg border border-amber-200 space-y-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-amber-900">Confirm Departure Time</p>
                    <p className="text-sm text-amber-700">
                      Kraamzorger left at{" "}
                      <span className="font-semibold">{formatTime(visit.departure_time)}</span>
                    </p>
                    {duration && (
                      <p className="text-xs text-amber-600 mt-1">
                        Total visit duration: <span className="font-medium">{duration}</span>
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      try {
                        await confirmDeparture(visit.id);
                        onVisitUpdate();
                      } catch (error) {
                        // Error handled in hook
                      }
                    }}
                    className="flex-1"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Dispute
                  </Button>
                  <Button
                    onClick={async () => {
                      try {
                        await confirmDeparture(visit.id);
                        onVisitUpdate();
                      } catch (error) {
                        // Error handled in hook
                      }
                    }}
                    className="flex-1"
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Confirm Departure
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
