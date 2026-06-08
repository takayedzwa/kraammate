"use client";

import { useState } from "react";
import { Calendar, Clock, Euro, FileText, Baby, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";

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
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    babyIds: [] as string[],
    startDate: "",
    endDate: "",
    parentNotes: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const userId = user?.id;

      if (!userId) {
        toast({
          title: "Not authenticated",
          description: "Please sign in to create a booking",
          variant: "destructive",
        });
        return;
      }

      // Baby selection is optional - parents can book before baby is born
      // If no baby is selected, we'll pass null/empty to the API

      const response = await fetch("/api/kraamzorger/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          kraamzorgerId,
          babyIds: formData.babyIds.length > 0 ? formData.babyIds : null,
          startDate: formData.startDate,
          endDate: formData.endDate,
          hourlyRate: hourlyRate || 35,
          parentNotes: formData.parentNotes,
        }),
      });

      const contentType = response.headers.get("content-type");
      let result;

      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      } else {
        const text = await response.text();
        console.error("API returned non-JSON response:", text.substring(0, 500));
        throw new Error("Server returned an invalid response. Please check that the database tables exist.");
      }

      if (!response.ok) {
        throw new Error(result.error || "Failed to create booking");
      }

      toast({
        title: "Booking request sent",
        description: `${kraamzorgerName} will review your request`,
        variant: "success",
      });

      setFormData({
        babyIds: [],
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

  const toggleBaby = (babyId: string) => {
    setFormData((prev) => ({
      ...prev,
      babyIds: prev.babyIds.includes(babyId)
        ? prev.babyIds.filter((id) => id !== babyId)
        : [...prev.babyIds, babyId],
    }));
  };

  const selectedBabies = babyOptions?.filter((b) => formData.babyIds.includes(b.id)) || [];

  // Calculate estimated cost
  const calculateEstimate = () => {
    if (!formData.startDate || !formData.endDate) return null;

    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const hours = days * 8 * (formData.babyIds.length || 1); // More babies = more hours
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
        {!babyOptions || babyOptions.length === 0 ? (
          <div className="p-4 bg-baby-50 border border-baby-200 rounded-lg mb-4">
            <p className="text-sm text-baby-800 font-medium">Booking for an unborn baby?</p>
            <p className="text-xs text-baby-600 mt-1">
              That's perfectly fine! You can add the baby details after birth.
              For now, just select your expected care dates below.
            </p>
          </div>
        ) : null}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Baby Selection - Multi-select with checkboxes */}
          <div className="space-y-2">
            <Label>
              <div className="flex items-center gap-2">
                <Baby className="h-4 w-4" />
                Baby (optional)
              </div>
            </Label>
            {babyOptions && babyOptions.length > 0 ? (
              <>
                <div className="border border-baby-200 rounded-md p-2 max-h-48 overflow-y-auto">
                  <div className="space-y-1">
                    {babyOptions.map((baby) => (
                      <div
                        key={baby.id}
                        className={`flex items-center gap-3 p-2 rounded-md cursor-pointer transition-colors ${
                          formData.babyIds.includes(baby.id)
                            ? "bg-baby-100 text-baby-900"
                            : "hover:bg-baby-50"
                        }`}
                        onClick={() => toggleBaby(baby.id)}
                      >
                        <div
                          className={`h-4 w-4 rounded border flex items-center justify-center ${
                            formData.babyIds.includes(baby.id)
                              ? "bg-baby-500 border-baby-500"
                              : "border-baby-300"
                          }`}
                        >
                          {formData.babyIds.includes(baby.id) && (
                            <Check className="h-3 w-3 text-white" />
                          )}
                        </div>
                        <span className="text-sm">{baby.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {selectedBabies.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-2">
                    {selectedBabies.map((baby) => (
                      <Badge key={baby.id} variant="default" className="gap-1">
                        {baby.name}
                        <button
                          type="button"
                          onClick={() => toggleBaby(baby.id)}
                          className="ml-1 hover:text-white"
                        >
                          <Check className="h-3 w-3 rotate-45" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="border border-baby-200 rounded-md p-3">
                <div className="flex items-center gap-2 text-baby-600">
                  <Baby className="h-4 w-4" />
                  <span className="text-sm">Booking for unborn baby - details can be added later</span>
                </div>
              </div>
            )}
          </div>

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
                {formData.babyIds.length > 1 && (
                  <span className="block mt-1">
                    Multiplied by {formData.babyIds.length} babies.
                  </span>
                )}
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

          <Button
            type="submit"
            className="w-full"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Sending request..."
              : formData.babyIds.length === 0
              ? "Send Booking Request (Baby to be born)"
              : `Send Booking Request${formData.babyIds.length > 1 ? ` (${formData.babyIds.length} Babies)` : ""}`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
