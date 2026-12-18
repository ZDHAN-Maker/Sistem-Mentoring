import React from "react";
import { Routes, Route } from "react-router-dom";
import Sidebar from "../../../components/Sidebar";   
import Navbar from "../../../components/Navbar";     
import PageTransition from "../../../components/PageTransition";
import { useAuth } from "../../../context/useAuth";

// Sub-halaman Admin
import DashboardHomeAdmin from "./DashboardHomeAdmin";
import PairingAdmin from "./PairingAdmin";
import ListOfMentees from "./ListOfMentees";
import LearningActivities from "./LearningActivities";
import SubscriptionPlansAdmin from "./SubscriptionPlansAdmin";
import ProgressReportAdmin from "./ProgressReportAdmin";
import TutoringScheduleAdmin from "./TutoringScheduleAdmin";
import SettingsAdmin from "./SettingsAdmin";
import AnnouncementsAdmin from "./AnnouncementsAdmin";

const DashboardAdmin = () => {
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

      {/* Sidebar khusus Admin */}
      <Sidebar role={role} />

      {/* Konten Utama */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Navbar */}
        <Navbar />

        {/* Dynamic Sub-page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full min-w-0 max-w-[1440px] mx-auto">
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
        </main>
      </div>
    </div>
  );
};

export default DashboardAdmin;
