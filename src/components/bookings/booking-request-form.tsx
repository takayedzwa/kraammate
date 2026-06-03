"use client";

import { useState } from "react";
import { Calendar, Clock, Euro, FileText, Baby } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface BookingRequestFormProps {
  kraamzorgerId: string;
  kraamzorgerName: string;
  hourlyRate?: number;
  babyOptions?: Array<{ id: string; name: string }>;
  onSubmitSuccess?: () => void;
}

export function BookingRequestForm({
  kraamzorgerId,
  kraamzorgerName,
  hourlyRate,
  babyOptions,
  onSubmitSuccess,
}: BookingRequestFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    babyId: babyOptions?.[0]?.id || "",
    startDate: "",
    endDate: "",
    parentNotes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const userResponse = await fetch("/api/auth/session");
      const userData = await userResponse.json();
      const userId = userData.user?.id;

      if (!userId) {
        toast({
          title: "Not authenticated",
          description: "Please sign in to create a booking",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch("/api/kraamzorger/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          kraamzorgerId,
          babyId: formData.babyId,
          startDate: formData.startDate,
          endDate: formData.endDate,
          hourlyRate: hourlyRate || 35,
          parentNotes: formData.parentNotes,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create booking");
      }

      toast({
        title: "Booking request sent",
        description: `${kraamzorgerName} will review your request`,
        variant: "success",
      });

      setFormData({
        babyId: babyOptions?.[0]?.id || "",
        startDate: "",
        endDate: "",
        parentNotes: "",
      });

      onSubmitSuccess?.();
    } catch (error) {
      toast({
        title: "Failed to send booking request",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate estimated cost
  const calculateEstimate = () => {
    if (!formData.startDate || !formData.endDate) return null;

    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const hours = days * 8; // Assuming 8 hours per day
    const cost = hours * (hourlyRate || 35);

    return { days, hours, cost };
  };

  const estimate = calculateEstimate();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request Booking</CardTitle>
        <CardDescription>
          Send a booking request to {kraamzorgerName}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Baby Selection */}
          {babyOptions && babyOptions.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="baby">
                <div className="flex items-center gap-2">
                  <Baby className="h-4 w-4" />
                  Select Baby
                </div>
              </Label>
              <select
                id="baby"
                className="flex h-10 w-full rounded-md border border-baby-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-baby-500"
                value={formData.babyId}
                onChange={(e) => setFormData({ ...formData, babyId: e.target.value })}
                required
              >
                {babyOptions.map((baby) => (
                  <option key={baby.id} value={baby.id}>
                    {baby.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start-date">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Start Date
                </div>
              </Label>
              <Input
                id="start-date"
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-date">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  End Date
                </div>
              </Label>
              <Input
                id="end-date"
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                required
              />
            </div>
          </div>

          {/* Estimate */}
          {estimate && (
            <div className="p-4 bg-baby-50 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-baby-600">Duration</span>
                <span className="font-medium">{estimate.days} days</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-baby-600">Estimated hours</span>
                <span className="font-medium">{estimate.hours} hours</span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t">
                <span className="text-baby-600 flex items-center gap-1">
                  <Euro className="h-3 w-3" />
                  Estimated cost
                </span>
                <span className="font-bold text-baby-900">€{estimate.cost}</span>
              </div>
              <p className="text-xs text-baby-500 pt-1">
                Based on {hourlyRate || 35}/hour. Final cost depends on actual hours worked.
              </p>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Notes (optional)
              </div>
            </Label>
            <Textarea
              id="notes"
              placeholder="Share any specific needs, expectations, or questions..."
              value={formData.parentNotes}
              onChange={(e) => setFormData({ ...formData, parentNotes: e.target.value })}
              rows={4}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Sending request..." : "Send Booking Request"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
