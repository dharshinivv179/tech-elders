import { useEffect, useMemo, useState } from "react";
import { BookOpen, ShieldCheck, ChartNoAxesColumnIncreasing, Home, Menu, X, Type, LogIn, LogOut, PlayCircle, CheckCircle2, Clock3, HeartHandshake, Smartphone, MessageCircle, Globe, WalletCards, ChevronRight, Sparkles } from "lucide-react";
import { request } from "./api";

const fallbackLessons = [
  { id:"phone-basics", title:"Getting to Know Your Smartphone", category:"Phone Basics", level:"Beginner", duration:"10 min", description:"Learn the home screen, apps, volume and basic settings.", steps:["Find the home screen and app icons.","Use the volume buttons to adjust sound.","Open Settings to change text size and brightness.","Return to the home screen using the navigation controls."] },
  { id:"video-calls", title:"Making a Video Call", category:"Communication", level:"Beginner", duration:"8 min", description:"Connect with family and friends through a video call.", steps:["Open your trusted video-calling app.","Choose a contact you know.","Tap the video-call symbol.","Speak clearly and end the call when finished."] },
  { id:"whatsapp-messages", title:"Sending Messages and Photos", category:"Communication", level:"Beginner", duration:"8 min", description:"Send a text message and share a photo safely.", steps:["Open a messaging app.","Select a known contact.","Type a short message and review it.","Share only photos you are comfortable sending."] },
  { id:"online-safety", title:"Staying Safe Online", category:"Online Safety", level:"Beginner", duration:"12 min", description:"Recognise suspicious messages and protect personal information.", steps:["Pause before opening unexpected links.","Never share passwords or one-time codes.","Verify unusual requests using a trusted phone number.","Ask a trusted person if something feels suspicious."] },
  { id:"internet-search", title:"Searching the Internet", category:"Internet", level:"Beginner", duration:"7 min", description:"Find useful information using a search engine.", steps:["Open a browser.","Tap the search bar.","Type a few clear words about what you need.","Check the source before trusting important information."] },
  { id:"digital-payments", title:"Understanding Digital Payments", category:"Everyday Digital Skills", level:"Beginner", duration:"10 min", description:"Learn general safety habits for digital payment apps.", steps:["Use only official payment apps.","Check the recipient and amount carefully.","Never share your PIN or one-time code.","If unsure, stop and contact your bank through official details."] }
];

const categories = ["All lessons", "Phone Basics", "Communication", "Online Safety", "Internet", "Everyday Digital Skills"];
const safetyTips = [
  ["Keep passwords private", "Never share your password, PIN or one-time password with anyone."],
  ["Pause before tapping", "Unexpected links, urgent warnings and surprise prizes deserve extra care."],
  ["Verify the person", "If someone asks for money or personal details, contact them using a number you already trust."],
  ["Use trusted apps", "Install apps from your device's official app store and keep your phone updated."],
  ["Ask for help", "It is always okay to pause and ask a trusted person before taking an online action."]
];

export default function App() {
  const [page, setPage] = useState("Home");
  const [lessons, setLessons] = useState(fallbackLessons);
  const [completed, setCompleted] = useState([]);
  const [user, setUser] = useState(() => {
    const name = localStorage.getItem("te_name");
    return name ? { name, email: localStorage.getItem("te_email") } : null;
  });
  const [fontScale, setFontScale] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [category, setCategory] = useState("All lessons");
  const [authMode, setAuthMode] = useState("login");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    request("/lessons").then(setLessons).catch(() => {});
    if (localStorage.getItem("te_token")) {
      request("/progress").then(data => setCompleted(data.completed || [])).catch(() => {});
    }
  }, []);

  const progress = Math.round(completed.length / lessons.length * 100);
  const filteredLessons = useMemo(() => category === "All lessons" ? lessons : lessons.filter(l => l.category === category), [lessons, category]);

  function navigate(next) {
    setPage(next); setSelectedLesson(null); setMenuOpen(false); setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleComplete(lessonId) {
    if (!user) { setNotice("Please sign in to save your learning progress."); setPage("Sign In"); return; }
    const isDone = completed.includes(lessonId);
    const next = isDone ? completed.filter(id => id !== lessonId) : [...completed, lessonId];
    setCompleted(next);
    try {
      const data = await request("/progress", { method:"POST", body:JSON.stringify({ lesson_id:lessonId, completed:!isDone }) });
      setCompleted(data.completed || next);
      setNotice(!isDone ? "Lesson marked as complete. Well done!" : "Lesson moved back to your learning list.");
    } catch (e) { setCompleted(completed); setNotice(e.message); }
  }

  async function submitAuth(e) {
    e.preventDefault(); setBusy(true); setNotice("");
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      const data = await request(authMode === "register" ? "/auth/register" : "/auth/login", { method:"POST", body:JSON.stringify(body) });
      localStorage.setItem("te_token", data.token);
      localStorage.setItem("te_name", data.name);
      localStorage.setItem("te_email", data.email);
      setUser({ name:data.name, email:data.email });
      const p = await request("/progress").catch(() => ({completed:[]}));
      setCompleted(p.completed || []);
      navigate("My Progress");
      setNotice(`Welcome, ${data.name}!`);
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  }

  function signOut() {
    localStorage.removeItem("te_token"); localStorage.removeItem("te_name"); localStorage.removeItem("te_email");
    setUser(null); setCompleted([]); navigate("Home");
  }

  const navItems = [
    {name:"Home", icon:Home}, {name:"Learn", icon:BookOpen},
    {name:"Safety Tips", icon:ShieldCheck}, {name:"My Progress", icon:ChartNoAxesColumnIncreasing}
  ];
  const icons = [Smartphone, MessageCircle, ShieldCheck, Globe, WalletCards, HeartHandshake];

  return <div className="app" style={{"--font-scale":fontScale}}>
    <header className="topbar">
      <button className="brand" onClick={() => navigate("Home")} aria-label="Tech Elders home">
        <span className="brand-mark"><HeartHandshake size={25}/></span>
        <span><b>Tech Elders</b><small>Learn with confidence</small></span>
      </button>
      <nav className="desktop-nav">{navItems.map(({name,icon:Icon})=><button key={name} className={page===name?"nav-link active":"nav-link"} onClick={()=>navigate(name)}><Icon size={17}/>{name}</button>)}</nav>
      <div className="header-actions">
        <div className="font-tools" aria-label="Text size controls"><Type size={16}/><button onClick={()=>setFontScale(Math.max(.9,fontScale-.1))} aria-label="Decrease text size">A−</button><button onClick={()=>setFontScale(1)} aria-label="Normal text size">A</button><button onClick={()=>setFontScale(Math.min(1.3,fontScale+.1))} aria-label="Increase text size">A+</button></div>
        {user ? <button className="account-btn" onClick={signOut}><LogOut size={16}/> Sign out</button> : <button className="account-btn" onClick={()=>{setAuthMode("login");navigate("Sign In")}}><LogIn size={16}/> Sign in</button>}
        <button className="mobile-menu" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen?<X/>:<Menu/>}</button>
      </div>
    </header>

    {menuOpen && <div className="mobile-nav">{navItems.map(({name,icon:Icon})=><button key={name} onClick={()=>navigate(name)}><Icon size={18}/>{name}</button>)}<button onClick={()=>navigate("Sign In")}><LogIn size={18}/>Sign in</button></div>}

    <main>
      {notice && <div className="notice" role="status">{notice}<button onClick={()=>setNotice("")} aria-label="Dismiss message"><X size={16}/></button></div>}

      {page==="Home" && <><section className="hero">
        <div className="hero-copy"><span className="eyebrow"><Sparkles size={15}/> A FRIENDLY PLACE TO LEARN</span>
          <h1>Technology is for <em>everyone.</em></h1>
          <p className="hero-lead">Build your digital confidence, one simple step at a time. Learn to use your phone, connect with loved ones and stay safe online.</p>
          <div className="hero-buttons"><button className="primary-btn" onClick={()=>navigate("Learn")}>Start learning <ChevronRight size={18}/></button><button className="secondary-btn" onClick={()=>navigate("Safety Tips")}>Explore safety tips</button></div>
          <div className="trust-note"><ShieldCheck size={17}/> Simple lessons. Clear steps. Learn at your own pace.</div>
        </div>
        <div className="hero-art"><div className="sun-circle"></div><div className="art-card"><div className="art-icon"><HeartHandshake size={48}/></div><h3>You're never too late to learn.</h3><p>Every new skill starts with one small step.</p><div className="art-progress"><span></span><span></span><span></span><span></span><span></span></div><small>LEARN • PRACTISE • GROW</small></div><div className="floating-bubble bubble-one"><Smartphone/></div><div className="floating-bubble bubble-two"><MessageCircle/></div></div>
      </section>
      <section className="stats-strip"><div><b>6</b><span>Easy lessons</span></div><div><b>5</b><span>Online safety reminders</span></div><div><b>100%</b><span>Learn at your own pace</span></div></section>
      <section className="section"><div className="section-heading"><div><span className="eyebrow">YOUR LEARNING JOURNEY</span><h2>A little learning goes a long way</h2></div><button className="text-btn" onClick={()=>navigate("Learn")}>View all lessons <ChevronRight size={16}/></button></div>
        <div className="feature-grid">{[{icon:Smartphone,title:"Use your smartphone",desc:"Get comfortable with everyday phone features."},{icon:MessageCircle,title:"Stay connected",desc:"Learn to message and video call family."},{icon:ShieldCheck,title:"Stay safe online",desc:"Spot suspicious messages and protect your details."}].map(({icon:Icon,title,desc})=><article className="feature-card" key={title}><span className="feature-icon"><Icon size={25}/></span><h3>{title}</h3><p>{desc}</p><button onClick={()=>navigate(title==="Stay safe online"?"Safety Tips":"Learn")}>Explore <ChevronRight size={15}/></button></article>)}</div>
      </section></>}

      {page==="Learn" && <section className="page-section"><div className="page-intro"><span className="eyebrow">LEARN AT YOUR OWN PACE</span><h1>Explore simple lessons</h1><p>Choose a topic that interests you. Each lesson uses clear, easy-to-follow steps.</p></div>
        {selectedLesson ? <article className="lesson-detail"><button className="back-btn" onClick={()=>setSelectedLesson(null)}>← Back to lessons</button><span className="lesson-tag">{selectedLesson.category}</span><h2>{selectedLesson.title}</h2><p>{selectedLesson.description}</p><div className="lesson-meta"><span><Clock3 size={16}/>{selectedLesson.duration}</span><span>{selectedLesson.level}</span></div><h3>Your step-by-step guide</h3><ol className="steps-list">{selectedLesson.steps.map((step,i)=><li key={i}><span>{i+1}</span>{step}</li>)}</ol><button className={completed.includes(selectedLesson.id)?"complete-btn done":"primary-btn"} onClick={()=>toggleComplete(selectedLesson.id)}>{completed.includes(selectedLesson.id)?<><CheckCircle2 size={18}/> Completed — mark as not done</>:<>Mark lesson as complete <CheckCircle2 size={18}/></>}</button></article>
        : <><div className="category-row">{categories.map(c=><button key={c} className={category===c?"category-chip selected":"category-chip"} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="lesson-grid">{filteredLessons.map((l,i)=>{const Icon=icons[i%icons.length];return <article className="lesson-card" key={l.id}><div className="lesson-card-top"><span className="lesson-icon"><Icon size={25}/></span>{completed.includes(l.id)&&<span className="done-label"><CheckCircle2 size={14}/> Done</span>}</div><span className="lesson-tag">{l.category}</span><h3>{l.title}</h3><p>{l.description}</p><div className="lesson-card-bottom"><span><Clock3 size={15}/>{l.duration}</span><button onClick={()=>setSelectedLesson(l)}>Open lesson <ChevronRight size={16}/></button></div></article>})}</div></>}
      </section>}

      {page==="Safety Tips" && <section className="page-section"><div className="page-intro"><span className="eyebrow">YOUR ONLINE WELLBEING</span><h1>Stay safe and feel confident</h1><p>A few simple habits can help you enjoy the internet more safely.</p></div><div className="safety-banner"><ShieldCheck size={36}/><div><h2>Stop. Think. Check.</h2><p>You do not need to rush when using technology. Take your time and ask for help whenever you need it.</p></div></div><div className="safety-grid">{safetyTips.map(([title,desc],i)=><article className="safety-card" key={title}><span className="safety-number">0{i+1}</span><div><h3>{title}</h3><p>{desc}</p></div></article>)}</div></section>}

      {page==="My Progress" && <section className="page-section"><div className="page-intro"><span className="eyebrow">EVERY STEP COUNTS</span><h1>Your learning progress</h1><p>Celebrate what you have learned. You can return to any lesson whenever you like.</p></div>{!user?<div className="empty-state"><span className="empty-icon"><ChartNoAxesColumnIncreasing size={34}/></span><h2>Your progress starts here</h2><p>Sign in or create an account to keep track of completed lessons.</p><button className="primary-btn" onClick={()=>{setAuthMode("login");navigate("Sign In")}}>Sign in to continue</button></div>:<><div className="progress-overview"><div><span className="eyebrow">HELLO, {user.name.toUpperCase()}</span><h2>Look how far you've come!</h2><p>Keep going — every lesson is a new achievement.</p></div><div className="progress-ring" style={{"--progress":`${progress*3.6}deg`}}><div><b>{progress}%</b><span>completed</span></div></div></div><div className="progress-bar"><span style={{width:`${progress}%`}}/></div><p className="progress-count">{completed.length} of {lessons.length} lessons completed</p><div className="progress-list">{lessons.map(l=><div className="progress-row" key={l.id}><span className={completed.includes(l.id)?"check-circle checked":"check-circle"}>{completed.includes(l.id)?<CheckCircle2 size={18}/>:<BookOpen size={17}/>}</span><span><b>{l.title}</b><small>{l.category}</small></span><button onClick={()=>{setSelectedLesson(l);setPage("Learn")}}>{completed.includes(l.id)?"Review":"Continue"}</button></div>)}</div></>}</section>}

      {page==="Sign In" && <section className="auth-section"><div className="auth-card"><span className="auth-icon"><HeartHandshake size={30}/></span><span className="eyebrow">WELCOME TO TECH ELDERS</span><h1>{authMode==="register"?"Create your account":"Welcome back"}</h1><p>{authMode==="register"?"Start your learning journey today.":"Sign in to continue your learning journey."}</p><form onSubmit={submitAuth}>{authMode==="register"&&<label>Your name<input name="name" placeholder="Enter your name" required minLength="2"/></label>}<label>Email address<input name="email" type="email" placeholder="you@example.com" required/></label><label>Password<input name="password" type="password" placeholder="At least 8 characters" required minLength="8"/></label><button className="primary-btn full-btn" disabled={busy}>{busy?"Please wait...":authMode==="register"?"Create account":"Sign in"}</button></form><p className="switch-auth">{authMode==="register"?"Already have an account?":"New to Tech Elders?"} <button onClick={()=>setAuthMode(authMode==="register"?"login":"register")}>{authMode==="register"?"Sign in":"Create an account"}</button></p><small className="privacy-note">Your learning account is for tracking lesson progress. Never use a password you use for banking or other important accounts.</small></div></section>}
    </main>

    <footer className="footer"><div className="footer-brand"><span className="brand-mark"><HeartHandshake size={22}/></span><div><b>Tech Elders</b><small>Technology made friendlier.</small></div></div><p>Learning has no age limit. Take one small step today.</p><span>© 2026 Tech Elders</span></footer>
  </div>;
}
