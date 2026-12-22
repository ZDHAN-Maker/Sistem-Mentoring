import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import PageTransition from "../../../components/PageTransition";
import ConsoleBackdrop from "../../../components/ConsoleBackdrop";
import { useAuth } from "../../../context/useAuth";

const DashboardHomeAdmin = lazy(() => import("./DashboardHomeAdmin"));
const PairingAdmin = lazy(() => import("./PairingAdmin"));
const ListOfMentees = lazy(() => import("./ListOfMentees"));
const LearningActivities = lazy(() => import("./LearningActivities"));
const SubscriptionPlansAdmin = lazy(() => import("./SubscriptionPlansAdmin"));
const ProgressReportAdmin = lazy(() => import("./ProgressReportAdmin"));
const TutoringScheduleAdmin = lazy(() => import("./TutoringScheduleAdmin"));
const SettingsAdmin = lazy(() => import("./SettingsAdmin"));
const AnnouncementsAdmin = lazy(() => import("./AnnouncementsAdmin"));

const PageSkeleton = () => (
  <div className="space-y-4 py-6 animate-maccalos-fade-up">
    <div className="h-28 rounded-2xl bg-white border border-stone-200/80 animate-pulse" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="h-24 rounded-2xl bg-white border border-stone-200/80 animate-pulse" />
      <div className="h-24 rounded-2xl bg-white border border-stone-200/80 animate-pulse" />
      <div className="h-24 rounded-2xl bg-white border border-stone-200/80 animate-pulse" />
    </div>
  </div>
);

const DashboardAdmin = () => {
  const { role } = useAuth();

  return (
    <div className="flex h-dvh overflow-hidden bg-[#F5F4F0] text-stone-900 relative">
      <ConsoleBackdrop />

      <Sidebar role={role} />

      <div
        data-maccalos-scroll="true"
        className="flex-1 flex flex-col min-w-0 h-dvh overflow-y-scroll overflow-x-hidden maccalos-console-scroll relative z-10"
      >
        <Navbar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full min-w-0 max-w-[1440px] mx-auto">
          <Suspense fallback={<PageSkeleton />}>
            <PageTransition>
              <Routes>
                <Route path="/" element={<DashboardHomeAdmin />} />
                <Route path="/pairings" element={<PairingAdmin />} />
                <Route path="/users" element={<ListOfMentees />} />
                <Route path="/mentees" element={<ListOfMentees />} />
                <Route path="/learning-activities" element={<LearningActivities />} />
                <Route path="/plans" element={<SubscriptionPlansAdmin />} />
                <Route path="/reports" element={<ProgressReportAdmin />} />
                <Route path="/schedules" element={<TutoringScheduleAdmin />} />
                <Route path="/announcements" element={<AnnouncementsAdmin />} />
                <Route path="/notifications" element={<AnnouncementsAdmin />} />
                <Route path="/settings" element={<SettingsAdmin />} />
              </Routes>
            </PageTransition>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default DashboardAdmin;
