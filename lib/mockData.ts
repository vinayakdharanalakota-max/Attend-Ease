export interface Student {
  rollNo: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  sectionId?: string;
  status: "Active" | "On Leave" | "Suspended";
  attendance: {
    present: boolean;
    history: { [hour: string]: boolean }; // e.g., "Hour 3": true
  };
  stats: {
    totalClasses: number;
    attended: number;
    subjects: {
      [subjectCode: string]: {
        name: string;
        conducted: number;
        attended: number;
      };
    };
  };
}

export interface Section {
  id: string;
  name: string;
  description: string;
  mentor: string;
  mentorEmail?: string;
  studentsCount: number;
  status: "Active" | "Pending" | "Critical";
  avgAttendance: number;
}

export interface Report {
  id: string;
  name: string;
  type: string;
  generatedDate: string;
  range: string;
  status: "Completed" | "Processing" | "Pending";
  format: "PDF" | "Excel";
}

export interface TimetableSlot {
  period: number;
  name?: string; // Custom name for the period
  time: string;
  days: {
    Monday?: { subject: string; teacher: string; room?: string };
    Tuesday?: { subject: string; teacher: string; room?: string };
    Wednesday?: { subject: string; teacher: string; room?: string };
    Thursday?: { subject: string; teacher: string; room?: string };
    Friday?: { subject: string; teacher: string; room?: string };
    Saturday?: { subject: string; teacher: string; room?: string };
  };
}

export interface Timetable {
  id: string;
  name: string;
  slots: TimetableSlot[];
  assignedSectionIds: string[];
}


export interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "warning" | "success" | "info";
}

export const INITIAL_STUDENTS: Student[] = [
  {
    rollNo: "20CS301",
    name: "Aditi Sharma",
    initials: "AS",
    email: "aditi.s@edu.com",
    phone: "+1 234 567 8901",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 350,
      attended: 322,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 58 },
        CS402: { name: "DBMS", conducted: 52, attended: 42 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 40 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 32 },
      },
    },
  },
  {
    rollNo: "20CS302",
    name: "Arjun Verma",
    initials: "AV",
    email: "arjun.v@edu.com",
    phone: "+1 234 567 8902",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: false, history: {} },
    stats: {
      totalClasses: 342,
      attended: 267, // 78% attendance, triggers warning
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 58 }, // 91%
        CS402: { name: "DBMS", conducted: 52, attended: 42 }, // 80%
        CS403: { name: "Operating Systems", conducted: 58, attended: 40 }, // 68%
        CS404: { name: "Theory of Comp", conducted: 48, attended: 27 }, // 56%
      },
    },
  },
  {
    rollNo: "20CS303",
    name: "Bhavna Kapoor",
    initials: "BK",
    email: "bhavna.k@edu.com",
    phone: "+1 234 567 8903",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 320,
      attended: 304,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 60 },
        CS402: { name: "DBMS", conducted: 52, attended: 48 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 54 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 45 },
      },
    },
  },
  {
    rollNo: "20CS304",
    name: "Chetan Bhagat",
    initials: "CB",
    email: "chetan.b@edu.com",
    phone: "+1 234 567 8904",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 330,
      attended: 310,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 61 },
        CS402: { name: "DBMS", conducted: 52, attended: 49 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 50 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 42 },
      },
    },
  },
  {
    rollNo: "20CS305",
    name: "Divya Reddy",
    initials: "DR",
    email: "divya.r@edu.com",
    phone: "+1 234 567 8905",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 340,
      attended: 315,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 57 },
        CS402: { name: "DBMS", conducted: 52, attended: 48 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 52 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 44 },
      },
    },
  },
  {
    rollNo: "20CS306",
    name: "Eshan Khan",
    initials: "EK",
    email: "eshan.k@edu.com",
    phone: "+1 234 567 8906",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 335,
      attended: 312,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 59 },
        CS402: { name: "DBMS", conducted: 52, attended: 46 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 53 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 41 },
      },
    },
  },
  {
    rollNo: "20CS307",
    name: "Farah Naz",
    initials: "FN",
    email: "farah.n@edu.com",
    phone: "+1 234 567 8907",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 342,
      attended: 330,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 62 },
        CS402: { name: "DBMS", conducted: 52, attended: 50 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 56 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 46 },
      },
    },
  },
  {
    rollNo: "20CS308",
    name: "Gautam Gambhir",
    initials: "GG",
    email: "gautam.g@edu.com",
    phone: "+1 234 567 8908",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 310,
      attended: 285,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 55 },
        CS402: { name: "DBMS", conducted: 52, attended: 44 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 48 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 39 },
      },
    },
  },
  {
    rollNo: "20CS309",
    name: "Ishita Iyer",
    initials: "II",
    email: "ishita.i@edu.com",
    phone: "+1 234 567 8909",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 325,
      attended: 300,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 59 },
        CS402: { name: "DBMS", conducted: 52, attended: 47 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 51 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 40 },
      },
    },
  },
  {
    rollNo: "20CS310",
    name: "Jatin Sapru",
    initials: "JS",
    email: "jatin.s@edu.com",
    phone: "+1 234 567 8910",
    sectionId: "sec-a",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 345,
      attended: 318,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 59 },
        CS402: { name: "DBMS", conducted: 52, attended: 47 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 52 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 41 },
      },
    },
  },
  {
    rollNo: "3A-011",
    name: "Alex Thompson",
    initials: "AT",
    email: "alex.t@edu.com",
    phone: "+1 234 567 8911",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 200,
      attended: 185,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 58 },
        CS402: { name: "DBMS", conducted: 52, attended: 48 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 50 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 39 },
      },
    },
  },
  {
    rollNo: "3A-012",
    name: "Maya Rodriguez",
    initials: "MR",
    email: "maya.r@edu.com",
    phone: "+1 234 567 8912",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 210,
      attended: 195,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 61 },
        CS402: { name: "DBMS", conducted: 52, attended: 49 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 51 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 42 },
      },
    },
  },
  {
    rollNo: "3A-013",
    name: "Liam Chen",
    initials: "LC",
    email: "liam.c@edu.com",
    phone: "+1 234 567 8913",
    sectionId: "sec-b",
    status: "On Leave",
    attendance: { present: false, history: {} },
    stats: {
      totalClasses: 190,
      attended: 140,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 45 },
        CS402: { name: "DBMS", conducted: 52, attended: 38 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 40 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 27 },
      },
    },
  },
  {
    rollNo: "3A-014",
    name: "Sarah Johnson",
    initials: "SJ",
    email: "s.johnson@edu.com",
    phone: "+1 234 567 8914",
    status: "Active",
    attendance: { present: true, history: {} },
    stats: {
      totalClasses: 220,
      attended: 210,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 62 },
        CS402: { name: "DBMS", conducted: 52, attended: 50 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 54 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 44 },
      },
    },
  },
  {
    rollNo: "3A-015",
    name: "David Miller",
    initials: "DM",
    email: "d.miller@edu.com",
    phone: "+1 234 567 8915",
    sectionId: "sec-b",
    status: "Suspended",
    attendance: { present: false, history: {} },
    stats: {
      totalClasses: 180,
      attended: 90,
      subjects: {
        CS401: { name: "Machine Learning", conducted: 64, attended: 30 },
        CS402: { name: "DBMS", conducted: 52, attended: 25 },
        CS403: { name: "Operating Systems", conducted: 58, attended: 20 },
        CS404: { name: "Theory of Comp", conducted: 48, attended: 15 },
      },
    },
  }
];

export const INITIAL_SECTIONS: Section[] = [
  {
    id: "sec-a",
    name: "CS-A (Final Year)",
    description: "Computer Science Engineering",
    mentor: "Dr. Aris Thorne",
    mentorEmail: "mentor.aris@prgc.edu",
    studentsCount: 64,
    status: "Active",
    avgAttendance: 92.5
  },
  {
    id: "sec-b",
    name: "CS-B (Third Year)",
    description: "Computer Science Engineering",
    mentor: "Prof. Sarah Ahmed",
    mentorEmail: "mentor.sarah@prgc.edu",
    studentsCount: 60,
    status: "Active",
    avgAttendance: 78.0
  },
  {
    id: "sec-c",
    name: "CS-C (Second Year)",
    description: "Electronics & Communication",
    mentor: "Dr. Michael King",
    mentorEmail: "mentor.michael@prgc.edu",
    studentsCount: 45,
    status: "Active",
    avgAttendance: 95.2
  },
  {
    id: "sec-d",
    name: "CS-D (First Year)",
    description: "Information Technology",
    mentor: "Prof. Lisa Wong",
    mentorEmail: "mentor.lisa@prgc.edu",
    studentsCount: 55,
    status: "Critical",
    avgAttendance: 64.5
  },
  {
    id: "sec-it-a",
    name: "IT-2024-A",
    description: "Information Technology",
    mentor: "Dr. Alicia Moore",
    mentorEmail: "mentor.alicia@prgc.edu",
    studentsCount: 62,
    status: "Active",
    avgAttendance: 82.5
  },
  {
    id: "sec-me-b",
    name: "ME-2024-B",
    description: "Mechanical Engineering",
    mentor: "Prof. Robert Hall",
    mentorEmail: "mentor.robert@prgc.edu",
    studentsCount: 58,
    status: "Active",
    avgAttendance: 75.0
  },
  {
    id: "sec-ec-c",
    name: "EC-2024-C",
    description: "Electronics & Comm.",
    mentor: "Not Assigned",
    mentorEmail: "mentor.unassigned@prgc.edu",
    studentsCount: 45,
    status: "Pending",
    avgAttendance: 0
  },
  {
    id: "sec-it-d",
    name: "IT-2024-D",
    description: "Information Technology",
    mentor: "Dr. Sarah Lee",
    mentorEmail: "mentor.sarahlee@prgc.edu",
    studentsCount: 55,
    status: "Active",
    avgAttendance: 89.0
  }
];

export const INITIAL_REPORTS: Report[] = [
  {
    id: "rep-1",
    name: "Sept_Attendance_CS-A.pdf",
    type: "Monthly Summary",
    generatedDate: "Oct 01, 2023 · 10:24 AM",
    range: "01 Sep - 30 Sep",
    status: "Completed",
    format: "PDF"
  },
  {
    id: "rep-2",
    name: "Subject_Defaulters_IT-B.xlsx",
    type: "Subject-wise Detail",
    generatedDate: "Sep 28, 2023 · 04:12 PM",
    range: "01 Sep - 28 Sep",
    status: "Completed",
    format: "Excel"
  },
  {
    id: "rep-3",
    name: "Annual_HOD_Audit_2023.pdf",
    type: "Audit Report",
    generatedDate: "Just now",
    range: "Jan 01 - Dec 31",
    status: "Processing",
    format: "PDF"
  }
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: "not-1",
    title: "Low Attendance Alert",
    message: "Arjun Verma's attendance fell below 75%.",
    time: "2 hours ago",
    type: "warning"
  },
  {
    id: "not-2",
    title: "Timetable Updated",
    message: "Lab session for Section 3A shifted to Room 102.",
    time: "Yesterday",
    type: "success"
  },
  {
    id: "not-3",
    title: "Monthly Audit Completed",
    message: "HOD audit logging finalized for CS department.",
    time: "3 days ago",
    type: "info"
  }
];

export const INITIAL_TIMETABLE: TimetableSlot[] = [];

export const INITIAL_TIMETABLES: Timetable[] = [
  {
    id: "tt-def",
    name: "Default Standard Timetable",
    assignedSectionIds: [],
    slots: INITIAL_TIMETABLE
  }
];
