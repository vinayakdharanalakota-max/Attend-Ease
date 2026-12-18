"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  CheckSquare,
  FileSpreadsheet,
  Settings,
  LogOut,
  Bell,
  HelpCircle,
  Search,
  CalendarCheck,
  CheckCircle,
  AlertCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  SlidersHorizontal,
  Mail,
  Phone,
  FileCheck2,
  Trash2,
  Pencil,
  Plus,
  MoreVertical,
  FileDown,
  Menu,
  X,
  CalendarDays,
  Edit,
  Download,
  AlertTriangle,
  Sparkles,
  Sun,
  Moon
} from "lucide-react";
import { Student, INITIAL_STUDENTS, INITIAL_TIMETABLE, TimetableSlot, Section, Timetable } from "@/lib/mockData";
import { jsPDF } from "jspdf";

const recentMonths = (() => {
  const dates = [];
  const date = new Date();
  for (let i = 0; i < 3; i++) {
    const d = new Date(date.getFullYear(), date.getMonth() - i, 1);
    dates.push(d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
  }
  return dates;
})();
const M1 = recentMonths[0];
const M2 = recentMonths[1];
const M3 = recentMonths[2];

interface MentorProps {
  onLogout: () => void;
  globalStudents: Student[];
  setGlobalStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  globalTimetables?: Timetable[];
  setGlobalTimetables?: React.Dispatch<React.SetStateAction<Timetable[]>>;
  globalSections?: Section[];
  mentorIdentifier?: string;
}

export default function MentorDashboard({ onLogout, globalStudents, setGlobalStudents, globalTimetables = [], setGlobalTimetables, globalSections = [], mentorIdentifier = "" }: MentorProps) {
  const [activeTab, setActiveTab] = useState<"StudentList" | "MarkAttendance" | "MarkedAttendance" | "Reports" | "Timetable">("MarkAttendance");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("mentor_dark_mode") === "true";
    }
    return false;
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const toggleDarkMode = () => {
    const newVal = !isDarkMode;
    setIsDarkMode(newVal);
    if (typeof window !== "undefined") {
      localStorage.setItem("mentor_dark_mode", String(newVal));
    }
  };
  const [searchTerm, setSearchTerm] = useState("");
  const [markedFilter, setMarkedFilter] = useState<"all" | "present" | "absent" | "full">("all");
  const [selectAllActive, setSelectAllActive] = useState(false);
  const [attendanceHour, setAttendanceHour] = useState("Hour 3");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // New Student state for adding mockup enrollment
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");
  const [newStudentRoll, setNewStudentRoll] = useState("");
  const [newStudentEmail, setNewStudentEmail] = useState("");
  const [newStudentPhone, setNewStudentPhone] = useState("");

  // Edit Student state variables
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editStudentName, setEditStudentName] = useState("");
  const [editStudentRoll, setEditStudentRoll] = useState("");
  const [editStudentEmail, setEditStudentEmail] = useState("");
  const [editStudentPhone, setEditStudentPhone] = useState("");
  const [editStudentStatus, setEditStudentStatus] = useState<"Active" | "On Leave" | "Suspended">("Active");

  // Delete confirmation and custom Toast/Alert states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [showAvgAttendanceCard, setShowAvgAttendanceCard] = useState(true);
  const [showCompletedReportsCard, setShowCompletedReportsCard] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: "success" | "info" | "warning" } | null>(null);

  // Month-wise reports tracking states
  const [selectedMonth, setSelectedMonth] = useState(M1);

  const [reportSearchTerm, setReportSearchTerm] = useState("");
  const [monthlyTotalClassesByMonth, setMonthlyTotalClassesByMonth] = useState<{ [month: string]: number }>({});
  const [monthlyStudentAttendedMap, setMonthlyStudentAttendedMap] = useState<{ [key: string]: number }>({});
  const [reportTheme, setReportTheme] = useState("Monthly Attendance Ledger");
  const [markedDate, setMarkedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [localAttendance, setLocalAttendance] = useState<{ [dateStr: string]: { [rollNo: string]: { [period: string]: boolean } } }>({});

  // Determine which students belong to the Mentor's assigned sections
  let assignedSections = globalSections;
  if (mentorIdentifier) {
    const matchedByEmail = globalSections.filter(s => s.mentorEmail && s.mentorEmail.toLowerCase() === mentorIdentifier.toLowerCase());
    if (matchedByEmail.length > 0) {
      assignedSections = matchedByEmail;
    } else if (mentorIdentifier === "mentor.aris@prgc.edu") {
      assignedSections = globalSections.filter(s => s.mentor === "Dr. Aris Thorne");
    } else {
      const namePart = mentorIdentifier.split('@')[0].split('.')[1] || mentorIdentifier.split('@')[0];
      assignedSections = globalSections.filter(s => s.mentor.toLowerCase().includes(namePart.toLowerCase()));
    }
  }

  // Determine the active timetable for this mentor based on their assigned sections
  const activeAssignedTimetable = globalTimetables.find(t => t.assignedSectionIds && assignedSections.some(sec => t.assignedSectionIds.includes(sec.id))) || globalTimetables[0] || { slots: [] };
  const globalTimetable = activeAssignedTimetable.slots;

  // Timetable Configuration States for Mentor Dashboard (Each Section Option)
  const [activeSecIdForTimetable, setActiveSecIdForTimetable] = useState<string>("");
  const timetableSectionId = activeSecIdForTimetable || assignedSections[0]?.id || "";

  // The active timetable object for the selected section
  const activeTimetableObj = globalTimetables.find(t => t.assignedSectionIds?.includes(timetableSectionId)) || null;
  const timetable = activeTimetableObj ? activeTimetableObj.slots : [];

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

  // Modal and config state variables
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
  const [showBulkEditorModal, setShowBulkEditorModal] = useState(false);
  const [bulkSlots, setBulkSlots] = useState<TimetableSlot[]>([]);
  const [bulkPeriodCount, setBulkPeriodCount] = useState(6);
  const [bulkStartTime, setBulkStartTime] = useState("09:00");
  const [bulkPeriodDuration, setBulkPeriodDuration] = useState(60);
  const [newPeriodName, setNewPeriodName] = useState("");
  const [newPeriodTime, setNewPeriodTime] = useState("");
  const [insertAfterPeriod, setInsertAfterPeriod] = useState<number | "end">("end");

  // Custom confirm dialog for timetable actions
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const triggerConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({ title, message, onConfirm });
  };

  const updateTimetable = (newSlots: TimetableSlot[]) => {
    if (setGlobalTimetables && activeTimetableObj) {
      setGlobalTimetables(prev => prev.map(t => 
        t.id === activeTimetableObj.id ? { ...t, slots: newSlots } : t
      ));
    }
  };

  const handleClearTimetable = () => {
    triggerConfirm(
      "Clear Section Timetable?",
      "Are you sure you want to clear all slots in this section's timetable ledger? This will empty the schedule.",
      () => {
        const cleared = Array.from({ length: timetable.length }, (_, i) => ({
          period: i + 1,
          time: i === 0 ? "09:00 AM" : i === 1 ? "10:00 AM" : i === 2 ? "11:00 AM" : i === 3 ? "12:00 PM" : i === 4 ? "02:00 PM" : "03:00 PM",
          days: {}
        }));
        updateTimetable(cleared);
        showToast("Timetable slots cleared.", "info");
      }
    );
  };

  const handleResetTimetable = () => {
    triggerConfirm(
      "Reset Timetable Database?",
      "Would you like to reset the timetable ledger? This action deletes all active slots.",
      () => {
        updateTimetable([]);
        showToast("Ledger reset successfully.", "info");
      }
    );
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = timetable.map(slot => {
      if (slot.period === selectedPeriod) {
        return {
          ...slot,
          time: selectedTimeLabel,
          days: {
            ...slot.days,
            [selectedDay]: {
              subject: selectedSubject.trim() || "Unassigned Class",
              teacher: selectedTeacher.trim() || "Unassigned",
              room: selectedRoom.trim() || undefined
            }
          }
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

  const handleOpenBulkEditor = () => {
    if (timetable.length === 0) {
      const defaultInitSlots: TimetableSlot[] = [
        { period: 1, name: "Period 1", time: "09:00 AM - 10:00 AM", days: {} },
        { period: 2, name: "Period 2", time: "10:00 AM - 11:00 AM", days: {} },
        { period: 3, name: "Period 3", time: "11:00 AM - 12:00 PM", days: {} },
        { period: 4, name: "Lunch Break", time: "12:00 PM - 01:00 PM", days: {} },
        { period: 5, name: "Period 4", time: "01:00 PM - 02:00 PM", days: {} },
        { period: 6, name: "Period 5", time: "02:00 PM - 03:00 PM", days: {} },
      ];
      setBulkSlots(JSON.parse(JSON.stringify(defaultInitSlots)));
    } else {
      setBulkSlots(JSON.parse(JSON.stringify(timetable)));
    }
    setShowBulkEditorModal(true);
  };

  const handleSaveBulkSlots = (e: React.FormEvent) => {
    e.preventDefault();
    const pruned: TimetableSlot[] = bulkSlots.map(slot => {
      const isBreak = checkIsBreak(slot.name) || slot.period === 4;
      const daysCopy = isBreak ? {} : { ...slot.days };
      if (!isBreak) {
        (Object.keys(daysCopy) as Array<keyof typeof daysCopy>).forEach(day => {
          const info = daysCopy[day];
          if (info && !info.subject.trim() && !info.teacher.trim() && !(info.room || "").trim()) {
            delete daysCopy[day];
          } else if (info) {
            info.subject = info.subject.trim();
            info.teacher = info.teacher.trim();
            if (info.room) info.room = info.room.trim();
          }
        });
      }
      return {
        ...slot,
        name: slot.name?.trim(),
        time: slot.time.trim(),
        days: daysCopy
      };
    });
    updateTimetable(pruned);
    setShowBulkEditorModal(false);
    showToast("All timetable slots updated successfully!", "success");
  };

  const handleBulkGeneratePeriods = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (timetable.length > 0) {
      if (!confirm("This will overwrite existing periods. Are you sure?")) return;
    }
    
    const newSlots: TimetableSlot[] = [];
    let currentTimeMs = new Date(`1970-01-01T${bulkStartTime}:00Z`).getTime();
    
    for (let i = 1; i <= bulkPeriodCount; i++) {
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

  const handleCreateTimetableForSection = () => {
    if (setGlobalTimetables) {
      const section = assignedSections.find(s => s.id === timetableSectionId);
      const sectionName = section ? section.name : "Section";
      const newId = `tt-${timetableSectionId}`;
      const defaultSlots: TimetableSlot[] = [];
      setGlobalTimetables(prev => {
        const updated = prev.map(t => {
          if (t.assignedSectionIds?.includes(timetableSectionId)) {
            return { ...t, assignedSectionIds: t.assignedSectionIds.filter(id => id !== timetableSectionId) };
          }
          return t;
        });
        return [...updated, {
          id: newId,
          name: `Timetable for ${sectionName}`,
          assignedSectionIds: [timetableSectionId],
          slots: defaultSlots
        }];
      });
      showToast(`Created timetable for ${sectionName}!`, "success");
    }
  };

  useEffect(() => {
    // Calculate total classes per month based on timetable, from first of month to present.
    const classesPerDay: Record<string, number> = {
      "Sunday": 0, "Monday": 0, "Tuesday": 0, "Wednesday": 0, "Thursday": 0, "Friday": 0, "Saturday": 0
    };
    
    globalTimetable.forEach(slot => {
      Object.keys(slot.days || {}).forEach(day => {
        classesPerDay[day] = (classesPerDay[day] || 0) + 1;
      });
    });

    const newTotals: { [month: string]: number } = {};
    
    // For M1 (current month), calculate from 1st to today
    const today = new Date();
    let currentMonthClasses = 0;
    const m1Start = new Date(today.getFullYear(), today.getMonth(), 1);
    for (let d = new Date(m1Start); d <= today; d.setDate(d.getDate() + 1)) {
        const dayStr = d.toLocaleDateString('en-US', { weekday: 'long' });
        currentMonthClasses += (classesPerDay[dayStr] || 0);
    }
    
    // Set for current calculated classes.
    newTotals[M1] = currentMonthClasses || 0;
    newTotals[M2] = 0; // Don't auto-fill previous months
    newTotals[M3] = 0; // Don't auto-fill previous months
    
    // Use timeout to avoid synchronous setState warning
    const timeoutId = setTimeout(() => {
      setMonthlyTotalClassesByMonth(newTotals);
    }, 0);
    
    return () => clearTimeout(timeoutId);
  }, [globalTimetable]);

  const periodKeys = globalTimetable && globalTimetable.length > 0 
    ? globalTimetable
        .filter(t => {
          const isLunch = t.name?.toLowerCase().includes("lunch") || 
                          t.name?.toLowerCase().includes("recess") || 
                          t.name?.toLowerCase().includes("break");
          return !isLunch;
        })
        .map(t => `P${t.period}`) 
    : ["P1", "P2", "P3", "P4", "P5", "P6"];

  // Resolve current Mentor details for the header and profile tooltip
  const matchedSectionForProfile = globalSections.find(
    (s) => s.mentorEmail && s.mentorEmail.toLowerCase() === mentorIdentifier.toLowerCase()
  );
  let resolvedMentorName = "Dr. Aris Thorne";
  if (matchedSectionForProfile) {
    resolvedMentorName = matchedSectionForProfile.mentor;
  } else {
    const firstSectionWithMentor = globalSections.find(s => s.mentor && s.mentor !== "Not Assigned" && s.mentorEmail?.toLowerCase() === mentorIdentifier.toLowerCase());
    if (firstSectionWithMentor) {
      resolvedMentorName = firstSectionWithMentor.mentor;
    } else if (mentorIdentifier) {
      const namePart = mentorIdentifier.split('@')[0].split('.')[1] || mentorIdentifier.split('@')[0];
      const fuzzyMatch = globalSections.find(s => s.mentor && s.mentor.toLowerCase().includes(namePart.toLowerCase()));
      if (fuzzyMatch) {
        resolvedMentorName = fuzzyMatch.mentor;
      }
    }
  }
  const resolvedMentorEmail = mentorIdentifier || "mentor.aris@prgc.edu";
  const rawInitials = resolvedMentorName
    ? resolvedMentorName.toLowerCase().replace(/^(dr|prof|mr|ms|mrs)\.?\s+/g, "").split(" ").map(n => n[0]).join("").toUpperCase()
    : "MT";
  const resolvedMentorInitials = rawInitials.substring(0, 2);

  const assignedSectionIds = assignedSections.map(s => s.id);
  const myStudents = globalStudents.filter(s => s.sectionId && assignedSectionIds.includes(s.sectionId));


  // State hooks for PDF Export
  const [showExportPDFModal, setShowExportPDFModal] = useState(false);
  const [pdfCollegeName, setPdfCollegeName] = useState("PITHAPUR RAJAH'S GOVT COLLEGE(A), KAKINADA");
  const [pdfCourse, setPdfCourse] = useState("II BSC");
  const [pdfBranch, setPdfBranch] = useState("ARTIFICIAL INTELLIGENCE");
  const [pdfSemester, setPdfSemester] = useState("III SEMESTER");
  const [pdfExportMode, setPdfExportMode] = useState<"blank" | "live">("live");

  const showToast = (message: string, type: "success" | "info" | "warning" = "info") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Pre-initialize periods P1 to P6 in globalStudents matching the mockup image
  useEffect(() => {
    let changed = false;
    const initializedStudents = globalStudents.map((s) => {
      const hist = s.attendance.history || {};
      if ("P1" in hist && "P6" in hist) {
        return s;
      }
      changed = true;
      const defaultHistory = { ...hist };
      if (s.rollNo === "20CS301") {
        defaultHistory["P1"] = true;
        defaultHistory["P2"] = true;
        defaultHistory["P3"] = true;
        defaultHistory["P4"] = false;
        defaultHistory["P5"] = false;
        defaultHistory["P6"] = false;
      } else if (s.rollNo === "20CS302") {
        defaultHistory["P1"] = false;
        defaultHistory["P2"] = false;
        defaultHistory["P3"] = false;
        defaultHistory["P4"] = false;
        defaultHistory["P5"] = false;
        defaultHistory["P6"] = false;
      } else if (s.rollNo === "3A-013" || s.rollNo === "3A-015") {
        defaultHistory["P1"] = false;
        defaultHistory["P2"] = false;
        defaultHistory["P3"] = false;
        defaultHistory["P4"] = false;
        defaultHistory["P5"] = false;
        defaultHistory["P6"] = false;
      } else {
        // Default other students to Present across all 6 periods initially
        defaultHistory["P1"] = true;
        defaultHistory["P2"] = true;
        defaultHistory["P3"] = true;
        defaultHistory["P4"] = true;
        defaultHistory["P5"] = true;
        defaultHistory["P6"] = true;
      }
      return {
        ...s,
        attendance: {
          present: defaultHistory["P3"] ?? false,
          history: defaultHistory,
        },
      };
    });

    if (changed && initializedStudents.length > 0) {
      setGlobalStudents(initializedStudents);
    }
  }, [globalStudents, setGlobalStudents]);

  // Handle toggle for single period
  const handleTogglePeriod = (rollNo: string, period: string) => {
    const student = globalStudents.find(s => s.rollNo === rollNo);
    if (!student) return;
    const currentHist = getHistoryForDate(student, markedDate);
    const currentVal = currentHist[period] ?? false;
    const nextHistory = { ...currentHist, [period]: !currentVal };
    
    setLocalAttendance(prev => ({
      ...prev,
      [markedDate]: {
        ...(prev[markedDate] || {}),
        [rollNo]: nextHistory
      }
    }));
    
    const todayStr = new Date().toISOString().split('T')[0];
    if (markedDate === todayStr) {
      setGlobalStudents((prev) =>
        prev.map((s) => {
          if (s.rollNo === rollNo) {
            return {
              ...s,
              attendance: { present: nextHistory["P3"] ?? false, history: nextHistory }
            };
          }
          return s;
        })
      );
    }
  };

  // Toggle single attendance P/A
  const handleToggleAttendance = (rollNo: string, isPresent: boolean) => {
    const student = globalStudents.find(s => s.rollNo === rollNo);
    if (!student) return;
    const currentHist = getHistoryForDate(student, markedDate);
    const nextHistory = { ...currentHist, P3: isPresent };

    setLocalAttendance(prev => ({
      ...prev,
      [markedDate]: {
        ...(prev[markedDate] || {}),
        [rollNo]: nextHistory
      }
    }));

    const todayStr = new Date().toISOString().split('T')[0];
    if (markedDate === todayStr) {
      setGlobalStudents((prev) =>
        prev.map((s) => {
          if (s.rollNo === rollNo) {
            return { ...s, attendance: { present: isPresent, history: nextHistory } };
          }
          return s;
        })
      );
    }
  };

  // Mark all as present across all periods
  const handleSelectAllPresent = () => {
    const nextVal = !selectAllActive;
    setSelectAllActive(nextVal);
    
    // Create new records for all students
    const updatedRecords: { [rollNo: string]: { [period: string]: boolean } } = {};
    myStudents.forEach(s => {
      const currentHist = getHistoryForDate(s, markedDate);
      updatedRecords[s.rollNo] = {
        ...currentHist,
        P1: nextVal,
        P2: nextVal,
        P3: nextVal,
        P4: nextVal,
        P5: nextVal,
        P6: nextVal,
      };
    });

    setLocalAttendance(prev => ({
      ...prev,
      [markedDate]: updatedRecords
    }));

    const todayStr = new Date().toISOString().split('T')[0];
    if (markedDate === todayStr) {
      setGlobalStudents((prev) =>
        prev.map((s) => {
          return {
            ...s,
            attendance: {
              present: nextVal,
              history: updatedRecords[s.rollNo],
            },
          };
        })
      );
    }
  };

  // Submit attendance register
  const handleSubmitAttendance = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 2500);
    }, 1500);
  };

  // Helper to get history conditionally based on markedDate
  const getHistoryForDate = (s: Student, dateStr: string) => {
    // Top priority Check local override
    if (localAttendance[dateStr]?.[s.rollNo]) {
      return localAttendance[dateStr][s.rollNo];
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (dateStr === todayStr) {
      return s.attendance.history || {};
    }
    // Pseudo-random generation based on rollNo and date string
    let hash = 0;
    const str = s.rollNo + dateStr;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    
    const hist: { [key: string]: boolean } = {};
    periodKeys.forEach((p, idx) => {
      // Very high chance of present
      const pseudoRand = Math.abs(Math.sin(hash + idx));
      hist[p] = pseudoRand < 0.85; 
    });
    return hist;
  };

  // Compute stats based on globalStudents
  const totalStudentsCount = 45; // Section 3A constant size
  const totalStudents = myStudents.length;
  const absentCount = myStudents.filter((s) => getHistoryForDate(s, markedDate)["P3"] === false).length;
  const presentCount = totalStudentsCount - absentCount;
  const presentPercent = ((presentCount / totalStudentsCount) * 100).toFixed(1);

  // Profile icon dynamic colors helper
  const getBadgeStyle = (rollNo: string, initials: string) => {
    switch (rollNo) {
      case "20CS301":
        return { bg: "bg-[#2cd3a1] text-white", text: "AS" };
      case "20CS302":
        return { bg: "bg-[#5470c6] text-white", text: "AV" };
      case "20CS303":
        return { bg: "bg-[#ffb238] text-white", text: "BK" };
      case "20CS304":
        return { bg: "bg-[#cbd5e1] text-slate-800", text: "CB" };
      case "20CS305":
        return { bg: "bg-[#cbd5e1] text-slate-800", text: "DR" };
      case "20CS306":
        return { bg: "bg-[#cbd5e1] text-slate-800", text: "EK" };
      case "20CS307":
        return { bg: "bg-[#cbd5e1] text-slate-800", text: "FN" };
      case "20CS308":
        return { bg: "bg-[#cbd5e1] text-slate-800", text: "GG" };
      default:
        return { bg: "bg-indigo-50 text-[#24389c]", text: initials };
    }
  };

  // Filtered lists
  const filteredStudents = myStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.rollNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Auto-fill student stats based on genders
  const boysCount = 25; // mock constant matching designs
  const girlsCount = 20;

  // Add new student mockup enrollment
  const handleAddNewStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName || !newStudentRoll) return;

    const initials = newStudentName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();

    const freshStudent: Student = {
      rollNo: newStudentRoll,
      name: newStudentName,
      initials: initials || "NS",
      email: newStudentEmail || `${newStudentRoll}@edu.com`,
      phone: newStudentPhone || "+1 234 567 0000",
      sectionId: assignedSections[0]?.id || "sec-a",
      status: "Active",
      attendance: { present: true, history: {} },
      stats: {
        totalClasses: 120,
        attended: 110,
        subjects: {
          CS401: { name: "Machine Learning", conducted: 64, attended: 58 },
          CS402: { name: "DBMS", conducted: 52, attended: 48 }
        }
      }
    };

    setGlobalStudents((prev) => [...prev, freshStudent]);
    setShowAddModal(false);
    setNewStudentName("");
    setNewStudentRoll("");
    setNewStudentEmail("");
    setNewStudentPhone("");
  };

  const handleExportToPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const monthUpper = selectedMonth.toUpperCase();

      // Retrieve student rows with custom data calculations
      interface PDFRow {
        sno: number;
        htNo: string;
        name: string;
        attended: string;
        conducted: string;
        percentage: string;
        overallAttended: string;
        overallTotal: string;
      }
      let rowsData: PDFRow[] = [];

      if (pdfExportMode === "blank") {
        const DEFAULT_HTNOS = [
          "24AI01", "24AI02", "24AI04", "24AI05", "24AI06",
          "24AI07", "24AI08", "24AI09", "24AI10", "24AI12",
          "24AI13", "24AI14", "24AI15", "24AI16", "24AI17",
          "24AI19", "24AI20", "24AI21", "24AI22", "24AI23",
          "24AI24", "24AI27", "24AI28", "24AI29", "24AI31",
          "24AI32", "24AI35", "24AI36", "24AI37", "24AI38",
          "24AI39", "24AI40", "24AI41", "24AI42"
        ];
        rowsData = DEFAULT_HTNOS.map((ht, index) => ({
          sno: index + 1,
          htNo: ht,
          name: "",
          attended: "",
          conducted: "",
          percentage: "",
          overallAttended: "",
          overallTotal: ""
        }));
      } else {
        // Use active students currently in globalStudents
        const activeStudents = myStudents.filter((s) => {
          return s.name.toLowerCase().includes(reportSearchTerm.toLowerCase()) ||
            s.rollNo.toLowerCase().includes(reportSearchTerm.toLowerCase());
        });

        rowsData = activeStudents.map((s, index) => {
          const totalVal = monthlyTotalClassesByMonth[selectedMonth] || 24;
          const attendedVal = getMonthlyAttended(s.rollNo, selectedMonth, s, totalVal);
          
          let pct = "0.0";
          if (totalVal > 0) {
            pct = ((attendedVal / totalVal) * 100).toFixed(1).replace(/\.0$/, "");
          }
          const overallAttended = s.stats?.attended || 0;
          const overallTotal = s.stats?.totalClasses || 1;

          return {
            sno: index + 1,
            htNo: s.rollNo,
            name: s.name,
            attended: String(attendedVal),
            conducted: String(totalVal),
            percentage: pct,
            overallAttended: String(overallAttended),
            overallTotal: String(overallTotal)
          };
        });
      }

      const drawPageContents = (pageNum: number, items: PDFRow[]) => {
        // Page 1 specific headings
        if (pageNum === 1) {
          doc.setFont("times", "bold");
          doc.setFontSize(14);
          doc.text(pdfCollegeName.toUpperCase(), 105, 20, { align: "center" });

          doc.setFontSize(11);
          doc.text(`ATTENDANCE CONSOLIDATION- ${monthUpper}`, 105, 26, { align: "center" });

          // Metadata left section
          doc.setFontSize(10);
          doc.text(`Course  ${pdfCourse.toUpperCase()}`, 15, 36);
          doc.text(`Branch  ${pdfBranch.toUpperCase()}`, 15, 41);
          doc.text(`Semest  ${pdfSemester.toUpperCase()}`, 15, 46);
        }

        // Table header start coordinate
        const headY = pageNum === 1 ? 50 : 20;
        const rowHeight = 11;
        const headHeight = 14;

        let startBodyY = headY;
        if (pageNum === 1) {
          startBodyY = headY + headHeight;

          // Draw header border
          doc.rect(15, headY, 180, headHeight);

          // Draw vertical separator lines for header
          doc.line(22, headY, 22, headY + headHeight);
          doc.line(40, headY, 40, headY + headHeight);
          doc.line(96, headY, 96, headY + headHeight);
          doc.line(126, headY, 126, headY + headHeight);
          doc.line(146, headY, 146, headY + headHeight);

          // Header texts centered in single columns
          doc.setFont("times", "bold");
          doc.setFontSize(9);
          doc.text("Sno", 18.5, headY + 8.5, { align: "center" });
          doc.text("HTNo", 31, headY + 8.5, { align: "center" });
          doc.text("Full Name", 68, headY + 8.5, { align: "center" });
          doc.text(monthUpper, 111, headY + 8.5, { align: "center" });
          doc.text("PER%", 136, headY + 8.5, { align: "center" });
          doc.setFontSize(8.5);
          doc.text("SIGNATURE OF THE STUDENT", 170.5, headY + 8.5, { align: "center" });
        }

        // Draw body rows
        doc.setFont("times", "normal");
        items.forEach((row, idx) => {
          const rowY = startBodyY + idx * rowHeight;

          // Draw the row rectangle
          doc.rect(15, rowY, 180, rowHeight);

          // Draw vertical dividers inside this row (matching the header layout)
          doc.line(22, rowY, 22, rowY + rowHeight);
          doc.line(40, rowY, 40, rowY + rowHeight);
          doc.line(96, rowY, 96, rowY + rowHeight);
          doc.line(126, rowY, 126, rowY + rowHeight);
          doc.line(146, rowY, 146, rowY + rowHeight);

          // Write text with font style & tracking
          doc.setFont("times", "normal");
          doc.setFontSize(9);
          // Center-align index and hall-ticket number
          doc.text(String(row.sno), 18.5, rowY + (rowHeight / 2) + 1.2, { align: "center" });
          doc.text(row.htNo, 31, rowY + (rowHeight / 2) + 1.2, { align: "center" });
          
          if (row.name) {
            // Left-align student full name with a small padding
            doc.text(row.name, 43, rowY + (rowHeight / 2) + 1.2);
          }

          if (row.attended && row.conducted) {
            // Display: Attended / Conducted in the Month single column
            doc.text(`${row.attended} / ${row.conducted}`, 111, rowY + (rowHeight / 2) + 1.2, { align: "center" });
          }

          if (row.percentage) {
            // Display percentage
            doc.text(`${row.percentage}%`, 136, rowY + (rowHeight / 2) + 1.2, { align: "center" });
          }
        });
      };

      // Page 1: Rows 1 to 15
      drawPageContents(1, rowsData.slice(0, 15));

      // Page 2: Rows 16 onwards
      if (rowsData.length > 15) {
        doc.addPage();
        drawPageContents(2, rowsData.slice(15));
      }

      doc.save(`Attendance_Consolidation_${selectedMonth.replace(/\s+/g, "_")}.pdf`);
      showToast("PDF Export completed successfully!", "success");
    } catch (error) {
      console.error(error);
      showToast("Error generating PDF, please retry.", "warning");
    }
  };

  // Open Edit student Modal and prefill details
  const handleOpenEditModal = (student: Student) => {
    setEditingStudent(student);
    setEditStudentName(student.name);
    setEditStudentRoll(student.rollNo);
    setEditStudentEmail(student.email);
    setEditStudentPhone(student.phone);
    setEditStudentStatus(student.status);
    setShowEditModal(true);
  };

  // Submit edited student details
  const handleEditStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || !editStudentName || !editStudentRoll) return;

    const initials = editStudentName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "NS";

    setGlobalStudents((prev) =>
      prev.map((s) => {
        if (s.rollNo === editingStudent.rollNo) {
          return {
            ...s,
            rollNo: editStudentRoll,
            name: editStudentName,
            initials: initials,
            email: editStudentEmail,
            phone: editStudentPhone,
            status: editStudentStatus,
          };
        }
        return s;
      })
    );
    setShowEditModal(false);
    setEditingStudent(null);
  };

  // Delete student from directory
  const handleOpenDeleteConfirm = (student: Student) => {
    setStudentToDelete(student);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (!studentToDelete) return;
    setGlobalStudents((prev) => prev.filter((s) => s.rollNo !== studentToDelete.rollNo));
    showToast(`Successfully removed student: ${studentToDelete.name} (${studentToDelete.rollNo})`, "success");
    setShowDeleteConfirm(false);
    setStudentToDelete(null);
  };

  // Helper to calculate the conducted classes from the globalTimetable or INITIAL_TIMETABLE template
  const getSubjectSpecsForMonth = (month: string) => {
    const workingDays = monthlyTotalClassesByMonth[month] || (month === M3 ? 22 : month === M2 ? 26 : 24);
    const activeTimetable = globalTimetable && globalTimetable.length > 0 ? globalTimetable : [];
    
    // Parse activeTimetable to get weekly counts
    const weeklyCounts = { ML: 0, DBMS: 0, OS: 0, TOC: 0 };
    try {
      if (activeTimetable.length === 0) return { CS401: 0, CS402: 0, CS403: 0, CS404: 0 };

      activeTimetable.forEach((slot) => {
        (["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const).forEach((day) => {
          const dSlot = slot.days[day];
          if (dSlot && dSlot.subject) {
            const sub = dSlot.subject;
            if (sub === "AI & ML" || sub === "Machine Learning") {
              weeklyCounts.ML++;
            } else if (sub === "Data Mining" || sub === "Network Admin") {
              weeklyCounts.DBMS++;
            } else if (sub === "Advanced OS" || sub === "Operating Systems") {
              weeklyCounts.OS++;
            } else if (sub === "Soft Computing" || sub === "Ethics in Tech") {
              weeklyCounts.TOC++;
            }
          }
        });
      });
    } catch (e) {
      // ignore
    }

    if (weeklyCounts.ML === 0) weeklyCounts.ML = 5;
    if (weeklyCounts.DBMS === 0) weeklyCounts.DBMS = 3;
    if (weeklyCounts.OS === 0) weeklyCounts.OS = 3;
    if (weeklyCounts.TOC === 0) weeklyCounts.TOC = 5;

    // Calculate monthly conducted classes based on weekly frequency over working days
    // Working days per week is 5, so classes per month is weeklyHours * (workingDays / 5)
    return {
      CS401: Math.round((weeklyCounts.ML / 5) * workingDays),
      CS402: Math.round((weeklyCounts.DBMS / 5) * workingDays),
      CS403: Math.round((weeklyCounts.OS / 5) * workingDays),
      CS404: Math.round((weeklyCounts.TOC / 5) * workingDays),
    };
  };

  // helper to read calculated monthly classes attended count for any student with optional totalConducted override
  const getMonthlyAttended = (rollNo: string, month: string, student: Student, totalConductedInMonth?: number) => {
    const totalInMonth = totalConductedInMonth !== undefined ? totalConductedInMonth : (monthlyTotalClassesByMonth[month] || 24);
    // Calculate a stable, typical attended ratio based on overall stats
    const ratio = student.stats && student.stats.totalClasses > 0 
      ? (student.stats.attended / student.stats.totalClasses) 
      : 0.85;
    
    // Get how many periods are marked present today
    const periods = periodKeys;
    const todayMarkedCount = periods.filter(p => student.attendance.history?.[p] === true).length;
    
    // Base monthly attended is calculated before today's slots
    const baseMonthlyConducted = Math.max(0, totalInMonth - periods.length);
    const baseMonthlyAttended = Math.round(ratio * baseMonthlyConducted);
    
    // Final calculated classes attended is base monthly attended + today's marked periods present
    const computed = baseMonthlyAttended + todayMarkedCount;
    return Math.min(totalInMonth, Math.max(0, computed));
  };

  // handler to update the total classes conducted in a given month
  const handleUpdateTotalClassesInMonth = (month: string, value: number) => {
    const safeVal = Math.max(1, value);
    setMonthlyTotalClassesByMonth((prev) => ({
      ...prev,
      [month]: safeVal,
    }));
  };

  // helper to distribute a student's monthly attendance and month total across 4 subjects
  const getSubjectWiseDistribution = (student: Student, month: string) => {
    const spec = getSubjectSpecsForMonth(month);
    const totalVal = spec.CS401 + spec.CS402 + spec.CS403 + spec.CS404;
    const attendedVal = getMonthlyAttended(student.rollNo, month, student, totalVal);
    
    // Total conducted for subjects loaded directly from timetable
    const conducted = [spec.CS401, spec.CS402, spec.CS403, spec.CS404];
    
    // Get subject weight based on historical statistics
    const keys = ["CS401", "CS402", "CS403", "CS404"];
    const weights = keys.map(k => {
      const sub = student.stats?.subjects?.[k];
      if (sub && sub.conducted > 0) {
        return sub.attended / sub.conducted;
      }
      return 0.85;
    });
    
    const sumWeights = weights.reduce((a, b) => a + b, 0);
    const attended = [0, 0, 0, 0];
    
    if (sumWeights > 0) {
      let sumAttended = 0;
      for (let i = 0; i < 4; i++) {
        const raw = Math.round(attendedVal * (weights[i] / sumWeights));
        attended[i] = Math.min(conducted[i], Math.max(0, raw));
        sumAttended += attended[i];
      }
      
      let diff = attendedVal - sumAttended;
      for (let iter = 0; iter < 15 && diff !== 0; iter++) {
        for (let i = 0; i < 4 && diff !== 0; i++) {
          if (diff > 0 && attended[i] < conducted[i]) {
            attended[i]++;
            diff--;
          } else if (diff < 0 && attended[i] > 0) {
            attended[i]--;
            diff++;
          }
        }
      }
    } else {
      let sumAttended = 0;
      for (let i = 0; i < 4; i++) {
        const raw = Math.round(attendedVal / 4);
        attended[i] = Math.min(conducted[i], Math.max(0, raw));
        sumAttended += attended[i];
      }
      let diff = attendedVal - sumAttended;
      for (let i = 0; i < 4 && diff !== 0; i++) {
        if (diff > 0 && attended[i] < conducted[i]) {
          attended[i]++;
          diff--;
        } else if (diff < 0 && attended[i] > 0) {
          attended[i]--;
          diff++;
        }
      }
    }
    
    return {
      CS401: { name: "Machine Learning", conducted: conducted[0], attended: attended[0] },
      CS402: { name: "DBMS", conducted: conducted[1], attended: attended[1] },
      CS403: { name: "Operating Systems", conducted: conducted[2], attended: attended[2] },
      CS404: { name: "Theory of Comp", conducted: conducted[3], attended: attended[3] },
    };
  };

  // helper to calculate 3-month semester aggregate and subject-wise logs per month
  const getStudentSemesterSummary = (student: Student) => {
    const months = [M3, M2, M1];
    
    let semesterConducted = 0;
    let semesterAttended = 0;

    const ratio = student.stats && student.stats.totalClasses > 0 
      ? (student.stats.attended / student.stats.totalClasses) 
      : 0.85;

    const getSubjectRatio = (subKey: string) => {
      const sub = student.stats?.subjects?.[subKey];
      if (sub && sub.conducted > 0) {
        return sub.attended / sub.conducted;
      }
      return ratio;
    };

    const monthData = months.map(m => {
      const spec = getSubjectSpecsForMonth(m);
      const totalConductedInMonth = spec.CS401 + spec.CS402 + spec.CS403 + spec.CS404;

      // Calculate attended for each subject relative to its conducted classes and student's ratio in that subject
      const a1 = Math.round(spec.CS401 * getSubjectRatio("CS401"));
      const a2 = Math.round(spec.CS402 * getSubjectRatio("CS402"));
      const a3 = Math.round(spec.CS403 * getSubjectRatio("CS403"));
      const a4 = Math.round(spec.CS404 * getSubjectRatio("CS404"));

      // Bound them nicely
      const s1Att = Math.max(0, Math.min(spec.CS401, a1));
      const s2Att = Math.max(0, Math.min(spec.CS402, a2));
      const s3Att = Math.max(0, Math.min(spec.CS403, a3));
      const s4Att = Math.max(0, Math.min(spec.CS404, a4));

      const totalAttendedInMonth = s1Att + s2Att + s3Att + s4Att;

      semesterConducted += totalConductedInMonth;
      semesterAttended += totalAttendedInMonth;

      return {
        month: m,
        conducted: totalConductedInMonth,
        attended: totalAttendedInMonth,
        subjects: {
          CS401: { name: "ML", conducted: spec.CS401, attended: s1Att },
          CS402: { name: "DBMS", conducted: spec.CS402, attended: s2Att },
          CS403: { name: "OS", conducted: spec.CS403, attended: s3Att },
          CS404: { name: "TOC", conducted: spec.CS404, attended: s4Att },
        }
      };
    });

    // Sum of working days over the 3 months (using user input or falling back to defaults)
    const workingDays = (monthlyTotalClassesByMonth[M3] || 22) +
                        (monthlyTotalClassesByMonth[M2] || 26) +
                        (monthlyTotalClassesByMonth[M1] || 24);

    const percentage = semesterConducted > 0 ? (semesterAttended / semesterConducted) * 100 : 0;

    return {
      monthData,
      semesterConducted,
      semesterAttended,
      workingDays,
      percentage
    };
  };

  return (
    <div className={`flex min-h-screen w-full transition-colors duration-200 ${isDarkMode ? "bg-[#0b0f19] text-[#e2e8f0] dark" : "bg-[#f3f4f6] text-[#191c1e]"}`}>
      {/* Sidebar Backdrop for Mobile */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-35 lg:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation Panel */}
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
          <h1 className="font-sans text-xl m-0 tracking-tight text-white leading-none">
            <span className="font-light text-slate-300">m</span>
            <span className="font-black">AttendEase</span>
          </h1>
          <p className="font-sans text-[8px] text-slate-300 font-extrabold uppercase tracking-widest m-0 mt-1.5 leading-tight">
            MANAGEMENT SYSTEM
          </p>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          <button
            onClick={() => {
              setActiveTab("StudentList");
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-semibold transition-all duration-200 ${
              activeTab === "StudentList"
                ? "bg-[#2cee9a] text-slate-900 shadow-sm"
                : "text-indigo-100 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Users className={`w-4 h-4 ${activeTab === "StudentList" ? "text-slate-900" : "text-indigo-100"}`} />
            Student List
          </button>
          <button
            onClick={() => {
              setActiveTab("MarkAttendance");
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-semibold transition-all duration-200 ${
              activeTab === "MarkAttendance"
                ? "bg-[#2cee9a] text-slate-900 shadow-sm"
                : "text-indigo-100 hover:bg-[#2cee9a]/10 hover:text-white"
            }`}
          >
            <CheckSquare className={`w-4 h-4 ${activeTab === "MarkAttendance" ? "text-slate-900" : "text-indigo-100"}`} />
            Mark Attendance
          </button>
          <button
            onClick={() => {
              setActiveTab("MarkedAttendance");
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-semibold transition-all duration-200 ${
              activeTab === "MarkedAttendance"
                ? "bg-[#2cee9a] text-slate-900 shadow-sm"
                : "text-indigo-100 hover:bg-white/10 hover:text-white"
            }`}
          >
            <CalendarCheck className={`w-4 h-4 ${activeTab === "MarkedAttendance" ? "text-slate-900" : "text-indigo-100"}`} />
            Marked Attendance
          </button>
          <button
            onClick={() => {
              setActiveTab("Reports");
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-semibold transition-all duration-200 ${
              activeTab === "Reports"
                ? "bg-[#2cee9a] text-slate-900 shadow-sm"
                : "text-indigo-100 hover:bg-white/10 hover:text-white"
            }`}
          >
            <FileSpreadsheet className={`w-4 h-4 ${activeTab === "Reports" ? "text-slate-900" : "text-indigo-100"}`} />
            Reports
          </button>
          <button
            onClick={() => {
              setActiveTab("Timetable");
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-semibold transition-all duration-200 ${
              activeTab === "Timetable"
                ? "bg-[#2cee9a] text-slate-900 shadow-sm"
                : "text-indigo-100 hover:bg-white/10 hover:text-white"
            }`}
          >
            <CalendarDays className={`w-4 h-4 ${activeTab === "Timetable" ? "text-slate-900" : "text-indigo-100"}`} />
            Timetable Grid
          </button>
        </nav>

        <div className="px-4 mt-auto pt-4 border-t border-white/10 space-y-2">
          <div className="w-full flex items-center justify-between px-4 py-2 bg-white/5 border border-white/10 rounded-lg font-sans text-xs font-semibold text-indigo-150 transition-all select-none">
            <button
              onClick={() => toggleDarkMode()}
              className="flex items-center gap-2.5 text-left flex-1 py-1 text-indigo-100 hover:text-white"
            >
              {isDarkMode ? <Moon className="w-4 h-4 text-amber-300" /> : <Sun className="w-4 h-4 text-yellow-300" />}
              <span>Dark Mode</span>
            </button>
            <button
              onClick={() => toggleDarkMode()}
              aria-label="Toggle Dark Mode"
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                isDarkMode ? "bg-emerald-400" : "bg-slate-400"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  isDarkMode ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-sans text-sm font-medium text-indigo-100 hover:bg-white/10 hover:text-white transition-all text-left"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Layout */}
      <main className="flex-1 lg:ml-[260px] ml-0 flex flex-col min-h-screen">
        {/* Top App Header */}
        <header className={`sticky top-0 z-30 h-16 flex items-center justify-between px-4 sm:px-8 shadow-sm transition-all duration-200 ${
          isDarkMode ? "bg-[#111827] border-b border-slate-800 text-slate-100" : "bg-white border-b border-[#c5c5d4] text-slate-800"
        }`}>
          <div className="flex items-center gap-3 sm:gap-8 h-full">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className={`p-2 -ml-2 rounded-lg transition-colors lg:hidden ${
                isDarkMode ? "hover:bg-slate-800 text-slate-300" : "hover:bg-slate-100 text-slate-700"
              }`}
              aria-label="Open Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className={`font-sans text-lg font-black tracking-tight ${isDarkMode ? "text-emerald-400" : "text-[#24389c]"}`}>AttendEase</span>
            <div className={`hidden sm:flex items-center gap-1.5 h-full px-1 font-sans text-xs font-bold cursor-pointer border-b-2 transition-colors ${
              isDarkMode ? "border-emerald-400 text-emerald-400" : "border-[#24389c] text-[#24389c]"
            }`}>
              Mentor - {assignedSections.length > 0 ? assignedSections.map(s => s.name).join(", ") : "Unassigned"}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative max-w-xs hidden lg:block">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="Search students..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`pl-9 pr-4 py-1.5 rounded-full focus:outline-none focus:ring-1 text-xs w-60 transition-all font-sans ${
                  isDarkMode 
                    ? "bg-[#1f2937] border border-slate-700 focus:ring-emerald-400 focus:bg-[#111827] text-slate-150 placeholder-slate-500" 
                    : "bg-[#f3f4f6] border border-transparent focus:ring-[#24389c] focus:bg-white text-slate-800 placeholder-slate-400"
                }`}
              />
            </div>
            <button className={`p-2 rounded-full transition-all relative ${
              isDarkMode ? "hover:bg-slate-800 text-slate-300" : "hover:bg-slate-100 text-slate-600"
            }`}>
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white" />
            </button>
            <button 
              onClick={() => setShowSettingsModal(true)} 
              className={`p-2 rounded-full transition-all ${
                isDarkMode ? "hover:bg-slate-800 text-slate-300" : "hover:bg-slate-100 text-slate-600"
              }`}
            >
              <Settings className="w-5 h-5" />
            </button>
            <div className={`h-8 w-px ${isDarkMode ? "bg-slate-800" : "bg-[#c5c5d4]"}`} />
            <div className={`relative group flex items-center gap-3 cursor-pointer p-1 rounded-lg transition-all ${
              isDarkMode ? "hover:bg-slate-800" : "hover:bg-slate-50"
            }`}>
              {/* STYLISH ONLY-TEXT INITIALS BADGE - STRICTLY NO IMAGES AS PER INSTRUCTIONS */}
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-[#24389c] flex items-center justify-center text-white font-extrabold text-xs tracking-wider uppercase border border-slate-300 shadow-sm shrink-0">
                {resolvedMentorInitials}
              </div>
              <div className="hidden lg:block text-left">
                <p className={`font-sans text-xs font-bold m-0 leading-tight ${isDarkMode ? "text-slate-100" : "text-[#191c1e]"}`}>{resolvedMentorName}</p>
                <p className="font-sans text-[10px] text-slate-500 m-0">Faculty Mentor</p>
              </div>

              {/* Hover Details Card (Tooltip) - ESSENTIALS DETAILS POP UP */}
              <div className={`absolute right-0 top-full mt-2 w-72 border rounded-xl p-4 shadow-2xl z-50 pointer-events-none opacity-0 translate-y-1 group-hover:pointer-events-auto group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 ${
                isDarkMode 
                  ? "bg-[#1f2937] border-slate-700 text-slate-100 shadow-black/80" 
                  : "bg-white border-[#c5c5d4] text-slate-800 shadow-slate-300"
              }`}>
                <div className="flex items-start gap-3 pb-3 border-b border-slate-200/50 dark:border-slate-700/50">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-400 to-[#24389c] text-white flex items-center justify-center font-black text-sm tracking-wider uppercase shrink-0 shadow-sm">
                    {resolvedMentorInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-black m-0 truncate">{resolvedMentorName}</p>
                    <p className="font-sans text-[10px] text-slate-400 dark:text-slate-300 m-0 truncate font-mono">{resolvedMentorEmail}</p>
                    <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded-full text-[8px] font-extrabold uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <span className="w-1 h-1 rounded-full bg-emerald-400 animate-ping" />
                      Active Faculty Mentor
                    </span>
                  </div>
                </div>

                <div className="py-2.5 space-y-2 text-xs border-b border-slate-200/50 dark:border-slate-700/50">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 dark:text-slate-350 font-bold uppercase tracking-wider">Department</span>
                    <span className="font-semibold text-[#24389c] dark:text-emerald-400">Computer Science</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 dark:text-slate-350 font-bold uppercase tracking-wider">Total Managed Students</span>
                    <span className="font-bold font-mono">{myStudents.length}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400 dark:text-slate-350 font-bold uppercase tracking-wider">Total Sections</span>
                    <span className="font-bold font-mono">{assignedSections.length}</span>
                  </div>
                </div>

                <div className="pt-2.5 space-y-2 text-left">
                  <div className="flex justify-between items-center text-[10px] uppercase tracking-wider">
                    <span className="text-slate-400 dark:text-slate-350 font-bold text-[9px]">Assigned Sections</span>
                    <span className="text-[#24389c] dark:text-emerald-400 font-bold font-mono">({assignedSections.length})</span>
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {assignedSections.map((sec, idx) => (
                      <div key={`${sec.id}-${idx}`} className={`p-1.5 border rounded-lg transition-all ${
                        isDarkMode 
                          ? "bg-slate-800/40 border-slate-700/60 hover:bg-slate-800" 
                          : "bg-slate-50 border-slate-100 hover:bg-slate-100/50"
                      }`}>
                        <div className="flex justify-between items-center">
                          <strong className={`text-[10px] font-black ${isDarkMode ? "text-emerald-400" : "text-[#24389c]"}`}>Section {sec.name}</strong>
                          <span className={`text-[8px] font-mono font-bold px-1 rounded ${
                            sec.status === 'Critical' 
                              ? 'bg-red-500/15 text-red-500' 
                              : 'bg-emerald-500/15 text-emerald-400'
                          }`}>
                            {sec.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-center mt-0.5 text-[8px] font-bold text-slate-450 font-mono">
                          <span>{sec.studentsCount} Students</span>
                          <span className="capitalize">{sec.description}</span>
                        </div>
                      </div>
                    ))}
                    {assignedSections.length === 0 && (
                      <p className="text-[10px] text-slate-400 font-medium m-0 italic py-1 text-center">No assigned sections.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Global Success Banner */}
        <AnimatePresence>
          {submitSuccess && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-emerald-600 text-white text-center py-3 text-xs font-sans font-bold shadow-lg"
            >
              Academic Register Hour 3 Attendance marks successfully submitted and pushed to HOD Analytics!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Outer Dashboard Scroll Container */}
        <section className="p-8 max-w-7xl mx-auto w-full space-y-6">
          {/* Active Tab Routing */}

          {/* TAB 1: STUDENT DIRECTORY */}
          {activeTab === "StudentList" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
                <div>
                  <h3 className="font-sans text-xl font-bold text-[#24389c] m-0">Student Directory roster</h3>
                  <p className="font-sans text-xs text-slate-500 m-0">Enrollments and attendance records for academic Cluster 3A</p>
                </div>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="px-4 py-2 bg-[#24389c] text-white font-sans text-xs font-semibold rounded-lg hover:opacity-90 transition shadow inline-flex items-center gap-1"
                >
                  <Plus className="w-4 h-4 animate-pulse" />
                  Enroll Fresh Student
                </button>
              </div>

              {/* Roster Directory statistics cards */}
              {showAvgAttendanceCard && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white border rounded-xl p-5 shadow-sm relative group">
                    <span className="font-sans text-[10px] text-[#006c49] font-bold uppercase tracking-wider block">Avg. Attendance</span>
                    <span className="text-2xl font-black text-[#006c49] mt-1 block">92.4%</span>
                    <button
                      onClick={() => {
                        setShowAvgAttendanceCard(false);
                        showToast("Dismissed statistics card: Avg. Attendance", "warning");
                      }}
                      className="absolute top-2 right-2 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                      title="Dismiss card"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Directory table */}
              <div className="bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-slate-50 border-b border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-4">
                  <span className="font-sans text-sm font-bold m-0">Section 3A Enrollment</span>
                  <div className="relative w-full sm:max-w-xs">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <Search className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      placeholder="Search profile list..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-[#c5c5d4] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#24389c] text-xs font-sans bg-[#f8f9fb]"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f8f9fb] border-b border-[#c5c5d4]">
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider">Roll Code</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider">Student Name</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider">Contact Information</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider">Enrollment Status</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#c5c5d4]">
                      {filteredStudents.map((s, idx) => (
                        <tr key={`${s.rollNo}-${idx}`} className="hover:bg-[#f8f9fb] transition-colors">
                          <td className="px-6 py-4 font-mono text-xs text-[#24389c] font-bold">
                            {s.rollNo}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-50 text-[#24389c] flex items-center justify-center font-bold text-xs shadow-sm">
                                {s.initials}
                              </div>
                              <div>
                                <span className="font-sans text-xs font-bold text-[#191c1e] block">{s.name}</span>
                                <span className="font-sans text-[10px] text-slate-400 capitalize">B.Tech - Comp Sci</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 space-y-1">
                            <span className="font-sans text-[11px] text-slate-600 flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {s.email}
                            </span>
                            <span className="font-sans text-[11px] text-slate-600 flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {s.phone}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider inline-block ${
                                s.status === "Active"
                                  ? "bg-emerald-50 text-[#006c49]"
                                  : s.status === "On Leave"
                                  ? "bg-[#ffddb8] text-[#805000]"
                                  : "bg-[#ffdad6] text-[#93000a]"
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              <button
                                onClick={() => showToast(`Redirecting to ${s.name}'s complete portfolio...`, "info")}
                                className="font-sans text-xs text-[#24389c] hover:bg-slate-100 px-3 py-1.5 rounded font-bold transition"
                                title="Attendance History"
                              >
                                History
                              </button>
                              <button
                                onClick={() => handleOpenEditModal(s)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition flex items-center justify-center border border-transparent hover:border-blue-200"
                                title="Edit Student Profile"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleOpenDeleteConfirm(s)}
                                className="p-1.5 text-[#ba1a1a] hover:bg-red-50 rounded transition flex items-center justify-center border border-transparent hover:border-red-200"
                                title="Delete Student from Section"
                              >
                                <Trash2 className="w-4 h-4" />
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

          {/* TAB 2: MARK ATTENDANCE */}
          {activeTab === "MarkAttendance" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
              {/* Left Column: Register Card */}
              <div className="lg:col-span-12 space-y-6">
                {/* Today's schedule component */}
                <div className="bg-white border border-[#c5c5d4] rounded-xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
                  <div>
                    <div className="flex items-center gap-1.5 text-[#006c49] mb-1.5 font-bold uppercase tracking-wider text-xs">
                      <Clock className="w-4 h-4 shrink-0 text-[#006c49]" />
                      Schedule for
                    </div>
                    <input
                      type="date"
                      value={markedDate}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setMarkedDate(e.target.value)}
                      className="font-sans text-xl font-black text-[#191c1e] m-0 border border-[#c5c5d4] rounded-md px-2 py-1 outline-none focus:ring-2 focus:ring-[#24389c]"
                    />
                  </div>

                  <div className="bg-slate-50 border-l-4 border-[#24389c] px-5 py-3 rounded-r-lg flex items-center gap-4 relative overflow-hidden flex-1 md:flex-initial">
                    <div>
                      <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest block font-bold m-0 leading-tight">Current Slot</p>
                      <strong className="text-[#24389c] text-sm font-bold block mt-1">Hour 3 Session</strong>
                    </div>
                    <div className="h-8 w-px bg-slate-300" />
                    <div>
                      <h4 className="font-sans text-sm font-bold text-[#191c1e] m-0">Data Structures &amp; Algorithms</h4>
                      <p className="font-sans text-xs text-slate-500 m-0 mt-0.5">11:00 AM - 12:00 PM · Room 402</p>
                    </div>
                  </div>
                </div>

                {/* Mark Attendance Interactive Register Grid */}
                <div className="bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden flex flex-col">
                  {/* Top command bar */}
                  <div className="px-6 py-4 bg-white border-b border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-4">
                    <h4 className="font-sans text-base font-black text-[#191c1e] m-0">Attendance Register</h4>
                    <div className="flex items-center gap-6">
                      {/* Checkbox select all present */}
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={selectAllActive}
                          onChange={handleSelectAllPresent}
                          className="rounded border-[#c5c5d4] text-[#24389c] focus:ring-[#24389c] h-4 w-4"
                        />
                        <span className="font-sans text-xs font-bold text-slate-600">Mark All Present</span>
                      </label>
                      <button
                        onClick={handleSubmitAttendance}
                        disabled={isSubmitting}
                        className="bg-[#24389c] hover:bg-[#1a2d85] text-white text-xs font-bold px-5 py-2.5 rounded-lg shadow-md transition active:scale-[0.98] disabled:opacity-75"
                      >
                        {isSubmitting ? "Submitting register..." : "Submit Attendance"}
                      </button>
                    </div>
                  </div>

                  {/* Register roll table */}
                  <div className="max-h-[600px] overflow-y-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 bg-[#f8f9fb] z-10 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[18%] font-extrabold pb-3 pt-3">ROLL NO</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[37%] font-extrabold pb-3 pt-3">STUDENT NAME</th>
                          {periodKeys.map((p, idx) => (
                            <th key={`${p}-${idx}`} className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[9%] font-extrabold pb-3 pt-3">{p}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((s, idx) => {
                          const badge = getBadgeStyle(s.rollNo, s.initials);
                          return (
                            <tr key={`${s.rollNo}-${idx}`} className="hover:bg-[#f8f9fb]/40 transition-colors">
                              <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-500">
                                {s.rollNo}
                              </td>
                              <td className="px-6 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs select-none shadow-xs shrink-0 ${badge.bg}`}>
                                    {badge.text}
                                  </div>
                                  <span className="font-sans text-xs font-bold text-[#191c1e]">{s.name}</span>
                                </div>
                              </td>
                              {/* Period columns */}
                              {periodKeys.map((period, pIdx) => {
                                const isPresent = getHistoryForDate(s, markedDate)[period] ?? false;
                                return (
                                  <td key={`td-${period}-${idx}-${pIdx}`} className="px-1 py-1 text-center">
                                    <div className="flex justify-center">
                                      <button
                                        type="button"
                                        onClick={() => handleTogglePeriod(s.rollNo, period)}
                                        className={`w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-xs transition duration-150 ${
                                          isPresent
                                            ? "bg-[#006c49] text-white border-none shadow-xs hover:bg-[#005237]"
                                            : "bg-white text-slate-400 border border-[#c5c5d4] hover:bg-slate-50"
                                        }`}
                                      >
                                        P
                                      </button>
                                    </div>
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>


            </div>
          )}

          {/* TAB: MARKED ATTENDANCE VIEW */}
          {activeTab === "MarkedAttendance" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                  <h3 className="font-sans text-xl font-black text-[#24389c] m-0">Marked Attendance Log</h3>
                  <p className="font-sans text-xs text-slate-500 m-0 mt-1">Review and audit marked attendance entries for the selected date</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <label className="font-sans text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Select Date</label>
                    <input
                      type="date"
                      value={markedDate}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setMarkedDate(e.target.value)}
                      className="border border-[#c5c5d4] rounded-lg px-3 py-1.5 text-xs font-sans font-bold text-slate-700 outline-none focus:ring-1 focus:ring-[#24389c]"
                    />
                  </div>
                  <button
                    onClick={() => setActiveTab("MarkAttendance")}
                    className="px-4 py-2 mt-4 bg-[#24389c] hover:bg-[#1a2d85] text-white text-xs font-sans font-bold rounded-lg shadow-md transition"
                  >
                    Edit Marked Register
                  </button>
                </div>
              </div>



              {/* Attendance Log Table Card */}
              <div className="bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden flex flex-col mt-4">
                <div className="px-6 py-4 bg-white border-b border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-4">
                  <h4 className="font-sans text-sm font-black text-[#191c1e] m-0">Marked Attendance Roll List</h4>
                  
                  {/* Filter Sub-navigation */}
                  <div className="flex items-center gap-2 bg-slate-50 border border-[#c5c5d4] rounded-lg p-1">
                    <button
                      onClick={() => setMarkedFilter("all")}
                      className={`px-3 py-1.5 rounded-md font-sans text-xs font-bold transition ${
                        markedFilter === "all"
                          ? "bg-white text-slate-900 shadow-xs border border-slate-200"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      All ({myStudents.length})
                    </button>
                    <button
                      onClick={() => setMarkedFilter("present")}
                      className={`px-3 py-1.5 rounded-md font-sans text-xs font-bold transition ${
                        markedFilter === "present"
                          ? "bg-[#006c49]/10 text-[#006c49] shadow-xs border border-transparent"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Present (
                      {myStudents.filter(s => periodKeys.some(p => getHistoryForDate(s, markedDate)[p] === true)).length}
                      )
                    </button>
                    <button
                      onClick={() => setMarkedFilter("full")}
                      className={`px-3 py-1.5 rounded-md font-sans text-xs font-bold transition ${
                        markedFilter === "full"
                          ? "bg-emerald-600 text-white shadow-xs border border-transparent"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Fully Present (
                      {myStudents.filter(s => periodKeys.every(p => getHistoryForDate(s, markedDate)[p] === true)).length}
                      )
                    </button>
                    <button
                      onClick={() => setMarkedFilter("absent")}
                      className={`px-3 py-1.5 rounded-md font-sans text-xs font-bold transition ${
                        markedFilter === "absent"
                          ? "bg-rose-100 text-rose-700 shadow-xs border border-transparent"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Absent (
                      {myStudents.filter(s => periodKeys.some(p => getHistoryForDate(s, markedDate)[p] === false)).length}
                      )
                    </button>
                  </div>
                </div>

                <div className="max-h-[600px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#f8f9fb] z-10 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[16%]">Roll No</th>
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[34%]">Student Name</th>
                        {periodKeys.map((p, idx) => (
                          <th key={`${p}-${idx}`} className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center w-[7%]">{p}</th>
                        ))}
                        <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right pr-8 w-[15%]">Marked Ratio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myStudents
                        .filter(s => {
                          const hist = getHistoryForDate(s, markedDate);
                          const ps = periodKeys;
                          if (markedFilter === "present") {
                            return ps.some(p => hist[p] === true);
                          }
                          if (markedFilter === "absent") {
                            return ps.some(p => hist[p] === false);
                          }
                          if (markedFilter === "full") {
                            return ps.every(p => hist[p] === true);
                          }
                          return true; 
                        })
                        .map((s, idx) => {
                          const badge = getBadgeStyle(s.rollNo, s.initials);
                          const hist = getHistoryForDate(s, markedDate);
                          const presentCount = periodKeys.filter(p => hist[p] === true).length;
                          
                          return (
                            <tr key={`${s.rollNo}-${idx}`} className="hover:bg-[#f8f9fb]/40 transition-colors">
                              <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-500">
                                {s.rollNo}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs select-none shadow-xs shrink-0 ${badge.bg}`}>
                                    {badge.text}
                                  </div>
                                  <div>
                                    <span className="font-sans text-xs font-bold text-[#191c1e] block">{s.name}</span>
                                    <span className="text-[9px] text-slate-400 font-sans block mt-0.5">{s.status} enrollment</span>
                                  </div>
                                </div>
                              </td>

                              {periodKeys.map((p, pIdx) => {
                                const isPresent = hist[p] === true;
                                return (
                                  <td key={`p-${p}-${s.rollNo}-${idx}-${pIdx}`} className="px-2 py-4">
                                    <div className="flex justify-center">
                                      {isPresent ? (
                                        <span className="inline-flex w-7 h-7 bg-emerald-50 text-[#006c49] border border-emerald-200 text-[10px] font-black items-center justify-center rounded-full shadow-xs cursor-default" title="Present">
                                          P
                                        </span>
                                      ) : (
                                        <span className="inline-flex w-7 h-7 bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black items-center justify-center rounded-full shadow-xs cursor-default" title="Absent">
                                          A
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                );
                              })}

                              <td className="px-6 py-4 text-right pr-8">
                                <div className="inline-flex flex-col items-end">
                                  <span className="font-mono text-xs font-bold text-slate-700">
                                    {presentCount} / {periodKeys.length}
                                  </span>
                                  <span className="text-[9px] text-slate-400 font-sans">
                                    periods present
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-4">
                  <span className="font-sans text-xs text-slate-500 font-medium">
                    This live view is read-only and displays submitted classroom roll-calls. To modify period markers, proceed to the register page.
                  </span>
                  <button
                    onClick={() => showToast("Exporting current day's live registry report...", "success")}
                    className="px-4 py-2 bg-[#24389c] hover:bg-[#1a2d85] text-white text-xs font-sans font-bold rounded-lg shadow-sm"
                  >
                    Export Daily Log
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SECTION REPORTS */}
          {activeTab === "Reports" && (
            <div className="space-y-6 animate-fade-in">

              {/* Student Month-wise Roll-call Reports Panel */}
              <div className="bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden flex flex-col mt-6">
                <div className="px-6 py-5 bg-white border-b border-[#c5c5d4] flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div>
                    <h4 className="font-sans text-base font-black text-[#191c1e] m-0">Student Monthly Attendance Ledger</h4>
                    <p className="font-sans text-xs text-slate-500 m-0 mt-0.5">Track detailed classes attended vs. conducted with dynamic percentages</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
                    {/* Theme selector dropdown */}
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-xs font-bold text-slate-600 shrink-0">Report Theme:</span>
                      <select
                        id="ledger-report-theme"
                        value={reportTheme}
                        onChange={(e) => setReportTheme(e.target.value)}
                        className="bg-slate-50 border border-[#c5c5d4] text-xs font-bold font-sans rounded-lg px-3 py-2 text-slate-700 outline-none focus:ring-1 focus:ring-[#24389c] cursor-pointer"
                      >
                        <option value="Semester Attendance Ledger">Semester Attendance Ledger</option>
                        <option value="Monthly Attendance Ledger">Monthly Attendance Ledger</option>
                      </select>
                    </div>

                    {/* Month selector dropdown */}
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-xs font-bold text-slate-600 shrink-0">Report Month:</span>
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="bg-slate-50 border border-[#c5c5d4] text-xs font-bold font-sans rounded-lg px-3 py-2 text-slate-700 outline-none focus:ring-1 focus:ring-[#24389c] cursor-pointer"
                      >
                        <option value={M1}>{M1}</option>
                        <option value={M2}>{M2}</option>
                        <option value={M3}>{M3}</option>
                      </select>
                    </div>

                    {/* Total Conducted classes control */}
                    <div className="flex items-center gap-2 bg-[#f8f9fb] border border-[#c5c5d4] rounded-lg p-1.5 px-3">
                      <span className="font-sans text-xs font-bold text-slate-600 shrink-0">Working Days in Month:</span>
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdateTotalClassesInMonth(selectedMonth, (monthlyTotalClassesByMonth[selectedMonth] || 24) - 1)}
                          className="w-7 h-7 text-xs font-black hover:bg-slate-50 font-sans border-r border-[#c5c5d4] flex items-center justify-center transition"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={monthlyTotalClassesByMonth[selectedMonth] || 24}
                          disabled
                          className="w-10 text-center font-mono font-bold text-xs p-0 text-slate-800 border-none outline-none focus:ring-0 bg-transparent select-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateTotalClassesInMonth(selectedMonth, (monthlyTotalClassesByMonth[selectedMonth] || 24) + 1)}
                          className="w-7 h-7 text-xs font-black hover:bg-slate-50 font-sans border-l border-[#c5c5d4] flex items-center justify-center transition"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sub search bar inside Ledger card */}
                <div className="px-6 py-3 bg-slate-50 border-b border-dashed border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="relative w-full sm:max-w-xs">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search reports by student name / roll..."
                      value={reportSearchTerm}
                      onChange={(e) => setReportSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-1.5 bg-white border border-[#c5c5d4] rounded-lg text-xs font-sans text-slate-700 outline-none focus:ring-1 focus:ring-[#24389c]"
                    />
                  </div>
                  <div className="text-slate-500 font-sans text-[11px] font-bold">
                    Showing <span className="text-[#24389c] font-bold">
                      {myStudents.filter((s) => {
                        return s.name.toLowerCase().includes(reportSearchTerm.toLowerCase()) ||
                          s.rollNo.toLowerCase().includes(reportSearchTerm.toLowerCase());
                      }).length}
                    </span> of <span className="font-bold">{myStudents.length}</span> students
                  </div>
                </div>

                {/* Table containing students and detailed classes info */}
                <div className="max-h-[600px] overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#f8f9fb] z-10 border-b border-slate-200">
                      {reportTheme === "Semester Attendance Ledger" ? (
                        <tr>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[11%] font-extrabold pb-3 pt-3">Roll No</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[17%] font-extrabold pb-3 pt-3">Student Name</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[21%] font-extrabold pb-3 pt-3 text-center">
                            <div>{M3} Details</div>
                            <div className="text-[8px] text-amber-600 capitalize tracking-normal font-bold mt-0.5">Classes Done — ML: {getSubjectSpecsForMonth(M3).CS401} | DBMS: {getSubjectSpecsForMonth(M3).CS402} | OS: {getSubjectSpecsForMonth(M3).CS403} | TOC: {getSubjectSpecsForMonth(M3).CS404}</div>
                          </th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[21%] font-extrabold pb-3 pt-3 text-center">
                            <div>{M2} Details</div>
                            <div className="text-[8px] text-amber-600 capitalize tracking-normal font-bold mt-0.5">Classes Done — ML: {getSubjectSpecsForMonth(M2).CS401} | DBMS: {getSubjectSpecsForMonth(M2).CS402} | OS: {getSubjectSpecsForMonth(M2).CS403} | TOC: {getSubjectSpecsForMonth(M2).CS404}</div>
                          </th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[21%] font-extrabold pb-3 pt-3 text-center">
                            <div>{M1} Details</div>
                            <div className="text-[8px] text-amber-600 capitalize tracking-normal font-bold mt-0.5">Classes Done — ML: {getSubjectSpecsForMonth(M1).CS401} | DBMS: {getSubjectSpecsForMonth(M1).CS402} | OS: {getSubjectSpecsForMonth(M1).CS403} | TOC: {getSubjectSpecsForMonth(M1).CS404}</div>
                          </th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[9%] font-extrabold pb-3 pt-3 text-right pr-8 font-extrabold">Semester Summary</th>
                        </tr>
                      ) : reportTheme === "Subject-wise Summary" ? (
                        <tr>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[12%] font-extrabold pb-3 pt-3">Roll No</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[20%] font-extrabold pb-3 pt-3">Student Name</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[11%] font-extrabold pb-3 pt-3 text-center">ML (CS401)</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[11%] font-extrabold pb-3 pt-3 text-center">DBMS (CS402)</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[11%] font-extrabold pb-3 pt-3 text-center">OS (CS403)</th>
                          <th className="px-2 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[11%] font-extrabold pb-3 pt-3 text-center">TOC (CS404)</th>
                          <th className="px-4 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[12%] font-extrabold pb-3 pt-3 text-center">Total Attd/Done</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[12%] font-extrabold pb-3 pt-3 text-right pr-8">Percentage</th>
                        </tr>
                      ) : (
                        <tr>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[16%] font-extrabold pb-3 pt-3">Roll No</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[34%] font-extrabold pb-3 pt-3">Student Name</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[25%] font-extrabold pb-3 pt-3 text-center">Days Attended ({selectedMonth})</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[12%] font-extrabold pb-3 pt-3 text-center">Working Days</th>
                          <th className="px-6 py-3 font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest w-[13%] font-extrabold pb-3 pt-3 text-right pr-8">Percentage</th>
                        </tr>
                      )}
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myStudents
                        .filter((s) => {
                          return s.name.toLowerCase().includes(reportSearchTerm.toLowerCase()) ||
                            s.rollNo.toLowerCase().includes(reportSearchTerm.toLowerCase());
                        })
                        .map((s, idx) => {
                          const badge = getBadgeStyle(s.rollNo, s.initials);
                          const attendedVal = getMonthlyAttended(s.rollNo, selectedMonth, s);
                          const totalVal = monthlyTotalClassesByMonth[selectedMonth] || 24;
                          const pctValue = totalVal > 0 ? (attendedVal / totalVal) * 100 : 0;
                          
                          // Percentage with only one digit after decimal if needed
                          const formattedPct = pctValue % 1 === 0 ? pctValue.toFixed(0) : pctValue.toFixed(1);
                          const isDefaulter = pctValue < 75;

                          if (reportTheme === "Semester Attendance Ledger") {
                            const summary = getStudentSemesterSummary(s);
                            return (
                              <tr key={`${s.rollNo}-ledger-${idx}`} className="hover:bg-[#f8f9fb]/40 transition-colors">
                                <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-500">
                                  {s.rollNo}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs select-none shadow-xs shrink-0 ${badge.bg}`}>
                                      {badge.text}
                                    </div>
                                    <div>
                                      <span className="font-sans text-xs font-bold text-[#191c1e] block">{s.name}</span>
                                      <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider mt-0.5 ${
                                        s.status === "Active"
                                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                          : s.status === "On Leave"
                                          ? "bg-amber-50 text-amber-700 border border-amber-100"
                                          : "bg-rose-50 text-rose-700 border border-rose-100"
                                      }`}>
                                        {s.status}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                                {summary.monthData.map((m, mIdx) => (
                                  <td key={`ledger-month-${m.month}-${idx}-${mIdx}`} className="px-2 py-4">
                                    <div className="flex flex-col gap-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-150 shadow-2xs max-w-[210px] mx-auto">
                                      <div className="flex justify-between items-center border-b border-slate-200/60 pb-1">
                                        <span className="text-[10px] font-extrabold text-slate-600 font-sans uppercase tracking-wider">{m.month}</span>
                                        <span className="font-mono font-black text-[10.5px] text-[#24389c] bg-[#24389c]/5 px-2 py-0.5 rounded border border-[#24389c]/10">
                                          {m.attended} / {m.conducted}
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[9px] font-mono leading-none">
                                        <div 
                                          title={`ML: ${m.subjects.CS401.attended} attended of ${m.subjects.CS401.conducted} classes done`}
                                          className="flex justify-between items-center bg-white px-1 py-0.5 rounded border border-slate-100 cursor-help hover:border-[#24389c]/40 hover:bg-[#24389c]/2 transition-colors"
                                        >
                                          <span className="font-sans font-bold text-slate-500">ML:</span>
                                          <span className="font-bold text-slate-700">{m.subjects.CS401.attended}/{m.subjects.CS401.conducted}</span>
                                        </div>
                                        <div 
                                          title={`DBMS: ${m.subjects.CS402.attended} attended of ${m.subjects.CS402.conducted} classes done`}
                                          className="flex justify-between items-center bg-white px-1 py-0.5 rounded border border-slate-100 cursor-help hover:border-[#24389c]/40 hover:bg-[#24389c]/2 transition-colors"
                                        >
                                          <span className="font-sans font-bold text-slate-500">DBMS:</span>
                                          <span className="font-bold text-slate-700">{m.subjects.CS402.attended}/{m.subjects.CS402.conducted}</span>
                                        </div>
                                        <div 
                                          title={`OS: ${m.subjects.CS403.attended} attended of ${m.subjects.CS403.conducted} classes done`}
                                          className="flex justify-between items-center bg-white px-1 py-0.5 rounded border border-slate-100 cursor-help hover:border-[#24389c]/40 hover:bg-[#24389c]/2 transition-colors"
                                        >
                                          <span className="font-sans font-bold text-slate-500">OS:</span>
                                          <span className="font-bold text-slate-700">{m.subjects.CS403.attended}/{m.subjects.CS403.conducted}</span>
                                        </div>
                                        <div 
                                          title={`TOC: ${m.subjects.CS404.attended} attended of ${m.subjects.CS404.conducted} classes done`}
                                          className="flex justify-between items-center bg-white px-1 py-0.5 rounded border border-slate-100 cursor-help hover:border-[#24389c]/40 hover:bg-[#24389c]/2 transition-colors"
                                        >
                                          <span className="font-sans font-bold text-slate-500">TOC:</span>
                                          <span className="font-bold text-slate-700">{m.subjects.CS404.attended}/{m.subjects.CS404.conducted}</span>
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                ))}
                                <td className="px-6 py-4 text-right pr-8">
                                  <div className="inline-flex flex-col items-end gap-1">
                                    <span className={`font-sans text-xs font-black px-2 py-0.5 rounded ${
                                      summary.percentage < 75 ? "bg-red-50 text-red-700 border border-red-100" : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                    }`}>
                                      {summary.percentage.toFixed(1)}%
                                    </span>
                                    <div className="text-[10px] font-sans text-slate-500 text-right space-y-0.5 font-bold leading-tight mt-1">
                                      <div>Done: <span className="font-mono text-slate-700">{summary.semesterConducted}</span></div>
                                      <div>Attd: <span className="font-mono text-[#24389c]">{summary.semesterAttended}</span></div>
                                      <div>Days: <span className="font-mono text-emerald-600">{summary.workingDays}</span></div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            );
                          }

                          if (reportTheme === "Subject-wise Summary") {
                            const dist = getSubjectWiseDistribution(s, selectedMonth);
                            const calculatedTotalVal = dist.CS401.conducted + dist.CS402.conducted + dist.CS403.conducted + dist.CS404.conducted;
                            const calculatedAttendedVal = dist.CS401.attended + dist.CS402.attended + dist.CS403.attended + dist.CS404.attended;
                            const calculatedPct = calculatedTotalVal > 0 ? (calculatedAttendedVal / calculatedTotalVal) * 100 : 0;
                            const formattedCalculatedPct = calculatedPct % 1 === 0 ? calculatedPct.toFixed(0) : calculatedPct.toFixed(1);
                            const isCalculatedDefaulter = calculatedPct < 75;
                            return (
                              <tr key={`${s.rollNo}-subject-${idx}`} className="hover:bg-[#f8f9fb]/40 transition-colors">
                                <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-500">
                                  {s.rollNo}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs select-none shadow-xs shrink-0 ${badge.bg}`}>
                                      {badge.text}
                                    </div>
                                    <div>
                                      <span className="font-sans text-xs font-bold text-[#191c1e] block">{s.name}</span>
                                      <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider mt-0.5 ${
                                        s.status === "Active"
                                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                          : s.status === "On Leave"
                                          ? "bg-amber-50 text-amber-700 border border-amber-100"
                                          : "bg-rose-50 text-rose-700 border border-rose-100"
                                      }`}>
                                        {s.status}
                                      </span>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-2 py-4">
                                  <div className="flex flex-col items-center">
                                    <span className="font-mono font-bold text-xs text-[#24389c] bg-[#24389c]/5 px-2.5 py-1 rounded border border-[#24389c]/10">
                                      {dist.CS401.attended} / {dist.CS401.conducted}
                                    </span>
                                    <span className="text-[8px] text-slate-400 font-sans tracking-wide mt-1 uppercase font-semibold">Machine Lrng</span>
                                  </div>
                                </td>
                                <td className="px-2 py-4">
                                  <div className="flex flex-col items-center">
                                    <span className="font-mono font-bold text-xs text-[#24389c] bg-[#24389c]/5 px-2.5 py-1 rounded border border-[#24389c]/10">
                                      {dist.CS402.attended} / {dist.CS402.conducted}
                                    </span>
                                    <span className="text-[8px] text-slate-400 font-sans tracking-wide mt-1 uppercase font-semibold">DBMS</span>
                                  </div>
                                </td>
                                <td className="px-2 py-4">
                                  <div className="flex flex-col items-center">
                                    <span className="font-mono font-bold text-xs text-[#24389c] bg-[#24389c]/5 px-2.5 py-1 rounded border border-[#24389c]/10">
                                      {dist.CS403.attended} / {dist.CS403.conducted}
                                    </span>
                                    <span className="text-[8px] text-slate-400 font-sans tracking-wide mt-1 uppercase font-semibold">Operating Sys</span>
                                  </div>
                                </td>
                                <td className="px-2 py-4">
                                  <div className="flex flex-col items-center">
                                    <span className="font-mono font-bold text-xs text-[#24389c] bg-[#24389c]/5 px-2.5 py-1 rounded border border-[#24389c]/10">
                                      {dist.CS404.attended} / {dist.CS404.conducted}
                                    </span>
                                    <span className="text-[8px] text-slate-400 font-sans tracking-wide mt-1 uppercase font-semibold">Theory of Comp</span>
                                  </div>
                                </td>
                                <td className="px-4 py-4 text-center">
                                  <div className="flex flex-col items-center">
                                    <span className="font-mono font-black text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
                                      {calculatedAttendedVal} / {calculatedTotalVal}
                                    </span>
                                    <span className="text-[8px] text-slate-400 font-sans uppercase tracking-wide mt-1 font-semibold">All Subjects</span>
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-right pr-8">
                                  <div className="inline-flex flex-col items-end gap-0.5">
                                    <span className={`font-sans text-xs font-black ${
                                      isCalculatedDefaulter ? "text-[#ba1a1a]" : "text-[#006c49]"
                                    }`}>
                                      {formattedCalculatedPct}%
                                    </span>
                                    <span className={`text-[8px] font-bold uppercase tracking-wider ${
                                      isCalculatedDefaulter ? "text-red-500" : "text-emerald-600"
                                    }`}>
                                      {isCalculatedDefaulter ? "Defaulter Alert" : "Att. Regular"}
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          }

                          return (
                            <tr key={`${s.rollNo}-default-${idx}`} className="hover:bg-[#f8f9fb]/40 transition-colors">
                              <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-500">
                                {s.rollNo}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs select-none shadow-xs shrink-0 ${badge.bg}`}>
                                    {badge.text}
                                  </div>
                                  <div>
                                    <span className="font-sans text-xs font-bold text-[#191c1e] block">{s.name}</span>
                                    <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider mt-0.5 ${
                                      s.status === "Active"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                                        : s.status === "On Leave"
                                        ? "bg-amber-50 text-amber-700 border border-amber-100"
                                        : "bg-rose-50 text-rose-700 border border-rose-100"
                                    }`}>
                                      {s.status}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex justify-center items-center gap-2">
                                  <span className="font-mono font-black text-sm text-[#24389c] bg-[#24389c]/5 px-3 py-1 rounded-md border border-[#24389c]/10">
                                    {attendedVal}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-sans font-medium uppercase tracking-wider">days</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-center font-mono text-xs font-bold text-slate-500">
                                {totalVal}
                              </td>
                              <td className="px-6 py-4 text-right pr-8">
                                <div className="inline-flex flex-col items-end gap-0.5">
                                  <span className={`font-sans text-xs font-black ${
                                    isDefaulter ? "text-[#ba1a1a]" : "text-[#006c49]"
                                  }`}>
                                    {formattedPct}%
                                  </span>
                                  <span className={`text-[8px] font-bold uppercase tracking-wider ${
                                    isDefaulter ? "text-red-500" : "text-emerald-600"
                                  }`}>
                                    {isDefaulter ? "Defaulter Alert" : "Att. Regular"}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-4">
                  <span className="font-sans text-xs text-slate-500 font-medium">
                    Ledger dynamically updates real-time analytics ratios and overall term scores when classes are adjusted.
                  </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => {
                          showToast(`Monthly report spreadsheet attendance roster for ${selectedMonth} compiled perfectly!`, "success");
                        }}
                        className="px-4 py-2 border border-[#c5c5d4] text-slate-700 bg-white hover:bg-slate-50 text-xs font-sans font-bold rounded-lg shadow-xs transition active:scale-[0.98]"
                      >
                        Export Spreadsheet
                      </button>
                      <button
                        onClick={() => {
                          setShowExportPDFModal(true);
                        }}
                        className="px-4 py-2 bg-[#24389c] hover:bg-[#1a2d85] text-white text-xs font-sans font-bold rounded-lg shadow-md transition flex items-center gap-1.5 active:scale-[0.98]"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Export PDF (Govt College format)
                      </button>
                    </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: TIMETABLE GRID FOR ASSIGNED SECTIONS */}
          {activeTab === "Timetable" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h3 className="font-sans text-xl font-bold text-[#24389c] m-0">Timetable Scheduling</h3>
                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    <span className="text-xs font-bold text-slate-600">Assigned Section:</span>
                    <span className="text-xs font-sans font-bold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg px-3 py-1.5 shadow-sm">
                      {assignedSections.find(s => s.id === timetableSectionId)?.name || "Default Section"}
                    </span>
                    {activeTimetableObj && (
                      <div className="px-2.5 py-1 text-xs font-sans font-bold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg">
                        Classes Scheduled: {timetable.reduce((acc, slot) => acc + Object.keys(slot.days || {}).length, 0)}
                      </div>
                    )}
                  </div>
                </div>

                {activeTimetableObj ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleClearTimetable}
                      className="px-3 py-1.5 border border-red-200 hover:bg-red-50 text-red-600 font-sans text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      Clear All Slots
                    </button>
                    <button
                      onClick={handleResetTimetable}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 font-sans text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      Reset Defaults
                    </button>
                    <button
                      onClick={() => setShowAddPeriodModal(true)}
                      className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 font-sans text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      Add Period
                    </button>
                    <button
                      onClick={handleOpenBulkEditor}
                      className="px-3 py-1.5 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-sans text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Bulk Schedule Grid
                    </button>
                    <button
                      onClick={() => setShowGeneratePeriodsModal(true)}
                      className="px-3 py-1.5 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-sans text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    >
                      Auto-Generate Periods
                    </button>
                    <button
                      onClick={() => {
                        setSelectedPeriod(1);
                        setSelectedTimeLabel("09:00 AM");
                        setSelectedDay("Monday");
                        setSelectedSubject("");
                        setSelectedTeacher("");
                        setSelectedRoom("");
                        setShowEditSlotModal(true);
                      }}
                      className="px-4 py-2 bg-[#24389c] hover:bg-[#3f51b5] text-white font-sans text-xs font-bold rounded-lg shadow inline-flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Insert Manual Slot
                    </button>
                  </div>
                ) : null}
              </div>

              {!activeTimetableObj ? (
                <div className="bg-white border rounded-xl p-8 shadow-sm max-w-lg mx-auto text-center space-y-4">
                  <div className="w-16 h-16 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto border border-amber-100">
                    <CalendarDays className="w-8 h-8" />
                  </div>
                  <h3 className="font-sans text-lg font-bold text-slate-800 m-0">No Timetable Configured</h3>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                    The chosen section <strong>&quot;{assignedSections.find(s => s.id === timetableSectionId)?.name || "Section"}&quot;</strong> does not have an active timetable configured yet. Create a schedule ledger now to manage lectures, breaks, and room allocations.
                  </p>
                  <button
                    onClick={handleCreateTimetableForSection}
                    className="px-5 py-2.5 bg-[#24389c] hover:bg-[#3f51b5] text-white font-sans text-xs font-bold rounded-lg shadow-md transition-all cursor-pointer inline-flex items-center gap-2 animate-pulse"
                  >
                    <Sparkles className="w-4 h-4 text-emerald-300" />
                    Create Timetable Structure
                  </button>
                </div>
              ) : (
                <>
                  {/* Dense Scheduling Grid Table */}
                  <div className="bg-white border border-[#c5c5d4] rounded-xl shadow-sm overflow-hidden">
                    <div className="px-6 py-4 bg-slate-50 border-b border-[#c5c5d4] flex justify-between items-center">
                      <span className="font-sans text-sm font-bold m-0 uppercase tracking-wider text-slate-500">Section Schedule Ledger</span>
                      <span className="text-[10px] bg-[#6cf8bb]/20 text-[#006c49] font-bold px-3 py-1 rounded">
                        {assignedSections.find(s => s.id === timetableSectionId)?.name} (Active)
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse border-b">
                        <thead>
                          <tr className="bg-[#f8f9fb] text-[10px] font-bold text-slate-500 uppercase tracking-wider divide-x divide-[#c5c5d4] border-b">
                            <th className="px-4 py-3 text-center">Period &amp; Hourly</th>
                            <th className="px-4 py-3">Monday</th>
                            <th className="px-4 py-3">Tuesday</th>
                            <th className="px-4 py-3">Wednesday</th>
                            <th className="px-4 py-3">Thursday</th>
                            <th className="px-4 py-3">Friday</th>
                            <th className="px-4 py-3">Saturday</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {timetable.length === 0 && (
                            <tr>
                              <td colSpan={7} className="px-6 py-12 text-center text-slate-500 font-sans bg-slate-50/50">
                                <CalendarDays className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                                <h4 className="text-sm font-bold text-slate-700 m-0">No Timetable Configured</h4>
                                <p className="text-xs mt-1 max-w-sm mx-auto">Please use the &quot;Add Period&quot; button above or &quot;Auto-Generate Periods&quot; to initialize your schedule layout.</p>
                                <div className="flex justify-center gap-2 mt-4 flex-wrap">
                                  <button
                                    onClick={() => setShowAddPeriodModal(true)}
                                    className="px-4 py-2 bg-[#24389c] hover:bg-[#3f51b5] text-white font-sans text-xs font-bold rounded-lg shadow-sm transition-colors cursor-pointer"
                                  >
                                    Add Manual Period
                                  </button>
                                  <button
                                    onClick={() => setShowGeneratePeriodsModal(true)}
                                    className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 font-sans text-xs font-bold rounded-lg transition-colors cursor-pointer"
                                  >
                                    Auto-Generate Bulk Periods
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                          {timetable.map((slot, index) => {
                            const isLunchBreak = checkIsBreak(slot.name, slot.period);
                            if (isLunchBreak) {
                                return (
                                  <tr key={`tr-${slot.period}-${index}`} className="bg-slate-100/80 hover:bg-slate-200/60 divide-x divide-slate-100 font-sans text-xs transition-colors">
                                    <td
                                      colSpan={7}
                                      className="px-4 py-6 text-center hover:bg-slate-200/50 cursor-pointer relative group transition-colors"
                                      onClick={() => {
                                        setSelectedPeriod(slot.period);
                                        setSelectedPeriodName(getPeriodDisplayName(slot, timetable));
                                        setSelectedTimeLabel(slot.time);
                                        setShowPeriodConfigModal(true);
                                      }}
                                      title="Click to completely customize this break"
                                    >
                                      <div className="flex flex-col items-center justify-center">
                                        <span className="text-sm font-black text-[#24389c] block uppercase tracking-widest text-center">
                                          {slot.name}
                                        </span>
                                        <span className="text-[10px] text-slate-500 font-semibold block mt-1">
                                          {slot.time}
                                        </span>
                                      </div>
                                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] bg-slate-200 text-slate-600 px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                                        Configure Break
                                      </span>
                                    </td>
                                  </tr>
                                );
                            }
                            return (
                              <tr key={`tr-${slot.period}-${index}`} className="hover:bg-slate-50 divide-x divide-slate-100 font-sans text-xs">
                                <td className="px-4 py-4 bg-slate-100/50 hover:bg-slate-200/50 cursor-pointer transition-colors font-bold text-[#24389c] whitespace-nowrap text-center relative group" onClick={() => { setSelectedPeriod(slot.period); setSelectedPeriodName(getPeriodDisplayName(slot.name ? slot : { ...slot, name: `Period ${getPeriodDisplayNumber(slot, timetable)}` }, timetable)); setSelectedTimeLabel(slot.time); setShowPeriodConfigModal(true); }} title="Click to completely customize this period">
                                  <span className="block text-sm font-black">{slot.name || `Period ${getPeriodDisplayNumber(slot, timetable)}`}</span>
                                  <span className="text-[9px] text-slate-400 font-medium block mt-0.5">{slot.time}</span>
                                  <span className="absolute right-1 top-1 text-[8px] bg-slate-200 text-[#24389c] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">Edit</span>
                                </td>
                                {(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const).map((day) => {
                                  const daySlot = slot.days[day];
                                  return (
                                    <td
                                      key={day}
                                      onClick={() => {
                                        setSelectedPeriod(slot.period);
                                        setSelectedTimeLabel(slot.time);
                                        setSelectedDay(day);
                                        setSelectedSubject(daySlot?.subject || "");
                                        setSelectedTeacher(daySlot?.teacher || "");
                                        setSelectedRoom(daySlot?.room || "");
                                        setShowEditSlotModal(true);
                                      }}
                                      className="px-4 py-4 hover:bg-slate-100/80 cursor-pointer transition-all group relative text-left"
                                      title="Click to edit or schedule slot"
                                    >
                                      {daySlot ? (
                                        <div className="relative">
                                          <strong className="text-[#191c1e] text-xs block font-bold transition-colors group-hover:text-[#24389c]">
                                            {daySlot.subject}
                                          </strong>
                                          <span className="text-[10px] text-slate-400 block mt-0.5">{daySlot.teacher}</span>
                                          {daySlot.room && (
                                            <span className="inline-block mt-1 text-[9px] font-semibold text-[#006c49] bg-emerald-50 px-1 rounded">
                                              {daySlot.room}
                                            </span>
                                          )}
                                          <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="text-[8px] text-[#24389c] bg-indigo-50 px-1.5 py-0.5 rounded font-black uppercase tracking-wider">
                                              Edit
                                            </span>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="flex justify-between items-center py-1">
                                          <span className="text-slate-300 block italic text-[10px]">Unscheduled</span>
                                          <span className="text-[8px] text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity font-extrabold uppercase tracking-wider whitespace-nowrap">
                                            + Assign
                                          </span>
                                        </div>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Dynamic Enroll Student Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border rounded-xl overflow-hidden p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-3">Enroll New Student in Section 3A</h3>
              <form onSubmit={handleAddNewStudent} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Student Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maya Thompson"
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Roll / Register Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 20CS311"
                    value={newStudentRoll}
                    onChange={(e) => setNewStudentRoll(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Email Address (Optional)</label>
                  <input
                    type="email"
                    placeholder="e.g. maya@edu.com"
                    value={newStudentEmail}
                    onChange={(e) => setNewStudentEmail(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Contact Phone (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +1 555 123 4567"
                    value={newStudentPhone}
                    onChange={(e) => setNewStudentPhone(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 font-bold text-slate-500 hover:bg-slate-100 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#24389c] text-white font-bold rounded hover:opacity-90 transition shadow"
                  >
                    Enroll Student
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Edit Student Modal */}
      <AnimatePresence>
        {showEditModal && editingStudent && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border rounded-xl overflow-hidden p-6 w-full max-w-md shadow-2xl relative"
            >
              <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-3">Modify Student Data</h3>
              <form onSubmit={handleEditStudentSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Student Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Maya Thompson"
                    value={editStudentName}
                    onChange={(e) => setEditStudentName(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Roll / Register Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 20CS311"
                    value={editStudentRoll}
                    onChange={(e) => setEditStudentRoll(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Email Address (Optional)</label>
                  <input
                    type="email"
                    placeholder="e.g. maya@edu.com"
                    value={editStudentEmail}
                    onChange={(e) => setEditStudentEmail(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Contact Phone (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +1 555 123 4567"
                    value={editStudentPhone}
                    onChange={(e) => setEditStudentPhone(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Enrollment Status</label>
                  <select
                    value={editStudentStatus}
                    onChange={(e) => setEditStudentStatus(e.target.value as any)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none focus:ring-1 focus:ring-[#24389c]"
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Suspended">Suspended</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingStudent(null);
                    }}
                    className="px-4 py-2 font-bold text-slate-500 hover:bg-slate-100 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#24389c] text-white font-bold rounded hover:opacity-90 transition shadow"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Delete Confirm Modal */}
      <AnimatePresence>
        {showDeleteConfirm && studentToDelete && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden p-6 w-full max-w-sm shadow-2xl relative"
            >
              <div className="flex gap-4 items-start mb-4">
                <div className="w-10 h-10 rounded-full bg-red-50 text-red-650 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5 text-[#ba1a1a]" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-bold text-[#191c1e] m-0 mb-1">Remove Student?</h3>
                  <p className="font-sans text-xs text-slate-500 m-0">
                    Are you sure you want to remove <span className="font-bold text-[#191c1e]">{studentToDelete.name}</span> (<span className="font-mono text-[11px]">{studentToDelete.rollNo}</span>) from the Active 3A Roster?
                  </p>
                </div>
              </div>
              <p className="font-sans text-[11px] text-[#ba1a1a] bg-red-50/50 p-2.5 rounded-lg border border-red-100 m-0 mb-5 leading-relaxed">
                This action is non-reversible and will permanently clear their attendance records from the local memory.
              </p>
              <div className="flex justify-end gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setStudentToDelete(null);
                  }}
                  className="px-4 py-2 font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="px-5 py-2 bg-[#ba1a1a] text-white font-bold rounded-lg hover:bg-red-700 transition shadow-md"
                >
                  Yes, Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Export to PDF Custom Dialog Modal */}
      <AnimatePresence>
        {showExportPDFModal && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border rounded-xl overflow-hidden p-6 w-full max-w-lg shadow-2xl relative"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-sans text-base font-bold text-[#24389c] m-0">
                  Export Monthly Attendance (Govt Format)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowExportPDFModal(false)}
                  className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition font-bold"
                >
                  &times;
                </button>
              </div>

              <div className="space-y-4">
                <p className="font-sans text-xs text-slate-500 m-0">
                  Configure output parameters to match the government college standard template exactly before saving.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="font-sans text-[10px] font-bold text-slate-600 uppercase tracking-wider block">College Header</label>
                    <input
                      type="text"
                      value={pdfCollegeName}
                      onChange={(e) => setPdfCollegeName(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-[#c5c5d4] rounded-lg text-xs font-sans text-slate-700 font-bold outline-none focus:ring-1 focus:ring-[#24389c]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-sans text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Course Title</label>
                    <input
                      type="text"
                      value={pdfCourse}
                      onChange={(e) => setPdfCourse(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-[#c5c5d4] rounded-lg text-xs font-sans text-slate-700 font-bold outline-none focus:ring-1 focus:ring-[#24389c]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-sans text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Branch Dept</label>
                    <input
                      type="text"
                      value={pdfBranch}
                      onChange={(e) => setPdfBranch(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-[#c5c5d4] rounded-lg text-xs font-sans text-slate-700 font-bold outline-none focus:ring-1 focus:ring-[#24389c]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-sans text-[10px] font-bold text-slate-600 uppercase tracking-wider block">Semester</label>
                    <input
                      type="text"
                      value={pdfSemester}
                      onChange={(e) => setPdfSemester(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-[#c5c5d4] rounded-lg text-xs font-sans text-slate-700 font-bold outline-none focus:ring-1 focus:ring-[#24389c]"
                    />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <span className="font-sans text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Export Template Mode</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPdfExportMode("live")}
                      className={`p-2.5 text-xs font-sans font-bold rounded-lg border flex flex-col items-center gap-1 transition ${
                        pdfExportMode === "live"
                          ? "bg-indigo-50 border-[#24389c] text-[#24389c]"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span>Active Class Ledger</span>
                      <span className="text-[9px] font-normal text-slate-400">Uses dynamic class students & roll records</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfExportMode("blank")}
                      className={`p-2.5 text-xs font-sans font-bold rounded-lg border flex flex-col items-center gap-1 transition ${
                        pdfExportMode === "blank"
                          ? "bg-indigo-50 border-[#24389c] text-[#24389c]"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span>Official Empty Template</span>
                      <span className="text-[9px] font-normal text-slate-400">Pithapur college 24AI01-24AI42 blank template</span>
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-3.5 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowExportPDFModal(false)}
                    className="px-4 py-2 border rounded-lg text-xs font-sans font-bold text-slate-500 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleExportToPDF();
                      setShowExportPDFModal(false);
                    }}
                    className="px-5 py-2 bg-[#24389c] hover:bg-[#1a2d85] text-white text-xs font-sans font-bold rounded-lg shadow-md transition flex items-center gap-1.5"
                  >
                    <FileDown className="w-4 h-4" />
                    Download PDF
                </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Timetable Edit Slot Modal */}
      {showEditSlotModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
          >
            <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Configure Class Slot</h3>
            <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
              Period {selectedPeriod} · {selectedDay}
            </p>
            
            <form onSubmit={handleSaveSlot} className="space-y-4">
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Subject Theme</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Compiler Design"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Teacher/Mentor</label>
                  <input
                    type="text"
                    required
                    placeholder="Dr. Smith"
                    value={selectedTeacher}
                    onChange={(e) => setSelectedTeacher(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Classroom/Lab</label>
                  <input
                    type="text"
                    placeholder="e.g. LT-105"
                    value={selectedRoom}
                    onChange={(e) => setSelectedRoom(e.target.value)}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Hourly Time Slot Label</label>
                <input
                  type="text"
                  value={selectedTimeLabel}
                  onChange={(e) => setSelectedTimeLabel(e.target.value)}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setShowEditSlotModal(false)}
                  className="px-3 py-1.5 text-slate-500 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#24389c] text-white rounded hover:bg-[#3f51b5] transition-colors"
                >
                  Save Slot
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Period Config Modal */}
      {showPeriodConfigModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
          >
            <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Configure Period Row</h3>
            <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
              Period {selectedPeriod} Layout
            </p>
            
            <form onSubmit={handleSavePeriodConfig} className="space-y-4">
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Period Custom Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lunch Break"
                  value={selectedPeriodName}
                  onChange={(e) => setSelectedPeriodName(e.target.value)}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                />
              </div>
              
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Timings</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 11:00 AM - 12:00 PM"
                  value={selectedTimeLabel}
                  onChange={(e) => setSelectedTimeLabel(e.target.value)}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t flex justify-between items-center text-xs font-semibold">
                <button
                  type="button"
                  onClick={handleDeletePeriod}
                  className="px-3 py-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                >
                  Delete Period
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPeriodConfigModal(false)}
                    className="px-3 py-1.5 text-slate-500 hover:bg-slate-100 rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#24389c] text-white rounded hover:bg-[#3f51b5] transition-colors"
                  >
                    Save Config
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Add Period Modal */}
      {showAddPeriodModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
          >
            <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Add New Period Row</h3>
            <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
              Insert Customize Row
            </p>
            
            <form onSubmit={handleAddPeriod} className="space-y-4">
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Period/Slot Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Period 5, Recess, Lab"
                  value={newPeriodName}
                  onChange={(e) => setNewPeriodName(e.target.value)}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Timings</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 02:00 PM - 03:00 PM"
                  value={newPeriodTime}
                  onChange={(e) => setNewPeriodTime(e.target.value)}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="font-sans text-xs text-slate-600 block">Insert Row Location</label>
                <select
                  value={insertAfterPeriod}
                  onChange={(e) => setInsertAfterPeriod(e.target.value === "end" ? "end" : Number(e.target.value))}
                  className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none cursor-pointer"
                >
                  <option value="end">At the very end</option>
                  {timetable.map((s, idx) => (
                    <option key={idx} value={s.period}>After {s.name || `Period ${getPeriodDisplayNumber(s, timetable)}`}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setShowAddPeriodModal(false)}
                  className="px-3 py-1.5 text-slate-500 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#24389c] text-white rounded hover:bg-[#3f51b5] transition-colors"
                >
                  Insert Period
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Auto-Generate Periods Modal */}
      {showGeneratePeriodsModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
          >
            <h3 className="font-sans text-base font-bold text-[#24389c] m-0 mb-1">Bulk Create Ledger Rows</h3>
            <p className="font-sans text-[10px] text-slate-400 uppercase tracking-widest mt-0 mb-4 font-bold">
              Auto-Generate Consecutive Periods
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
                    className="w-full p-2.5 bg-[#f3f4f6] text-[11px] font-sans border rounded focus:outline-none cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-sans text-xs text-slate-600 block">Duration (mins)</label>
                  <input
                    type="number"
                    required
                    min="15"
                    max="180"
                    value={bulkPeriodDuration}
                    onChange={(e) => setBulkPeriodDuration(Number(e.target.value))}
                    className="w-full p-2.5 bg-[#f3f4f6] text-xs font-sans border rounded focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t flex justify-end gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setShowGeneratePeriodsModal(false)}
                  className="px-3 py-1.5 text-slate-500 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#24389c] text-white rounded hover:bg-[#3f51b5] transition-colors"
                >
                  Generate structure
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Bulk Timetable Column-wise Matrix Editor Modal */}
      {showBulkEditorModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white border border-[#c5c5d4] rounded-2xl p-6 w-full max-w-6xl h-[85vh] flex flex-col shadow-2xl relative"
          >
            <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="font-sans text-lg font-black text-[#24389c] m-0 font-extrabold">Bulk Timetable Matrix Editor</h3>
                <p className="font-sans text-xs text-slate-500 m-0 mt-1">
                  Fill in or update Subject, Teacher, and Room schedules for all periods and days simultaneously in a single spreadsheet grid.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const wiped = bulkSlots.map(s => ({ ...s, days: {} }));
                  setBulkSlots(wiped);
                  showToast("Cleared active fields in local workspace. Click save to apply changes.", "info");
                }}
                className="px-3 py-1.5 border border-amber-200 bg-amber-50 rounded-lg hover:bg-amber-100 text-amber-700 font-sans text-xs font-bold cursor-pointer transition-colors"
              >
                Clear Input Fields
              </button>
            </div>

            <form onSubmit={handleSaveBulkSlots} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-auto border rounded-xl border-slate-250 bg-slate-50 p-2">
                <table className="w-full text-left border-collapse min-w-[900px] border-b border-slate-200">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/80">
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider w-[200px]">Period Timing</th>
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider text-center">Monday</th>
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider text-center">Tuesday</th>
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider text-center">Wednesday</th>
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider text-center">Thursday</th>
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider text-center">Friday</th>
                      <th className="px-3 py-2 font-sans text-[11px] font-extrabold text-slate-600 uppercase tracking-wider text-center">Saturday</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkSlots.map((slot, slotIdx) => (
                      <tr key={`bulk-row-${slotIdx}-${slot.period}`} className="border-b border-slate-200 hover:bg-slate-100/50 transition-colors">
                        <td className="px-3 py-3 align-top bg-white border-r border-slate-200 space-y-2">
                          <div className="text-slate-400 font-mono text-[9px] font-bold block">
                            {(checkIsBreak(slot.name) || slot.period === 4) ? "BREAK / RECESS" : `PERIOD #${getPeriodDisplayNumber(slot, bulkSlots)}`}
                          </div>
                          <input
                            type="text"
                            required
                            placeholder="Period Name"
                            value={slot.name || `Period ${getPeriodDisplayNumber(slot, bulkSlots)}`}
                            onChange={(e) => {
                              const updated = [...bulkSlots];
                              updated[slotIdx].name = e.target.value;
                              setBulkSlots(updated);
                            }}
                            className="w-full text-xs font-sans font-extrabold px-2 py-1.5 bg-slate-50 border border-slate-250 rounded focus:ring-1 focus:ring-indigo-500 outline-none text-slate-800"
                          />
                          <input
                            type="text"
                            required
                            placeholder="Time: e.g. 09:00 AM"
                            value={slot.time}
                            onChange={(e) => {
                              const updated = [...bulkSlots];
                              updated[slotIdx].time = e.target.value;
                              setBulkSlots(updated);
                            }}
                            className="w-full text-xs font-mono font-bold px-2 py-1 bg-slate-50 border border-slate-250 rounded focus:ring-1 focus:ring-indigo-500 outline-none text-slate-600"
                          />
                        </td>
                        {(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const).map((day) => {
                          const isBreak = checkIsBreak(slot.name) || slot.period === 4;
                          const dayObj = slot.days[day];
                          return (
                            <td key={`bulk-cell-${slotIdx}-${day}`} className="p-2 min-w-[130px] align-top">
                              {isBreak ? (
                                <div className="h-[96px] flex flex-col items-center justify-center bg-slate-50 border border-dashed border-slate-200 rounded-lg select-none">
                                  <span className="text-[10px] font-sans font-bold text-slate-400 uppercase tracking-widest">BREAK</span>
                                  <span className="text-[9px] font-mono font-medium text-slate-400 mt-1">No Class Allowed</span>
                                </div>
                              ) : (
                                <div className="space-y-1 bg-white p-2.5 rounded-lg border border-slate-200 shadow-xs focus-within:ring-2 focus-within:ring-indigo-200 focus-within:border-indigo-400 transition-all">
                                  <input
                                    type="text"
                                    placeholder="Subject"
                                    value={dayObj?.subject || ""}
                                    onChange={(e) => {
                                      const updated = [...bulkSlots];
                                      if (!updated[slotIdx].days[day]) {
                                        updated[slotIdx].days[day] = { subject: "", teacher: "", room: "" };
                                      }
                                      updated[slotIdx].days[day]!.subject = e.target.value;
                                      setBulkSlots(updated);
                                    }}
                                    className="w-full text-[11px] font-sans font-bold text-slate-800 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white focus:outline-none placeholder-slate-400"
                                  />
                                  <input
                                    type="text"
                                    placeholder="Teacher"
                                    value={dayObj?.teacher || ""}
                                    onChange={(e) => {
                                      const updated = [...bulkSlots];
                                      if (!updated[slotIdx].days[day]) {
                                        updated[slotIdx].days[day] = { subject: "", teacher: "", room: "" };
                                      }
                                      updated[slotIdx].days[day]!.teacher = e.target.value;
                                      setBulkSlots(updated);
                                    }}
                                    className="w-full text-[10px] font-sans text-slate-600 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded focus:bg-white focus:outline-none placeholder-slate-400"
                                  />
                                  <input
                                    type="text"
                                    placeholder="Rm / Lab"
                                    value={dayObj?.room || ""}
                                    onChange={(e) => {
                                      const updated = [...bulkSlots];
                                      if (!updated[slotIdx].days[day]) {
                                        updated[slotIdx].days[day] = { subject: "", teacher: "", room: "" };
                                      }
                                      updated[slotIdx].days[day]!.room = e.target.value;
                                      setBulkSlots(updated);
                                    }}
                                    className="w-full text-[9px] font-mono font-bold text-slate-500 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded focus:bg-white focus:outline-none placeholder-slate-400"
                                  />
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-center border-t border-slate-100 pt-4 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    const newId = bulkSlots.length + 1;
                    const newSlot: TimetableSlot = {
                      period: newId,
                      name: `Period ${newId}`,
                      time: "09:00 AM",
                      days: {}
                    };
                    setBulkSlots([...bulkSlots, newSlot]);
                  }}
                  className="px-4 py-2 border border-[#24389c] text-[#24389c] hover:bg-indigo-50 font-sans text-xs font-bold rounded-lg cursor-pointer transition-colors"
                >
                  + Add Grid Row
                </button>
                <div className="flex gap-2 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setShowBulkEditorModal(false)}
                    className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#24389c] hover:bg-[#1a2b7c] text-white rounded-lg cursor-pointer shadow transition-colors font-sans text-xs font-bold"
                  >
                    Save Matrix Timetable
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Custom Confirm Dialog Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black/40 z-[99] flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white border rounded-xl p-6 w-full max-w-sm shadow-2xl relative"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-50 rounded-lg text-amber-600 shrink-0 border border-amber-100">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-sans text-base font-bold text-slate-900 m-0">{confirmDialog.title}</h3>
                <p className="font-sans text-xs text-slate-500 mt-1.5 leading-relaxed m-0">{confirmDialog.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-3 py-1.5 text-slate-500 hover:bg-slate-100 rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded shadow-sm cursor-pointer"
              >
                Confirm Action
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.15 }}
              className={`w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border font-sans ${
                isDarkMode ? "bg-[#1f2937] border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-800"
              }`}
            >
              {/* Header */}
              <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <Settings className={`w-5 h-5 ${isDarkMode ? "text-emerald-400" : "text-[#24389c]"}`} />
                  <span className="font-bold text-sm">Settings & Preferences</span>
                </div>
                <button
                  onClick={() => setShowSettingsModal(false)}
                  className={`p-1.5 rounded-lg transition-colors ${
                    isDarkMode ? "hover:bg-slate-800 text-slate-400 hover:text-white" : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6">
                {/* Dark Mode Switch */}
                <div className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                  isDarkMode ? "bg-slate-850 border-slate-700" : "bg-slate-50 border-slate-100"
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isDarkMode ? "bg-amber-400/10 text-amber-300" : "bg-indigo-50 text-indigo-700"}`}>
                      {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="font-extrabold text-xs">Dark Theme Mode</p>
                      <p className="text-[10px] text-slate-400">Reduce eye strain in low-light environments</p>
                    </div>
                  </div>
                  <button
                    onClick={() => toggleDarkMode()}
                    aria-label="Toggle Dark Mode"
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isDarkMode ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        isDarkMode ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Additional Preferences */}
                <div className="space-y-3">
                  <h4 className="text-[10px] font-extrabold text-slate-450 uppercase tracking-wider">System Info</h4>
                  <div className="text-[11px] space-y-2 text-slate-400">
                    <div className="flex justify-between">
                      <span>Role</span>
                      <span className={`font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-750"}`}>Faculty Mentor</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Department</span>
                      <span className={`font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-750"}`}>Computer Science</span>
                    </div>
                    <div className="flex justify-between">
                      <span>College</span>
                      <span className={`font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-750"}`}>Pithapur Rajah's Govt College</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className={`px-6 py-4 border-t flex justify-end ${
                isDarkMode ? "bg-[#111827] border-slate-800" : "bg-slate-50 border-slate-100"
              }`}>
                <button
                  onClick={() => setShowSettingsModal(false)}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
                    isDarkMode 
                      ? "bg-emerald-500 hover:bg-emerald-600 text-slate-950" 
                      : "bg-[#24389c] hover:bg-[#1a2c80] text-white"
                  }`}
                >
                  Save & Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification overlay */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border text-xs font-sans font-bold transition-all ${
              toast.type === "success"
                ? "bg-emerald-50 text-[#006c49] border-emerald-200"
                : toast.type === "warning"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-blue-50 text-[#24389c] border-blue-200"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle className="w-4 h-4 shrink-0 text-[#006c49]" />
            ) : toast.type === "warning" ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            ) : (
              <Clock className="w-4 h-4 shrink-0 text-[#24389c]" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
