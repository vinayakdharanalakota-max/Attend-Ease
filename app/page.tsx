"use client";

import React, { useState, useEffect } from "react";
import LoginView from "../components/LoginView";
import MentorDashboard from "../components/MentorDashboard";
import HODDashboard from "../components/HODDashboard";
import {
  Student,
  Section,
  Report,
  TimetableSlot,
  INITIAL_STUDENTS,
  INITIAL_SECTIONS,
  INITIAL_REPORTS,
  INITIAL_TIMETABLES,
  Timetable
} from "../lib/mockData";
import { auth, db, handleFirestoreError, OperationType } from "../lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, getDocs, doc, setDoc, getDocFromServer } from "firebase/firestore";

export default function Home() {
  const [role, setRole] = useState<"Login" | "Mentor" | "HOD">("Login");
  const [activeIdentifier, setActiveIdentifier] = useState("");

  // Global shared state synced with local storage if possible
  const [globalStudents, setGlobalStudents] = useState<Student[]>([]);
  const [globalSections, setGlobalSections] = useState<Section[]>([]);
  const [globalReports, setGlobalReports] = useState<Report[]>([]);
  const [globalTimetables, setGlobalTimetables] = useState<Timetable[]>([]);

  // Hydration safety flag
  const [isMounted, setIsMounted] = useState(false);
  const [firebaseReady, setFirebaseReady] = useState(false);

  // Firestore write handlers
  const saveStudentsToFirestore = async (students: Student[]) => {
    try {
      for (const student of students) {
        await setDoc(doc(db, "students", student.rollNo), student);
      }
    } catch (error) {
      console.error("Failed to sync students to Firestore:", error);
    }
  };

  const saveSectionsToFirestore = async (sections: Section[]) => {
    try {
      for (const section of sections) {
        await setDoc(doc(db, "sections", section.id), section);
      }
    } catch (error) {
      console.error("Failed to sync sections to Firestore:", error);
    }
  };

  const saveReportsToFirestore = async (reports: Report[]) => {
    try {
      for (const report of reports) {
        await setDoc(doc(db, "reports", report.id), report);
      }
    } catch (error) {
      console.error("Failed to sync reports to Firestore:", error);
    }
  };

  const saveTimetablesToFirestore = async (timetables: Timetable[]) => {
    try {
      for (const tt of timetables) {
        await setDoc(doc(db, "timetables", tt.id), tt);
      }
    } catch (error) {
      console.error("Failed to sync timetables to Firestore:", error);
    }
  };

  // Initialize and load from local storage safely under SSR, and test Firestore connection
  useEffect(() => {
    let active = true;

    const seedCollection = async <T extends { id?: string; rollNo?: string }>(
      collectionName: string,
      initialData: T[],
      idField: "id" | "rollNo"
    ) => {
      try {
        for (const item of initialData) {
          const docId = item[idField];
          if (docId) {
            await setDoc(doc(db, collectionName, docId), item);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, collectionName);
      }
    };

    // Load from firestore
    const loadFromFirestore = async () => {
      try {
        // 1. Students
        const studentSnap = await getDocs(collection(db, "students"));
        let students: Student[] = [];
        if (studentSnap.empty) {
          await seedCollection("students", INITIAL_STUDENTS, "rollNo");
          students = INITIAL_STUDENTS;
        } else {
          studentSnap.forEach((doc) => {
            students.push(doc.data() as Student);
          });
        }
        if (active) setGlobalStudents(students);

        // 2. Sections
        const sectionSnap = await getDocs(collection(db, "sections"));
        let sections: Section[] = [];
        if (sectionSnap.empty) {
          await seedCollection("sections", INITIAL_SECTIONS, "id");
          sections = INITIAL_SECTIONS;
        } else {
          sectionSnap.forEach((doc) => {
            sections.push(doc.data() as Section);
          });
        }
        if (active) setGlobalSections(sections);

        // 3. Reports
        const reportSnap = await getDocs(collection(db, "reports"));
        let reports: Report[] = [];
        if (reportSnap.empty) {
          await seedCollection("reports", INITIAL_REPORTS, "id");
          reports = INITIAL_REPORTS;
        } else {
          reportSnap.forEach((doc) => {
            reports.push(doc.data() as Report);
          });
        }
        if (active) setGlobalReports(reports);

        // 4. Timetables
        const ttSnap = await getDocs(collection(db, "timetables"));
        let timetables: Timetable[] = [];
        if (ttSnap.empty) {
          await seedCollection("timetables", INITIAL_TIMETABLES, "id");
          timetables = INITIAL_TIMETABLES;
        } else {
          ttSnap.forEach((doc) => {
            timetables.push(doc.data() as Timetable);
          });
        }
        if (active) setGlobalTimetables(timetables);
      } catch (error) {
        console.error("Firestore Loading Failed, falling back to LocalStorage:", error);
      }
    };

    setTimeout(() => {
      if (!active) return;
      setIsMounted(true);
      try {
        const cachedStudents = localStorage.getItem("attendease_students");
        const cachedSections = localStorage.getItem("attendease_sections");
        const cachedReports = localStorage.getItem("attendease_reports");
        const cachedTimetables = localStorage.getItem("attendease_timetables");
        const cachedRole = localStorage.getItem("attendease_role");
        const cachedId = localStorage.getItem("attendease_identifier");

        if (cachedStudents) {
          setGlobalStudents(JSON.parse(cachedStudents));
        } else {
          setGlobalStudents(INITIAL_STUDENTS);
        }

        if (cachedSections) {
          setGlobalSections(JSON.parse(cachedSections));
        } else {
          setGlobalSections(INITIAL_SECTIONS);
        }

        if (cachedReports) {
          setGlobalReports(JSON.parse(cachedReports));
        } else {
          setGlobalReports(INITIAL_REPORTS);
        }

        if (cachedTimetables) {
          setGlobalTimetables(JSON.parse(cachedTimetables));
        } else {
          setGlobalTimetables(INITIAL_TIMETABLES);
        }

        if (cachedRole && ["Mentor", "HOD"].includes(cachedRole)) {
          setRole(cachedRole as any);
        }
        if (cachedId) {
          setActiveIdentifier(cachedId);
        }
      } catch (e) {
        // Fallback
        setGlobalStudents(INITIAL_STUDENTS);
        setGlobalSections(INITIAL_SECTIONS);
        setGlobalReports(INITIAL_REPORTS);
        setGlobalTimetables(INITIAL_TIMETABLES);
      }
    }, 10);

    // Test Firestore connection (compliance step)
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, "test", "connection"));
      } catch (error) {
        if (error instanceof Error && error.message.includes("the client is offline")) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    // Setup Auth Listener for authenticated accesses
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && user.email) {
        console.log("Firebase Authenticated: ", user.email);
        setFirebaseReady(true);
        loadFromFirestore();

        // Auto-detect role and activeIdentifier based on Firebase email if they aren't set in state yet
        const emailLower = user.email.toLowerCase();
        let detectedRole: "Login" | "Mentor" | "HOD" = "Login";
        let detectedId = "";

        if (emailLower === "hod_cs@prgc.edu") {
          detectedRole = "HOD";
          detectedId = "hod_cs@prgc.edu";
        } else {
          let currentSections: Section[] = [];
          try {
            const sectionSnap = await getDocs(collection(db, "sections"));
            sectionSnap.forEach((doc) => {
              currentSections.push(doc.data() as Section);
            });
          } catch (error) {
            console.error("Auth role detection direct sections fetch failed:", error);
          }

          const sectionsList = currentSections.length > 0 ? currentSections : INITIAL_SECTIONS;
          const foundSection = sectionsList.find(s => s.mentorEmail?.toLowerCase() === emailLower);

          if (foundSection) {
            detectedRole = "Mentor";
            detectedId = foundSection.mentorEmail || user.email;
          }
        }

        if (detectedRole !== "Login") {
          setRole(detectedRole);
          setActiveIdentifier(detectedId);
          try {
            localStorage.setItem("attendease_role", detectedRole);
            localStorage.setItem("attendease_identifier", detectedId);
          } catch (e) {
            console.error(e);
          }
        }
      } else {
        setFirebaseReady(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [firebaseReady]);

  // Save changes to local storage & cloud whenever states alter
  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem("attendease_students", JSON.stringify(globalStudents));
      if (firebaseReady && globalStudents.length > 0) {
        saveStudentsToFirestore(globalStudents);
      }
    } catch (e) {
      console.error(e);
    }
  }, [globalStudents, isMounted, firebaseReady]);

  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem("attendease_sections", JSON.stringify(globalSections));
      if (firebaseReady && globalSections.length > 0) {
        saveSectionsToFirestore(globalSections);
      }
    } catch (e) {
      console.error(e);
    }
  }, [globalSections, isMounted, firebaseReady]);

  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem("attendease_reports", JSON.stringify(globalReports));
      if (firebaseReady && globalReports.length > 0) {
        saveReportsToFirestore(globalReports);
      }
    } catch (e) {
      console.error(e);
    }
  }, [globalReports, isMounted, firebaseReady]);

  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem("attendease_timetables", JSON.stringify(globalTimetables));
      if (firebaseReady && globalTimetables.length > 0) {
        saveTimetablesToFirestore(globalTimetables);
      }
    } catch (e) {
      console.error(e);
    }
  }, [globalTimetables, isMounted, firebaseReady]);

  const handleLogin = (selectedRole: "Mentor" | "HOD", id: string) => {
    setRole(selectedRole);
    setActiveIdentifier(id);
    try {
      localStorage.setItem("attendease_role", selectedRole);
      localStorage.setItem("attendease_identifier", id);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    setRole("Login");
    setActiveIdentifier("");
    try {
      localStorage.removeItem("attendease_role");
      localStorage.removeItem("attendease_identifier");
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
  };

  // Prevent SSR hydration mismatches by returning loading placeholder before mount
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-[#f3f4f6] flex items-center justify-center font-sans">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#24389c] mx-auto" />
          <h2 className="text-sm font-bold text-slate-600 m-0">Bootstrapping AttendEase Console...</h2>
        </div>
      </div>
    );
  }

  return (
    <>
      {role === "Login" && <LoginView onLogin={handleLogin} globalSections={globalSections} />}

      {role === "Mentor" && (
        <MentorDashboard
          onLogout={handleLogout}
          globalStudents={globalStudents}
          setGlobalStudents={setGlobalStudents}
          globalTimetables={globalTimetables}
          setGlobalTimetables={setGlobalTimetables}
          globalSections={globalSections}
          mentorIdentifier={activeIdentifier}
        />
      )}

      {role === "HOD" && (
        <HODDashboard
          onLogout={handleLogout}
          globalSections={globalSections}
          setGlobalSections={setGlobalSections}
          globalReports={globalReports}
          setGlobalReports={setGlobalReports}
          globalTimetables={globalTimetables}
          setGlobalTimetables={setGlobalTimetables}
        />
      )}
    </>
  );
}
