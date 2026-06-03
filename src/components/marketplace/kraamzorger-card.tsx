"use client";

import { MapPin, Star, Languages, Calendar, Clock, BadgeCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";

export interface KraamzorgerCardData {
  id: string;
  full_name: string;
  avatar_url?: string;
  bio?: string;
  years_experience: number;
  languages: string[];
  verification_status: string;
  night_care_available: boolean;
  specializations?: string[];
  city?: string;
  distance_km?: number;
  average_rating?: number;
  review_count?: number;
  hourly_rate?: number;
}

const languageLabels: Record<string, string> = {
  nl: "Dutch",
  en: "English",
  de: "German",
  fr: "French",
  es: "Spanish",
};

export function KraamzorgerCard({ profile }: { profile: KraamzorgerCardData }) {
  const initials = profile.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
      <Link href={`/marketplace/${profile.id}`}>
        <CardContent className="p-4 space-y-4">
          {/* Header */}
          <div className="flex items-start gap-3">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
              <AvatarFallback className="bg-baby-100 text-baby-700 font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-baby-900 truncate">{profile.full_name}</h3>
                {profile.verification_status === "verified" && (
                  <BadgeCheck className="h-4 w-4 text-blue-500 flex-shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-1 text-sm text-baby-600">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium">
                  {profile.average_rating?.toFixed(1) || "New"}
                </span>
                {profile.review_count !== undefined && (
                  <span className="text-baby-400">({profile.review_count})</span>
                )}
              </div>
            </div>
          </div>

          {/* Location */}
          {(profile.city || profile.distance_km !== undefined) && (
            <div className="flex items-center gap-2 text-sm text-baby-600">
              <MapPin className="h-4 w-4" />
              <span>
                {profile.city}
                {profile.distance_km !== undefined && (
                  <span> • {profile.distance_km} km away</span>
                )}
              </span>
            </div>
          )}

          {/* Experience */}
          <div className="flex items-center gap-4 text-sm text-baby-600">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              <span>{profile.years_experience} years exp.</span>
            </div>
            {profile.night_care_available && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>Night care</span>
              </div>
            )}
          </div>

          {/* Languages */}
          {profile.languages.length > 0 && (
            <div className="flex items-start gap-2">
              <Languages className="h-4 w-4 text-baby-500 mt-0.5" />
              <div className="flex flex-wrap gap-1">
                {profile.languages.slice(0, 4).map((lang) => (
                  <Badge key={lang} variant="outline" className="text-xs">
                    {languageLabels[lang] || lang}
                  </Badge>
                ))}
                {profile.languages.length > 4 && (
                  <Badge variant="outline" className="text-xs">
                    +{profile.languages.length - 4}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Specializations */}
          {profile.specializations && profile.specializations.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {profile.specializations.slice(0, 3).map((spec) => (
                <Badge key={spec} variant="secondary" className="text-xs">
                  {spec}
                </Badge>
              ))}
              {profile.specializations.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{profile.specializations.length - 3}
                </Badge>
              )}
            </div>
          )}

          {/* Bio snippet */}
          {profile.bio && (
            <p className="text-sm text-baby-600 line-clamp-2">{profile.bio}</p>
          )}

          {/* Rate */}
          {profile.hourly_rate && (
            <div className="pt-2 border-t">
              <p className="text-sm text-baby-500">
                From <span className="font-semibold text-baby-900">€{profile.hourly_rate}/hour</span>
              </p>
            </div>
          )}
        </CardContent>
      </Link>
    </Card>
  );
}
