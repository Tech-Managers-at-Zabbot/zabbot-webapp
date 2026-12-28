/* eslint-disable @next/next/no-img-element */
"use client";
import UserDashboardFooter from "@/components/dashboard/UserDashboardFooter";
import UserDashboardNav from "@/components/dashboard/UserDashboardNav";
import AuthGuard from "@/components/security/AuthGuard";
import React, { useEffect, useState } from "react";
import GetInTouch from "@/components/dashboard/GetInTouch";
import { Alerts } from "next-alert";
import { Providers } from "@/components/Providers";
import { usePathname } from "next/navigation";

const Layout = ({ children }: { children: React.ReactNode }) => {
  const [timeSunMoonLink, setTimeSunMoonLink] = useState<string | null>(null);
  const pathname = usePathname();
  const hideTimeArtwork = pathname === "/user-dashboard" || pathname === "/user-dashboard/lessons" || pathname === "/user-dashboard/steps";

  useEffect(() => {
    const currentTime = new Date();
    const hours = currentTime.getHours();

    if (hours >= 1 && hours < 12) {
      // Morning: 1 AM to 12 PM
      setTimeSunMoonLink("/userDashboard/morning-sun.svg");
    } else if (hours >= 12 && hours < 18) {
      // Afternoon: 12 PM to 6 PM
      setTimeSunMoonLink("/userDashboard/afternoon-sun.svg");
    } else {
      // Night: 6 PM to 1 AM
      setTimeSunMoonLink("/userDashboard/moon.svg");
    }
  }, []);

  return (
    <AuthGuard isAdmin={false}>
      <Providers>
        <div className="flex flex-col min-h-screen">
          <div className={`flex-1 min-h-screen`}>
            <UserDashboardNav />
            <main style={{ flex: 1 }} className="relative">
              <div className="relative">
                {!hideTimeArtwork && (
                <section
                  className="
        absolute top-[80px] 
        md:top-[100px]
        right-6       // default: small screens
        sm:right-6    // small screens
        md:left-auto md:right-16  // medium screens
        lg:right-20               // large screens
        max-w-screen-2xl
      "
                  style={{ zIndex: 1 }}
                >
                  {timeSunMoonLink && (
                    <img
                      src={timeSunMoonLink}
                      alt="image of the sun/moon"
                      width={120}
                    />
                  )}
                </section>
                )}
                {children}
              </div>
            </main>

            <GetInTouch />
            <UserDashboardFooter />
          </div>
        </div>
        <div className="custom-alerts">
          <Alerts position="top-left" direction="left" timer={6000} />
        </div>
      </Providers>
    </AuthGuard>
  );
};

export default Layout;
