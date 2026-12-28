"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw } from "lucide-react";

import { StateMessage } from "@/components/admin/user-display";
import LicenseDocumentCard from "@/components/profile/license-document-card";
import ProfileForm from "@/components/profile/profile-form";
import { Button } from "@/components/ui/button";
import { getProfile, getProfileErrorMessage, type Profile } from "@/lib/api/profile";
import { useSession } from "@/lib/auth-client";
import { fadeInVariants } from "@/lib/motion";

// Loads the signed-in user's profile and shows the form for it.
export default function ProfileSettings() {
  const { data: session, refetch } = useSession();
  const sessionUserId = session?.user.id;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!sessionUserId) return;

    let isCurrent = true;
    getProfile(sessionUserId).then(
      (result) => {
        if (isCurrent) setProfile(result);
      },
      (reason: unknown) => {
        if (isCurrent) {
          setError(getProfileErrorMessage(reason, "Could not load your profile. Please try again."));
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [sessionUserId, reloadCount]);

  function reload() {
    setError(null);
    setReloadCount((count) => count + 1);
  }

  function handleSaved(saved: Profile) {
    setProfile(saved);
    // The session holds the name and photo shown in the header.
    void refetch();
  }

  return (
    <section className="mx-auto w-full max-w-3xl" aria-label="Profile settings">
      <AnimatePresence mode="wait" initial={false}>
        {profile && sessionUserId ? (
          <motion.div key="form" variants={fadeInVariants} initial="hidden" animate="visible" exit="hidden">
            <ProfileForm profile={profile} sessionUserId={sessionUserId} onSaved={handleSaved} />
            {profile.doctor ? (
              <LicenseDocumentCard
                profile={profile}
                sessionUserId={sessionUserId}
                // Load the profile again: the application status may have changed.
                onChanged={() => setReloadCount((count) => count + 1)}
              />
            ) : null}
          </motion.div>
        ) : error ? (
          <StateMessage key="error" title="Could not load your profile" message={error}>
            <Button variant="outline" size="lg" className="mt-4" onClick={reload}>
              <RotateCw aria-hidden="true" />
              Retry
            </Button>
          </StateMessage>
        ) : (
          <StateMessage key="loading" title="Loading your profile" message="Please wait a moment." />
        )}
      </AnimatePresence>
    </section>
  );
}
