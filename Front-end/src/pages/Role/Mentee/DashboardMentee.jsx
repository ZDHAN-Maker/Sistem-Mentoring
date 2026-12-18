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
  <div className="p-8 text-center font-mono text-xs uppercase tracking-wider text-stone-400">
    Memuat modul...
  </div>
);

const DashboardMentee = () => {
  return (
    <div className="flex min-h-screen bg-[#F5F4F0] text-stone-900 relative">
      <ConsoleBackdrop />

      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full min-w-0 max-w-[1440px] mx-auto">
          <PageTransition>
            <Suspense fallback={<PageSkeleton />}>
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
            </Suspense>
          </PageTransition>
        </main>
      </div>
    </div>
  );
};

export default DashboardMentee;
