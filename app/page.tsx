"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import html2canvas from "html2canvas";
import confetti from "canvas-confetti";
import type { Personality } from "./api/roast/route";

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_BIO_LENGTH = 500;
const COOLDOWN_SECONDS = 30;
const MAX_HISTORY = 5;

const TAGLINES = [
  "You're about to get destroyed.",
  "No mercy. No survivors.",
  "Dignity not included.",
  "Submit willingly. Suffer greatly.",
  "The AI has no chill.",
  "Your ego called. It's leaving.",
  "This is gonna hurt. A lot.",
  "Brutality as a service.",
];

const LOADING_MESSAGES = [
  "🔥 Consulting the roast gods...",
  "🔪 Sharpening the knives...",
  "🕵️ Finding your weaknesses...",
  "💀 This is gonna hurt...",
  "🧠 Computing your failures...",
  "📋 Cataloguing your life choices...",
  "😤 Getting into character...",
  "🎯 Taking aim...",
  "🔥 Heating things up...",
  "💣 Arming the insults...",
];

const EXAMPLE_BIOS = [
  {
    label: "The Startup Founder",
    bio: "I'm a 26-year-old serial entrepreneur and founder of 3 startups (2 failed, 1 in stealth mode). I wake up at 4am, meditate, cold plunge, and grind until midnight. I love disrupting industries and my LinkedIn has 12k followers. Currently fundraising my seed round.",
  },
  {
    label: "The Creative",
    bio: "I'm a freelance photographer, part-time DJ, aspiring novelist, and certified yoga instructor. I live in a van by choice and document my journey on Instagram. I believe in living authentically and refuse to sell out. My parents are concerned.",
  },
  {
    label: "The Overachiever",
    bio: "Harvard MBA, ex-McKinsey consultant, now VP at a Fortune 500. I run marathons on weekends, speak 3 languages, and volunteer at a soup kitchen every Tuesday. My friends say I'm intimidating but I'm actually really down to earth.",
  },
  {
    label: "The Chill Guy",
    bio: "Just a regular dude. Work in IT, play video games, watch football. I'm pretty laid back and easy going. I like pizza and hanging out with my friends. Not much else to say really. Pretty normal I guess.",
  },
];

const PERSONALITIES: {
  id: Personality;
  label: string;
  emoji: string;
  description: string;
  confettiColors: string[];
}[] = [
  { id: "gordon_ramsay", label: "Gordon Ramsay", emoji: "👨‍🍳", description: "WHAT IS THIS LIFE?!", confettiColors: ["#ef4444", "#f97316", "#fbbf24"] },
  { id: "disappointed_parent", label: "Disappointed Parent", emoji: "😔", description: "We just expected more.", confettiColors: ["#94a3b8", "#64748b", "#cbd5e1"] },
  { id: "silicon_valley_bro", label: "Silicon Valley Bro", emoji: "💻", description: "Not very scalable, bestie.", confettiColors: ["#22c55e", "#86efac", "#bbf7d0"] },
  { id: "haiku_poet", label: "Haiku Poet", emoji: "🌸", description: "Five. Then seven. Then five.", confettiColors: ["#fce7f3", "#f9a8d4", "#ec4899"] },
  { id: "twitter_hater", label: "Twitter/X Hater", emoji: "🐦", description: "RATIO + L + COPE", confettiColors: ["#1d9bf0", "#ffffff", "#000000"] },
  { id: "gen_z", label: "Gen Z Critiquer", emoji: "✨", description: "No cap you're giving nothing.", confettiColors: ["#a855f7", "#ec4899", "#06b6d4"] },
  { id: "custom", label: "Custom", emoji: "🎭", description: "Your roaster, your rules.", confettiColors: ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#a855f7"] },
];

const CARD_COLORS = ["#fde68a", "#fbcfe8", "#bbf7d0", "#bfdbfe", "#fed7aa", "#e9d5ff", "#fecaca"];

const BRUTAL_WORDS = [
  "disaster","failure","pathetic","hopeless","embarrassing","tragic","waste","delusional",
  "mediocre","sad","pitiful","cringe","awful","terrible","horrible","useless","worthless",
  "joke","laughingstock","shambles","catastrophe","mess","chaotic","broken","lost",
  "idiot","clown","fool","nonsense","absurd","ridiculous","deplorable","miserable",
];

// ─── Types ────────────────────────────────────────────────────────────────────

type HistoryEntry = {
  id: string;
  bio: string;
  personality: string;
  personalityEmoji: string;
  roast: string;
  date: string;
};

type LocalStats = {
  totalRoasts: number;
  favoritePersonality: string;
  favoriteEmoji: string;
  personalityCounts: Record<string, number>;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseRoastSections(text: string): { title: string; body: string }[] {
  const sections: { title: string; body: string }[] = [];
  const regex = /\*\*(.+?)\*\*\s*([\s\S]*?)(?=\*\*|$)/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const title = match[1].trim();
    const body = match[2].trim();
    if (body) sections.push({ title, body });
  }
  return sections.length > 0 ? sections : [{ title: "Your Roast", body: text }];
}

function calcBrutalScore(text: string): number {
  const lower = text.toLowerCase();
  const wordCount = lower.split(/\s+/).length;
  const hits = BRUTAL_WORDS.reduce((acc, w) => acc + (lower.split(w).length - 1), 0);
  const density = Math.min(hits / (wordCount / 10), 1);
  // Always brutal: base 65, up to 99
  return Math.min(99, Math.round(65 + density * 34));
}

function loadHistory(): HistoryEntry[] {
  try { return JSON.parse(localStorage.getItem("cooked_history") ?? "[]"); }
  catch { return []; }
}

function saveHistory(entries: HistoryEntry[]) {
  localStorage.setItem("cooked_history", JSON.stringify(entries.slice(0, MAX_HISTORY)));
}

function loadStats(): LocalStats {
  try {
    return JSON.parse(localStorage.getItem("cooked_stats") ?? "null") ?? {
      totalRoasts: 0, favoritePersonality: "", favoriteEmoji: "", personalityCounts: {},
    };
  } catch {
    return { totalRoasts: 0, favoritePersonality: "", favoriteEmoji: "", personalityCounts: {} };
  }
}

function saveStats(stats: LocalStats) {
  localStorage.setItem("cooked_stats", JSON.stringify(stats));
}

function updateStats(personality: string, emoji: string): LocalStats {
  const stats = loadStats();
  stats.totalRoasts += 1;
  stats.personalityCounts[personality] = (stats.personalityCounts[personality] ?? 0) + 1;
  // find favorite
  const fav = Object.entries(stats.personalityCounts).sort((a, b) => b[1] - a[1])[0];
  if (fav) {
    stats.favoritePersonality = fav[0];
    const p = PERSONALITIES.find((x) => x.label === fav[0]);
    stats.favoriteEmoji = p?.emoji ?? emoji;
  }
  saveStats(stats);
  return stats;
}

function fireConfetti(colors: string[]) {
  const count = 200;
  const defaults = { origin: { y: 0.7 }, colors };
  function fire(particleRatio: number, opts: confetti.Options) {
    confetti({ ...defaults, ...opts, particleCount: Math.floor(count * particleRatio) });
  }
  fire(0.25, { spread: 26, startVelocity: 55 });
  fire(0.2, { spread: 60 });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
  fire(0.1, { spread: 120, startVelocity: 45 });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Home() {
  const [bio, setBio] = useState("");
  const [personality, setPersonality] = useState<Personality>("gordon_ramsay");
  const [customPersonality, setCustomPersonality] = useState("");
  const [friendMode, setFriendMode] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [isComplete, setIsComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [tagline, setTagline] = useState(TAGLINES[0]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [stats, setStats] = useState<LocalStats | null>(null);
  const [brutalScore, setBrutalScore] = useState<number | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [typingBio, setTypingBio] = useState(false);

  const roastRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const bioRef = useRef<HTMLTextAreaElement>(null);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadingMsgRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const typewriterRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Init on mount
  useEffect(() => {
    setHistory(loadHistory());
    setStats(loadStats());
    setTagline(TAGLINES[Math.floor(Math.random() * TAGLINES.length)]);
    setCanNativeShare(typeof navigator !== "undefined" && !!navigator.share);
  }, []);

  // Loading message cycling
  useEffect(() => {
    if (loading) {
      let i = 0;
      loadingMsgRef.current = setInterval(() => {
        i = (i + 1) % LOADING_MESSAGES.length;
        setLoadingMsg(LOADING_MESSAGES[i]);
      }, 1800);
      // Fake progress bar: creep to 90% while loading, jumps to 100 on complete
      setLoadProgress(5);
      progressRef.current = setInterval(() => {
        setLoadProgress((p) => (p < 88 ? p + Math.random() * 4 : p));
      }, 400);
    } else {
      if (loadingMsgRef.current) clearInterval(loadingMsgRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
      setLoadingMsg(LOADING_MESSAGES[0]);
    }
    return () => {
      if (loadingMsgRef.current) clearInterval(loadingMsgRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, [loading]);

  // Keyboard shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        handleRoast();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bio, personality, customPersonality]);

  const startCooldown = () => {
    setCooldown(COOLDOWN_SECONDS);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) { if (cooldownRef.current) clearInterval(cooldownRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  // Typewriter effect for example bios
  const typewriterBio = useCallback((text: string) => {
    if (typewriterRef.current) clearTimeout(typewriterRef.current);
    setBio("");
    setTypingBio(true);
    let i = 0;
    const type = () => {
      if (i <= text.length) {
        setBio(text.slice(0, i));
        i++;
        typewriterRef.current = setTimeout(type, 18);
      } else {
        setTypingBio(false);
        bioRef.current?.focus();
      }
    };
    type();
  }, []);

  const handleRoast = useCallback(async () => {
    if (!bio.trim()) { setShaking(true); setTimeout(() => setShaking(false), 600); return; }
    if (personality === "custom" && !customPersonality.trim()) { setShaking(true); setTimeout(() => setShaking(false), 600); return; }

    setLoading(true);
    setError(null);
    setStreamedText("");
    setIsComplete(false);
    setBrutalScore(null);
    setLoadProgress(5);

    try {
      const res = await fetch("/api/roast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio, personality, customPersonality, friendMode }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Something went wrong.");
        setLoading(false);
        setLoadProgress(0);
        return;
      }

      setLoading(false);
      startCooldown();
      setTimeout(() => roastRef.current?.scrollIntoView({ behavior: "smooth" }), 100);

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") { setIsComplete(true); break; }
          try {
            const parsed = JSON.parse(payload);
            if (parsed.error) { setError(parsed.error); return; }
            if (parsed.text) { fullText += parsed.text; setStreamedText(fullText); }
          } catch { /* skip */ }
        }
      }

      setIsComplete(true);
      setLoadProgress(100);
      setTimeout(() => setLoadProgress(0), 600);

      const score = calcBrutalScore(fullText);
      setBrutalScore(score);

      // Personality-specific confetti
      const selectedP = PERSONALITIES.find((p) => p.id === personality);
      fireConfetti(selectedP?.confettiColors ?? ["#ef4444", "#f97316"]);

      // Save history & stats
      const entry: HistoryEntry = {
        id: Date.now().toString(),
        bio: bio.slice(0, 80) + (bio.length > 80 ? "…" : ""),
        personality: selectedP?.label ?? personality,
        personalityEmoji: selectedP?.emoji ?? "🔥",
        roast: fullText,
        date: new Date().toLocaleDateString(),
      };
      const updatedHistory = [entry, ...loadHistory()].slice(0, MAX_HISTORY);
      saveHistory(updatedHistory);
      setHistory(updatedHistory);
      const updatedStats = updateStats(selectedP?.label ?? personality, selectedP?.emoji ?? "🔥");
      setStats(updatedStats);

    } catch {
      setError("Network error. Try again.");
      setLoading(false);
      setLoadProgress(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bio, personality, customPersonality, friendMode]);

  const handleCopy = async () => {
    if (!streamedText) return;
    await navigator.clipboard.writeText(streamedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCard = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, { backgroundColor: null, scale: 2, useCORS: true });
      const link = document.createElement("a");
      link.download = "cooked.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) { console.error("Download failed", e); }
    finally { setDownloading(false); }
  };

  const handleShareX = () => {
    const sections = parseRoastSections(streamedText);
    const finalVerdict = sections.find((s) => s.title.toLowerCase().includes("final"))?.body ?? "";
    const snippet = finalVerdict.slice(0, 200);
    const tweet = `I just got absolutely cooked by AI 🔥\n\n"${snippet}"\n\ngetcooked.app`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}`, "_blank");
  };

  const handleNativeShare = async () => {
    const sections = parseRoastSections(streamedText);
    const finalVerdict = sections.find((s) => s.title.toLowerCase().includes("final"))?.body ?? streamedText.slice(0, 300);
    try {
      await navigator.share({
        title: "I got absolutely Cooked 🔥",
        text: `I just got destroyed by AI:\n\n"${finalVerdict.slice(0, 250)}"\n\ngetcooked.app`,
        url: "https://getcooked.app",
      });
    } catch { /* user cancelled */ }
  };

  const handleShuffle = () => {
    const nonCustom = PERSONALITIES.filter((p) => p.id !== "custom");
    const current = nonCustom.findIndex((p) => p.id === personality);
    const next = (current + 1) % nonCustom.length;
    setPersonality(nonCustom[next].id);
  };

  const handleReset = () => {
    setStreamedText(""); setIsComplete(false); setBio(""); setBrutalScore(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sections = streamedText ? parseRoastSections(streamedText) : [];
  const selectedPersonality = PERSONALITIES.find((p) => p.id === personality);
  const bioLabel = friendMode ? "📝 Drop your friend's bio." : "📝 Drop your bio, coward.";
  const bioPlaceholder = friendMode
    ? "Tell us about your friend. Job, personality, life choices — the more detail, the more they'll suffer."
    : "Tell us about yourself. Job, hobbies, personality, dreams — the more you say, the worse it gets for you.";
  const buttonLabel = loading ? loadingMsg : cooldown > 0 ? `⏳ WAIT ${cooldown}s` : friendMode ? "🔥 ROAST THEM" : "🔥 ROAST ME";

  return (
    <div className="min-h-screen bg-yellow-100 font-sans">

      {/* ── Top loading bar ── */}
      {loadProgress > 0 && (
        <div
          className="fixed top-0 left-0 z-50 h-1.5 bg-red-500 transition-all duration-300"
          style={{ width: `${loadProgress}%`, boxShadow: "0 0 8px #ef4444" }}
          role="progressbar"
          aria-valuenow={loadProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      )}

      {/* ── Header ── */}
      <header className="border-b-4 border-black bg-red-500 px-6 py-4" role="banner">
        <div className="mx-auto max-w-3xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-4xl sm:text-5xl" aria-hidden="true">🔥</span>
            <div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase leading-none"
                style={{ textShadow: "3px 3px 0px #000" }}>COOKED</h1>
              <p className="text-yellow-200 font-bold text-xs sm:text-sm" aria-live="polite">{tagline}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {history.length > 0 && (
              <button
                onClick={() => setHistoryOpen(!historyOpen)}
                aria-expanded={historyOpen}
                aria-controls="history-drawer"
                className="bg-yellow-300 border-4 border-black rounded-xl px-3 py-2 font-black text-xs hover:bg-yellow-400 transition-colors shadow-[3px_3px_0px_#000]"
              >
                📜 ({history.length})
              </button>
            )}
            <div className="hidden sm:block bg-yellow-300 border-4 border-black rounded-xl px-4 py-2 rotate-2">
              <p className="font-black text-black text-sm">NO MERCY. 🚨</p>
            </div>
          </div>
        </div>
      </header>

      {/* ── History + Stats drawer ── */}
      {historyOpen && history.length > 0 && (
        <div id="history-drawer" className="border-b-4 border-black bg-orange-100 px-6 py-4 pop-in" role="region" aria-label="Roast history">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-start justify-between mb-3 flex-wrap gap-3">
              <h2 className="font-black text-lg uppercase">📜 Roast History</h2>
              {stats && stats.totalRoasts > 0 && (
                <div className="flex gap-3 text-xs font-bold flex-wrap">
                  <span className="bg-white border-2 border-black rounded-lg px-3 py-1.5">
                    🔥 {stats.totalRoasts} total roast{stats.totalRoasts !== 1 ? "s" : ""}
                  </span>
                  {stats.favoritePersonality && (
                    <span className="bg-white border-2 border-black rounded-lg px-3 py-1.5">
                      {stats.favoriteEmoji} Fav: {stats.favoritePersonality}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="space-y-2">
              {history.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => { setBio(entry.bio.replace("…", "")); setHistoryOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  className="w-full text-left bg-white border-4 border-black rounded-xl p-3 hover:bg-yellow-50 transition-colors shadow-[3px_3px_0px_#000] focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-black text-sm">{entry.personalityEmoji} {entry.personality}</span>
                    <span className="text-xs text-gray-500 font-medium">{entry.date}</span>
                  </div>
                  <p className="text-xs text-gray-600 font-medium truncate">{entry.bio}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-3xl px-4 py-10 space-y-8" id="main-content">

        {/* ── Mode toggle ── */}
        <div className="flex justify-center">
          <div className="inline-flex border-4 border-black rounded-2xl overflow-hidden shadow-[4px_4px_0px_#000]" role="group" aria-label="Roast mode">
            <button
              onClick={() => setFriendMode(false)}
              aria-pressed={!friendMode}
              className={`px-5 py-3 font-black text-sm uppercase transition-colors ${!friendMode ? "bg-red-500 text-white" : "bg-white text-black hover:bg-yellow-50"}`}
            >
              😈 Roast Me
            </button>
            <div className="w-1 bg-black" />
            <button
              onClick={() => setFriendMode(true)}
              aria-pressed={friendMode}
              className={`px-5 py-3 font-black text-sm uppercase transition-colors ${friendMode ? "bg-red-500 text-white" : "bg-white text-black hover:bg-yellow-50"}`}
            >
              👥 Roast a Friend
            </button>
          </div>
        </div>

        {/* ── Bio input ── */}
        <section className="bg-white border-4 border-black rounded-2xl p-6 shadow-[6px_6px_0px_#000]" aria-labelledby="bio-label">
          <label id="bio-label" className="block font-black text-xl mb-3 uppercase">{bioLabel}</label>
          <textarea
            ref={bioRef}
            value={bio}
            onChange={(e) => !typingBio && setBio(e.target.value.slice(0, MAX_BIO_LENGTH))}
            placeholder={bioPlaceholder}
            rows={5}
            aria-label={bioLabel}
            aria-describedby="bio-hint bio-count"
            className={`w-full border-4 border-black rounded-xl p-4 text-base font-medium resize-none focus:outline-none focus:ring-2 focus:ring-red-400 bg-yellow-50 placeholder:text-gray-400 ${shaking ? "shake" : ""}`}
          />
          <div className="flex justify-between items-center mt-2">
            <span id="bio-count" className={`text-sm font-bold ${bio.length >= MAX_BIO_LENGTH ? "text-red-600" : "text-gray-500"}`} aria-live="polite">
              {bio.length}/{MAX_BIO_LENGTH}
            </span>
            <span id="bio-hint" className="text-xs text-gray-400 font-medium hidden sm:block">⌘ + Enter to roast</span>
          </div>

          {/* Example bios */}
          <div className="mt-4 pt-4 border-t-4 border-dashed border-gray-200">
            <p className="text-xs font-black uppercase text-gray-500 mb-2" id="examples-label">💡 Need inspiration? Try one:</p>
            <div className="flex flex-wrap gap-2" role="list" aria-labelledby="examples-label">
              {EXAMPLE_BIOS.map((ex) => (
                <button
                  key={ex.label}
                  onClick={() => typewriterBio(ex.bio)}
                  disabled={typingBio}
                  aria-label={`Load example bio: ${ex.label}`}
                  className="text-xs font-bold px-3 py-1.5 border-2 border-black rounded-lg bg-yellow-100 hover:bg-yellow-300 transition-colors active:scale-95 disabled:opacity-50"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── Personality picker ── */}
        <section className="bg-white border-4 border-black rounded-2xl p-6 shadow-[6px_6px_0px_#000]" aria-labelledby="personality-label">
          <div className="flex items-center justify-between mb-4">
            <label id="personality-label" className="block font-black text-xl uppercase">🎭 Choose your destroyer.</label>
            <button
              onClick={handleShuffle}
              aria-label="Shuffle to a random personality"
              className="text-sm font-black px-3 py-2 border-4 border-black rounded-xl bg-yellow-200 hover:bg-yellow-300 shadow-[3px_3px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              🎲 Shuffle
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3" role="radiogroup" aria-labelledby="personality-label">
            {PERSONALITIES.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setPersonality(p.id)}
                role="radio"
                aria-checked={personality === p.id}
                className={`border-4 border-black rounded-xl p-3 text-left transition-all hover:scale-105 active:scale-95 font-bold focus:outline-none focus:ring-2 focus:ring-red-400
                  ${personality === p.id ? "shadow-[4px_4px_0px_#000] translate-x-[-2px] translate-y-[-2px]" : "bg-gray-50 hover:bg-gray-100"}`}
                style={personality === p.id ? { backgroundColor: CARD_COLORS[i % CARD_COLORS.length] } : {}}
              >
                <div className="text-2xl mb-1" aria-hidden="true">{p.emoji}</div>
                <div className="text-sm font-black leading-tight">{p.label}</div>
                <div className="text-xs text-gray-600 mt-1 font-medium">{p.description}</div>
              </button>
            ))}
          </div>
          {personality === "custom" && (
            <div className="mt-4 pop-in">
              <label htmlFor="custom-personality" className="block font-black text-sm mb-2 uppercase">Describe your roaster:</label>
              <input
                id="custom-personality"
                type="text"
                value={customPersonality}
                onChange={(e) => setCustomPersonality(e.target.value)}
                placeholder='e.g. "A 1920s gangster" or "A medieval knight"'
                className="w-full border-4 border-black rounded-xl px-4 py-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-red-400 bg-yellow-50"
              />
            </div>
          )}
        </section>

        {/* ── Roast button ── */}
        <div className="flex justify-center w-full">
          <button
            onClick={handleRoast}
            disabled={loading || cooldown > 0}
            aria-busy={loading}
            aria-label={buttonLabel}
            className={`w-full sm:w-auto text-xl sm:text-2xl font-black uppercase tracking-widest px-8 sm:px-10 py-4 sm:py-5 rounded-2xl border-4 border-black
              transition-all active:translate-x-[4px] active:translate-y-[4px] active:shadow-none focus:outline-none focus:ring-4 focus:ring-yellow-400
              ${loading || cooldown > 0
                ? "bg-gray-300 text-gray-500 cursor-not-allowed shadow-[6px_6px_0px_#666]"
                : "bg-red-500 text-white hover:bg-red-600 shadow-[6px_6px_0px_#000] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[8px_8px_0px_#000]"}`}
          >
            {buttonLabel}
          </button>
        </div>

        {/* ── Error ── */}
        {error && (
          <div role="alert" className="bg-red-100 border-4 border-red-600 rounded-2xl p-4 text-center font-bold text-red-700 shake">
            💀 {error}
          </div>
        )}

        {/* ── Roast output ── */}
        {(streamedText || loading) && (
          <div ref={roastRef} className="space-y-4" aria-live="polite" aria-atomic="false">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-2xl font-black uppercase">🔥 {friendMode ? "They've been cooked." : "You've been cooked."}</h2>
              {isComplete && (
                <div className="flex gap-2 flex-wrap pop-in">
                  <button onClick={handleCopy} aria-label={copied ? "Copied!" : "Copy roast to clipboard"}
                    className={`font-black text-sm px-4 py-2 border-4 border-black rounded-xl transition-all active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus:outline-none focus:ring-2 focus:ring-black
                      ${copied ? "bg-green-400 shadow-none" : "bg-yellow-300 shadow-[4px_4px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px]"}`}>
                    {copied ? "✅ COPIED!" : "📋 COPY"}
                  </button>
                  <button onClick={handleShareX} aria-label="Share on X (Twitter)"
                    className="font-black text-sm px-4 py-2 border-4 border-black rounded-xl bg-black text-white shadow-[4px_4px_0px_#666] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#666] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all focus:outline-none focus:ring-2 focus:ring-black">
                    𝕏 SHARE
                  </button>
                  {canNativeShare && (
                    <button onClick={handleNativeShare} aria-label="Share via device share sheet"
                      className="font-black text-sm px-4 py-2 border-4 border-black rounded-xl bg-blue-400 text-white shadow-[4px_4px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all focus:outline-none focus:ring-2 focus:ring-black">
                      ↗ SHARE
                    </button>
                  )}
                  <button onClick={handleDownloadCard} disabled={downloading} aria-label="Download roast as image"
                    className="font-black text-sm px-4 py-2 border-4 border-black rounded-xl bg-pink-300 shadow-[4px_4px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[5px_5px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-black">
                    {downloading ? "⏳..." : "🖼️ SAVE"}
                  </button>
                </div>
              )}
            </div>

            {/* ── Brutal-o-meter ── */}
            {isComplete && brutalScore !== null && (
              <div className="bg-white border-4 border-black rounded-2xl p-4 shadow-[4px_4px_0px_#000] pop-in" aria-label={`Brutality score: ${brutalScore} out of 100`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-black text-sm uppercase">💀 Brutal-o-meter</span>
                  <span className="font-black text-2xl text-red-600">{brutalScore}<span className="text-sm text-gray-500">/100</span></span>
                </div>
                <div className="h-5 bg-gray-200 border-4 border-black rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${brutalScore}%`,
                      background: brutalScore > 90 ? "#ef4444" : brutalScore > 75 ? "#f97316" : "#eab308",
                    }}
                  />
                </div>
                <p className="text-xs font-bold text-gray-500 mt-1.5 text-right">
                  {brutalScore >= 95 ? "🔥 NUCLEAR" : brutalScore >= 85 ? "💀 Devastating" : brutalScore >= 75 ? "🔥 Savage" : "😬 Pretty bad"}
                </p>
              </div>
            )}

            {/* ── Shareable card ── */}
            <div ref={cardRef} className="bg-yellow-100 rounded-2xl border-4 border-black p-4 space-y-3">
              <div className="bg-red-500 border-4 border-black rounded-xl px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-3xl" aria-hidden="true">🔥</span>
                  <span className="text-2xl font-black text-white uppercase tracking-tight" style={{ textShadow: "2px 2px 0px #000" }}>COOKED</span>
                </div>
                <div className="text-right">
                  <div className="text-white font-black text-xs uppercase">Roasted by</div>
                  <div className="text-yellow-200 font-black text-sm">{selectedPersonality?.emoji} {selectedPersonality?.label}</div>
                </div>
              </div>

              {sections.map((section, i) => {
                const isFinal = section.title.toLowerCase().includes("final");
                return (
                  <div key={i}
                    className={`border-4 border-black rounded-xl p-4 pop-in ${isFinal ? "bg-red-500 text-white" : ""}`}
                    style={!isFinal ? { backgroundColor: CARD_COLORS[i % CARD_COLORS.length], animationDelay: `${i * 60}ms` } : { animationDelay: `${i * 60}ms` }}
                  >
                    <h3 className={`font-black text-base uppercase mb-2 border-b-4 pb-1 ${isFinal ? "border-white/40" : "border-black"}`}>
                      {isFinal ? "💀" : "🔥"} {section.title}
                    </h3>
                    <p className={`font-medium leading-relaxed text-sm ${isFinal ? "text-white" : "text-black"}`}>
                      {section.body}
                    </p>
                  </div>
                );
              })}

              {!isComplete && streamedText && (
                <div className="border-4 border-black rounded-xl p-4 bg-white" aria-live="polite">
                  <p className="font-medium text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {streamedText.split(/\*\*[^*]+\*\*/).pop()?.trim() || ""}
                    <span className="inline-block w-2 h-4 bg-red-500 ml-1 animate-pulse align-middle" aria-hidden="true" />
                  </p>
                </div>
              )}

              {isComplete && (
                <div className="text-center pt-1 pop-in">
                  <p className="text-xs font-black text-gray-500 uppercase tracking-widest">getcooked.app 🔥</p>
                </div>
              )}
            </div>

            {isComplete && (
              <div className="text-center pt-2 pop-in">
                <button onClick={handleReset} className="font-black text-sm underline text-gray-600 hover:text-black transition-colors focus:outline-none focus:ring-2 focus:ring-red-400 rounded">
                  {friendMode ? "Roast someone else →" : "Let a friend get cooked too →"}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t-4 border-black bg-black text-yellow-300 text-center py-6 font-bold mt-10" role="contentinfo">
        <p>COOKED 🔥 — AI-powered roasts. Submitted willingly. No refunds on dignity.</p>
      </footer>
    </div>
  );
}
