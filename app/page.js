"use client";
import { createContext, Fragment, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { DOMAINS, FLASHCARDS, QUIZ, RESOURCES, CHEAT_SHEETS, EXAM_CHECKLIST } from "../lib/content.js";
import { GLOSSARY, GLOSSARY_GROUPS, GLOSSARY_BY_TERM, hasExpansion, isTypeable, matchLabel } from "../lib/glossary.js";
import { TOPIC_RESOURCES, topicForTask, CARD_TOPICS, QUIZ_TOPICS } from "../lib/resources.js";

const domainName = (id) => DOMAINS.find((d) => d.id === id)?.name.replace("Design ", "").replace(" Architectures", "") || id;

// Tap/hover any acronym anywhere in the app for its full form + plain-English definition.
const ALIASES = {
  "SG": "Security Group (SG)", "SGs": "Security Group (SG)", "Security Group": "Security Group (SG)", "Security Groups": "Security Group (SG)",
  "security group": "Security Group (SG)", "security groups": "Security Group (SG)",
  "NACL": "NACL", "NACLs": "NACL", "ACL": "ACL", "VPC": "VPC", "IAM": "IAM", "EC2": "EC2", "S3": "S3", "RDS": "RDS",
  "AZ": "AZ", "AZs": "AZ", "CIDR": "CIDR", "NAT": "NAT Gateway", "IGW": "IGW", "KMS": "KMS", "SNS": "SNS", "SQS": "SQS",
  "EBS": "EBS", "EFS": "EFS", "ELB": "ELB", "ALB": "ALB", "NLB": "NLB", "GWLB": "GWLB", "ASG": "ASG", "CDN": "CDN",
  "DNS": "DNS", "SSL": "SSL / TLS", "TLS": "SSL / TLS", "API": "API", "SDK": "SDK", "CLI": "CLI", "MFA": "MFA",
  "ARN": "ARN", "OU": "OU", "OUs": "OU", "SCP": "SCP", "SCPs": "SCP", "WAF": "WAF", "OAC": "OAC", "CMK": "CMK",
  "DR": "DR", "HA": "HA", "RTO": "RTO", "RPO": "RPO", "FIFO": "FIFO", "DLQ": "DLQ", "DAX": "DAX", "GSI": "GSI",
  "LSI": "LSI", "TTL": "TTL", "EMR": "EMR", "DMS": "DMS", "SCT": "DMS / SCT", "ACM": "ACM", "PII": "PII",
  "TPS": "TPS", "IOPS": "IOPS", "CPU": "CPU", "RAM": "RAM", "SQL": "SQL", "NoSQL": "NoSQL", "POSIX": "POSIX",
  "HTTP": "HTTP / HTTPS", "HTTPS": "HTTP / HTTPS", "TCP": "TCP / UDP", "UDP": "TCP / UDP", "XSS": "XSS",
  "DDoS": "DDoS", "VPN": "VPN", "TGW": "Transit Gateway (TGW)", "ECS": "ECS / EKS / Fargate / ECR",
  "EKS": "ECS / EKS / Fargate / ECR", "ECR": "ECS / EKS / Fargate / ECR", "Fargate": "ECS / EKS / Fargate / ECR",
  "HPC": "HPC", "IA": "IA", "ETL": "ETL", "GB": "GB / MB / KB / TB", "MB": "GB / MB / KB / TB",
  "KB": "GB / MB / KB / TB", "TB": "GB / MB / KB / TB", "AWS": "AWS", "SAA-C03": "SAA-C03",
  "Lambda": "Lambda", "DynamoDB": "DynamoDB", "CloudFront": "CloudFront", "CloudTrail": "CloudTrail",
  "CloudWatch": "CloudWatch", "GuardDuty": "GuardDuty", "Inspector": "Inspector", "Macie": "Macie",
  "Aurora": "Aurora", "Route 53": "Route 53", "ElastiCache": "ElastiCache", "Redshift": "Redshift",
  "Athena": "Athena", "Kinesis": "Kinesis", "EventBridge": "EventBridge", "Cognito": "Cognito",
  "Graviton": "Graviton", "Shield": "Shield", "Secrets Manager": "Secrets Manager",
  "Parameter Store": "Parameter Store", "Trusted Advisor": "Trusted Advisor", "Cost Explorer": "Cost Explorer",
  "Budgets": "AWS Budgets", "Glacier": "Glacier", "Intelligent-Tiering": "S3 Storage Classes",
  "Multi-AZ": "Multi-AZ", "read replica": "Read Replica", "read replicas": "Read Replica",
  "Read Replica": "Read Replica", "Security Hub": "Security Hub", "API Gateway": "API Gateway",
  "Step Functions": "Step Functions", "PrivateLink": "PrivateLink", "Transit Gateway": "Transit Gateway (TGW)",
  "Direct Connect": "Direct Connect (DX)", "instance store": "Instance Store",
  "placement group": "Placement Group", "placement groups": "Placement Group",
  "Savings Plans": "Savings Plans", "Spot": "Spot Instance", "On-Demand": "On-Demand",
  "lifecycle": "Lifecycle Policy", "subnet": "Subnet", "subnets": "Subnet",
  "route table": "Route Table", "route tables": "Route Table",
  "health check": "Health Check", "health checks": "Health Check",
  "bucket policy": "Bucket Policy", "root user": "Root User", "access keys": "Access Key",
  "Region": "Region", "Regions": "Region", "serverless": "Serverless", "Serverless": "Serverless",
  "latency": "Latency", "throughput": "Throughput", "Pilot Light": "Pilot Light",
  "Warm Standby": "Warm Standby", "Backup & Restore": "Backup & Restore",
  "VPC endpoint": "VPC Endpoint", "VPC endpoints": "VPC Endpoint", "gateway endpoint": "VPC Endpoint",
  "gateway endpoints": "VPC Endpoint", "interface endpoint": "VPC Endpoint", "interface endpoints": "VPC Endpoint",
  "NAT Gateway": "NAT Gateway", "NAT Gateways": "NAT Gateway", "Redis": "Redis / Memcached",
  "Memcached": "Redis / Memcached", "Glue": "Glue", "DataSync": "DataSync / Snow Family / Storage Gateway",
  "Storage Gateway": "DataSync / Snow Family / Storage Gateway", "Snow": "DataSync / Snow Family / Storage Gateway",
  "Well-Architected": "Well-Architected Framework", "gp3": "gp3 / io2 / st1 / sc1", "gp2": "gp3 / io2 / st1 / sc1",
  "io2": "gp3 / io2 / st1 / sc1", "st1": "gp3 / io2 / st1 / sc1", "sc1": "gp3 / io2 / st1 / sc1",
  "HDD": "HDD / SSD", "SSD": "HDD / SSD", "Global Accelerator": "Global Accelerator",
  "edge location": "Edge Location", "edge locations": "Edge Location", "failover": "Failover",
  "decoupling": "Decoupling", "decoupled": "Decoupling", "hybrid": "Hybrid", "on-prem": "On-Premises",
  "encryption": "Encryption at Rest / in Transit", "stateful": "Stateful / Stateless",
  "stateless": "Stateful / Stateless", "snapshot": "Snapshot", "snapshots": "Snapshot",
  "partition key": "Partition Key / Sort Key", "sort key": "Partition Key / Sort Key",
  "cache": "Cache", "caching": "Cache", "container": "Container", "containers": "Container",
};
const TERM_RE = new RegExp("\\b(" + Object.keys(ALIASES).sort((a, b) => b.length - a.length)
  .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "g");
// Single global definition tooltip: only one can be open at a time, anywhere in the app.
// Mobile (<=640px): bottom-anchored sheet, always fully on screen.
// Desktop: floating card clamped/flipped to stay inside the viewport.
const TipCtx = createContext(null);

function TermTipProvider({ children }) {
  const [tip, setTip] = useState(null); // {id, g, rect, pinned}
  const [pos, setPos] = useState(null); // {left, top, width} desktop only
  const tipRef = useRef(null);
  const close = useCallback(() => { setTip(null); setPos(null); }, []);

  const open = useCallback((id, g, el, pinned) => {
    setPos(null);
    setTip({ id, g, rect: el.getBoundingClientRect(), pinned: Boolean(pinned) });
  }, []);

  const api = useMemo(() => ({
    openId: tip?.id || null,
    hover(id, g, el) { setTip((t) => (t?.pinned && t.id !== id ? t : { id, g, rect: el.getBoundingClientRect(), pinned: false })); setPos(null); },
    unhover(id) { setTip((t) => (t && t.id === id && !t.pinned ? null : t)); },
    toggle(id, g, el) {
      setTip((t) => {
        if (t && t.id === id && t.pinned) return null;
        return { id, g, rect: el.getBoundingClientRect(), pinned: true };
      });
      setPos(null);
    },
    close,
  }), [tip?.id, close]);

  // Close on tap/click anywhere else, scroll, resize, or Escape.
  useEffect(() => {
    if (!tip) return;
    const onPointer = (e) => {
      if (e.target.closest?.(".term") || e.target.closest?.(".term-tip")) return;
      close();
    };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("scroll", close, { capture: true, passive: true });
    window.addEventListener("resize", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("resize", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [tip, close]);

  // Desktop positioning: measure rendered tooltip, clamp horizontally, flip above if needed.
  useEffect(() => {
    if (!tip || window.innerWidth <= 640) { setPos(null); return; }
    const el = tipRef.current;
    if (!el) return;
    const margin = 12;
    const width = Math.min(340, window.innerWidth - margin * 2);
    const height = el.offsetHeight;
    const left = Math.max(margin, Math.min(tip.rect.left, window.innerWidth - width - margin));
    let top = tip.rect.bottom + 8;
    if (top + height > window.innerHeight - margin) top = tip.rect.top - height - 8;
    top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));
    setPos({ left, top, width });
  }, [tip]);

  const mobile = typeof window !== "undefined" && window.innerWidth <= 640;
  return (
    <TipCtx.Provider value={api}>
      {children}
      {tip && (
        <div ref={tipRef} className={`term-tip${mobile ? " sheet" : ""}`} role="tooltip"
          style={mobile ? undefined : pos ? { left: pos.left, top: pos.top, width: pos.width } : { left: 12, top: 12, width: Math.min(340, window.innerWidth - 24), visibility: "hidden" }}>
          <button type="button" className="term-tip-close" aria-label="Close definition" onClick={close}>✕</button>
          <b>{tip.g.term}</b> — {tip.g.full}. {tip.g.def}
          {tip.g.exam && <div className="term-tip-why">🎯 On the exam: {tip.g.exam}</div>}
        </div>
      )}
    </TipCtx.Provider>
  );
}

function TermSpan({ part, g }) {
  const id = useId();
  const tip = useContext(TipCtx);
  const isOpen = tip?.openId === id;
  return (
    <span className={`term${isOpen ? " open" : ""}`} tabIndex={0} role="button"
      aria-expanded={isOpen} aria-label={`${part}: ${g.full}. Activate for definition.`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") tip?.hover(id, g, e.currentTarget); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") tip?.unhover(id); }}
      onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) tip?.hover(id, g, e.currentTarget); }}
      onBlur={() => tip?.unhover(id)}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); tip?.toggle(id, g, e.currentTarget); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); tip?.toggle(id, g, e.currentTarget); } }}>
      {part}
    </span>
  );
}

function TermText({ text }) {
  if (!text) return null;
  const parts = String(text).split(TERM_RE);
  return <>{parts.map((part, i) => {
    const g = ALIASES[part] ? GLOSSARY_BY_TERM[ALIASES[part]] : null;
    if (!g) return <span key={i}>{part}</span>;
    return <TermSpan key={i} part={part} g={g} />;
  })}</>;
}

async function api(action, payload = {}) {
  const res = await fetch("/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
const todayIso = () => new Date().toLocaleDateString("en-CA");

export default function Page() {
  const [state, setState] = useState(null); // {user, plan, tasks, ...}
  const [tab, setTab] = useState("dashboard");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const refresh = useCallback(async () => {
    try { const d = await api("me"); setState(d.user ? d : null); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  if (loading) return <div className="wrap"><p>Loading your tutor…</p></div>;
  if (!state?.user) return <TermTipProvider><Auth onDone={(d) => { setState(d); if (d.claimedSeedPlan) setNotice("Welcome, Admin! Your Dec 27 sprint plan (37 tasks, 21 hrs) has been loaded into your account."); }} /></TermTipProvider>;

  const { user, plan, tasks } = state;
  const tabs = [
    ["dashboard", "Dashboard", "🏠"],
    ["plan", "Study Plan", "🗓️"],
    ["flashcards", "Flashcards", "🃏"],
    ["arcade", "Arcade", "🎮"],
    ["quiz", "Quiz", "❓"],
    ["resources", "Resources", "📚"],
    ["cheats", "Cheat Sheets", "📋"],
    ["glossary", "Glossary", "📖"],
  ];
  const goTab = (id) => { setTab(id); setDrawerOpen(false); setMenuOpen(false); };
  const signOut = async () => { setMenuOpen(false); await api("logout"); setState(null); };

  return (
    <TermTipProvider>
    <div className="shell">
      <div className={`drawer-scrim${drawerOpen ? " open" : ""}`} onClick={() => setDrawerOpen(false)} aria-hidden="true" />
      <aside className={`sidebar${drawerOpen ? " open" : ""}${collapsed ? " collapsed" : ""}`} aria-label="Main navigation">
        <div className="brand">AWS <span>SAA-C03</span><br />Exam Tutor</div>
        <nav>
          {tabs.map(([id, label, ico]) => (
            <button key={id} className={tab === id ? "active" : ""} onClick={() => goTab(id)} title={label} aria-current={tab === id ? "page" : undefined}>
              <span className="ico" aria-hidden="true">{ico}</span><span className="lbl">{label}</span>
            </button>
          ))}
        </nav>
        <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} title={collapsed ? "Expand menu" : "Collapse menu"}>
          <span className="ico" aria-hidden="true">{collapsed ? "»" : "«"}</span><span className="lbl">Collapse</span>
        </button>
      </aside>
      <div className="maincol">
        <header className="topbar">
          <button className="icon-btn hamburger" onClick={() => setDrawerOpen(true)} aria-label="Open navigation menu">☰</button>
          <div className="title">AWS <span>SAA-C03</span> Exam Tutor</div>
          <div className="account-wrap">
            <button className="icon-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={menuOpen}>⋮</button>
            {menuOpen && (
              <div className="account-menu" role="menu">
                <div className="who"><b>{user.name}</b><span>{user.saaId}{user.isAdmin ? " · Admin/Owner" : ""}</span></div>
                <button role="menuitem" className={tab === "history" ? "active" : ""} onClick={() => goTab("history")}><span aria-hidden="true">🕘</span> My History</button>
                {user.isAdmin && <button role="menuitem" className={tab === "admin" ? "active" : ""} onClick={() => goTab("admin")}><span aria-hidden="true">🛡️</span> Admin</button>}
                <button role="menuitem" className={tab === "settings" ? "active" : ""} onClick={() => goTab("settings")}><span aria-hidden="true">⚙️</span> Settings</button>
                <button role="menuitem" onClick={signOut}><span aria-hidden="true">🚪</span> Sign out</button>
              </div>
            )}
          </div>
        </header>
        <main className="content" onClick={() => menuOpen && setMenuOpen(false)}>
          {notice && <div className="ok">{notice}</div>}
          {error && <div className="err">{error}</div>}
          {tab === "dashboard" && <Dashboard state={state} go={setTab} />}
          {tab === "plan" && <Plan state={state} setState={setState} setError={setError} />}
          {tab === "flashcards" && <Flashcards state={state} setState={setState} go={setTab} />}
          {tab === "arcade" && <Arcade state={state} setState={setState} />}
          {tab === "quiz" && <Quiz state={state} setState={setState} go={setTab} />}
          {tab === "resources" && <Resources />}
          {tab === "cheats" && <Cheats go={setTab} />}
          {tab === "glossary" && <Glossary />}
          {tab === "history" && <History state={state} />}
          {tab === "settings" && <Settings state={state} setState={setState} signOut={signOut} />}
          {tab === "admin" && user.isAdmin && <Admin />}
          <footer>
            Free and open source (MIT). Not affiliated with Amazon Web Services. Exam: 65 questions · 130 minutes · pass 720/1000 ·
            Secure 30% · Resilient 26% · High-Performing 24% · Cost-Optimized 20%.
          </footer>
        </main>
      </div>
    </div>
    </TermTipProvider>
  );
}


// Expandable "Learn this" resource links for a topic.
function LearnLinks({ topicKey, label = "📚 Learn this — where to study it" }) {
  const topic = topicKey ? TOPIC_RESOURCES[topicKey] : null;
  if (!topic) return null;
  return (
    <details className="learn" onClick={(e) => e.stopPropagation()}>
      <summary>{label}</summary>
      <ul className="tight">
        {topic.links.map((l) => <li key={l.url}>
          <a href={l.url} target="_blank" rel="noreferrer">{l.name}</a> <span className="pill">{l.kind}</span>
        </li>)}
      </ul>
    </details>
  );
}

function Auth({ onDone }) {
  const [mode, setMode] = useState("register");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try { onDone(await api(mode, form)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="wrap" style={{ maxWidth: 560 }}>
      <header className="top"><div>
        <div className="logo">AWS <span>SAA-C03</span> Exam Tutor</div>
        <div className="sub">Free study plan, flashcards, practice quiz, cheat sheets and verified resources for the AWS Certified Solutions Architect – Associate exam. Create a free account to save your progress — resources below are free to browse.</div>
      </div></header>
      <div className="grid">
        <div className="stat"><b>40</b><span>flashcards across all 4 domains</span></div>
        <div className="stat"><b>24</b><span>practice questions with explanations</span></div>
        <div className="stat"><b>3 modes</b><span>cram · builder · deep study plans</span></div>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="row">
          <button type="button" className={mode === "register" ? "primary" : ""} onClick={() => setMode("register")}>Create account</button>
          <button type="button" className={mode === "login" ? "primary" : ""} onClick={() => setMode("login")}>Sign in</button>
        </div>
        {error && <div className="err">{error}</div>}
        {mode === "register" && <><label>Your name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ada Lovelace" /></>}
        <label>Email</label>
        <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
        <label>Password (8+ characters)</label>
        <input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <p><button className="primary" disabled={busy} style={{ width: "100%" }}>{busy ? "Working…" : mode === "register" ? "Create my free account" : "Sign in"}</button></p>
        <p className="sub">You get a unique learner ID (SAA-0001, SAA-0002, …). Your plan, flashcards and quiz history are private to your account and follow you across phone and laptop.</p>
      </form>
      <Resources compact />
    </div>
  );
}

function Dashboard({ state, go }) {
  const { plan, tasks, flashcardProgress, quizAttempts } = state;
  const done = tasks.filter((t) => t.done).length;
  const today = tasks.filter((t) => t.date === todayIso());
  const upcoming = tasks.filter((t) => !t.done && t.date >= todayIso()).slice(0, 5);
  const daysLeft = plan ? Math.ceil((new Date(plan.examDate + "T00:00:00") - new Date(todayIso() + "T00:00:00")) / 864e5) : null;
  const known = flashcardProgress.filter((f) => f.status === "known").length;
  const best = quizAttempts.length ? Math.max(...quizAttempts.map((q) => Math.round((q.score / q.total) * 100))) : null;
  return (
    <>
      <div className="grid">
        <div className="stat"><b>{plan ? `${daysLeft}` : "—"}</b><span>days to exam{plan ? ` (${plan.examDate})` : ""}</span></div>
        <div className="stat"><b>{done}/{tasks.length}</b><span>plan tasks complete</span></div>
        <div className="stat"><b>{known}/{40 + (state.customCards?.length || 0)}</b><span>flashcards mastered</span></div>
        <div className="stat"><b>{best !== null ? `${best}%` : "—"}</b><span>best quiz score</span></div>
      </div>
      {tasks.length > 0 && <div className="card"><div className="bar"><i style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} /></div>
        <p className="sub">{Math.round(tasks.reduce((a, t) => a + t.minutes, 0) / 60 * 10) / 10} total study hours planned · {plan?.mode} mode · {plan?.hoursPerDay} hrs/day</p></div>}
      {!plan && <div className="card"><h3>No study plan yet</h3><p className="sub">Generate a day-by-day plan from your exam date and available hours.</p>
        <button className="primary" onClick={() => go("plan")}>Build my study plan</button></div>}
      <div className="card">
        <h3>{today.length ? "Today's tasks" : "Next up"}</h3>
        {(today.length ? today : upcoming).map((t) => (
          <div className="task" key={t.id}><div>
            <span className={t.done ? "done" : ""}><TermText text={t.title} /></span>
            <span className="pill">{t.date}</span><span className="pill">{t.minutes} min</span><span className="pill">{domainName(t.domain)}</span>
            <LearnLinks topicKey={topicForTask(t)} />
          </div></div>
        ))}
        {!today.length && !upcoming.length && plan && <p className="sub">Nothing scheduled — check the Study Plan tab.</p>}
        <p className="sub">New to the acronyms? Tap or hover any underlined term for its full form and a plain-English definition, or open the Glossary tab.</p>
        <p><button onClick={() => go("plan")}>Open study plan</button> <button onClick={() => go("flashcards")}>Review flashcards</button> <button onClick={() => go("quiz")}>Take the quiz</button></p>
      </div>
      <div className="card"><h3>Domain weights</h3>
        {DOMAINS.map((d) => <div key={d.id} style={{ margin: "10px 0" }}>
          <div className="row" style={{ justifyContent: "space-between" }}><span>{d.name}</span><b>{d.weight}%</b></div>
          <div className="bar"><i style={{ width: `${d.weight * 2.6}%` }} /></div></div>)}
      </div>
    </>
  );
}

function Plan({ state, setState, setError }) {
  const [form, setForm] = useState({ examDate: "", hoursPerDay: 1.5, mode: "builder" });
  const [busy, setBusy] = useState(false);
  const { plan, tasks } = state;
  const byDate = useMemo(() => {
    const m = {}; tasks.forEach((t) => { (m[t.date] = m[t.date] || []).push(t); }); return Object.entries(m).sort();
  }, [tasks]);
  const create = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const d = await api("createPlan", { ...form, today: todayIso() });
      setState({ ...state, plan: d.plan, tasks: d.tasks });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const toggle = async (task) => {
    const d = await api("toggleTask", { taskId: task.id });
    setState({ ...state, tasks: state.tasks.map((t) => (t.id === task.id ? d.task : t)) });
  };
  return (
    <>
      <form className="card" onSubmit={create}>
        <h3>{plan ? "Generate a new plan" : "Build your study plan"}</h3>
        <div className="grid">
          <div><label>Exam date</label><input required type="date" min={todayIso()} value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} /></div>
          <div><label>Hours per day</label><input required type="number" step="0.25" min="0.25" max="12" value={form.hoursPerDay} onChange={(e) => setForm({ ...form, hoursPerDay: Number(e.target.value) })} /></div>
          <div><label>Mode</label><select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
            <option value="cram">Cram — exam-heavy, last-minute</option>
            <option value="builder">Builder — balanced learn + practice</option>
            <option value="deep">Deep — concept-first, slower ramp</option>
          </select></div>
        </div>
        <p><button className="primary" disabled={busy}>{busy ? "Generating…" : "Generate day-by-day plan"}</button></p>
        {plan && <p className="sub">Current plan: exam {plan.examDate} · {plan.mode} · {plan.hoursPerDay} hrs/day · {tasks.length} tasks. Generating a new plan replaces the checklist shown here.</p>}
      </form>
      {byDate.map(([date, dayTasks]) => (
        <div className="card" key={date}>
          <h4 style={{ margin: "4px 0" }}>{new Date(date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
            <span className="pill">{dayTasks.reduce((a, t) => a + t.minutes, 0)} min</span>
            {date === todayIso() && <span className="pill">today</span>}</h4>
          {dayTasks.map((t) => (
            <div className="task" key={t.id}>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t)} />
              <div><span className={t.done ? "done" : ""}><TermText text={t.title} /></span>
                <span className="pill">{t.minutes} min</span><span className="pill">{domainName(t.domain)}</span>
                <LearnLinks topicKey={topicForTask(t)} /></div>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

function Flashcards({ state, setState, go }) {
  const cards = useMemo(() => [...FLASHCARDS, ...state.customCards.map((c) => ({ ...c, custom: true }))], [state.customCards]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState({ front: "", back: "", domain: "secure" });
  const progress = Object.fromEntries(state.flashcardProgress.map((f) => [f.cardId, f.status]));
  const visible = cards.filter((c) => filter === "all" || c.domain === filter);
  const card = visible.length ? visible[((idx % visible.length) + visible.length) % visible.length] : null;
  const known = state.flashcardProgress.filter((f) => f.status === "known").length;
  const mark = async (status) => {
    if (!card) return;
    await api("markCard", { cardId: card.id, status });
    const rest = state.flashcardProgress.filter((f) => f.cardId !== card.id);
    setState({ ...state, flashcardProgress: [...rest, { cardId: card.id, status }] });
    setFlipped(false); setIdx((i) => i + 1);
  };
  const addCard = async (e) => {
    e.preventDefault();
    const d = await api("addCustomCard", form);
    setState({ ...state, customCards: [...state.customCards, d.card] });
    setForm({ front: "", back: "", domain: "secure" });
  };
  return (
    <>
      <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <b>Mastery: {known}/{cards.length} known</b>
          <select style={{ width: "auto" }} value={filter} onChange={(e) => { setFilter(e.target.value); setIdx(0); }}>
            <option value="all">All domains</option>
            {DOMAINS.map((d) => <option key={d.id} value={d.id}>{domainName(d.id)} ({d.weight}%)</option>)}
          </select>
        </div>
        <div className="bar" style={{ marginTop: 10 }}><i style={{ width: `${cards.length ? (known / cards.length) * 100 : 0}%` }} /></div>
      </div>
      {card && (
        <div className="card flash" onClick={() => setFlipped(!flipped)}>
          <span className="pill">{domainName(card.domain)}{card.custom ? " · your card" : ""} · {progress[card.id] || "new"}</span>
          <div className="front"><TermText text={card.front} /></div>
          {flipped ? <div className="back">
            {card.back.split("\n\n").map((para, i) => <p key={i} style={{ margin: "8px 0" }}><TermText text={para} /></p>)}
            {!card.custom && <LearnLinks topicKey={CARD_TOPICS[Number(card.id.slice(2)) - 1]} label="📚 Learn this topic — docs & cheat sheets" />}
            {card.terms?.length > 0 && <div className="keyterms" onClick={(e) => e.stopPropagation()}>
              <b>Key terms on this card</b>
              {card.terms.map((t) => { const g = GLOSSARY_BY_TERM[t]; return g ? (
                <p key={t} style={{ margin: "6px 0" }}><b>{g.term}</b> — {g.full}. {g.def}</p>) : null; })}
            </div>}
          </div> : <div className="sub">Tap card to flip · tap any underlined acronym for its definition</div>}
        </div>
      )}
      <div className="row" style={{ justifyContent: "center" }}>
        <button onClick={() => { setFlipped(false); setIdx((i) => i - 1); }}>← Prev</button>
        <button onClick={() => mark("learning")}>Still learning</button>
        <button className="primary" onClick={() => mark("known")}>I know this ✓</button>
        <button onClick={() => { setFlipped(false); setIdx((i) => i + 1); }}>Next →</button>
      </div>
      <p className="sub">Every acronym is defined in the <button onClick={() => go && go("glossary")}>Glossary</button> — full forms, plain-English definitions, exam traps.</p>
      <form className="card" onSubmit={addCard}>
        <h3>Add your own card</h3>
        <p className="sub">Your own cards for facts you missed beat any deck.</p>
        <label>Front (question)</label><input required value={form.front} onChange={(e) => setForm({ ...form, front: e.target.value })} />
        <label>Back (answer)</label><textarea required rows={3} value={form.back} onChange={(e) => setForm({ ...form, back: e.target.value })} />
        <label>Domain</label>
        <select value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })}>
          {DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <p><button className="primary">Add card</button></p>
      </form>
    </>
  );
}

function Quiz({ state, setState, go }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      const d = await api("submitQuiz", { answers: QUIZ.map((_, i) => answers[i] ?? -1) });
      setResult(d.attempt);
      setState({ ...state, quizAttempts: [d.attempt, ...state.quizAttempts] });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally { setBusy(false); }
  };
  const weak = result ? Object.entries(result.byDomain).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0] : null;
  return (
    <>
      <p className="sub">Questions use acronyms like the real exam — tap or hover any underlined term for its full form and definition, or check the <button onClick={() => go && go("glossary")}>Glossary</button>. Explanations after submitting expand everything.</p>
      {result && <div className="card">
        <h3>Score: {result.score}/{result.total} ({Math.round((result.score / result.total) * 100)}%)</h3>
        <div className="grid">{DOMAINS.map((d) => {
          const s = result.byDomain[d.id] || { correct: 0, total: 0 };
          return <div className="stat" key={d.id}><b>{s.correct}/{s.total}</b><span>{domainName(d.id)} ({d.weight}% of exam)</span></div>;
        })}</div>
        {weak && <p className="sub">Weakest domain: <b>{domainName(weak[0])}</b> — drill it next, and add flashcards for every miss below.</p>}
        <button onClick={() => { setResult(null); setAnswers({}); }}>Retake quiz</button>
      </div>}
      {QUIZ.map((q, i) => (
        <div className="card" key={q.id}>
          <p><b>{i + 1}.</b> <TermText text={q.q} /> <span className="pill">{domainName(q.domain)}</span></p>
          {q.options.map((opt, j) => {
            let cls = "opt";
            if (result) { if (j === q.answer) cls += " correct"; else if (answers[i] === j) cls += " wrong"; }
            else if (answers[i] === j) cls += " picked";
            return <button key={j} className={cls} disabled={Boolean(result)} onClick={() => setAnswers({ ...answers, [i]: j })}>{String.fromCharCode(65 + j)}. <TermText text={opt} /></button>;
          })}
          {result && <><p className="sub">{answers[i] === q.answer ? "✓ " : "✗ "}<TermText text={q.why} /></p>
          <LearnLinks topicKey={QUIZ_TOPICS[i]} label="📚 Learn this topic — docs & cheat sheets" /></>}
        </div>
      ))}
      {!result && <p><button className="primary" disabled={busy || Object.keys(answers).length < QUIZ.length} onClick={submit}>
        {Object.keys(answers).length < QUIZ.length ? `Answer all ${QUIZ.length} questions (${Object.keys(answers).length} done)` : "Submit quiz"}</button></p>}
    </>
  );
}

function Resources({ compact = false }) {
  const groups = [...new Set(RESOURCES.map((r) => r.group))];
  if (compact) return (
    <div className="card">
      <h3>Verified free resources</h3>
      {groups.map((g) => <div key={g}><h4>{g}</h4><ul className="tight">
        {RESOURCES.filter((r) => r.group === g).map((r) => <li key={r.url}>
          <a href={r.url} target="_blank" rel="noreferrer"><TermText text={r.name} /></a>
        </li>)}
      </ul></div>)}
    </div>
  );
  return (<>
    <div className="card">
      <h3>Learn by topic — organized by exam domain</h3>
      <p className="sub">Every plan task, flashcard and quiz question links here too (expand “📚 Learn this” on the task). All links are free; AWS docs need no login.</p>
    </div>
    {DOMAINS.map((d) => {
      const topics = Object.entries(TOPIC_RESOURCES).filter(([, t]) => t.domain === d.id);
      if (!topics.length) return null;
      return <div className="card" key={d.id}>
        <h3>{d.name} ({d.weight}%)</h3>
        {topics.map(([key, t]) => <div className="gloss" key={key}>
          <p style={{ margin: "4px 0" }}><b><TermText text={t.label} /></b></p>
          <ul className="tight">{t.links.map((l) => <li key={l.url}>
            <a href={l.url} target="_blank" rel="noreferrer">{l.name}</a> <span className="pill">{l.kind}</span>
          </li>)}</ul>
        </div>)}
      </div>;
    })}
    <div className="card">
      <h3>General free resources</h3>
      {groups.map((g) => <div key={g}><h4>{g}</h4><ul className="tight">
        {RESOURCES.filter((r) => r.group === g).map((r) => <li key={r.url}>
          <a href={r.url} target="_blank" rel="noreferrer"><TermText text={r.name} /></a>
          <div className="sub"><TermText text={r.note} /></div>
        </li>)}
      </ul></div>)}
    </div>
  </>);
}

function Cheats({ go }) {
  return (<>
    {CHEAT_SHEETS.map((s) => <div className="card" key={s.title}><h3>{s.title}</h3>
      <ul className="tight">{s.lines.map((l) => <li key={l}><TermText text={l} /></li>)}</ul></div>)}
    <div className="card"><h3>Exam-day checklist</h3>
      <ul className="tight">{EXAM_CHECKLIST.map((l) => <li key={l}>☐ <TermText text={l} /></li>)}</ul></div>
    <p className="sub">Tap any underlined acronym for its definition, or browse the full <button onClick={() => go && go("glossary")}>Glossary</button>.</p>
  </>);
}



function shuffleArr(a) { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; }
function normalizeAnswer(s) {
  return String(s || "").toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\bmgmt\b/g, "management")
    .replace(/\bdb\b/g, "database")
    .replace(/\s+/g, " ").trim();
}
const MINOR_WORDS = new Set(["the", "and", "for", "of", "a", "an", "aws", "amazon", "web", "services"]);
// Trailing nouns that may be present or omitted ("…Management" vs "…Management Role").
const TRAILING_NOUNS = new Set(["role", "user", "policy", "group", "instance", "bucket", "endpoint", "queue", "table", "cluster", "service", "gateway", "manager", "store"]);
function coreWords(s) {
  const words = normalizeAnswer(s).split(" ").filter((w) => w && !MINOR_WORDS.has(w));
  while (words.length > 1 && TRAILING_NOUNS.has(words[words.length - 1])) words.pop();
  return words;
}
function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return dp[a.length][b.length];
}
function wordMatches(want, gotWords) {
  return gotWords.some((got) => got === want ||
    (want.length >= 5 && editDistance(want, got) <= 1) ||
    (want.length >= 10 && editDistance(want, got) <= 2));
}
// Accepts legitimate variants: with/without trailing noun, & vs and, case,
// extra or missing minor words, common abbreviations, small typos.
// Every core word of the expected expansion must be present — wrong expansions fail.
function typeAnswerCorrect(input, full) {
  const got = coreWords(input);
  const want = coreWords(full);
  if (!got.length || !want.length) return false;
  // Typing just the acronym back is not an expansion.
  if (got.length === 1 && want.length > 1) return false;
  return want.every((w) => wordMatches(w, got));
}
// Strip "(IAM)"-style parentheticals so an option can't be spotted by
// containing the acronym from the question.
const displayFull = (full) => String(full).replace(/\s*\([A-Z][A-Z0-9]{1,}\)/g, "").trim();
// Redact the answer term from a definition prompt ("like a pilot light…").
function redactTerm(text, term) {
  const esc = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return String(text).replace(new RegExp("\\b" + esc + "\\b", "gi"), "____");
}
function buildQuestion(item) {
  const g = GLOSSARY_BY_TERM[item.term];
  if (item.mode === "type" && !isTypeable(g)) item = { ...item, mode: hasExpansion(g) ? "full" : "def" };
  if (item.mode === "full" && !hasExpansion(g)) item = { ...item, mode: "def" };
  if (item.mode === "full") {
    // Distractors must also be genuine expansions with unique, non-trivial
    // labels — never "Latency"-style identical words.
    const pool = GLOSSARY.filter((x) => x.term !== g.term && hasExpansion(x) &&
      displayFull(x.full).toLowerCase() !== displayFull(g.full).toLowerCase() &&
      displayFull(x.full).length <= 60);
    const sameGroup = pool.filter((x) => x.group === g.group);
    const distractors = shuffleArr(sameGroup.length >= 3 ? sameGroup : pool).slice(0, 3);
    return { ...item, g, prompt: `What does ${g.term} stand for?`,
      options: shuffleArr([g, ...distractors]).map((x) => ({ label: displayFull(x.full), correct: x.term === g.term })) };
  }
  if (item.mode === "def") {
    const sameGroup = GLOSSARY.filter((x) => x.group === g.group && x.term !== g.term);
    const others = GLOSSARY.filter((x) => x.term !== g.term);
    const distractors = shuffleArr(sameGroup.length >= 3 ? sameGroup : others).slice(0, 3);
    return { ...item, g, prompt: redactTerm(g.def, g.term),
      options: shuffleArr([g, ...distractors]).map((x) => ({ label: x.term, correct: x.term === g.term })) };
  }
  return { ...item, g, prompt: `Type the full form of ${g.term} (hard mode — spelling roughly counts)`, options: null };
}

function Arcade({ state, setState }) {
  const [data, setData] = useState(null); // {todaySet, summary}
  const [phase, setPhase] = useState("loading"); // loading | playing | feedback | done | match
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState([]);
  const [picked, setPicked] = useState(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [practice, setPractice] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api("getArcade", { date: todayIso() });
      setData(d);
      setPhase(d.todaySet.completed ? "done" : "ready");
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const start = (items, isPractice) => {
    setQuestions(items.map(buildQuestion)); setIdx(0); setResults([]); setPicked(null); setTyped("");
    setPractice(isPractice); setPhase("playing");
  };
  const answer = (correct) => {
    const q = questions[idx];
    setResults([...results, { term: q.term, mode: q.mode, correct }]);
    setPicked(correct); setPhase("feedback");
  };
  const next = async () => {
    setPicked(null); setTyped("");
    if (idx + 1 < questions.length) { setIdx(idx + 1); setPhase("playing"); return; }
    if (practice) { setPhase("done"); load(); return; }
    try {
      const d = await api("submitArcade", { date: todayIso(), results });
      setData(d); setPhase("done");
      if (state && setState) setState({ ...state, arcade: d.summary });
    } catch (e) { setError(e.message); setPhase("done"); }
  };

  if (error) return <div className="err">{error}</div>;
  if (!data) return <p>Loading Acronym Arcade…</p>;
  const s = data.summary;
  const correctCount = results.filter((r) => r.correct).length;

  return (<>
    <div className="grid">
      <div className="stat"><b>🔥 {s.streak}</b><span>day streak (best {s.bestStreak})</span></div>
      <div className="stat"><b>{s.totalScore}</b><span>total points</span></div>
      <div className="stat"><b>{s.mastered}</b><span>terms mastered</span></div>
      <div className="stat"><b>{s.seen}/{s.glossaryTotal}</b><span>terms seen so far</span></div>
    </div>

    {phase === "ready" && <div className="card">
      <h3>🎮 Acronym Arcade — today's 10</h3>
      <p className="sub">Two to three minutes. Mixed modes: pick the full form, pick the acronym from its definition, and type-the-full-form hard mode. Terms you miss come back sooner; mastered terms fade away. Wrong answers always teach — you'll see the full form and definition either way.</p>
      <p><button className="primary" onClick={() => start(data.todaySet.items, false)}>Play today's 10</button>{" "}
      <button onClick={() => setPhase("match")}>🧩 Match-pairs mini-game</button></p>
    </div>}

    {(phase === "playing" || phase === "feedback") && questions[idx] && (() => {
      const q = questions[idx];
      return <div className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <b>{practice ? "Practice round" : "Daily challenge"} · {idx + 1}/{questions.length}</b>
          <span className="pill">{q.mode === "full" ? "pick the full form" : q.mode === "def" ? "which acronym is this?" : "hard mode: type it"} · {q.mode === "type" ? 20 : 10} pts</span>
        </div>
        <div className="bar" style={{ margin: "10px 0" }}><i style={{ width: `${(idx / questions.length) * 100}%` }} /></div>
        <p style={{ fontSize: 18 }}>{q.prompt}</p>
        {q.options && q.options.map((o, j) => {
          let cls = "opt";
          if (phase === "feedback") { if (o.correct) cls += " correct"; else if (picked === false && o.label === q._pickedLabel) cls += " wrong"; }
          return <button key={j} className={cls} disabled={phase === "feedback"}
            onClick={() => { q._pickedLabel = o.label; answer(o.correct); }}>{o.label}</button>;
        })}
        {!q.options && phase === "playing" && <div>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={`Full form of ${q.g.term}…`}
            onKeyDown={(e) => { if (e.key === "Enter" && typed.trim()) { q._typed = typed; answer(typeAnswerCorrect(typed, q.g.full)); } }} />
          <p><button className="primary" disabled={!typed.trim()} onClick={() => { q._typed = typed; answer(typeAnswerCorrect(typed, q.g.full)); }}>Check</button>{" "}
          <button onClick={() => { q._typed = typed; answer(false); }}>I don't know — teach me</button></p>
        </div>}
        {phase === "feedback" && <div className={picked ? "ok" : "err"}>
          <p style={{ margin: "4px 0" }}><b>{picked ? "✓ Correct!" : "✗ Not quite — here's the teach:"}</b></p>
          {q.mode === "type" && <p className="sub" style={{ margin: "4px 0" }}>You typed: “{q._typed?.trim() || "(nothing)"}” · Expected: <b>{q.g.full}</b></p>}
          <p style={{ margin: "4px 0" }}><b>{q.g.term}</b> — {q.g.full}. {q.g.def}</p>
          {q.g.exam && <p className="sub" style={{ margin: "4px 0" }}>🎯 On the exam: {q.g.exam}</p>}
          {!picked && <p className="sub" style={{ margin: "4px 0" }}>This one will resurface tomorrow so it sticks.</p>}
          <p><button className="primary" onClick={next}>{idx + 1 < questions.length ? "Next →" : "Finish"}</button></p>
        </div>}
      </div>;
    })()}

    {phase === "done" && <div className="card">
      <h3>{data.todaySet.completed ? `✅ Today's 10 done — ${data.todaySet.correct}/10 correct, ${data.todaySet.score} pts` : `Round done — ${correctCount}/${questions.length} correct`}</h3>
      <p className="sub">🔥 {s.streak}-day streak · {s.mastered} mastered · {s.learning} still learning. Missed terms resurface tomorrow; mastered ones fade to weekly, then monthly. Come back tomorrow for the next 10.</p>
      {s.history.length > 0 && <p className="sub">Last sessions: {s.history.map((h) => `${h.date.slice(5)}: ${h.correct}/${h.total}`).join(" · ")}</p>}
      <p><button onClick={() => setPhase("match")}>🧩 Match-pairs mini-game (+30 pts)</button>{" "}
      <button onClick={() => start(shuffleArr(GLOSSARY).slice(0, 10).map((g, i) => ({ term: g.term, mode: ["full", "def", "type"][i % 3] })), true)}>Practice round (no streak impact)</button></p>
    </div>}

    {phase === "match" && <MatchPairs onDone={() => { setPhase(data.todaySet.completed ? "done" : "ready"); load(); }} />}
  </>);
}

function MatchPairs({ onDone }) {
  const [pairs] = useState(() => {
    // Every pair must force recall: acronym <-> full form for genuine
    // expansions, term <-> definition snippet for concepts/brands.
    // Never identical words ("Latency" -> "Latency").
    const withLabels = GLOSSARY.map((g) => ({ ...g, match: matchLabel(g) }));
    const fulls = shuffleArr(withLabels.filter((g) => g.match.kind === "full form"));
    const defs = shuffleArr(withLabels.filter((g) => g.match.kind === "definition"));
    const picked = [...fulls.slice(0, 3), ...defs.slice(0, 3)];
    const seen = new Set(picked.map((g) => g.match.label.toLowerCase()));
    for (const g of shuffleArr(withLabels)) {
      if (picked.length >= 6) break;
      if (!picked.includes(g) && !seen.has(g.match.label.toLowerCase())) { picked.push(g); seen.add(g.match.label.toLowerCase()); }
    }
    return shuffleArr(picked);
  });
  const [rights] = useState(() => shuffleArr(pairs));
  const [selLeft, setSelLeft] = useState(null);
  const [matched, setMatched] = useState([]);
  const [wrong, setWrong] = useState(null);
  const [mistakes, setMistakes] = useState(0);
  const [startedAt] = useState(Date.now());
  const [finished, setFinished] = useState(null);
  const pickRight = async (g) => {
    if (!selLeft || matched.includes(g.term)) return;
    if (selLeft === g.term) {
      const nowMatched = [...matched, g.term];
      setMatched(nowMatched); setSelLeft(null); setWrong(null);
      if (nowMatched.length === pairs.length) {
        const seconds = Math.round((Date.now() - startedAt) / 1000);
        let bonus = 30;
        try { bonus = (await api("arcadeMatch", { seconds, date: todayIso() })).bonus; } catch {}
        setFinished({ seconds, bonus });
      }
    } else { setMistakes(mistakes + 1); setWrong(g.term); }
  };
  return <div className="card">
    <h3>🧩 Match the term to its meaning</h3>
    <p className="sub">Tap a term, then its full form or definition. {matched.length}/6 matched · {mistakes} mistakes · +30 pts once a day</p>
    <div className="grid" style={{ gridTemplateColumns: "1fr 1.6fr" }}>
      <div>{pairs.map((g) => <button key={g.term} className="opt"
        style={matched.includes(g.term) ? { borderColor: "var(--good)", opacity: .55 } : selLeft === g.term ? { borderColor: "var(--accent)" } : {}}
        disabled={matched.includes(g.term)} onClick={() => setSelLeft(g.term)}>{g.term}{matched.includes(g.term) ? " ✓" : ""}</button>)}</div>
      <div>{rights.map((g) => <button key={g.term} className="opt"
        style={matched.includes(g.term) ? { borderColor: "var(--good)", opacity: .55 } : wrong === g.term ? { borderColor: "var(--bad)" } : {}}
        disabled={matched.includes(g.term)} onClick={() => pickRight(g)}>{g.match.label}</button>)}</div>
    </div>
    {finished !== null && <div className="ok"><b>🎉 All matched in {finished.seconds}s with {mistakes} mistakes{finished.bonus ? ` — +${finished.bonus} pts!` : " — daily match bonus already claimed today"}</b>
      {pairs.map((g) => <p key={g.term} className="sub" style={{ margin: "4px 0" }}><b>{g.term}</b> — {g.full}. {g.def}</p>)}
    </div>}
    <p><button onClick={onDone}>← Back to Arcade</button></p>
  </div>;
}


function Glossary() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const match = (g) => !q || g.term.toLowerCase().includes(q) || g.full.toLowerCase().includes(q) || g.def.toLowerCase().includes(q);
  const shown = GLOSSARY.filter(match).length;
  return (<>
    <div className="card">
      <h3>Glossary — every acronym, in plain English</h3>
      <p className="sub">{GLOSSARY.length} terms with full forms and zero-assumed-knowledge definitions, grouped by exam domain. You can also tap or hover any underlined acronym anywhere in the app.</p>
      <input placeholder="Search terms… e.g. VPC, firewall, queue, cost" value={query} onChange={(e) => setQuery(e.target.value)} />
      {q && <p className="sub">{shown} matching term{shown === 1 ? "" : "s"}</p>}
    </div>
    {GLOSSARY_GROUPS.map((group) => {
      const terms = GLOSSARY.filter((g) => g.group === group.id && match(g));
      if (!terms.length) return null;
      return <div className="card" key={group.id}><h3>{group.name}</h3>
        {terms.map((g) => <div className="gloss" key={g.term}>
          <p style={{ margin: "4px 0" }}><b>{g.term}</b> — {g.full}</p>
          <p className="sub" style={{ margin: "4px 0" }}>{g.def}</p>
          {g.exam && <p className="sub" style={{ margin: "4px 0" }}>🎯 On the exam: {g.exam}</p>}
        </div>)}
      </div>;
    })}
    {shown === 0 && <div className="card"><p className="sub">No terms match “{query}”. Try a shorter search.</p></div>}
  </>);
}

function Settings({ state, setState, signOut }) {
  const { user, plan } = state;
  const [name, setName] = useState(user.name);
  const [examDate, setExamDate] = useState(plan?.examDate || "");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const deleteAccount = async () => {
    if (!window.confirm("Delete your account and all your data permanently?")) return;
    setBusy(true); setError("");
    try { await api("deleteAccount", { password: deletePw }); window.location.reload(); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(""); setError("");
    try {
      const d = await api("updateProfile", { name, examDate: examDate || undefined });
      setState({ ...state, user: d.user, plan: d.plan ?? state.plan });
      setMsg("Settings saved.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <form className="card" onSubmit={save}>
      <h3>⚙️ Settings</h3>
      <p className="sub">{user.email} · {user.saaId}{user.isAdmin ? " · Admin/Owner" : ""}</p>
      {msg && <div className="ok">{msg}</div>}
      {error && <div className="err">{error}</div>}
      <label>Display name</label>
      <input required value={name} onChange={(e) => setName(e.target.value)} />
      <label>Exam date{plan ? "" : " (build a study plan first to set this)"}</label>
      <input type="date" min={todayIso()} value={examDate} disabled={!plan} onChange={(e) => setExamDate(e.target.value)} />
      {plan && <p className="sub">Changing the exam date updates your countdown. Your existing tasks keep their dates — regenerate the plan from Study Plan if you want the schedule rebuilt around a new date.</p>}
      <p><button className="primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button></p>
      <p><button type="button" onClick={signOut}>🚪 Sign out</button></p>
      <hr style={{ borderColor: "var(--border)" }} />
      <h4>Delete account</h4>
      <p className="sub">Permanently deletes your account, plan, progress and history. This cannot be undone.</p>
      <label>Confirm with your password</label>
      <input type="password" value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
      <p><button type="button" disabled={busy || !deletePw} onClick={deleteAccount}>🗑️ Delete my account</button></p>
    </form>
  );
}


function History({ state }) {
  const { user, plan, tasks, flashcardProgress, quizAttempts, events } = state;
  const known = flashcardProgress.filter((f) => f.status === "known").length;
  const avg = quizAttempts.length ? Math.round(quizAttempts.reduce((a, q) => a + (q.score / q.total) * 100, 0) / quizAttempts.length) : null;
  const best = quizAttempts.length ? Math.max(...quizAttempts.map((q) => Math.round((q.score / q.total) * 100))) : null;
  return (<>
    <div className="card"><h3>{user.name} · {user.saaId}</h3>
      <p className="sub">{user.email} · joined {user.createdAt.slice(0, 10)}{user.isAdmin ? " · Admin/Owner" : ""}
      {plan ? ` · exam ${plan.examDate} · ${plan.mode} · ${plan.hoursPerDay} hrs/day` : " · no plan yet"}</p>
      <div className="grid">
        <div className="stat"><b>{tasks.filter((t) => t.done).length}/{tasks.length}</b><span>tasks done</span></div>
        <div className="stat"><b>{known}</b><span>cards mastered</span></div>
        <div className="stat"><b>{best !== null ? `${best}%` : "—"}</b><span>best quiz</span></div>
        <div className="stat"><b>{avg !== null ? `${avg}%` : "—"}</b><span>average quiz</span></div>
      </div></div>
    <div className="card"><h3>Quiz history</h3>
      {quizAttempts.length ? <table><thead><tr><th>When</th><th>Score</th><th>By domain</th></tr></thead><tbody>
        {quizAttempts.map((q) => <tr key={q.id}><td>{q.createdAt.slice(0, 10)}</td><td>{q.score}/{q.total} ({Math.round((q.score / q.total) * 100)}%)</td>
          <td>{DOMAINS.map((d) => `${domainName(d.id)} ${q.byDomain[d.id]?.correct ?? 0}/${q.byDomain[d.id]?.total ?? 0}`).join(" · ")}</td></tr>)}
      </tbody></table> : <p className="sub">No quiz attempts yet.</p>}</div>
    <div className="card"><h3>Recent activity</h3>
      {events.length ? <table><tbody>{events.slice(0, 25).map((e) => <tr key={e.id}>
        <td>{e.createdAt.replace("T", " ").slice(0, 16)}</td><td>{e.type.replaceAll("_", " ")}</td><td className="sub">{e.detail}</td></tr>)}</tbody></table>
        : <p className="sub">No activity yet.</p>}</div>
  </>);
}

function Admin() {
  const [dash, setDash] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const load = useCallback(async () => {
    try { setDash((await api("admin")).dashboard); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (error) return <div className="err">{error}</div>;
  if (!dash) return <p>Loading admin dashboard…</p>;
  const t = dash.totals;
  const maxSignup = Math.max(1, ...dash.signupsByDay.map((s) => s.count));
  const toggleAdmin = async (u) => {
    try { setDash((await api("setAdmin", { userId: u.id, isAdmin: !u.isAdmin })).dashboard); }
    catch (e) { setError(e.message); }
  };
  return (<>
    <div className="grid">
      <div className="stat"><b>{t.users}</b><span>total users</span></div>
      <div className="stat"><b>{t.activeToday} / {t.activeWeek}</b><span>active today / this week</span></div>
      <div className="stat"><b>{t.plans}</b><span>study plans created</span></div>
      <div className="stat"><b>{t.tasksDone}/{t.tasksTotal}</b><span>tasks completed</span></div>
      <div className="stat"><b>{t.avgQuizPct !== null ? `${t.avgQuizPct}%` : "—"}</b><span>average quiz score ({t.quizAttempts} attempts)</span></div>
    </div>
    <div className="card"><h3>Signups — last 14 days</h3>
      <div className="row" style={{ alignItems: "flex-end", gap: 4, height: 90 }}>
        {dash.signupsByDay.map((s) => <div key={s.day} title={`${s.day}: ${s.count}`} style={{ flex: 1, textAlign: "center" }}>
          <div style={{ background: "var(--accent)", height: `${(s.count / maxSignup) * 64 + 2}px`, borderRadius: 4 }} />
          <div className="sub" style={{ fontSize: 10 }}>{s.day.slice(8)}</div></div>)}
      </div></div>
    <div className="card"><h3>What people do most</h3>
      <table><tbody>{Object.entries(dash.eventsByType).sort((a, b) => b[1] - a[1]).map(([type, n]) =>
        <tr key={type}><td>{type.replaceAll("_", " ")}</td><td>{n}</td></tr>)}</tbody></table></div>
    <div className="card"><h3>Users</h3>
      <table className="users-table"><thead><tr><th>ID</th><th>Name</th><th>Exam</th><th>Progress</th><th>Quiz</th><th>Last active</th><th></th></tr></thead>
      <tbody>{dash.users.map((u) => <Fragment key={u.id}>
        <tr>
          <td>{u.saaId}{u.isAdmin ? " ★" : ""}</td><td>{u.name}<div className="sub">{u.email}</div></td>
          <td>{u.examDate || "—"}{u.mode ? <div className="sub">{u.mode} · {u.hoursPerDay}h/day</div> : null}</td>
          <td>{u.tasksDone}/{u.tasksTotal} tasks<div className="sub">{u.cardsKnown} cards known</div></td>
          <td>{u.quizCount ? `${u.quizAvg}% avg · ${u.quizBest}/${QUIZ.length} best` : "—"}</td>
          <td>{u.lastActiveAt.slice(0, 10)}</td>
          <td><button onClick={() => setOpen(open === u.id ? null : u.id)}>{open === u.id ? "Hide" : "Detail"}</button></td>
        </tr>
        {open === u.id && <tr key={u.id + "-d"}><td colSpan={7}>
          Joined {u.createdAt.slice(0, 10)} · {u.cardsSeen} cards seen · {u.quizCount} quiz attempts · role: {u.isAdmin ? "Admin" : "Learner"}{" "}
          <button onClick={() => toggleAdmin(u)}>{u.isAdmin ? "Demote from admin" : "Promote to admin"}</button>
        </td></tr>}
      </Fragment>)}</tbody></table></div>
    <div className="card"><h3>Live activity feed</h3>
      <table><tbody>{dash.recentEvents.slice(0, 30).map((e) => <tr key={e.id}>
        <td>{e.createdAt.replace("T", " ").slice(0, 16)}</td><td>{e.who}</td>
        <td>{e.type.replaceAll("_", " ")}</td><td className="sub">{e.detail}</td></tr>)}</tbody></table></div>
  </>);
}
