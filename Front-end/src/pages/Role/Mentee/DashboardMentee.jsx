// src/pages/Role/Mentee/DashboardMentee.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import PageTransition from "../../../components/PageTransition";
import ConsoleBackdrop from "../../../components/ConsoleBackdrop";

// Import komponen halaman
import DashboardHome from "./DashboardHome";
import MyTasks from "./MyTasks";
import MyReports from "./MyReports";
import TutoringSchedule from "./TutoringSchedule";
import MyMentor from "./MyMentor";
import AnnouncementsMentee from "./AnnouncementsMentee";
import StudentPortal from "./StudentPortalMentee";
import LearningActivities from "./LearningActivities";
import SettingsMentee from "./SettingsMentee";
import MyCertificates from "./MyCertificates";
import MenteeChat from "./MenteeChat";
import MenteeExams from "./MenteeExams";
import MaccalosLivePage from "../../Live/MaccalosLivePage";

const DashboardMentee = () => {
  return (
    <div className="flex min-h-screen bg-[#F5F4F0] text-stone-900 relative">
      <ConsoleBackdrop />

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Navbar */}
        <Navbar />

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full min-w-0 max-w-[1440px] mx-auto">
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
        </main>
      </div>
    </div>
  );
};

export default DashboardMentee;