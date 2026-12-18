import React from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import PageTransition from "../../../components/PageTransition";
import { useAuth } from "../../../context/useAuth";

// Halaman di dashboard mentor
import DashboardHome from "./DashboardHome";
import ListOfMentees from "./ListOfMentees";
import GiveTask from "./GiveTask";
import MentoringSchedule from "./MentoringSchedule";
import ReviewReportsAndFeedback from "./Review Reports & Feedback";
import UploadMaterials from "./UploadMaterials";
import AnnouncementsMentor from "./AnnouncementsMentor";
import SettingsMentor from "./SettingsMentor";
import MentorClasses from "./MentorClasses";
import MentorExams from "./MentorExams";
import MentorChat from "./MentorChat";
import MaccalosLivePage from "../../Live/MaccalosLivePage";

const DashboardMentor = () => {
  const { role } = useAuth();

  return (
    <div className="flex min-h-screen bg-[#F5F4F0] text-stone-900 relative">
      {/* Subtle Atmospheric Background Image & Telemetry Grid */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      >
        <img
          src="/assets/maccalos-bg.jpg"
          alt=""
          className="w-full h-full object-cover object-center opacity-[0.04] dark:opacity-[0.16] transition-opacity duration-500"
        />
        <div className="hidden dark:block absolute inset-0 bg-gradient-to-br from-[#0B0C0E]/92 via-[#0B0C0E]/85 to-[#0B0C0E]/95" />
        <div
          className="hidden dark:block absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
      </div>

      {/* Sidebar Khusus Mentor */}
      <Sidebar role={role} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Navbar />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full min-w-0 max-w-[1440px] mx-auto">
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
        </main>
      </div>
    </div>
  );
};

export default DashboardMentor;
