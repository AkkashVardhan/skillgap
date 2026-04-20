import { useState, useEffect, useRef } from "react";
import { db, auth } from "../services/firebase";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// ── Role definitions ──────────────────────────────────────────────────────────
const ROLES = {
  "Frontend Developer":        { icon: "⚡", color: "#818cf8", skills: ["HTML", "CSS", "JavaScript", "React", "TypeScript", "Git", "REST APIs", "Responsive Design"] },
  "Backend Developer":         { icon: "🔧", color: "#34d399", skills: ["Node.js", "Python", "SQL", "REST APIs", "Docker", "Git", "Databases", "Authentication"] },
  "Data Scientist":            { icon: "📊", color: "#fbbf24", skills: ["Python", "SQL", "Machine Learning", "Statistics", "Pandas", "NumPy", "Data Visualization", "R"] },
  "DevOps Engineer":           { icon: "☁️", color: "#22d3ee", skills: ["Docker", "Kubernetes", "CI/CD", "Linux", "AWS", "Terraform", "Git", "Bash"] },
  "UI/UX Designer":            { icon: "🎨", color: "#f472b6", skills: ["Figma", "User Research", "Prototyping", "Design Systems", "Accessibility", "CSS", "Typography", "Color Theory"] },
  "Full Stack Developer":      { icon: "🚀", color: "#a78bfa", skills: ["React", "Node.js", "SQL", "REST APIs", "TypeScript", "Docker", "Git", "CSS"] },
  "ML Engineer":               { icon: "🤖", color: "#fb923c", skills: ["Python", "TensorFlow", "PyTorch", "MLOps", "Statistics", "Docker", "SQL", "Mathematics"] },
  "Cybersecurity Analyst":     { icon: "🔐", color: "#f87171", skills: ["Network Security", "Linux", "Python", "SIEM", "Penetration Testing", "Cryptography", "Firewalls", "Compliance"] },
};

// ── Radar Chart ───────────────────────────────────────────────────────────────
function RadarChart({ skills, userSkills, color }) {
  const size = 220; const cx = size / 2; const cy = size / 2; const r = 80;
  const n = skills.length;
  if (!n) return null;
  const angle = (i) => i * (2 * Math.PI / n) - Math.PI / 2;
  const pt = (i, radius) => ({ x: cx + radius * Math.cos(angle(i)), y: cy + radius * Math.sin(angle(i)) });
  const poly = (radius) => skills.map((_, i) => pt(i, radius)).map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + " Z";
  const userPts = skills.map((s, i) => {
    const has = userSkills.map(u => u.toLowerCase()).includes(s.toLowerCase());
    return { ...pt(i, has ? r : 0), has };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ overflow: "visible" }}>
      {[0.25, 0.5, 0.75, 1].map(l => <path key={l} d={poly(r * l)} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />)}
      {skills.map((_, i) => { const o = pt(i, r); return <line key={i} x1={cx} y1={cy} x2={o.x} y2={o.y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />; })}
      <path d={userPts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + " Z"} fill={color + "25"} stroke={color} strokeWidth="2" />
      {userPts.map((p, i) => p.has ? <circle key={i} cx={p.x} cy={p.y} r="4" fill={color} /> : null)}
      {skills.map((s, i) => { const p = pt(i, r + 22); return <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fontSize="9" fill="rgba(255,255,255,0.45)" fontFamily="sans-serif">{s.length > 10 ? s.slice(0, 9) + "…" : s}</text>; })}
    </svg>
  );
}

// ── AI Analysis ───────────────────────────────────────────────────────────────
async function getAIAnalysis(role, userSkills, missingSkills) {
  const res = await fetch("/api/analyse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role, userSkills, missingSkills }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Analysis failed");
  }
  return res.json();
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState([]);
  const [role, setRole] = useState("");
  const [activeTab, setActiveTab] = useState("skills");
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const roleData = ROLES[role];
  const targetSkills = roleData?.skills || [];
  const missing = targetSkills.filter(s => !skills.map(x => x.toLowerCase()).includes(s.toLowerCase()));
  const matched = targetSkills.filter(s => skills.map(x => x.toLowerCase()).includes(s.toLowerCase()));
  const readiness = targetSkills.length > 0 ? Math.round((matched.length / targetSkills.length) * 100) : 0;

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "users", user.uid)).then(snap => {
      if (snap.exists()) {
        const d = snap.data();
        setSkills(d.skills || []);
        setRole(d.role || "");
        setAnalysis(d.analysis || null);
      }
    });
  }, [user]);

  const save = async (s, r, a) => {
    if (!user) return;
    await setDoc(doc(db, "users", user.uid), {
      skills: s, role: r, analysis: a ?? null,
      updatedAt: new Date().toISOString(),
      email: user.email || "",
      displayName: user.displayName || "",
    });
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const addSkill = () => {
    const t = skillInput.trim();
    if (!t || skills.map(s => s.toLowerCase()).includes(t.toLowerCase())) return;
    const updated = [...skills, t];
    setSkills(updated); setSkillInput(""); setAnalysis(null);
    save(updated, role, null); inputRef.current?.focus();
  };

  const removeSkill = (i) => {
    const updated = skills.filter((_, idx) => idx !== i);
    setSkills(updated); setAnalysis(null); save(updated, role, null);
  };

  const selectRole = (r) => {
    setRole(r); setShowDropdown(false); setAnalysis(null); save(skills, r, null);
  };

  const [analyzeError, setAnalyzeError] = useState("");

  const runAnalysis = async () => {
    if (!role) return;
    setAnalyzing(true); setAnalyzeError(""); setActiveTab("analysis");
    try {
      const result = await getAIAnalysis(role, skills, missing);
      setAnalysis(result);
      save(skills, role, result);
    } catch (e) {
      console.error(e);
      setAnalyzeError("Analysis failed. Make sure your API server is running and your ANTHROPIC_API_KEY is set in .env");
    } finally {
      setAnalyzing(false);
    }
  };

  const displayName = user?.displayName || user?.email?.split("@")[0] || "there";
  const initials = displayName.slice(0, 2).toUpperCase();

  const tabs = [
    { id: "skills", label: "My Skills" },
    { id: "analysis", label: "AI Analysis" },
    { id: "roadmap", label: "Roadmap" },
  ];

  return (
    <div className="min-h-screen bg-[#080810] text-white relative overflow-x-hidden">

      {/* BG grid */}
      <div className="fixed inset-0 pointer-events-none"
        style={{ backgroundImage: "linear-gradient(rgba(139,92,246,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(139,92,246,0.03) 1px,transparent 1px)", backgroundSize: "60px 60px" }} />
      {/* Orbs */}
      <div className="fixed -top-52 -right-36 w-[600px] h-[600px] rounded-full pointer-events-none" style={{ background: "radial-gradient(circle,rgba(124,58,237,0.12) 0%,transparent 70%)", filter: "blur(90px)" }} />
      <div className="fixed -bottom-40 -left-24 w-[500px] h-[500px] rounded-full pointer-events-none" style={{ background: "radial-gradient(circle,rgba(236,72,153,0.08) 0%,transparent 70%)", filter: "blur(90px)" }} />

      {/* ── Navbar ── */}
      <nav className="sticky top-0 z-50 bg-[#080810]/85 backdrop-blur-xl border-b border-white/[0.07]">
        <div className="max-w-6xl mx-auto px-6 h-[60px] flex items-center gap-4">

          {/* Brand */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 flex items-center justify-center">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="font-black text-[17px] tracking-tight hidden sm:block">
              SkillGap<span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">Pro</span>
            </span>
          </div>

          {/* Tabs */}
          <div className="flex-1 flex items-center justify-center gap-1">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  activeTab === t.id
                    ? "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30"
                    : "text-white/40 hover:text-white/70"
                }`}>
                {t.label}
                {t.id === "analysis" && analyzing && (
                  <span className="absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                )}
              </button>
            ))}
          </div>

          {/* Right */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {saveStatus === "saved" && (
              <span className="text-emerald-400 text-[12px] bg-emerald-400/10 px-2.5 py-1 rounded-full border border-emerald-400/20">✓ Saved</span>
            )}
            <div className="flex items-center gap-2 bg-white/5 border border-white/[0.08] rounded-full pl-1 pr-3 py-1">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-[10px] font-black">{initials}</div>
              <span className="text-[13px] text-white/60 max-w-[80px] truncate hidden sm:block">{displayName}</span>
            </div>
            <button onClick={() => signOut(auth).then(() => navigate("/login"))}
              className="w-8 h-8 rounded-lg bg-red-500/8 border border-red-500/15 text-red-400/60 hover:text-red-400 hover:bg-red-500/15 flex items-center justify-center transition-all">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* ── Main ── */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-24">

        {/* ════ SKILLS TAB ════ */}
        {activeTab === "skills" && (
          <div className="animate-[fadeUp_0.35s_ease]">
            <div className="mb-10">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-2">
                Hey, <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">{displayName}</span> 👋
              </h1>
              <p className="text-white/40 text-base">Add your skills and pick a target role to discover your career gaps.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 mb-5">

              {/* Skills input card */}
              <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                <div className="flex items-start gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/15 flex items-center justify-center flex-shrink-0">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" stroke="#818cf8" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-white font-bold text-[15px] mb-0.5">Your Skills</h2>
                    <p className="text-white/35 text-[12px]">{skills.length} skill{skills.length !== 1 ? "s" : ""} added</p>
                  </div>
                </div>

                {/* Input row */}
                <div className="flex gap-2.5 mb-5">
                  <input
                    ref={inputRef} type="text" value={skillInput}
                    onChange={e => setSkillInput(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addSkill()}
                    placeholder="Type a skill and press Enter…"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl text-white text-sm px-4 py-2.5 outline-none placeholder:text-white/20 focus:border-violet-500/50 focus:bg-violet-500/[0.05] focus:ring-2 focus:ring-violet-500/10 transition-all"
                  />
                  <button onClick={addSkill}
                    className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-violet-700 hover:from-violet-500 hover:to-violet-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-violet-900/40 hover:shadow-violet-800/50 transition-all hover:scale-105 active:scale-95">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M12 5v14M5 12h14" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>

                {/* Skills cloud */}
                <div className="flex flex-wrap gap-2 min-h-[52px]">
                  {skills.length === 0 ? (
                    <span className="text-white/20 text-sm flex items-center">No skills yet — add your first one above</span>
                  ) : skills.map((s, i) => {
                    const isMatched = role && targetSkills.map(t => t.toLowerCase()).includes(s.toLowerCase());
                    return (
                      <span key={i}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium transition-all ${
                          isMatched
                            ? "bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                            : "bg-white/5 border border-white/10 text-white/60"
                        }`}>
                        {isMatched && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />}
                        {s}
                        <button onClick={() => removeSkill(i)}
                          className="ml-0.5 text-white/25 hover:text-red-400 transition-colors rounded-full hover:bg-red-400/10 p-0.5">
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none">
                            <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
                          </svg>
                        </button>
                      </span>
                    );
                  })}
                </div>

                {role && (
                  <div className="flex gap-4 mt-4 pt-4 border-t border-white/[0.06]">
                    <span className="flex items-center gap-1.5 text-[12px] text-white/35"><span className="w-2 h-2 rounded-full bg-emerald-400" />Matches role</span>
                    <span className="flex items-center gap-1.5 text-[12px] text-white/35"><span className="w-2 h-2 rounded-full bg-white/20" />Other skill</span>
                  </div>
                )}
              </div>

              {/* Right column */}
              <div className="flex flex-col gap-5">

                {/* Role selector */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6 relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                  <div className="flex items-start gap-3 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-pink-500/12 flex items-center justify-center flex-shrink-0">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="8" r="4" stroke="#f472b6" strokeWidth="2"/>
                        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="#f472b6" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-white font-bold text-[15px] mb-0.5">Target Role</h2>
                      <p className="text-white/35 text-[12px]">Choose your dream career</p>
                    </div>
                  </div>

                  <div className="relative">
                    <button onClick={() => setShowDropdown(!showDropdown)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm flex items-center justify-between hover:border-violet-500/40 transition-all">
                      {role ? (
                        <span className="flex items-center gap-2 text-white"><span className="text-lg">{ROLES[role]?.icon}</span>{role}</span>
                      ) : (
                        <span className="text-white/25">Select a role…</span>
                      )}
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                        className={`text-white/30 transition-transform ${showDropdown ? "rotate-180" : ""}`}>
                        <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                    </button>

                    {showDropdown && (
                      <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 bg-[#12121e] border border-white/10 rounded-2xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.6)] max-h-72 overflow-y-auto">
                        {Object.entries(ROLES).map(([name, data]) => (
                          <button key={name} onClick={() => selectRole(name)}
                            className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-white/[0.05] last:border-0 hover:bg-white/5 transition-colors ${role === name ? "bg-violet-500/8" : ""}`}>
                            <span className="text-xl flex-shrink-0">{data.icon}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-white text-[13px] font-medium">{name}</p>
                              <p className="text-white/30 text-[11px]">{data.skills.length} required skills</p>
                            </div>
                            {role === name && (
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                                <path d="M20 6 9 17l-5-5" stroke="#a78bfa" strokeWidth="2.5" strokeLinecap="round"/>
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {role && (
                    <div className="mt-4">
                      <div className="flex justify-between text-[12px] mb-1.5">
                        <span className="text-white/40">Readiness</span>
                        <span style={{ color: roleData.color }}>{readiness}%</span>
                      </div>
                      <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${readiness}%`, background: roleData.color }} />
                      </div>
                      <p className="text-white/25 text-[11px] mt-1.5">{matched.length}/{targetSkills.length} required skills</p>
                    </div>
                  )}
                </div>

                {/* Radar */}
                {role && (
                  <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 flex flex-col items-center">
                    <p className="text-white/40 text-[12px] font-semibold uppercase tracking-widest mb-3">Skill Radar</p>
                    <RadarChart skills={targetSkills} userSkills={skills} color={roleData.color} />
                    <div className="flex gap-3 mt-3">
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-300" style={{ borderColor: roleData.color, border: `1px solid ${roleData.color}40` }}>Have</span>
                      <span className="text-[11px] px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-white/30">Missing</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Gap pills */}
            {role && missing.length > 0 && (
              <div className="bg-red-500/[0.04] border border-red-500/12 rounded-2xl p-5 mb-5">
                <h3 className="text-white font-bold text-[14px] mb-1">Skill Gaps ({missing.length})</h3>
                <p className="text-white/35 text-[12px] mb-3">Skills you need to acquire for {role}</p>
                <div className="flex flex-wrap gap-2">
                  {missing.map((s, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] bg-red-500/8 border border-red-500/18 text-red-300">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                        <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {role && missing.length === 0 && skills.length > 0 && (
              <div className="bg-emerald-500/[0.05] border border-emerald-500/15 rounded-2xl p-5 flex items-center gap-4 mb-5">
                <span className="text-4xl">🎉</span>
                <div>
                  <p className="text-emerald-300 font-semibold text-[15px]">You have all required skills for {role}!</p>
                  <p className="text-white/35 text-[13px] mt-0.5">Run AI Analysis to get personalised career tips and next steps.</p>
                </div>
              </div>
            )}

            {role && (
              <button onClick={runAnalysis} disabled={analyzing}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-violet-700 hover:from-violet-500 hover:to-violet-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-[16px] flex items-center justify-center gap-3 transition-all hover:-translate-y-px shadow-xl shadow-violet-900/40 hover:shadow-violet-800/50">
                {analyzing ? (
                  <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Analysing with AI…</>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2a10 10 0 1 0 10 10" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                      <path d="M22 2 12 12M22 2h-6M22 2v6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Run AI Analysis
                    <span className="text-[11px] px-2 py-0.5 rounded-lg bg-white/15 text-white/80 font-normal">Powered by Claude</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* ════ ANALYSIS TAB ════ */}
        {activeTab === "analysis" && (
          <div className="animate-[fadeUp_0.35s_ease]">
            <div className="mb-10">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-2">
                AI <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">Analysis</span>
              </h1>
              <p className="text-white/40 text-base">Claude gives you a personalised career readiness report.</p>
            </div>

            {analyzeError && (
              <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-2xl px-5 py-4 text-red-300 text-sm mb-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
                <div>
                  <p className="font-semibold">Something went wrong</p>
                  <p className="text-red-300/70 text-[13px] mt-0.5">{analyzeError}</p>
                </div>
                <button onClick={() => setAnalyzeError("")} className="ml-auto text-red-400/50 hover:text-red-300 transition-colors">✕</button>
              </div>
            )}

            {analyzing && (
              <div className="flex flex-col items-center gap-6 py-24">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-violet-600 to-pink-500 animate-pulse shadow-2xl shadow-violet-900/50" />
                <div className="text-center">
                  <p className="text-white font-bold text-xl mb-1">Claude is analysing your profile…</p>
                  <p className="text-white/35 text-sm">This takes just a few seconds</p>
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => (
                    <span key={i} className="w-2 h-2 rounded-full bg-violet-500/60 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}

            {!analyzing && !analyzeError && !analysis && (
              <div className="flex flex-col items-center gap-4 py-24 text-center">
                <span className="text-5xl">{role ? "✨" : "🎯"}</span>
                <h3 className="text-white text-xl font-black">{role ? "Ready to analyse" : "No analysis yet"}</h3>
                <p className="text-white/35 text-sm max-w-sm">
                  {role
                    ? <>You've selected <strong className="text-violet-300">{role}</strong>. Run the AI to get your personalised report.</>
                    : "Head to the Skills tab, choose a target role, and click Run AI Analysis."}
                </p>
                {role
                  ? <button onClick={runAnalysis} className="mt-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-violet-700 text-white font-bold text-sm shadow-lg shadow-violet-900/40 transition-all hover:-translate-y-px">Run AI Analysis</button>
                  : <button onClick={() => setActiveTab("skills")} className="mt-2 px-5 py-2.5 rounded-xl bg-white/6 border border-white/10 text-white/60 hover:text-white text-sm transition-all">Go to Skills →</button>
                }
              </div>
            )}

            {!analyzing && analysis && (
              <div className="flex flex-col gap-4">

                {/* Verdict */}
                <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6 flex flex-wrap items-center gap-6">
                  <div className="flex-shrink-0">
                    <svg width="120" height="120" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10"/>
                      <circle cx="60" cy="60" r="50" fill="none" stroke={roleData?.color || "#818cf8"} strokeWidth="10"
                        strokeDasharray={`${(analysis.readiness / 100) * 314} 314`}
                        strokeLinecap="round" strokeDashoffset="78.5"/>
                      <text x="60" y="55" textAnchor="middle" fill="white" fontSize="26" fontWeight="700">{analysis.readiness}%</text>
                      <text x="60" y="72" textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize="10">Ready</text>
                    </svg>
                  </div>
                  <div className="flex-1 min-w-[200px]">
                    <p className="text-white/40 text-[12px] mb-2 flex items-center gap-1.5">
                      <span>{roleData?.icon}</span>{role}
                    </p>
                    <p className="text-white text-xl font-black italic leading-snug mb-4">"{analysis.verdict}"</p>
                    <div className="flex items-start gap-2 bg-amber-500/8 border border-amber-500/15 rounded-xl p-3 text-[13px] text-white/55 leading-relaxed">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="flex-shrink-0 mt-0.5">
                        <path d="M9.663 17h4.673M12 3v1m6.364 1.636-.707.707M21 12h-1M4 12H3m3.343-5.657-.707-.707m2.828 9.9a5 5 0 1 1 7.072 0l-.548.547A3.374 3.374 0 0 0 14 18.469V19a2 2 0 1 1-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                      {analysis.tip}
                    </div>
                  </div>
                </div>

                {/* Strengths + Gaps */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6">
                    <h3 className="text-white font-bold text-[15px] mb-4 flex items-center gap-2">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="#34d399" strokeWidth="2" strokeLinejoin="round"/>
                      </svg>
                      Your Strengths
                    </h3>
                    <div className="flex flex-col gap-3">
                      {(analysis.strengths || []).map((s, i) => (
                        <div key={i} className="flex items-start gap-3 text-[14px] text-white/60">
                          <span className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-[10px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                          {s}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-6">
                    <h3 className="text-white font-bold text-[15px] mb-4 flex items-center gap-2">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="#f87171" strokeWidth="2"/>
                        <path d="M12 8v4M12 16h.01" stroke="#f87171" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      Gaps to Close
                    </h3>
                    {missing.length === 0 ? (
                      <div className="flex items-center gap-2 text-emerald-300 text-sm"><span>🎉</span> No gaps — all required skills present!</div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {missing.map((s, i) => (
                          <span key={i} className="px-3 py-1.5 rounded-full text-[12px] bg-red-500/8 border border-red-500/18 text-red-300">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button onClick={runAnalysis} className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/8 text-sm transition-all">↻ Re-run Analysis</button>
              </div>
            )}
          </div>
        )}

        {/* ════ ROADMAP TAB ════ */}
        {activeTab === "roadmap" && (
          <div className="animate-[fadeUp_0.35s_ease]">
            <div className="mb-10">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-2">
                Learning <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">Roadmap</span>
              </h1>
              <p className="text-white/40 text-base">Your step-by-step plan to close skill gaps and land your role.</p>
            </div>

            {!analysis?.roadmap ? (
              <div className="flex flex-col items-center gap-4 py-24 text-center">
                <span className="text-5xl">🗺️</span>
                <h3 className="text-white text-xl font-black">No roadmap yet</h3>
                <p className="text-white/35 text-sm max-w-sm">Run AI Analysis first to generate your personalised learning roadmap.</p>
                <button onClick={() => setActiveTab("skills")} className="mt-2 px-5 py-2.5 rounded-xl bg-white/6 border border-white/10 text-white/60 hover:text-white text-sm transition-all">Go to Skills →</button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3 mb-8">
                  <span className="px-3 py-1.5 rounded-full text-[13px] bg-violet-500/10 border border-violet-500/20 text-violet-300">{roleData?.icon} {role}</span>
                  <span className="text-white/30 text-[13px]">{analysis.roadmap.length} skills to learn</span>
                </div>

                <div className="flex flex-col">
                  {analysis.roadmap.map((item, i) => {
                    const priorityStyles = {
                      high:   { dot: "bg-red-500/20 border-red-500",   badge: "bg-red-500/10 text-red-300",   label: "high" },
                      medium: { dot: "bg-amber-500/20 border-amber-500", badge: "bg-amber-500/10 text-amber-300", label: "medium" },
                      low:    { dot: "bg-emerald-500/20 border-emerald-500", badge: "bg-emerald-500/10 text-emerald-300", label: "low" },
                    };
                    const ps = priorityStyles[item.priority] || priorityStyles.medium;

                    return (
                      <div key={i} className="flex gap-5">
                        {/* Timeline col */}
                        <div className="flex flex-col items-center w-5 flex-shrink-0">
                          <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-5 ${ps.dot}`} />
                          {i < analysis.roadmap.length - 1 && <div className="w-0.5 flex-1 bg-white/[0.06] my-1" />}
                        </div>

                        {/* Content */}
                        <div className="flex-1 bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5 mb-4">
                          <div className="flex items-start justify-between gap-4 mb-3">
                            <div>
                              <h4 className="text-white font-bold text-[16px] mb-2">{item.skill}</h4>
                              <div className="flex items-center gap-2">
                                <span className={`text-[11px] px-2 py-0.5 rounded-lg font-semibold uppercase tracking-wide ${ps.badge}`}>{ps.label}</span>
                                <span className="flex items-center gap-1 text-[12px] text-white/35">
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5"/>
                                    <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                                  </svg>
                                  {item.timeEstimate}
                                </span>
                              </div>
                            </div>
                            <span className="text-[11px] text-white/20 font-semibold flex-shrink-0">Step {i + 1}</span>
                          </div>

                          {item.resources?.length > 0 && (
                            <div className="border-t border-white/[0.06] pt-3">
                              <p className="text-[11px] text-white/25 uppercase tracking-widest mb-2">Resources</p>
                              <div className="flex flex-wrap gap-1.5">
                                {item.resources.map((r, j) => (
                                  <span key={j} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-violet-500/8 border border-violet-500/15 text-violet-300">
                                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none">
                                      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                                    </svg>
                                    {r}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {analysis.tip && (
                  <div className="flex items-start gap-4 bg-amber-500/[0.06] border border-amber-500/15 rounded-2xl p-5 mt-2">
                    <span className="text-3xl flex-shrink-0">💡</span>
                    <div>
                      <p className="text-amber-300 font-bold text-[14px] mb-1">Pro Tip</p>
                      <p className="text-white/50 text-[14px] leading-relaxed">{analysis.tip}</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
      `}</style>
    </div>
  );
}
