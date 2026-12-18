"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  Users2,
  CalendarDays,
  LineChart,
  FileSpreadsheet,
  Settings,
  LogOut,
  Bell,
  HelpCircle,
  Search,
  Plus,
  FileDown,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  Download,
  CheckCircle,
  FileText,
  Clock,
  UserCheck2,
  Bookmark,
  BookOpen,
  Menu,
  X,
  Edit,
  Trash2
} from "lucide-react";
import { Section, Report, TimetableSlot, Timetable, INITIAL_SECTIONS, INITIAL_REPORTS, INITIAL_TIMETABLES } from "@/lib/mockData";
import { initializeApp, getApps, getApp, deleteApp } from "firebase/app";
import { getAuth, createUserWithEmailAndPassword, signOut } from "firebase/auth";

const secondaryFirebaseConfig = {
  apiKey: "AIzaSyC1MHbTQQ91rP8Y10nAxvS8NYhdDeCT5wQ",
  authDomain: "attendease-f3028.firebaseapp.com",
  projectId: "attendease-f3028",
  storageBucket: "attendease-f3028.firebasestorage.app",
  messagingSenderId: "492168573581",
  appId: "1:492168573581:web:3c8c93cb4bddd74bed68c4"
};

const registerFirebaseUser = async (emailLower: string, pass: string) => {
  const appName = `mentor-reg-${Date.now()}`;
  let tempApp;
  try {
    tempApp = initializeApp(secondaryFirebaseConfig, appName);
    const tempAuth = getAuth(tempApp);
    await createUserWithEmailAndPassword(tempAuth, emailLower, pass);
    await signOut(tempAuth);
  } catch (error: any) {
    console.error("Secondary app registration error: ", error);
    if (error?.code === "auth/email-already-in-use") {
      console.log("User already exists in Firebase Auth, skipping creation.");
    } else {
      throw error;
    }
  } finally {
    if (tempApp) {
      try {
        await deleteApp(tempApp);
      } catch (err) {
        console.error("Failed to delete temp Firebase app:", err);
      }
    }
  }
};

interface HODProps {
  onLogout: () => void;
  globalSections: Section[];
  setGlobalSections: React.Dispatch<React.SetStateAction<Section[]>>;
  globalReports: Report[];
  setGlobalReports: React.Dispatch<React.SetStateAction<Report[]>>;
  globalTimetables?: Timetable[];
  setGlobalTimetables?: React.Dispatch<React.SetStateAction<Timetable[]>>;
}

export default function HODDashboard({
  onLogout,
  globalSections,
  setGlobalSections,
  globalReports,
  setGlobalReports,
  globalTimetables = INITIAL_TIMETABLES,
  setGlobalTimetables
}: HODProps) {
  const [activeTab, setActiveTab] = useState<"Dashboard" | "Sections" | "Analytics">("Dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [reportType, setReportType] = useState("Monthly Attendance Overview");
  const [academicSec, setAcademicSec] = useState("CS-A 3rd Year");
  const [isGenerating, setIsGenerating] = useState(false);

  // Modals state
  const [showRenameTimetable, setShowRenameTimetable] = useState(false);
  const [renameTimetableName, setRenameTimetableName] = useState("");
  const [showCreateTimetable, setShowCreateTimetable] = useState(false);
  const [newTimetableName, setNewTimetableName] = useState("");
  const [showCreateSection, setShowCreateSection] = useState(false);
  const [newSecName, setNewSecName] = useState("");
  const [newSecDesc, setNewSecDesc] = useState("");
  const [newSecMentor, setNewSecMentor] = useState("");
  const [newSecMentorEmail, setNewSecMentorEmail] = useState("");
  const [newSecPassword, setNewSecPassword] = useState("");
  const [newSecCount, setNewSecCount] = useState(60);

  // Edit section state variables
  const [showEditSection, setShowEditSection] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [editSecName, setEditSecName] = useState("");
  const [editSecDesc, setEditSecDesc] = useState("");
  const [editSecMentor, setEditSecMentor] = useState("");
  const [editSecMentorEmail, setEditSecMentorEmail] = useState("");
  const [editSecPassword, setEditSecPassword] = useState("");
  const [editSecCount, setEditSecCount] = useState(60);
  const [editSecStatus, setEditSecStatus] = useState<"Active" | "Pending" | "Critical">("Active");
  const [editSecAvgAttendance, setEditSecAvgAttendance] = useState(85.0);

  const [showAssignSectionsModal, setShowAssignSectionsModal] = useState(false);
  const [selectedSectionIdsToAssign, setSelectedSectionIdsToAssign] = useState<string[]>([]);
  const [balancing, setBalancing] = useState(false);
  const [balancerSuccess, setBalancerSuccess] = useState(false);

  // Pagination for Reports
  const [reportsPage, setReportsPage] = useState(1);

  // Toast notification state
  const [showOverallAttendanceCard, setShowOverallAttendanceCard] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning"; visible: boolean } | null>(null);

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    setToast({ message, type, visible: true });
    setTimeout(() => {
      setToast(prev => prev && prev.message === message ? { ...prev, visible: false } : prev);
    }, 3500);
  };

  // Custom Confirmation Dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({ title, message, onConfirm });
  };

  const [activeTimetableId, setActiveTimetableId] = useState<string>("tt-def");
  
  // Synchronized derived timetable state (avoids cascading render warnings)
  const activeTimetableObj = globalTimetables.find(t => t.id === activeTimetableId) || globalTimetables[0] || INITIAL_TIMETABLES[0];
  const timetable = activeTimetableObj.slots;

  const updateTimetable = (newSlots: TimetableSlot[]) => {
    if (setGlobalTimetables) {
      setGlobalTimetables(prev => prev.map(t => 
        t.id === activeTimetableObj.id ? { ...t, slots: newSlots } : t
      ));
    }
  };

  const checkIsBreak = (name?: string, period?: number) => {
    if (period === 4) return true;
    if (!name) return false;
    const n = name.toLowerCase();
    return n.includes("lunch") || n.includes("recess") || n.includes("break");
  };

  const getPeriodDisplayNumber = (slot: TimetableSlot, list: TimetableSlot[]) => {
    if (checkIsBreak(slot.name, slot.period)) {
      return null;
    }
    let count = 0;
    for (const s of list) {
      if (!checkIsBreak(s.name, s.period)) {
        count++;
      }
      if (s.period === slot.period) {
        return count;
      }
    }
    return count;
  };

  const getPeriodDisplayName = (slot: TimetableSlot, list: TimetableSlot[]) => {
    if (slot.name) return slot.name;
    const num = getPeriodDisplayNumber(slot, list);
    if (num === null) return "Break";
    return `Period ${num}`;
  };

  // Manual Timetable Slot editing & inserting state
  const [showEditSlotModal, setShowEditSlotModal] = useState(false);
  const [showPeriodConfigModal, setShowPeriodConfigModal] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<number>(1);
  const [selectedPeriodName, setSelectedPeriodName] = useState<string>("");
  const [selectedTimeLabel, setSelectedTimeLabel] = useState("09:00 AM");
  const [selectedDay, setSelectedDay] = useState<"Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday">("Monday");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");

  const [showAddPeriodModal, setShowAddPeriodModal] = useState(false);
  const [showGeneratePeriodsModal, setShowGeneratePeriodsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [bulkPeriodCount, setBulkPeriodCount] = useState(6);
  const [bulkStartTime, setBulkStartTime] = useState("09:00");
  const [bulkPeriodDuration, setBulkPeriodDuration] = useState(60);
  const [newPeriodName, setNewPeriodName] = useState("");
  const [newPeriodTime, setNewPeriodTime] = useState("");
  const [insertAfterPeriod, setInsertAfterPeriod] = useState<number | "end">("end");
  const [targetPeriodCount, setTargetPeriodCount] = useState<number>(6);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleClearTimetable = () => {
    triggerConfirm(
      "Clear Department Timetable?",
      "Are you sure you want to clear all slots in the department timetable ledger? This will empty the schedule.",
      () => {
        const cleared = Array.from({ length: timetable.length }, (_, i) => ({
          period: i + 1,
          time: i === 0 ? "09:00 AM" : i === 1 ? "10:00 AM" : i === 2 ? "11:00 AM" : i === 3 ? "12:00 PM" : i === 4 ? "02:00 PM" : "03:00 PM",
          days: {}
        }));
        updateTimetable(cleared);
        showToast("Department timetable cleared. Start inserting slots manually!", "info");
      }
    );
  };

  const handleResetTimetable = () => {
    triggerConfirm(
      "Reset Timetable Template?",
      "Are you sure you want to restore the default university schedule template?",
      () => {
        updateTimetable([]);
        showToast("Timetable restored to empty.", "success");
      }
    );
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updated = timetable.map(slot => {
      if (slot.period === selectedPeriod) {
        const daysCopy = { ...slot.days };
        if (selectedSubject.trim() === "") {
          delete daysCopy[selectedDay];
        } else {
          daysCopy[selectedDay] = {
            subject: selectedSubject.trim(),
            teacher: selectedTeacher.trim() || "Unassigned",
            room: selectedRoom.trim() || undefined
          };
        }
        return {
          ...slot,
          time: selectedTimeLabel,
          days: daysCopy
        };
      }
      return slot;
    });

    const periodExists = timetable.some(s => s.period === selectedPeriod);
    if (!periodExists) {
      const newSlot: TimetableSlot = {
        period: selectedPeriod,
        time: selectedTimeLabel,
        days: {
          [selectedDay]: {
            subject: selectedSubject.trim() || "Unassigned Class",
            teacher: selectedTeacher.trim() || "Unassigned",
            room: selectedRoom.trim() || undefined
          }
        }
      };
      const completeList = [...timetable, newSlot].sort((a, b) => a.period - b.period);
      updateTimetable(completeList);
    } else {
      updateTimetable(updated);
    }

    setShowEditSlotModal(false);
    showToast("Timetable slot configured successfully!", "success");
  };

  const handleSavePeriodConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = timetable.map(slot => {
      if (slot.period === selectedPeriod) {
        return {
          ...slot,
          name: selectedPeriodName,
          time: selectedTimeLabel
        };
      }
      return slot;
    });
    updateTimetable(updated);
    setShowPeriodConfigModal(false);
    showToast(`Period configured successfully.`, "success");
  };

  const handleDeletePeriod = () => {
    const updated = timetable.filter(slot => slot.period !== selectedPeriod);
    updateTimetable(updated);
    setShowPeriodConfigModal(false);
    showToast(`Period deleted successfully.`, "success");
  };

  const handleAddPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    let newTimetable = [...timetable];
    
    // Sort array by period ID safely to find max
    const maxPeriod = newTimetable.length > 0 ? Math.max(...newTimetable.map(s => s.period)) : 0;
    const newPeriodId = maxPeriod + 1;
    
    const newSlot = {
      period: newPeriodId,
      name: newPeriodName,
      time: newPeriodTime,
      days: {}
    };

    if (insertAfterPeriod === "end") {
      newTimetable.push(newSlot);
    } else {
      const idx = newTimetable.findIndex(s => s.period === insertAfterPeriod);
      if (idx !== -1) {
        newTimetable.splice(idx + 1, 0, newSlot);
      } else {
        newTimetable.push(newSlot);
      }
    }

    updateTimetable(newTimetable);
    setShowAddPeriodModal(false);
    showToast(`Added new period: ${newPeriodName || "Period " + newPeriodId}`, "success");
    setNewPeriodName("");
    setNewPeriodTime("");
    setInsertAfterPeriod("end");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (timetable.length > 0) {
      if (!confirm("This will overwrite existing periods. Are you sure?")) return;
    }

    setIsImporting(true);
    
    // Simulate parsing the file
    setTimeout(() => {
      const parsedSlots: TimetableSlot[] = [
        { period: 1, name: "Period 1", time: "09:00 AM - 10:00 AM", days: { "Monday": { subject: "Mathematics", teacher: "Alice", room: "Room 101" }, "Tuesday": { subject: "Physics", teacher: "Bob", room: "Lab 1" } } },
        { period: 2, name: "Period 2", time: "10:00 AM - 11:00 AM", days: { "Monday": { subject: "Physics", teacher: "Bob", room: "Lab 1" }, "Tuesday": { subject: "Mathematics", teacher: "Alice", room: "Room 101" } } },
        { period: 3, name: "Lunch Break", time: "11:00 AM - 12:00 PM", days: {} },
        { period: 4, name: "Period 3", time: "12:00 PM - 01:00 PM", days: { "Wednesday": { subject: "Chemistry", teacher: "Charlie", room: "Lab 2" } } },
      ];
      updateTimetable(parsedSlots);
      setIsImporting(false);
      setShowImportModal(false);
      showToast(`Successfully imported timetable from ${file.name}`, "success");
    }, 2000);
  };

  const handleBulkGeneratePeriods = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if replacing existing slots
    if (timetable.length > 0) {
      if (!confirm("This will overwrite existing periods. Are you sure?")) return;
    }
    
    const newSlots: TimetableSlot[] = [];
    let currentTimeMs = new Date(`1970-01-01T${bulkStartTime}:00Z`).getTime();
    
    for (let i = 1; i <= bulkPeriodCount; i++) {
        // Calculate start and end time
        const startH = new Date(currentTimeMs).getUTCHours();
        const startM = new Date(currentTimeMs).getUTCMinutes();
        const ampm1 = startH >= 12 ? 'PM' : 'AM';
        const h1 = startH % 12 || 12;
        const startTimeStr = `${h1.toString().padStart(2, '0')}:${startM.toString().padStart(2, '0')} ${ampm1}`;

        currentTimeMs += bulkPeriodDuration * 60000;
        
        const endH = new Date(currentTimeMs).getUTCHours();
        const endM = new Date(currentTimeMs).getUTCMinutes();
        const ampm2 = endH >= 12 ? 'PM' : 'AM';
        const h2 = endH % 12 || 12;
        const endTimeStr = `${h2.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')} ${ampm2}`;
        
        newSlots.push({
            period: i,
            name: `Period ${i}`,
            time: `${startTimeStr} - ${endTimeStr}`,
            days: {}
        });
    }
    
    updateTimetable(newSlots);
    setShowGeneratePeriodsModal(false);
    showToast(`Generated ${bulkPeriodCount} periods successfully.`, "success");
  };

  const handlePeriodChange = (val: number) => {
    setSelectedPeriod(val);
    const existing = timetable.find(slot => slot.period === val);
    if (existing) {
      setSelectedTimeLabel(existing.time || "09:00 AM");
    } else {
      setSelectedTimeLabel("09:00 AM");
    }
  };

  // Handler: Add new Section
  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecName || !newSecMentor) return;

    let emailToUse = newSecMentorEmail.trim();
    if (!emailToUse) {
      const emailName = newSecMentor.toLowerCase().replace(/^(dr|prof|mr|ms|mrs)\.?\s+/g, "").split(" ")[0] || "custom";
      emailToUse = `mentor.${emailName}@prgc.edu`;
    }

    if (newSecPassword.trim()) {
      try {
        showToast(`Registering mentor credentials for ${emailToUse}...`, "info");
        await registerFirebaseUser(emailToUse, newSecPassword.trim());
        showToast("Mentor account created in Firebase Authentication.", "success");
      } catch (err: any) {
        showToast(`Auth Register: ${err.message || err}`, "warning");
      }
    }

    const freshSec: Section = {
      id: `sec-${newSecName.toLowerCase().replace(/\s+/g, "-")}`,
      name: newSecName,
      description: newSecDesc || "Computer Science Department",
      mentor: newSecMentor,
      mentorEmail: emailToUse,
      studentsCount: Number(newSecCount) || 50,
      status: "Active",
      avgAttendance: 85.0
    };

    setGlobalSections((prev) => [freshSec, ...prev]);
    setShowCreateSection(false);
    setNewSecName("");
    setNewSecDesc("");
    setNewSecMentor("");
    setNewSecMentorEmail("");
    setNewSecPassword("");
    setNewSecCount(60);
  };

  // Handler: Open edit section modal
  const handleOpenEditSection = (section: Section) => {
    setEditingSection(section);
    setEditSecName(section.name);
    setEditSecDesc(section.description);
    setEditSecMentor(section.mentor);
    setEditSecMentorEmail(section.mentorEmail || "");
    setEditSecPassword("");
    setEditSecCount(section.studentsCount);
    setEditSecStatus(section.status);
    setEditSecAvgAttendance(section.avgAttendance);
    setShowEditSection(true);
  };

  // Handler: Save edited Section
  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection || !editSecName || !editSecMentor) return;

    let emailToUse = editSecMentorEmail.trim();
    if (!emailToUse) {
      const emailName = editSecMentor.toLowerCase().replace(/^(dr|prof|mr|ms|mrs)\.?\s+/g, "").split(" ")[0] || "custom";
      emailToUse = `mentor.${emailName}@prgc.edu`;
    }

    if (editSecPassword.trim()) {
      try {
        showToast(`Updating/registering mentor credentials for ${emailToUse}...`, "info");
        await registerFirebaseUser(emailToUse, editSecPassword.trim());
        showToast("Mentor credentials registered in Firebase Authentication.", "success");
      } catch (err: any) {
        showToast(`Auth Register: ${err.message || err}`, "warning");
      }
    }

    setGlobalSections((prev) =>
      prev.map((s) => {
        if (s.id === editingSection.id) {
          return {
            ...s,
            name: editSecName,
            description: editSecDesc,
            mentor: editSecMentor,
            mentorEmail: emailToUse,
            studentsCount: Number(editSecCount),
            status: editSecStatus,
            avgAttendance: Number(editSecAvgAttendance)
          };
        }
        return s;
      })
    );
    setShowEditSection(false);
    setEditingSection(null);
    setEditSecPassword("");
    showToast("Section details updated successfully.", "success");
  };

  // Handler: Delete Section
  const handleDeleteSection = (sectionId: string, sectionName: string) => {
    triggerConfirm(
      "Remove Academic Section?",
      `Are you sure you want to permanently delete the section "${sectionName}"? This action cannot be undone.`,
      () => {
        setGlobalSections((prev) => prev.filter((s) => s.id !== sectionId));
        showToast(`Section "${sectionName}" has been removed.`, "warning");
      }
    );
  };

  // Handler: Run workload balancer auto-assign
  const handleAutoAssign = () => {
    setBalancing(true);
    setTimeout(() => {
      setBalancing(false);
      setGlobalSections((prev) =>
        prev.map((s) => {
          if (s.mentor === "Not Assigned") {
            return { ...s, mentor: "Dr. Grace Hopper", status: "Active" };
          }
          return s;
        })
      );
      setBalancerSuccess(true);
      setTimeout(() => setBalancerSuccess(false), 3000);
    }, 2000);
  };

  // Handler: Generate Report
  const handleGenerateReport = (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);

    setTimeout(() => {
      setIsGenerating(false);
      const isPdf = reportType.includes("Overview") || reportType.includes("Shortage");
      const codeName = reportType.replace(/\s+/g, "_") + "_" + academicSec.replace(/\s+/g, "-") + (isPdf ? ".pdf" : ".xlsx");

      const freshRep: Report = {
        id: `rep-${Date.now()}`,
        name: codeName,
        type: reportType,
        generatedDate: "Just now",
        range: "01 Oct - 31 Oct",
        status: "Completed",
        format: isPdf ? "PDF" : "Excel"
      };

      setGlobalReports((prev) => [freshRep, ...prev]);
      showToast("Successfully compiled academic registry logs and added report file to recent catalog!", "success");
    }, 1500);
  };

  // Search filter
  const filteredSections = globalSections.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.mentor.toLowerCase().includes(searchQuery.toLowerCase())
  );


  return (
    <div className="flex bg-[#f8f9fb] min-h-screen text-[#191c1e] w-full">
      {/* Sidebar Backdrop for Mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-35 lg:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed left-0 top-0 h-full w-[260px] bg-[#24389c] text-white flex flex-col py-6 z-40 shadow-xl transition-transform duration-300 lg:translate-x-0 ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {/* Close Button for Mobile */}
        <button
          onClick={() => setIsSidebarOpen(false)}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white lg:hidden transition-all"
          aria-label="Close Sidebar"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="px-6 mb-8 select-none">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shadow-lg">
              <span className="text-[#24389c] font-black text-lg">AE</span>
            </div>
            <div>
              <h1 className="font-sans text-lg font-black text-white m-0">AttendEase</h1>
              <p className="font-sans text-[10px] text-indigo-200 uppercase tracking-widest m-0 leading-tight">HOD Admin Suite</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {[
            { id: "Dashboard", label: "HOD Overview", icon: LayoutDashboard },
            { id: "Sections", label: "Section Management", icon: Users2 },
            { id: "Analytics", label: "Attendance Analytics", icon: LineChart }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id as any);
                  setIsSidebarOpen(false); // Close sidebar on mobile item click
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-semibold transition-all duration-200 ${
                  activeTab === item.id
                    ? "bg-white text-[#24389c] shadow-sm border-l-4 border-emerald-600"
                    : "text-indigo-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="px-4 mt-auto pt-4 border-t border-white/10 space-y-1">
          <button
            onClick={() => {
              showToast("Loading Master Settings Module...", "info");
              setIsSidebarOpen(false);
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-medium text-indigo-100 hover:bg-white/10 hover:text-white transition-all text-left"
          >
            <Settings className="w-4 h-4" />
            Suite Settings
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-medium text-indigo-100 hover:bg-white/10 hover:text-white transition-all text-left"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Panel Canvas */}
      <main className="flex-1 lg:ml-[260px] ml-0 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#c5c5d4] flex items-center justify-between px-4 sm:px-8 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 mr-1 rounded-lg hover:bg-slate-100 transition-colors lg:hidden"
              aria-label="Open Sidebar"
            >
              <Menu className="w-5 h-5 text-slate-700" />
            </button>
            <h2 className="font-sans text-sm sm:text-lg font-bold text-[#24389c] m-0">AttendEase</h2>
            <div className="h-6 w-px bg-[#c5c5d4] hidden md:block" />
            <span className="font-sans text-xs text-slate-500 font-semibold hidden md:inline uppercase tracking-wider text-slate-400">
              HOD - Computer Science Dept
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative max-w-xs hidden lg:block">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Search metrics &amp; catalogs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-1.5 bg-[#f3f4f6] border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-[#24389c] focus:bg-white text-xs w-60 transition-all font-sans"
              />
            </div>
            <button className="p-2 rounded-full hover:bg-slate-100 transition-all">
              <Bell className="w-5 h-5 text-slate-600" />
            </button>
            <div className="h-8 w-px bg-[#c5c5d4]" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden border border-[#c5c5d4] relative">
                <Image
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBN8esnjnZNrOCxmHIGPrViRBoKiUenJnxrriBI7GoTfNrIFleFzr0Fa1etgdFisy3269fKopSoZquc9QDDTl9JFEd12tGTVVcl1hposnjGTqLNhkciDZbyRktp-cve7XdOA39o2vFS-3_JxCLhzl8lZGsONOV-15P31cZeS_UpTe26X9Ny5i_jW7z56Tghq4l0hwAnGoZesChO5bBdVXYw6_rzIv6Sor9k8HyiU7Bl1V5Hv1ejZROIwL1fnBrmtMxVvBh_l8vHrD4"
                  alt="HOD Profile Face Picture"
                  fill
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="hidden lg:block">
                <p className="font-sans text-xs font-bold text-[#191c1e] m-0 leading-tight">Dr. Robert Chen</p>
                <p className="font-sans text-[10px] text-slate-500 m-0">Department Head</p>
              </div>
            </div>
          </div>
        </header>

        {/* Global Auto-Assign workload balancer status banner */}
        <AnimatePresence>
          {balancerSuccess && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-emerald-600 text-white text-center py-3.5 text-xs font-sans font-bold shadow-lg"
            >
              Academic Mentor workload auto-balanced! Empty slots successfully assigned to vacant classrooms.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Core Content Container */}
        <section className="p-8 space-y-6 max-w-7xl mx-auto w-full">

          {/* TAB 1: GENERAL OVERVIEW */}
          {activeTab === "Dashboard" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="font-sans text-xl font-bold text-[#24389c] m-0">Academic Core dashboard</h3>
                  <p className="font-sans text-xs text-slate-500 m-0">Real time statistics overview for CS department</p>
                </div>
                <div className="text-xs text-slate-400 font-sans">Last updated: Today, 12:05 PM</div>
              </div>

              {/* Roster Top Cards */}
              {showOverallAttendanceCard && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    {
                      label: "Overall Attendance",
                      val: "84.2%",
                      sub: <span className="text-[10px] text-slate-400 block mt-1">Consistency: High</span>,
                      icon: LineChart,
                      col: "text-amber-600 bg-amber-50"
                    }
                  ].map((tc, index) => {
                    const Icon = tc.icon;
                    return (
                      <div key={index} className="bg-white border rounded-xl p-5 shadow-sm flex flex-col justify-between min-h-[120px] transition-all hover:shadow-md relative group">
                        <div className="flex justify-between items-start w-full">
                          <div>
                            <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">{tc.label}</span>
                            <h4 className="text-2xl font-black text-slate-800 mt-1 m-0">{tc.val}</h4>
                          </div>
                          <div className={`p-2.5 rounded-lg ${tc.col}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                        </div>
                        <div className="w-full mt-auto pt-2">
                          {tc.sub}
                        </div>
                        
                        <button
                          onClick={() => {
                            setShowOverallAttendanceCard(false);
                            showToast("Deleted card: Overall Attendance", "warning");
                          }}
                          className="absolute top-2 right-2 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                          title="Delete card"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Section performance logs (Left Cards) */}
                <div className="lg:col-span-2 bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="px-6 py-4 bg-slate-50 border-b border-[#c5c5d4] flex justify-between items-center">
                      <span className="font-sans text-xs font-bold text-slate-700 m-0 uppercase tracking-widest block">Recent Section Performance</span>
                      <button
                        onClick={() => setActiveTab("Sections")}
                        className="text-xs text-[#24389c] font-bold hover:underline"
                      >
                        View All Sections
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {globalSections.slice(0, 4).map((s, idx) => (
                        <div key={`${s.id}-${idx}`} className="px-6 py-3.5 flex justify-between items-center hover:bg-slate-50/50">
                          <div>
                            <strong className="text-xs font-bold text-[#191c1e] block">{s.name}</strong>
                            <span className="text-[10px] text-slate-400 capitalize">{s.description} · Mentor: {s.mentor}</span>
                          </div>
                          <div className="flex items-center gap-6">
                            <span className="font-mono text-xs font-bold text-slate-700">{s.avgAttendance}% Avg</span>
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                s.avgAttendance >= 85
                                  ? "bg-emerald-50 text-[#006c49]"
                                  : s.avgAttendance >= 75
                                  ? "bg-[#ffddb8] text-amber-800"
                                  : "bg-[#ffdad6] text-[#ba1a1a]"
                              }`}
                            >
                              {s.avgAttendance >= 85 ? "Excellent" : s.avgAttendance >= 75 ? "Average" : "Critical"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t bg-slate-50/20 text-center text-xs text-slate-400">
                    Showing top active classrooms for Semester VII
                  </div>
                </div>

                {/* HOD Quick actions right sidebar menu panel */}
                <div className="bg-white border border-[#c5c5d4] p-6 rounded-xl shadow-sm flex flex-col justify-between">
                  <div>
                    <h4 className="font-sans text-xs font-bold text-slate-500 uppercase tracking-widest m-0 mb-4">Quick Department Actions</h4>
                    <div className="space-y-2.5">
                      <button
                        onClick={() => setShowCreateSection(true)}
                        className="w-full flex items-center justify-between p-3 border rounded-lg hover:border-[#24389c] text-[#24389c] font-sans text-xs font-bold text-left hover:bg-indigo-50/30 transition-all cursor-pointer group"
                      >
                        Create Academic Section
                        <Plus className="w-4 h-4 shrink-0 group-hover:rotate-90 transition-all font-bold" />
                      </button>
                      <button
                        onClick={() => {
                          showToast("Exporting overall classes attendance registers as XML Spreadsheet...", "info");
                        }}
                        className="w-full flex items-center justify-between p-3 border rounded-lg hover:border-[#24389c] text-indigo-700 font-sans text-xs font-bold text-left hover:bg-indigo-50/30 transition-all cursor-pointer"
                      >
                        Export Attendance Catalog
                        <FileDown className="w-4 h-4 shrink-0" />
                      </button>
                      <button
                        onClick={() => {
                          showToast("Alerting all Class Mentors with pending register submissions...", "warning");
                        }}
                        className="w-full flex items-center justify-between p-3 border rounded-lg hover:border-[#24389c] text-[#006c49] font-sans text-xs font-bold text-left hover:bg-emerald-50/30 transition-all cursor-pointer"
                      >
                        Alert Pending Mentors
                        <Bell className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-lg text-xs tracking-wide text-slate-600 font-medium">
                    <span className="font-bold text-[#24389c] uppercase block tracking-wider mb-1">Live status logging:</span>
                    System healthy. All attendance logs securely backed up in enterprise autonomous college databases.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SECTIONS MANAGEMENT */}
          {activeTab === "Sections" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
                <div>
                  <h3 className="font-sans text-xl font-bold text-[#24389c] m-0">Department Section listings</h3>
                  <p className="font-sans text-xs text-slate-500 m-0">Cluster rosters and faculty assignments</p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    onClick={handleAutoAssign}
                    disabled={balancing}
                    className="px-4 py-2 hover:bg-amber-800 bg-amber-700 text-white font-sans text-xs font-bold rounded-lg shadow-sm tracking-wide disabled:opacity-70 inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4 animate-spin-slow text-[#ffddb8]" />
                    {balancing ? "Balancing classes..." : "Run Workload Balancer"}
                  </button>
                  <button
                    onClick={() => setShowCreateSection(true)}
                    className="px-4 py-2 bg-[#24389c] text-white font-sans text-xs font-bold rounded-lg shadow"
                  >
                    Create New Section Slot
                  </button>
                </div>
              </div>

              {/* Grid search catalog */}
              <div className="bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-4">
                  <span className="font-sans text-xs font-bold text-slate-700 m-0 uppercase tracking-widest block">Academic Sections List</span>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <Search className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search section catalogs..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#24389c] text-xs bg-white w-64"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f8f9fb] border-b border-[#c5c5d4]">
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider">Session Code Class</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider">Assigned Faculty Mentor</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Total Students</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider text-center">Average Attendance</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Actions Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSections.map((s, idx) => (
                        <tr key={`${s.id}-${idx}`} className="hover:bg-slate-50/50">
                          <td className="px-6 py-4">
                            <strong className="text-xs font-bold text-[#191c1e] block">{s.name}</strong>
                            <span className="text-[10px] text-slate-400 font-sans capitalize block">{s.description}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-700 text-xs shadow-sm">
                                {s.mentor !== "Not Assigned"
                                  ? s.mentor.split(" ").map((n) => n[0]).join("")
                                  : "?"}
                              </div>
                              <span
                                className={`font-sans text-xs font-semibold ${
                                  s.mentor === "Not Assigned" ? "text-red-600 italic font-bold" : "text-slate-800"
                                }`}
                              >
                                {s.mentor}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center font-mono text-xs font-bold text-slate-600">
                            {s.studentsCount} Pupils
                          </td>
                          <td className="px-6 py-4 text-center">
                            {s.mentor === "Not Assigned" ? (
                              <span className="text-xs text-slate-400 font-sans italic">Pending Assign</span>
                            ) : (
                              <span className="font-mono text-xs font-bold text-[#006c49]">
                                {s.avgAttendance}% Average
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  showToast(`Opening complete enrollment register for class: ${s.name}...`, "info");
                                }}
                                className="font-sans text-[11px] text-[#24389c] hover:bg-slate-100 border border-slate-200 px-2.5 py-1.5 font-bold uppercase transition rounded cursor-pointer"
                                title="Expand details"
                              >
                                View Register
                              </button>
                              <button
                                onClick={() => handleOpenEditSection(s)}
                                className="font-sans text-[11px] text-amber-700 hover:bg-amber-50 border border-amber-100 px-2.5 py-1.5 font-bold uppercase transition rounded flex items-center cursor-pointer"
                                title="Edit Section Details"
                              >
                                <Edit className="w-3.5 h-3.5 mr-1" />
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteSection(s.id, s.name)}
                                className="font-sans text-[11px] text-red-600 hover:bg-red-50 border border-red-100 px-2.5 py-1.5 font-bold uppercase transition rounded flex items-center cursor-pointer"
                                title="Remove Section"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}



          {/* TAB 4: ADVANCED ATTENDANCE ANALYTICS */}
          {activeTab === "Analytics" && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="font-sans text-xl font-bold text-[#24389c] m-0">Attendance Trend Analytics</h3>

              {/* 4 Analytics metrics Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Average Attendance</span>
                  <span className="text-3xl font-black text-[#191c1e] mt-1 block">88.4%</span>
                </div>
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Lateness rate</span>
                  <span className="text-3xl font-black text-red-600 mt-1 block">4.2%</span>
                </div>
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Low Attendance risk students</span>
                  <span className="text-3xl font-black text-[#24389c] mt-1 block">12%</span>
                </div>
                <div className="bg-white border rounded-xl p-5 shadow-sm">
                  <span className="font-sans text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Classes Completed</span>
                  <span className="text-3xl font-black text-[#006c49] mt-1 block">442 classes</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Bezier spline chart trend (Left & Center Columns) */}
                <div className="lg:col-span-2 bg-white border border-[#c5c5d4] p-6 rounded-xl shadow-sm space-y-4">
                  <h4 className="font-sans text-sm font-bold text-slate-800 uppercase tracking-widest m-0">Department Attendance Trend</h4>
                  <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest block">Monthly percentage actual fluctuation vs target</p>

                  <div className="h-60 rounded-xl border border-dashed p-4 relative flex flex-col justify-between">
                    {/* SVG Graphic spline */}
                    <div className="relative w-full h-36">
                      <svg viewBox="0 0 500 100" className="w-full h-full overflow-visible">
                        <line x1="0" y1="50" x2="500" y2="50" stroke="#757684" strokeDasharray="4 4" strokeWidth="1.5" />
                        <path
                          d="M0,80 Q100,20 200,60 T400,20 T500,40"
                          fill="none"
                          stroke="#24389c"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />
                        <circle cx="200" cy="60" r="4.5" fill="#24389c" stroke="white" strokeWidth="1.5" />
                        <circle cx="400" cy="20" r="4.5" fill="#006c49" stroke="white" strokeWidth="1.5" />
                      </svg>
                    </div>

                    <div className="flex justify-between font-sans text-[10px] font-bold text-slate-400 tracking-wider">
                      <span>JAN</span>
                      <span>MAR</span>
                      <span>MAY</span>
                      <span>JUL</span>
                      <span>SEP</span>
                      <span>NOV</span>
                    </div>
                  </div>
                </div>

                {/* Doughnut Attendance status breakdown */}
                <div className="bg-white border border-[#c5c5d4] p-6 rounded-xl shadow-sm space-y-4">
                  <h4 className="font-sans text-sm font-bold text-slate-800 uppercase tracking-widest m-0">Attendance Status Ratio</h4>

                  <div className="flex justify-center py-4">
                    <div className="relative w-32 h-32 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15.915" fill="none" stroke="#ba1a1a" strokeWidth="4" />
                        <circle
                          cx="18"
                          cy="18"
                          r="15.915"
                          fill="none"
                          stroke="#006c49"
                          strokeWidth="4"
                          strokeDasharray="88 12"
                          strokeDashoffset="0"
                        />
                      </svg>
                      <div className="absolute font-sans text-center">
                        <span className="block text-xl font-black text-slate-800">88.4%</span>
                        <span className="text-[9px] text-[#006c49] font-bold">Present Ratio</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 font-sans text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-[#006c49] font-semibold">● Active Present:</span>
                      <span className="font-mono font-bold">88.4%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#ba1a1a] font-semibold">● Absent rate:</span>
                      <span className="font-mono font-bold">7.6%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-amber-600 font-semibold">● Special Medical logs:</span>
                      <span className="font-mono font-bold">4.0%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </section>
      </main>

      {/* MODAL: CREATE SECTION DIALOG */}
      <AnimatePresence>
        {showCreateSection && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-3">Create Academic Section</h3>
              <form onSubmit={handleCreateSection} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Class Section Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS-C (Final Year)"
                    value={newSecName}
                    onChange={(e) => setNewSecName(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Course Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science Department"
                    value={newSecDesc}
                    onChange={(e) => setNewSecDesc(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Faculty Mentor</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Alicia Moore"
                    value={newSecMentor}
                    onChange={(e) => setNewSecMentor(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Mentor Google Email</label>
                    <input
                      type="email"
                      placeholder="e.g. mentor.alicia@gmail.com"
                      value={newSecMentorEmail}
                      onChange={(e) => setNewSecMentorEmail(e.target.value)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Create Login Password</label>
                    <input
                      type="password"
                      placeholder="Min 6 characters"
                      value={newSecPassword}
                      onChange={(e) => setNewSecPassword(e.target.value)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setShowCreateSection(false)}
                    className="px-4 py-2 text-slate-500 hover:bg-slate-150 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#24389c] text-white rounded hover:opacity-95 transition"
                  >
                    Create Section
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showEditSection && editingSection && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-3">Modify Academic Section</h3>
              <form onSubmit={handleSaveSection} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Class Section Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS-C (Final Year)"
                    value={editSecName}
                    onChange={(e) => setEditSecName(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Course Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Computer Science Department"
                    value={editSecDesc}
                    onChange={(e) => setEditSecDesc(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Faculty Mentor</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Alicia Moore"
                    value={editSecMentor}
                    onChange={(e) => setEditSecMentor(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Mentor Google Email</label>
                    <input
                      type="email"
                      placeholder="e.g. mentor.alicia@gmail.com"
                      value={editSecMentorEmail}
                      onChange={(e) => setEditSecMentorEmail(e.target.value)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Update/Set Password</label>
                    <input
                      type="password"
                      placeholder="Blank to leave unchanged"
                      value={editSecPassword}
                      onChange={(e) => setEditSecPassword(e.target.value)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Student Count</label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={200}
                      value={editSecCount}
                      onChange={(e) => setEditSecCount(Number(e.target.value))}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Avg Attendance (%)</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      step="0.1"
                      value={editSecAvgAttendance}
                      onChange={(e) => setEditSecAvgAttendance(Number(e.target.value))}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Section Status</label>
                  <select
                    value={editSecStatus}
                    onChange={(e) => setEditSecStatus(e.target.value as "Active" | "Pending" | "Critical")}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  >
                    <option value="Active">Active / On Track</option>
                    <option value="Pending">Pending / Watchlist</option>
                    <option value="Critical">Critical / Shortage ALERT</option>
                  </select>
                </div>

                <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditSection(false);
                      setEditingSection(null);
                    }}
                    className="px-4 py-2 text-slate-500 hover:bg-slate-150 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#24389c] text-white rounded hover:opacity-95 transition"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showImportModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Import Timetable</h3>
              <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
                From Excel or PDF
              </p>
              
              <div className="space-y-4">
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors">
                  {isImporting ? (
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-8 h-8 border-4 border-indigo-200 border-t-[#24389c] rounded-full animate-spin mb-3"></div>
                      <p className="text-xs font-bold text-slate-700">Extracting Schedule Details...</p>
                    </div>
                  ) : (
                    <>
                      <FileSpreadsheet className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                      <p className="text-xs text-slate-600 mb-4">Drag and drop your file here, or click to browse.</p>
                      <input
                        type="file"
                        accept=".pdf,.csv,.xls,.xlsx"
                        onChange={handleImportFile}
                        className="hidden"
                        id="file-upload"
                      />
                      <label 
                        htmlFor="file-upload"
                        className="px-4 py-2 bg-[#f3f4f6] text-[#24389c] text-xs font-bold rounded cursor-pointer hover:bg-indigo-50 border transition-colors inline-block"
                      >
                        Select File
                      </label>
                    </>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    disabled={isImporting}
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {showGeneratePeriodsModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Auto-Generate Periods</h3>
              <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
                Bulk Create Timetable Structure
              </p>
              
              <form onSubmit={handleBulkGeneratePeriods} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Number of Periods</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    required
                    value={bulkPeriodCount}
                    onChange={(e) => setBulkPeriodCount(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Start Time (24h)</label>
                    <input
                      type="time"
                      required
                      value={bulkStartTime}
                      onChange={(e) => setBulkStartTime(e.target.value)}
                      className="w-full p-2 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none h-10"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Duration (mins)</label>
                    <input
                      type="number"
                      min="5"
                      max="300"
                      required
                      value={bulkPeriodDuration}
                      onChange={(e) => setBulkPeriodDuration(Number(e.target.value))}
                      className="w-full p-2 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none h-10"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowGeneratePeriodsModal(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#24389c] text-white font-sans text-xs font-bold rounded-lg shadow-sm hover:bg-[#3f51b5] transition-colors"
                  >
                    Generate
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showAddPeriodModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Add New Period</h3>
              <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
                Customize Timetable Rows
              </p>
              
              <form onSubmit={handleAddPeriod} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Period Name (e.g. Lunch Break, Period 1)</label>
                  <input
                    type="text"
                    required
                    value={newPeriodName}
                    onChange={(e) => setNewPeriodName(e.target.value)}
                    placeholder="e.g. Lunch Break"
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Start Time (e.g. 01:00 PM)</label>
                  <input
                    type="text"
                    required
                    list="new-period-time-suggestion"
                    value={newPeriodTime}
                    onChange={(e) => setNewPeriodTime(e.target.value)}
                    placeholder="e.g. 01:00 PM"
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                  <datalist id="new-period-time-suggestion">
                    <option value="09:00 AM" />
                    <option value="10:00 AM" />
                    <option value="11:00 AM" />
                    <option value="12:00 PM" />
                    <option value="01:00 PM" />
                    <option value="02:00 PM" />
                    <option value="03:00 PM" />
                    <option value="04:00 PM" />
                  </datalist>
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Insert Position</label>
                  <select
                    value={insertAfterPeriod}
                    onChange={(e) => setInsertAfterPeriod(e.target.value === "end" ? "end" : Number(e.target.value))}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  >
                    <option value="end">Add to End</option>
                    {timetable.map((slot, index) => (
                      <option key={`${slot.period}-${index}`} value={slot.period}>
                        Insert after: {getPeriodDisplayName(slot, timetable)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddPeriodModal(false)}
                    className="font-sans text-xs text-slate-500 hover:bg-slate-100 px-4 py-2 rounded transition-all font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#24389c] hover:bg-[#3f51b5] text-white text-xs font-bold rounded-lg shadow-md transition-colors"
                  >
                    Add Period
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showPeriodConfigModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Row Configuration</h3>
              <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
                Period details
              </p>
              
              <form onSubmit={handleSavePeriodConfig} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Custom Name</label>
                  <input
                    type="text"
                    placeholder={`e.g. Period ${selectedPeriod}`}
                    value={selectedPeriodName}
                    onChange={(e) => setSelectedPeriodName(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Time Label</label>
                  <input
                    type="text"
                    required
                    list="time-labels-suggestion"
                    placeholder="e.g. 09:00 AM - 10:00 AM"
                    value={selectedTimeLabel}
                    onChange={(e) => setSelectedTimeLabel(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                  <datalist id="time-labels-suggestion">
                    {timetable.map((slot, i) => (
                      <option key={`suggestion-${i}`} value={slot.time || ""} />
                    ))}
                    <option value="09:00 AM - 10:00 AM" />
                    <option value="10:00 AM - 11:00 AM" />
                    <option value="11:00 AM - 12:00 PM" />
                    <option value="12:00 PM - 01:00 PM" />
                    <option value="01:00 PM - 02:00 PM" />
                    <option value="02:00 PM - 03:00 PM" />
                    <option value="03:00 PM - 04:00 PM" />
                    <option value="04:00 PM - 05:00 PM" />
                  </datalist>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    type="button"
                    onClick={() => setShowPeriodConfigModal(false)}
                    className="font-sans text-xs text-slate-500 hover:bg-slate-100 px-4 py-2 rounded transition-all font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeletePeriod}
                    className="font-sans text-xs text-rose-600 hover:bg-rose-50 px-4 py-2 rounded transition-all font-semibold mr-auto"
                  >
                    Delete Period
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-[#24389c] hover:bg-[#3f51b5] text-white text-xs font-bold rounded-lg shadow-md transition-colors"
                  >
                    Save Configuration
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showEditSlotModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Configure Timetable Slot</h3>
              <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
                Manual Slot Scheduler &amp; Override
              </p>
              
              <form onSubmit={handleSaveSlot} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Period Number</label>
                    <select
                      value={selectedPeriod}
                      onChange={(e) => handlePeriodChange(Number(e.target.value))}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    >
                      {timetable.map((slot, index) => (
                        <option key={`${slot.period}-${index}`} value={slot.period}>{getPeriodDisplayName(slot, timetable)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Day of Week</label>
                    <select
                      value={selectedDay}
                      onChange={(e) => setSelectedDay(e.target.value as any)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    >
                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Hourly Time Label</label>
                  <input
                    type="text"
                    required
                    list="hourly-time-labels-suggestion"
                    placeholder="e.g. 09:00 AM"
                    value={selectedTimeLabel}
                    onChange={(e) => setSelectedTimeLabel(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                  <datalist id="hourly-time-labels-suggestion">
                    {timetable.map((slot, i) => (
                      <option key={`hourly-suggestion-${i}`} value={slot.time || ""} />
                    ))}
                    <option value="09:00 AM" />
                    <option value="10:00 AM" />
                    <option value="11:00 AM" />
                    <option value="12:00 PM" />
                    <option value="01:00 PM" />
                    <option value="02:00 PM" />
                    <option value="03:00 PM" />
                    <option value="04:00 PM" />
                  </datalist>
                </div>

                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block font-semibold text-slate-700">Subject Name</label>
                  <div className="space-y-1.5">
                    <select
                      onChange={(e) => {
                        if (e.target.value !== "custom") {
                          setSelectedSubject(e.target.value);
                        } else {
                          setSelectedSubject("custom");
                        }
                      }}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-indigo-300"
                      value={["Machine Learning", "AI & ML", "DBMS", "Data Mining", "Network Admin", "Operating Systems", "Advanced OS", "Theory of Comp", "Soft Computing", "Ethics in Tech", "Cyber Security", "Data Structures", ""].includes(selectedSubject) ? selectedSubject : "custom"}
                    >
                      <option value="">-- Drop / Unschedule Slot --</option>
                      <option value="Machine Learning">Machine Learning (ML)</option>
                      <option value="AI & ML">AI &amp; ML (ML)</option>
                      <option value="DBMS">DBMS (DBMS)</option>
                      <option value="Data Mining">Data Mining (DBMS)</option>
                      <option value="Network Admin">Network Admin (DBMS)</option>
                      <option value="Operating Systems">Operating Systems (OS)</option>
                      <option value="Advanced OS">Advanced OS (OS)</option>
                      <option value="Theory of Comp">Theory of Comp (TOC)</option>
                      <option value="Soft Computing">Soft Computing (TOC)</option>
                      <option value="Ethics in Tech">Ethics in Tech (TOC)</option>
                      <option value="Cyber Security">Cyber Security</option>
                      <option value="Data Structures">Data Structures</option>
                      <option value="custom">-- Custom Name... --</option>
                    </select>
                    
                    {(!["Machine Learning", "AI & ML", "DBMS", "Data Mining", "Network Admin", "Operating Systems", "Advanced OS", "Theory of Comp", "Soft Computing", "Ethics in Tech", "Cyber Security", "Data Structures", ""].includes(selectedSubject) || selectedSubject === "custom") && (
                      <input
                        type="text"
                        required
                        placeholder="Type custom subject name..."
                        value={selectedSubject === "custom" ? "" : selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-indigo-300 animate-fade-in"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Faculty Teacher</label>
                    <input
                      type="text"
                      placeholder="e.g. Ms. Elena"
                      value={selectedTeacher}
                      onChange={(e) => setSelectedTeacher(e.target.value)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-sans text-xs text-slate-600 block">Room / Lab Location</label>
                    <input
                      type="text"
                      placeholder="e.g. Lab A or Room 402"
                      value={selectedRoom}
                      onChange={(e) => setSelectedRoom(e.target.value)}
                      className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t flex justify-between items-center gap-2 text-xs font-semibold mt-4">
                  {selectedSubject && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubject("");
                        setSelectedTeacher("");
                        setSelectedRoom("");
                        showToast("Cleared slot fields. Press Apply configurations to remove this slot from schedule.", "warning");
                      }}
                      className="text-red-500 hover:underline cursor-pointer"
                    >
                      Clear Slot Entry
                    </button>
                  )}
                  <div className="flex gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setShowEditSlotModal(false)}
                      className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#24389c] text-white rounded hover:opacity-95 transition cursor-pointer font-bold"
                    >
                      Apply Configurations
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {confirmDialog && (
          <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-amber-50 rounded-full text-amber-600 shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-bold text-slate-900 m-0">{confirmDialog.title}</h3>
                  <p className="font-sans text-xs text-slate-500 mt-1.5 leading-relaxed m-0">{confirmDialog.message}</p>
                </div>
              </div>
              <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold mt-5">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    confirmDialog.onConfirm();
                    setConfirmDialog(null);
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition cursor-pointer font-bold"
                >
                  Proceed
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {toast && toast.visible && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={`fixed bottom-6 right-6 z-[70] max-w-md px-4 py-3 rounded-xl shadow-2xl text-white font-sans text-xs font-semibold flex items-center gap-3 border ${
              toast.type === "success"
                ? "bg-slate-900 border-slate-800 text-slate-100"
                : toast.type === "warning"
                ? "bg-amber-600 border-amber-500"
                : "bg-indigo-900 border-indigo-800"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : toast.type === "warning" ? (
              <AlertTriangle className="w-5 h-5 text-amber-100 shrink-0" />
            ) : (
              <Sparkles className="w-5 h-5 text-indigo-400 shrink-0" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              onClick={() => setToast(prev => prev ? { ...prev, visible: false } : null)}
              className="ml-auto text-white/60 hover:text-white font-bold cursor-pointer text-sm"
            >
              ×
            </button>
          </motion.div>
        )}
        
        {/* Rename Timetable Modal */}
        {showRenameTimetable && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-4">Rename Timetable</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Timetable Name</label>
                  <input
                    type="text"
                    value={renameTimetableName}
                    onChange={(e) => setRenameTimetableName(e.target.value)}
                    className="w-full text-xs font-sans text-slate-800 border border-slate-300 rounded px-3 py-2 outline-none focus:ring-2 focus:ring-[#24389c]"
                    placeholder="Enter timetable name"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setShowRenameTimetable(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (renameTimetableName.trim() && setGlobalTimetables) {
                        setGlobalTimetables(prev => prev.map(t => 
                          t.id === activeTimetableId ? { ...t, name: renameTimetableName.trim() } : t
                        ));
                        showToast("Timetable renamed.", "success");
                        setShowRenameTimetable(false);
                      }
                    }}
                    disabled={!renameTimetableName.trim()}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#24389c] text-white rounded hover:bg-[#3f51b5] transition-colors disabled:opacity-50"
                  >
                    Save
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Create Timetable Modal */}
        {showCreateTimetable && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-4">Create New Timetable</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Timetable Name</label>
                  <input
                    type="text"
                    value={newTimetableName}
                    onChange={(e) => setNewTimetableName(e.target.value)}
                    className="w-full text-xs font-sans text-slate-800 border border-slate-300 rounded px-3 py-2 outline-none focus:ring-2 focus:ring-[#24389c]"
                    placeholder="Enter timetable name"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setShowCreateTimetable(false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (newTimetableName.trim() && setGlobalTimetables) {
                        const newId = "tt-" + Date.now();
                        setGlobalTimetables(prev => [...prev, { id: newId, name: newTimetableName.trim(), assignedSectionIds: [], slots: [] }]);
                        setActiveTimetableId(newId);
                        showToast("New timetable created.", "success");
                        setShowCreateTimetable(false);
                      }
                    }}
                    disabled={!newTimetableName.trim()}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#24389c] text-white rounded hover:bg-[#3f51b5] transition-colors disabled:opacity-50"
                  >
                    Create
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Assign Sections Modal */}
        {showAssignSectionsModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border rounded-xl p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Assign Sections to Timetable</h3>
              <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
                {activeTimetableObj.name}
              </p>
              
              <div className="max-h-64 overflow-y-auto space-y-2 mb-4 pr-1">
                {globalSections.map((s, idx) => {
                  const isChecked = selectedSectionIdsToAssign.includes(s.id);
                  return (
                    <label key={`${s.id}-${idx}`} className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-100 rounded cursor-pointer hover:bg-slate-100 transition-colors">
                      <input 
                        type="checkbox" 
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedSectionIdsToAssign([...selectedSectionIdsToAssign, s.id]);
                          } else {
                            setSelectedSectionIdsToAssign(selectedSectionIdsToAssign.filter(id => id !== s.id));
                          }
                        }}
                        className="w-4 h-4 text-[#24389c] bg-white border-slate-300 rounded focus:ring-[#24389c]"
                      />
                      <div>
                        <div className="text-sm font-bold text-slate-800">{s.name}</div>
                        <div className="text-[10px] text-slate-500">{s.description} ({s.studentsCount} students)</div>
                      </div>
                    </label>
                  );
                })}
                {globalSections.length === 0 && (
                  <p className="text-xs text-slate-500 italic">No sections available.</p>
                )}
              </div>

              <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setShowAssignSectionsModal(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 border border-transparent rounded transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (setGlobalTimetables) {
                      setGlobalTimetables(prev => prev.map(t => {
                        if (t.id === activeTimetableId) {
                          return { ...t, assignedSectionIds: selectedSectionIdsToAssign };
                        } else {
                          // Allow sections to have only 1 timetable
                          return { ...t, assignedSectionIds: t.assignedSectionIds?.filter(sid => !selectedSectionIdsToAssign.includes(sid)) || [] };
                        }
                      }));
                      showToast("Sections assigned successfully.", "success");
                    }
                    setShowAssignSectionsModal(false);
                  }}
                  className="px-4 py-2 bg-[#24389c] hover:bg-[#3f51b5] text-white rounded shadow-sm transition cursor-pointer"
                >
                  Save Assignment
                </button>
              </div>
            </motion.div>
          </div>
        )}

      </AnimatePresence>
    </div>
  );
}
