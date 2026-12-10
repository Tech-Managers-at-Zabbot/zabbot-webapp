"use client";

import { useUser } from "@/contexts/UserContext";
import { useGetSingleUserData } from "@/services/generalApi/users/mutation";

// Display names must come from the same learner-scoped query as My Profile,
// not the login-time snapshot. Never display a response for another learner.
export function useCurrentLearnerFirstName(): string {
  const { userDetails } = useUser();
  const { data: profile } = useGetSingleUserData();
  const userId = userDetails?.id;
  const current = profile?.data;
  if (!userId || current?.id !== userId || typeof current?.firstName !== "string") {
    return "User";
  }
  return current.firstName.trim() || "User";
}
