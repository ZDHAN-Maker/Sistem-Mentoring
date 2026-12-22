import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import PageTransition from "../../../components/PageTransition";
import ConsoleBackdrop from "../../../components/ConsoleBackdrop";
import { useAuth } from "../../../context/useAuth";

const DashboardHome = lazy(() => import("./DashboardHome"));
const ListOfMentees = lazy(() => import("./ListOfMentees"));
const GiveTask = lazy(() => import("./GiveTask"));
const MentoringSchedule = lazy(() => import("./MentoringSchedule"));
const ReviewReportsAndFeedback = lazy(() => import("./Review Reports & Feedback"));
const UploadMaterials = lazy(() => import("./UploadMaterials"));
const AnnouncementsMentor = lazy(() => import("./AnnouncementsMentor"));
const SettingsMentor = lazy(() => import("./SettingsMentor"));
const MentorClasses = lazy(() => import("./MentorClasses"));
const MentorExams = lazy(() => import("./MentorExams"));
const MentorChat = lazy(() => import("./MentorChat"));
const MaccalosLivePage = lazy(() => import("../../Live/MaccalosLivePage"));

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

const DashboardMentor = () => {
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
                <Route path="/" element={<DashboardHome />} />
                <Route path="/mentees" element={<ListOfMentees />} />
                <Route path="/classes" element={<MentorClasses />} />
                <Route path="/tasks" element={<GiveTask />} />
                <Route path="/exams" element={<MentorExams />} />
                <Route path="/live" element={<MaccalosLivePage />} />
                <Route path="/live/:roomCode" element={<MaccalosLivePage />} />
                <Route path="/schedules" element={<MentoringSchedule />} />
                <Route path="/reports" element={<ReviewReportsAndFeedback />} />
                <Route path="/materials" element={<UploadMaterials />} />
                <Route path="/chat" element={<MentorChat />} />
                <Route path="/announcements" element={<AnnouncementsMentor />} />
                <Route path="/settings" element={<SettingsMentor />} />
              </Routes>
            </PageTransition>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default DashboardMentor;
