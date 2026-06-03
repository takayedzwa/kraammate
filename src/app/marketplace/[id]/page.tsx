"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Star, Languages, Calendar, Clock, BadgeCheck, Mail, Phone, Award, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { BookingRequestForm } from "@/components/bookings/booking-request-form";

interface KraamzorgerProfile {
  id: string;
  full_name: string;
  avatar_url?: string;
  bio?: string;
  years_experience: number;
  languages: string[];
  verification_status: string;
  verification_date?: string;
  night_care_available: boolean;
  specializations?: string[];
  city?: string;
  hourly_rate?: number;
  certifications?: Array<{ name: string; date: string; issuing_body: string }>;
  average_rating?: number;
  review_count?: number;
  reviews?: Array<{
    id: string;
    rating: number;
    review_text?: string;
    parent_name?: string;
    created_at: string;
  }>;
}

const languageLabels: Record<string, string> = {
  nl: "Dutch",
  en: "English",
  de: "German",
  fr: "French",
  es: "Spanish",
};

const specializationLabels: Record<string, string> = {
  premature: "Premature Babies",
  twins: "Twins/Multiples",
  special_needs: "Special Needs",
  breastfeeding: "Breastfeeding Support",
  sleep_training: "Sleep Training",
  postpartum: "Postpartum Care",
};

export default function KraamzorgerPublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const [profile, setProfile] = useState<KraamzorgerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [babyOptions, setBabyOptions] = useState<Array<{ id: string; name: string }>>([]);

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
    const fetchProfile = async () => {
      try {
        const response = await fetch(`/api/marketplace/${params.id}`);
        if (!response.ok) throw new Error("Profile not found");
        const data = await response.json();
        setProfile(data);
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchProfile();
    }
  }, [params.id]);

  useEffect(() => {
    if (isContactModalOpen) {
      fetchBabies();
    }
  }, [isContactModalOpen]);

  if (loading) {
    return (
      <div className="min-h-screen bg-baby-50 flex items-center justify-center">
        <div className="text-center">
          <div className="h-16 w-16 border-4 border-baby-200 border-t-baby-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-baby-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-baby-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle>Profile Not Found</CardTitle>
            <CardDescription>
              This kraamzorger profile could not be found or may have been removed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/marketplace">
              <Button className="w-full">Back to Search</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const initials = profile.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-baby-50 pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-baby-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/marketplace">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-semibold text-baby-900">Kraamzorger Profile</h1>
              <p className="text-sm text-baby-500">{profile.full_name}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Profile Header */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              <Avatar className="h-24 w-24 mx-auto md:mx-0">
                <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                <AvatarFallback className="bg-baby-100 text-baby-700 font-semibold text-xl">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                  <h2 className="text-2xl font-bold text-baby-900">{profile.full_name}</h2>
                  {profile.verification_status === "verified" && (
                    <BadgeCheck className="h-6 w-6 text-blue-500" />
                  )}
                </div>
                <div className="flex items-center justify-center md:justify-start gap-4 text-baby-600 mb-3">
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium">
                      {profile.average_rating?.toFixed(1) || "New"}
                    </span>
                    {profile.review_count !== undefined && (
                      <span>({profile.review_count} reviews)</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap justify-center md:justify-start gap-2 mb-4">
                  {profile.city && (
                    <Badge variant="outline" className="gap-1">
                      <MapPin className="h-3 w-3" />
                      {profile.city}
                    </Badge>
                  )}
                  <Badge variant="outline" className="gap-1">
                    <Calendar className="h-3 w-3" />
                    {profile.years_experience} years experience
                  </Badge>
                  {profile.night_care_available && (
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" />
                      Night care
                    </Badge>
                  )}
                </div>
                <Button onClick={() => setIsContactModalOpen(true)} className="w-full md:w-auto">
                  <Mail className="h-4 w-4 mr-2" />
                  Request Booking
                </Button>
              </div>
              {profile.hourly_rate && (
                <div className="text-center md:text-right">
                  <p className="text-sm text-baby-500">Hourly rate</p>
                  <p className="text-2xl font-bold text-baby-900">€{profile.hourly_rate}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabs for Details */}
        <Tabs defaultValue="about" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="about">About</TabsTrigger>
            <TabsTrigger value="expertise">Expertise</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
          </TabsList>

          <TabsContent value="about" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>About Me</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-baby-700 whitespace-pre-line">{profile.bio}</p>
              </CardContent>
            </Card>

            {profile.certifications && profile.certifications.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Certifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {profile.certifications.map((cert, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-baby-50 rounded-lg">
                      <Award className="h-5 w-5 text-baby-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-baby-900">{cert.name}</p>
                        <p className="text-sm text-baby-600">{cert.issuing_body}</p>
                        {cert.date && (
                          <p className="text-xs text-baby-500">
                            Issued: {new Date(cert.date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="expertise" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Languages className="h-5 w-5" />
                  Languages
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {profile.languages.map((lang) => (
                    <Badge key={lang} variant="secondary">
                      {languageLabels[lang] || lang}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {profile.specializations && profile.specializations.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="h-5 w-5" />
                    Specializations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {profile.specializations.map((spec) => (
                      <Badge key={spec} variant="outline">
                        {specializationLabels[spec] || spec}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="reviews" className="space-y-4">
            {profile.reviews && profile.reviews.length > 0 ? (
              <div className="space-y-3">
                {profile.reviews.map((review) => (
                  <Card key={review.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 bg-baby-100 rounded-full flex items-center justify-center">
                            <span className="text-xs font-semibold text-baby-700">
                              {review.parent_name?.charAt(0).toUpperCase() || "P"}
                            </span>
                          </div>
                          <div>
                            <p className="font-medium text-baby-900">{review.parent_name || "Parent"}</p>
                            <div className="flex items-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3 w-3 ${
                                    i < review.rating
                                      ? "fill-yellow-400 text-yellow-400"
                                      : "text-baby-200"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-baby-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.review_text && (
                        <p className="text-sm text-baby-700">{review.review_text}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-baby-600">
                  No reviews yet
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="availability" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Availability</CardTitle>
                <CardDescription>
                  Contact to check specific dates and discuss your needs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setIsContactModalOpen(true)} className="w-full">
                  Request Booking
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* Contact Modal with Booking Form */}
      {isContactModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-end mb-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsContactModalOpen(false)}
                className="text-white hover:text-white"
              >
                Close
              </Button>
            </div>
            <BookingRequestForm
              kraamzorgerId={profile.id}
              kraamzorgerName={profile.full_name}
              hourlyRate={profile.hourly_rate}
              babyOptions={babyOptions}
              onSubmitSuccess={() => {
                setIsContactModalOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
