"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Mail, Phone, LogOut, Edit2, Check, X, Star, Briefcase, DollarSign, Globe, Award, MapPin, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { useKraamzorger } from "@/hooks/use-kraamzorger";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Link from "next/link";

const languageOptions = [
  { value: "nl", label: "Dutch" },
  { value: "en", label: "English" },
  { value: "de", label: "German" },
  { value: "fr", label: "French" },
  { value: "es", label: "Spanish" },
];

const specializationOptions = [
  { value: "premature", label: "Premature Babies" },
  { value: "twins", label: "Twins/Multiples" },
  { value: "special_needs", label: "Special Needs" },
  { value: "breastfeeding", label: "Breastfeeding Support" },
  { value: "sleep_training", label: "Sleep Training" },
  { value: "postpartum", label: "Postpartum Care" },
];

export default function KraamzorgerProfilePage() {
  const router = useRouter();
  const { user, profile: userProfile, signOut, updateProfile: updateBaseProfile } = useAuth();
  const { profile, loading, updateProfile } = useKraamzorger(user?.id);
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    bio: "",
    hourly_rate: 0,
    years_experience: 0,
    languages: [] as string[],
    specializations: [] as string[],
    night_care_available: false,
  });

  // Sync form data with profile
  useEffect(() => {
    if (profile && userProfile) {
      setFormData({
        full_name: profile.full_name || userProfile.full_name || "",
        phone: userProfile.phone || "",
        bio: profile.bio || "",
        hourly_rate: profile.hourly_rate || 35,
        years_experience: profile.years_experience || 0,
        languages: profile.languages || [],
        specializations: profile.specializations || [],
        night_care_available: profile.night_care_available || false,
      });
    }
  }, [profile, userProfile]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    toast({
      title: "Signed out",
      description: "You have been successfully signed out",
    });
  };

  const handleUpdateProfile = async () => {
    try {
      // Update base profile
      await updateBaseProfile({
        full_name: formData.full_name,
        phone: formData.phone,
      });

      // Update kraamzorger profile
      await updateProfile({
        bio: formData.bio,
        hourly_rate: formData.hourly_rate,
        years_experience: formData.years_experience,
        languages: formData.languages,
        specializations: formData.specializations,
        night_care_available: formData.night_care_available,
      });

      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your kraamzorger profile has been updated successfully",
        variant: "success",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Failed to update profile",
        variant: "destructive",
      });
    }
  };

  const toggleLanguage = (lang: string) => {
    setFormData((prev) => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter((l) => l !== lang)
        : [...prev.languages, lang],
    }));
  };

  const toggleSpecialization = (spec: string) => {
    setFormData((prev) => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter((s) => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="h-12 w-12 rounded-full border-4 border-baby-200 border-t-baby-500 animate-spin mx-auto mb-4" />
          <p className="text-baby-600">Loading...</p>
        </div>
      </div>
    );
  }

  const verificationStatus = profile?.verification_status || "pending";

  return (
    <div className="min-h-screen bg-baby-50 pb-24 safe-bottom">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-baby-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-baby-900">My Profile</h1>
              <p className="text-sm text-baby-600">Manage your kraamzorger profile</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)}>
                {isEditing ? <X className="h-4 w-4 mr-2" /> : <Edit2 className="h-4 w-4 mr-2" />}
                {isEditing ? "Cancel" : "Edit"}
              </Button>
              {isEditing && (
                <Button onClick={handleUpdateProfile} size="sm">
                  <Check className="h-4 w-4 mr-2" />
                  Save
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* Verification Status */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Verification Status</CardTitle>
            <CardDescription>Your professional verification status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Badge
                variant={
                  verificationStatus === "verified"
                    ? "success"
                    : verificationStatus === "suspended"
                    ? "destructive"
                    : "secondary"
                }
                className="px-4 py-2 text-sm"
              >
                {verificationStatus === "verified" && <Check className="h-3 w-3 mr-1" />}
                {verificationStatus === "verified"
                  ? "Verified"
                  : verificationStatus === "suspended"
                  ? "Suspended"
                  : "Pending Verification"}
              </Badge>
              {verificationStatus === "verified" && (
                <span className="text-sm text-baby-600">
                  Verified on {profile?.verification_date ? new Date(profile.verification_date).toLocaleDateString() : "N/A"}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Personal Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
            <CardDescription>Your contact details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="full-name">Full Name</Label>
                {isEditing ? (
                  <Input
                    id="full-name"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="Enter your full name"
                  />
                ) : (
                  <p className="text-baby-900 font-medium">
                    {profile?.full_name || userProfile?.full_name || "Not set"}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="flex items-center gap-2 text-baby-900 font-medium">
                  <Mail className="h-4 w-4 text-baby-500" />
                  {userProfile?.email || "Not set"}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                {isEditing ? (
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Enter your phone number"
                  />
                ) : (
                  <div className="flex items-center gap-2 text-baby-900 font-medium">
                    <Phone className="h-4 w-4 text-baby-500" />
                    {userProfile?.phone || "Not set"}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              Professional Information
            </CardTitle>
            <CardDescription>Your experience and rates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                {isEditing ? (
                  <Textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    placeholder="Tell parents about yourself..."
                    rows={4}
                  />
                ) : (
                  <p className="text-baby-900">{profile?.bio || "No bio yet"}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="hourly-rate" className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Hourly Rate (€)
                </Label>
                {isEditing ? (
                  <Input
                    id="hourly-rate"
                    type="number"
                    value={formData.hourly_rate}
                    onChange={(e) => setFormData({ ...formData, hourly_rate: parseFloat(e.target.value) || 0 })}
                    step="0.01"
                  />
                ) : (
                  <p className="text-baby-900 font-medium">€{profile?.hourly_rate?.toFixed(2) || "0.00"}/hour</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="experience" className="flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  Years of Experience
                </Label>
                {isEditing ? (
                  <Select
                    value={formData.years_experience.toString()}
                    onValueChange={(value) => setFormData({ ...formData, years_experience: parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Just starting</SelectItem>
                      <SelectItem value="1">1+ years</SelectItem>
                      <SelectItem value="3">3+ years</SelectItem>
                      <SelectItem value="5">5+ years</SelectItem>
                      <SelectItem value="10">10+ years</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-baby-900 font-medium">{profile?.years_experience || 0} years</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Languages */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Languages
            </CardTitle>
            <CardDescription>Languages you speak</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {languageOptions.map((lang) => (
                <Badge
                  key={lang.value}
                  variant={isEditing && formData.languages.includes(lang.value) ? "default" : "outline"}
                  className={`cursor-pointer py-2 px-3 ${
                    !isEditing && formData.languages.includes(lang.value) ? "bg-baby-500 text-white" : ""
                  }`}
                  onClick={() => isEditing && toggleLanguage(lang.value)}
                >
                  {lang.label}
                </Badge>
              ))}
              {!isEditing && formData.languages.length === 0 && (
                <p className="text-baby-500 text-sm">No languages selected</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Specializations */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              Specializations
            </CardTitle>
            <CardDescription>Areas of expertise</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {specializationOptions.map((spec) => (
                <Badge
                  key={spec.value}
                  variant={isEditing && formData.specializations.includes(spec.value) ? "default" : "outline"}
                  className={`cursor-pointer py-2 px-3 ${
                    !isEditing && formData.specializations.includes(spec.value) ? "bg-baby-500 text-white" : ""
                  }`}
                  onClick={() => isEditing && toggleSpecialization(spec.value)}
                >
                  {spec.label}
                </Badge>
              ))}
              {!isEditing && formData.specializations.length === 0 && (
                <p className="text-baby-500 text-sm">No specializations selected</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Availability Settings */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Service Options
            </CardTitle>
            <CardDescription>Additional services you offer</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-baby-50 rounded-lg">
              <div>
                <Label htmlFor="night-care" className="cursor-pointer font-medium">
                  Night Care Available
                </Label>
                <p className="text-xs text-baby-500">Offer overnight care services</p>
              </div>
              {isEditing ? (
                <Switch
                  id="night-care"
                  checked={formData.night_care_available}
                  onCheckedChange={(checked) => setFormData({ ...formData, night_care_available: checked })}
                />
              ) : (
                <Badge variant={formData.night_care_available ? "default" : "secondary"}>
                  {formData.night_care_available ? "Available" : "Not Available"}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Quick Links</CardTitle>
            <CardDescription>Manage your kraamzorger business</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/kraamzorger/dashboard" className="block">
                <Card className="card-hover cursor-pointer">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-purple-100 flex items-center justify-center">
                        <User className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-baby-900">Dashboard</p>
                        <p className="text-xs text-baby-600">Overview</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/kraamzorger/availability" className="block">
                <Card className="card-hover cursor-pointer">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-blue-100 flex items-center justify-center">
                        <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-semibold text-baby-900">Availability</p>
                        <p className="text-xs text-baby-600">Calendar</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/kraamzorger/bookings" className="block">
                <Card className="card-hover cursor-pointer">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-green-100 flex items-center justify-center">
                        <Check className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-baby-900">Bookings</p>
                        <p className="text-xs text-baby-600">Requests</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/kraamzorger/visits" className="block">
                <Card className="card-hover cursor-pointer">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-amber-100 flex items-center justify-center">
                        <svg className="h-5 w-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-semibold text-baby-900">Visits</p>
                        <p className="text-xs text-baby-600">Track time</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Sign Out */}
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Account</CardTitle>
            <CardDescription>Sign out of your account</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleSignOut} variant="destructive" className="w-full">
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-baby-100 safe-bottom">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-around py-2">
            <Link href="/kraamzorger/dashboard" className="flex flex-col items-center p-2 text-baby-600">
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
            <Link href="/kraamzorger/bookings" className="flex flex-col items-center p-2 text-baby-600">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs mt-1">Bookings</span>
            </Link>
            <Link href="/kraamzorger/profile" className="flex flex-col items-center p-2 text-baby-500 bg-baby-50 rounded-lg">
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
