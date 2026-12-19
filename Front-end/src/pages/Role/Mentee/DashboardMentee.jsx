import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import PageTransition from "../../../components/PageTransition";
import ConsoleBackdrop from "../../../components/ConsoleBackdrop";

const DashboardHome = lazy(() => import("./DashboardHome"));
const MyTasks = lazy(() => import("./MyTasks"));
const MyReports = lazy(() => import("./MyReports"));
const TutoringSchedule = lazy(() => import("./TutoringSchedule"));
const MyMentor = lazy(() => import("./MyMentor"));
const AnnouncementsMentee = lazy(() => import("./AnnouncementsMentee"));
const StudentPortal = lazy(() => import("./StudentPortalMentee"));
const LearningActivities = lazy(() => import("./LearningActivities"));
const SettingsMentee = lazy(() => import("./SettingsMentee"));
const MyCertificates = lazy(() => import("./MyCertificates"));
const MenteeChat = lazy(() => import("./MenteeChat"));
const MenteeExams = lazy(() => import("./MenteeExams"));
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

const DashboardMentee = () => {
  return (
    <div className="flex h-dvh overflow-hidden bg-[#F5F4F0] text-stone-900 relative">
      <ConsoleBackdrop />

      <Sidebar />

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
                <Route path="/tasks" element={<MyTasks />} />
                <Route path="/exams" element={<MenteeExams />} />
                <Route path="/live" element={<MaccalosLivePage />} />
                <Route path="/live/:roomCode" element={<MaccalosLivePage />} />
                <Route path="/reports" element={<MyReports />} />
                <Route path="/certificates" element={<MyCertificates />} />
                <Route path="/schedule" element={<TutoringSchedule />} />
                <Route path="/mentor" element={<MyMentor />} />
                <Route path="/chat" element={<MenteeChat />} />
                <Route path="/announcements" element={<AnnouncementsMentee />} />
                <Route path="/student-portal" element={<StudentPortal />} />
                <Route path="/learning-activities" element={<LearningActivities />} />
                <Route path="/settings" element={<SettingsMentee />} />
              </Routes>
            </PageTransition>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default DashboardMentee;
