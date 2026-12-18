"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { School, ArrowRight, Lock, User, ShieldAlert, LineChart, Eye, EyeOff } from "lucide-react";
import { auth } from "../lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { INITIAL_STUDENTS, INITIAL_SECTIONS } from "../lib/mockData";

interface LoginProps {
  onLogin: (role: "Mentor" | "HOD", identifier: string) => void;
  globalSections?: any[];
}

export default function LoginView({ onLogin, globalSections = [] }: LoginProps) {
  const [role, setRole] = useState<"Mentor" | "HOD">("HOD");
  const [identifier, setIdentifier] = useState("hod_cs@prgc.edu");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState("");

  const handleRoleChange = (selectedRole: "Mentor" | "HOD") => {
    setRole(selectedRole);
    if (selectedRole === "Mentor") {
      const firstSectionWithMentor = globalSections.find(s => s.mentor && s.mentor !== "Not Assigned");
      const defaultEmail = firstSectionWithMentor?.mentorEmail || "mentor.aris@prgc.edu";
      setIdentifier(defaultEmail);
    } else {
      setIdentifier("hod_cs@prgc.edu");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorText("");

    try {
      let emailInput = identifier.trim();
      let matchedRole: "Mentor" | "HOD" = role;
      let matchedId = identifier.trim();

      // Ensure it has @ or treat it as local domain
      if (!emailInput.includes("@")) {
        emailInput = `${emailInput.toLowerCase()}@edu.com`;
      }

      const emailLower = emailInput.toLowerCase();

      // STRICT VALIDATION FOR HOD: allow only hod_cs@prgc.edu with Cs_hod@prgc
      if (emailLower === "hod_cs@prgc.edu" || role === "HOD") {
        if (emailLower !== "hod_cs@prgc.edu" || password !== "Cs_hod@prgc") {
          setErrorText("Access Denied: Only HOD credentials can log into the HOD section.");
          setLoading(false);
          return;
        }

        // Standardize to HOD
        matchedRole = "HOD";
        matchedId = "hod_cs@prgc.edu";

        // Perform real Firebase Authentication with auto-registration if needed
        try {
          await signInWithEmailAndPassword(auth, emailLower, password);
        } catch (signInErr: any) {
          if (
            signInErr?.code === "auth/user-not-found" ||
            signInErr?.code === "auth/invalid-credential" ||
            signInErr?.code === "auth/wrong-password"
          ) {
            try {
              await createUserWithEmailAndPassword(auth, emailLower, password);
            } catch (createErr) {
              console.error("Auto HOD registration failed", createErr);
            }
          } else {
            console.error("HOD Firebase sign in error:", signInErr);
          }
        }
        
        onLogin(matchedRole, matchedId);
        setLoading(false);
        return;
      }

      // Reject other legacy HOD emails from signing in as HOD
      if (emailLower === "dr.robert.chen@prgc.edu" || emailLower === "mrlucifer1466@gmail.com") {
        setErrorText("This HOD account has been disabled. Please login with the active HOD credentials.");
        setLoading(false);
        return;
      }

      // --- MENTOR SIGN IN PATH ---
      // Perform real Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, emailInput, password);
      const user = userCredential.user;

      if (user && user.email) {
        const authEmailLower = user.email.toLowerCase();

        // Check if Mentor
        const foundSection = (globalSections.length > 0 ? globalSections : INITIAL_SECTIONS).find(
          s => s.mentorEmail?.toLowerCase() === authEmailLower
        );

        if (foundSection) {
          matchedRole = "Mentor";
          matchedId = foundSection.mentorEmail || user.email;
        } else {
          // Unmapped authenticated user falls back to HOD or Mentor as preselected in UI
          matchedId = identifier;
          matchedRole = role;
        }

        onLogin(matchedRole, matchedId);
      }
    } catch (error: any) {
      console.error("Firebase Auth failed:", error);
      let errMsg = "Invalid email or password.";
      if (error?.code === "auth/invalid-credential") {
        errMsg = "Incorrect password or username. Firebase Authentication refused your credentials.";
      } else if (error?.code === "auth/user-not-found") {
        errMsg = "No User account registered in Firebase Auth with this email.";
      } else if (error?.code === "auth/wrong-password") {
        errMsg = "Incorrect password. Please verify and try again.";
      } else if (error?.message) {
        errMsg = error.message;
      }
      setErrorText(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleAutoSignUp = async () => {
    setLoading(true);
    setErrorText("");
    try {
      let emailInput = identifier.trim();
      if (!emailInput.includes("@")) {
        emailInput = `${emailInput.toLowerCase()}@edu.com`;
      }

      const pass = password || "123456"; // default testing password
      const userCredential = await createUserWithEmailAndPassword(auth, emailInput, pass);
      const user = userCredential.user;
      if (user && user.email) {
        setErrorText("");
        alert(`Successfully registered ${emailInput} in Firebase Authentication! Logging in...`);
        // Trigger normal sign in block
        onLogin(role, identifier);
      }
    } catch (err: any) {
      console.error("Firebase auto-register failed:", err);
      let errMsg = err?.message || "Failed to register account.";
      if (err?.code === "auth/email-already-in-use") {
        errMsg = "This email is already registered in Firebase. Try signing in with the correct password, or create a unique email.";
      } else if (err?.code === "auth/weak-password") {
        errMsg = "Password is too weak. Firebase Auths requires at least 6 characters.";
      }
      setErrorText(`Registration failed: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col md:flex-row w-full min-h-screen overflow-hidden bg-[#f8f9fb]">
      {/* Left Column: Campus Brand & Hero Photo (Hidden on mobile) */}
      <section className="hidden md:flex flex-1 relative flex-col justify-between p-12 text-white bg-slate-900 overflow-hidden">
        {/* Background Image decoration */}
        <div className="absolute inset-0 z-0 opacity-40">
          <Image
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCWNGiHcQ2OO60XTWUeKTHeiqr1wIfClauub9Noz9rg3qgTHnEht3gAJbqHRCTjTU9emBmUkSlIumBDn5fWEJQLVDOcq2rxNA7nGzPo-xGKnQBIpnOnOGgPvJY1kJ0sLjVimcVG4Wphs7t7tbAEl5Fr5siimZNvYR6oghS9Lf0mkp1ZgZ_3LMOVMTQbht7kvh4NQ_d6eUwTyPOmgjYHXOPn9F_Cak0PdzZa61uTH5fqo7v8w0QRETFCjBEJnZmVy68XnikW-4-cqaU"
            alt="University Campus"
            fill
            className="object-cover"
            priority
            referrerPolicy="no-referrer"
          />
        </div>
        {/* Dark Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-indigo-900/90 via-indigo-950/40 to-transparent z-1" />

        {/* Brand Header */}
        <div className="z-10 flex items-center gap-3">
          <div className="bg-white p-2.5 rounded-lg shadow-lg">
            <School className="text-[#24389c] w-8 h-8" />
          </div>
          <div>
            <h1 className="font-sans text-2xl font-black tracking-tight text-white m-0">AttendEase</h1>
            <p className="font-sans text-xs opacity-90 m-0 uppercase tracking-widest text-[#6ffbbe]">Higher Education Management</p>
          </div>
        </div>

        {/* College Tagline */}
        <div className="z-10 max-w-lg mb-12">
          <span className="bg-[#6ffbbe]/20 text-[#6ffbbe] text-xs uppercase px-2.5 py-1 rounded font-bold tracking-wider mb-3 inline-block">
            Autonomous Institution
          </span>
          <h2 className="font-sans text-3xl font-extrabold text-white leading-tight mb-2 uppercase select-none">
            Pithapur Rajas Govt College
          </h2>
          <p className="font-sans text-lg text-indigo-100 opacity-90 max-w-sm m-0 leading-relaxed font-light">
            Centralized Academic Portal for the Department of Computer Science
          </p>
        </div>

        {/* Brand Indicators */}
        <div className="z-10 flex gap-6 font-semibold text-xs opacity-80 text-[#dee0ff]">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-[#6ffbbe]" />
            Enterprise-grade Security
          </div>
          <div className="flex items-center gap-1.5">
            <LineChart className="w-4 h-4 text-[#6ffbbe]" />
            Real-time Sync & Metrics
          </div>
        </div>
      </section>

      {/* Right Column: Authentication Panel */}
      <section className="flex-1 flex items-center justify-center p-6 bg-[#f8f9fb] md:bg-[#f3f4f6]" id="login-container">
        <div className="w-full max-w-[460px] space-y-6">
          {/* Mobile Logo Branding */}
          <div className="md:hidden flex items-center justify-center gap-3 mb-6">
            <School className="text-[#24389c] w-10 h-10" />
            <div>
              <h1 className="font-sans text-2xl font-bold text-[#24389c] tracking-tight m-0">AttendEase</h1>
              <p className="font-sans text-[10px] text-gray-500 m-0 uppercase tracking-widest">PRGC Autonomous</p>
            </div>
          </div>

          <div className="bg-white md:border md:border-[#c5c5d4] p-8 md:rounded-xl md:shadow-md">
            <div className="mb-6 text-center md:text-left">
              <h2 className="font-sans text-2xl font-bold text-[#191c1e] tracking-tight m-0">Sign In</h2>
              <p className="font-sans text-xs text-slate-500 mt-1 m-0">
                Access your personalized academic dashboard
              </p>
            </div>

            {errorText && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-sans flex flex-col gap-1.5 leading-relaxed animate-fade-in shadow-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold">Authentication Error:</span>
                  <span>{errorText}</span>
                </div>
                {!errorText.includes("Registration failed") && (
                  <button
                    type="button"
                    onClick={handleAutoSignUp}
                    className="mt-1 text-left font-sans text-[11px] font-bold text-[#24389c] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    ✨ Click here to register & login with this account
                  </button>
                )}
              </div>
            )}

            {/* Role Selection Tabs */}
            <div className="mb-6">
              <label className="font-sans text-xs font-semibold text-slate-500 mb-2 block uppercase tracking-wider">
                Select Your Role
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#edeef0] rounded-lg">
                {(["Mentor", "HOD"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleChange(r)}
                    className={`font-sans text-xs font-medium py-2.5 rounded transition-all duration-200 ${
                      role === r
                        ? "bg-white text-[#24389c] shadow-sm ring-1 ring-black/5"
                        : "text-slate-500 hover:bg-[#f3f4f6] hover:text-[#191c1e]"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>



            {/* Authentication Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5 animate-fade-in">
                <label className="font-sans text-xs font-semibold text-slate-700" htmlFor="identifier">
                  Email Address
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <User className="w-5 h-5" />
                  </span>
                  <input
                    type="text"
                    id="identifier"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Enter Email Address"
                    className="w-full pl-11 pr-4 py-3 border border-[#c5c5d4] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-[#24389c] bg-[#f8f9fb] transition-all font-sans text-sm m-0"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-sans text-xs font-semibold text-slate-700" htmlFor="password">
                    Password
                  </label>
                  <a href="#" className="font-sans text-xs text-[#24389c] hover:underline" onClick={(e) => e.preventDefault()}>
                    Forgot password?
                  </a>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Lock className="w-5 h-5" />
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-11 py-3 border border-[#c5c5d4] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-[#24389c] bg-[#f8f9fb] transition-all font-sans text-sm m-0"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="remember"
                  className="w-4 h-4 rounded border-[#c5c5d4] text-[#24389c] focus:ring-[#24389c]"
                  defaultChecked
                />
                <label className="font-sans text-xs text-slate-600 cursor-pointer" htmlFor="remember">
                  Remember me on this device
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#24389c] hover:bg-[#3f51b5] text-white font-sans text-sm font-semibold rounded-lg shadow shadow-indigo-900/10 active:scale-[0.98] transition-all duration-200 mt-2 flex items-center justify-center gap-1.5 disabled:opacity-75"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Authenticating...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-4 border-t border-[#c5c5d4] flex flex-col sm:flex-row justify-between items-center gap-2">
              <a href="#" className="font-sans text-xs text-slate-500 hover:text-[#24389c]" onClick={(e) => e.preventDefault()}>
                Help Desk &amp; Portal FAQs
              </a>
              <a href="#" className="font-sans text-xs text-slate-500 hover:text-[#24389c]" onClick={(e) => e.preventDefault()}>
                Contact Dept head Support
              </a>
            </div>
          </div>

          <footer className="text-center">
            <p className="font-sans text-xs text-slate-500 mt-2 m-0">
              &copy; 2026 AttendEase Systems. All rights reserved.
            </p>
            <div className="flex justify-center gap-4 mt-2">
              <a href="#" className="font-sans text-xs text-slate-400 hover:text-[#24389c]" onClick={(e) => e.preventDefault()}>
                Privacy Policy
              </a>
              <span className="text-slate-300">&#8226;</span>
              <a href="#" className="font-sans text-xs text-slate-400 hover:text-[#24389c]" onClick={(e) => e.preventDefault()}>
                Terms of Service
              </a>
            </div>
          </footer>
        </div>
      </section>
    </main>
  );
}
