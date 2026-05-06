import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/* ───────────── types ───────────── */
type Phase = "world" | "catch-pika" | "world2" | "catch-diddy" | "ending";
type PikaResult = "idle" | "blast" | "headshot" | "flash" | "fled";
type DiddyResult = "idle" | "dodge" | "swap" | "hit" | "nuke" | "done";

const bushZone = { x: 900, y: 420, w: 190, h: 150 };
const mapSize = { w: 1600, h: 1100 };
const step = 22;

function inBush(x: number, y: number) {
  return x > bushZone.x && x < bushZone.x + bushZone.w && y > bushZone.y && y < bushZone.y + bushZone.h;
}

/* ═══════════════ TRAINER ═══════════════ */
function Trainer() {
  return (
    <div className="trainer absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
      <div className="trainer-hat" />
      <div className="trainer-face" />
      <div className="trainer-body" />
      <div className="trainer-legs" />
    </div>
  );
}

/* ═══════════════ WORLD ═══════════════ */
function WorldScreen({
  encounterNum,
  onEncounter,
}: {
  encounterNum: 1 | 2;
  onEncounter: () => void;
}) {
  const [pos, setPos] = useState({ x: 360, y: 760 });
  const [found, setFound] = useState(false);
  const grassTimeRef = useRef(0);
  const inGrassRef = useRef(false);
  const lastTickRef = useRef(0);
  const rafRef = useRef(0);
  const [grassTimer, setGrassTimer] = useState(0);

  const trees = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        x: 80 + ((i * 137) % 1420),
        y: i % 2 === 0 ? 80 + ((i * 71) % 210) : 820 + ((i * 49) % 180),
      })),
    [],
  );

  const bushes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        x: bushZone.x + (i % 6) * 31,
        y: bushZone.y + Math.floor(i / 6) * 34,
      })),
    [],
  );

  /* grass-timer for encounter 2 */
  useEffect(() => {
    if (encounterNum !== 2 || found) return;
    lastTickRef.current = performance.now();
    function tick(now: number) {
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;
      if (inGrassRef.current) {
        grassTimeRef.current += dt;
        setGrassTimer(Math.floor(grassTimeRef.current / 1000));
        if (grassTimeRef.current >= 20000) {
          setFound(true);
          window.setTimeout(onEncounter, 850);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [encounterNum, found, onEncounter]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (found) return;
      const arrows = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
      if (!arrows.includes(e.key)) return;
      e.preventDefault();
      setPos((cur) => {
        const n = { ...cur };
        if (e.key === "ArrowUp") n.y -= step;
        if (e.key === "ArrowDown") n.y += step;
        if (e.key === "ArrowLeft") n.x -= step;
        if (e.key === "ArrowRight") n.x += step;
        n.x = Math.max(80, Math.min(mapSize.w - 80, n.x));
        n.y = Math.max(80, Math.min(mapSize.h - 80, n.y));
        const inside = inBush(n.x, n.y);
        inGrassRef.current = inside;
        if (encounterNum === 1 && inside) {
          setFound(true);
          window.setTimeout(onEncounter, 850);
        }
        return n;
      });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [found, onEncounter, encounterNum]);

  const hint =
    encounterNum === 1
      ? "Walk into the dark grass patch to trigger your first encounter."
      : found
        ? "Something stirs in the grass..."
        : `Stay in the grass to find the next pokemon... ${Math.min(grassTimer, 20)}s / 20s`;

  return (
    <main className="world-scene relative h-screen overflow-hidden bg-[#62b957] font-mono text-white">
      <div
        className="game-map absolute left-0 top-0"
        style={{ transform: `translate(calc(50vw - ${pos.x}px), calc(50vh - ${pos.y}px))` }}
      >
        <div className="path path-main" />
        <div className="path path-side" />
        <div className="pond" />
        <div className="house"><div className="roof" /><div className="door" /></div>
        {trees.map((t, i) => <div key={i} className="tree" style={{ left: t.x, top: t.y }} />)}
        {bushes.map((b, i) => <div key={i} className="bush" style={{ left: b.x, top: b.y }} />)}
        <div className="sign" style={{ left: 610, top: 610 }}>grass = trouble</div>
        {encounterNum === 2 && (
          <div className="sign" style={{ left: 870, top: 380, background: "#f87171" }}>
            ⚠ stay 20s in grass
          </div>
        )}
      </div>
      <Trainer />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 border-4 border-dashed border-white/35" />
      <div className="absolute left-6 top-6 max-w-sm border-4 border-white bg-slate-950/80 p-4 shadow-[6px_6px_0_#0f172a]">
        <p className="text-lg font-bold">Route 404 {encounterNum === 2 ? "– Round 2" : ""}</p>
        <p className="mt-1 text-sm text-white/80">{hint}</p>
        {encounterNum === 2 && !found && (
          <div className="mt-2 h-3 w-full border-2 border-white bg-slate-800">
            <div
              className="h-full bg-green-400 transition-all"
              style={{ width: `${Math.min((grassTimer / 20) * 100, 100)}%` }}
            />
          </div>
        )}
      </div>
      {found && (
        <div className="encounter-flash absolute inset-0 z-40 grid place-items-center bg-white text-3xl font-black text-slate-950 sm:text-4xl">
          {encounterNum === 1 ? "Wild Pikachu appeared!" : "Wild P. Diddy-mon appeared!"}
        </div>
      )}
    </main>
  );
}

/* ═══════════════ PIKACHU ═══════════════ */
function Pikachu({ result }: { result: PikaResult }) {
  return (
    <div className={`pikachu ${result === "blast" ? "annoyed" : ""} ${result === "fled" ? "gone" : ""}`}>
      <div className="pika-ear left" />
      <div className="pika-ear right" />
      <div className="pika-head">
        <div className="pika-eye left" />
        <div className="pika-eye right" />
        <div className="pika-cheek left" />
        <div className="pika-cheek right" />
        <div className="pika-mouth" />
      </div>
      <div className="pika-body">
        <div className="pika-arm left" />
        <div className="pika-arm right" />
      </div>
      <div className="pika-tail" />
    </div>
  );
}

/* ═══════════════ PIKACHU CATCH ═══════════════ */
function CatchPikachu({ onDone }: { onDone: () => void }) {
  const [throws, setThrows] = useState(0);
  const [result, setResult] = useState<PikaResult>("idle");
  const [activeThrow, setActiveThrow] = useState(0);
  const phoenixAudioRef = useRef<HTMLAudioElement | null>(null);

  const busy = result !== "idle" && result !== "fled";
  const final = result === "fled";

  function throwBall() {
    if (busy || final) return;
    const next = throws + 1;
    setThrows(next);
    setActiveThrow(next);
    setResult(next === 1 ? "blast" : next === 2 ? "headshot" : "flash");

    /* play phoenix voice on the third throw, slightly before the flash visual lands */
    if (next === 3 && phoenixAudioRef.current) {
      const audio = phoenixAudioRef.current;
      audio.currentTime = 0;
      audio.volume = 0.9;
      audio.play().catch(() => {
        /* autoplay blocked – ignore silently */
      });
    }
  }

  useEffect(() => {
    if (result === "idle" || result === "fled") return;
    const t1 = window.setTimeout(() => {
      if (result === "flash") setResult("fled");
    }, 1850);
    const t2 = window.setTimeout(() => {
      if (result !== "flash") {
        setResult("idle");
        setActiveThrow(0);
      }
    }, 3300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [result]);

  /* auto-advance after fled */
  useEffect(() => {
    if (result !== "fled") return;
    const t = window.setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [result, onDone]);

  const caption =
    result === "blast" ? "what a waste, just like ur ex."
    : result === "headshot" ? "patt se headshot."
    : result === "flash" ? "Phoenix flash incoming..."
    : result === "fled" ? "Pikachu fled. just like ur e-"
    : throws === 0 ? "Click the power slider to throw. Backend says it always hits."
    : "Try again. Pikachu is still judging you.";

  return (
    <main className={`catch-scene relative h-screen overflow-hidden bg-[#6bb7ff] font-mono text-slate-950 ${final ? "final-scene" : ""}`}>
      {/* Phoenix voice line — drop your mp3 at public/sounds/phoenix-flash.mp3 */}
      <audio ref={phoenixAudioRef} src="/sounds/phoenix-flash.mp3" preload="auto" />

      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-sky-300 to-sky-100" />
      <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-b from-lime-300 to-lime-600" />
      <div className="cloud c1" /><div className="cloud c2" />
      <div className="arena-line" />

      {/* power slider */}
      <div className="absolute left-8 top-1/2 z-30 -translate-y-1/2">
        <button onClick={throwBall} disabled={busy || final}
          className="power-slider group relative h-80 w-16 border-4 border-slate-950 bg-slate-100 shadow-[8px_8px_0_#0f172a] disabled:opacity-60"
          aria-label="Throw pokeball">
          <span className="power-fill" />
          <span className="power-tick" />
          <span className="absolute -right-36 top-1/2 w-28 -translate-y-1/2 text-left text-sm font-black uppercase tracking-wider text-slate-950">
            Click power
          </span>
        </button>
      </div>

      {/* pokemon */}
      <div className="absolute left-1/2 top-[18%] z-10 -translate-x-1/2">
        {final ? <div className="poop-photo">💩</div> : <Pikachu result={result} />}
      </div>

      {/* phoenix flash */}
      <div className={`phoenix-flash ${result === "flash" || final ? "show" : ""}`}>
        <div className="flash-bird">FLASH</div>
      </div>

      {/* pokeball */}
      <div className={`pokeball ${activeThrow ? `throw-${activeThrow}` : ""}`}><span /></div>

      {/* hand */}
      <div className="throw-hand">
        <div className="sleeve" /><div className="palm" />
        <div className="finger f1" /><div className="finger f2" />
      </div>

      {/* caption */}
      <div className="absolute inset-x-0 bottom-6 z-40 mx-auto max-w-3xl border-4 border-slate-950 bg-white p-5 text-center shadow-[8px_8px_0_#0f172a]">
        <p className="text-lg font-black sm:text-2xl">{caption}</p>
        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-slate-500">Attempt {throws} / 3</p>
      </div>
    </main>
  );
}

/* ═══════════════ P. DIDDY-MON ═══════════════ */
function DiddyMon({ result }: { result: DiddyResult }) {
  return (
    <div className={`diddy-mon ${result === "dodge" ? "dodging" : ""} ${result === "done" ? "gone" : ""}`}>
      {/* head */}
      <div className="diddy-head">
        <div className="diddy-hair" />
        <div className="diddy-glasses">
          <div className="diddy-lens left" />
          <div className="diddy-lens right" />
          <div className="diddy-bridge" />
        </div>
        <div className="diddy-eye left" />
        <div className="diddy-eye right" />
        <div className="diddy-nose" />
        <div className={`diddy-mouth ${result === "hit" ? "shocked" : ""}`} />
        <div className="diddy-goatee" />
      </div>
      {/* body */}
      <div className="diddy-body">
        <div className="diddy-suit" />
        <div className="diddy-tie" />
        <div className={`diddy-arm left ${result === "swap" ? "catching" : ""} ${result === "hit" ? "dropping" : ""}`} />
        <div className={`diddy-arm right ${result === "swap" ? "catching" : ""} ${result === "hit" ? "dropping" : ""}`} />
      </div>
      {/* middle finger (blurry) on dodge */}
      {result === "dodge" && (
        <div className="diddy-finger-wrap">
          <div className="diddy-finger-hand">
            <div className="diddy-finger-digit" />
          </div>
        </div>
      )}
      {/* baby oil in hand on swap */}
      {result === "swap" && (
        <div className="diddy-oil-gift">
          <div className="baby-oil-bottle"><span /></div>
          <p className="mt-1 text-center text-xs font-black">USE THIS</p>
        </div>
      )}
    </div>
  );
}

/* ═══════════════ DIDDY CATCH ═══════════════ */
function CatchDiddy({ onDone }: { onDone: () => void }) {
  const [throws, setThrows] = useState(0);
  const [result, setResult] = useState<DiddyResult>("idle");
  const [activeThrow, setActiveThrow] = useState(0);
  const [hasOil, setHasOil] = useState(false);
  const [showNuke, setShowNuke] = useState(false);
  const [showSmoke, setShowSmoke] = useState(false);
  const [showFinal, setShowFinal] = useState(false);
  const [wiggleOil, setWiggleOil] = useState(false);

  const busy = result !== "idle" && result !== "done";
  const final = result === "done";

  function throwBall() {
    if (busy || final) return;
    const next = throws + 1;
    setThrows(next);
    setActiveThrow(next);
    setResult(next === 1 ? "dodge" : next === 2 ? "swap" : "hit");
  }

  /* sequence timers */
  useEffect(() => {
    if (result === "idle" || result === "done") return;

    if (result === "dodge") {
      const t = window.setTimeout(() => { setResult("idle"); setActiveThrow(0); }, 3200);
      return () => clearTimeout(t);
    }

    if (result === "swap") {
      const t1 = window.setTimeout(() => setHasOil(true), 1800);
      const t2 = window.setTimeout(() => { setResult("idle"); setActiveThrow(0); }, 3800);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }

    if (result === "hit") {
      /* baby oil wiggle for 3 seconds */
      const t1 = window.setTimeout(() => setWiggleOil(true), 400);
      const t2 = window.setTimeout(() => {
        setWiggleOil(false);
        setShowNuke(true);
      }, 3400);
      /* nuke impact */
      const t3 = window.setTimeout(() => {
        setShowNuke(false);
        setShowSmoke(true);
      }, 4800);
      /* smoke clears → final message */
      const t4 = window.setTimeout(() => {
        setShowSmoke(false);
        setShowFinal(true);
        setResult("done");
      }, 7200);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
    }
  }, [result]);

  /* auto-advance after final */
  useEffect(() => {
    if (!showFinal) return;
    const t = window.setTimeout(onDone, 5500);
    return () => clearTimeout(t);
  }, [showFinal, onDone]);

  const caption =
    result === "dodge" ? "P. Diddy-mon dodged! 💨 ...is that a middle finger?!"
    : result === "swap" ? '"Not my type. Use this instead." — P. Diddy-mon hands you baby oil 🧴'
    : result === "hit" ? (wiggleOil ? "🧴 *baby oil wiggling intensifies*..." : '"Uhhhhmmm papi" 😳')
    : showNuke ? "☢️ NUKE INCOMING!!!"
    : showSmoke ? "💨 *smoke clearing*..."
    : showFinal ? "It was cute though, but u aint catching me."
    : throws === 0 ? (hasOil ? "You have baby oil now. Throw it!" : "Click the slider to throw!")
    : hasOil ? "Throw the baby oil!" : "Throw again!";

  const projectileClass = hasOil
    ? `baby-oil-projectile ${activeThrow === 3 ? "oil-throw-3" : activeThrow ? "oil-throw-generic" : ""} ${wiggleOil ? "oil-wiggle" : ""}`
    : `pokeball ${activeThrow === 1 ? "diddy-throw-1" : activeThrow === 2 ? "diddy-throw-2" : ""}`;

  return (
    <main className={`catch-scene relative h-screen overflow-hidden font-mono text-slate-950 ${showNuke ? "nuke-bg" : showSmoke ? "smoke-bg" : "diddy-scene-bg"}`}>
      {/* sky & ground */}
      {!showNuke && !showSmoke && !showFinal && (
        <>
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-purple-300 to-pink-100" />
          <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-b from-lime-300 to-lime-600" />
        </>
      )}
      <div className="cloud c1" /><div className="cloud c2" />
      <div className="arena-line" />

      {/* power slider */}
      <div className="absolute left-8 top-1/2 z-30 -translate-y-1/2">
        <button onClick={throwBall} disabled={busy || final}
          className="power-slider group relative h-80 w-16 border-4 border-slate-950 bg-slate-100 shadow-[8px_8px_0_#0f172a] disabled:opacity-60"
          aria-label="Throw">
          <span className="power-fill" />
          <span className="power-tick" />
          <span className="absolute -right-36 top-1/2 w-28 -translate-y-1/2 text-left text-sm font-black uppercase tracking-wider text-slate-950">
            {hasOil ? "Throw OIL" : "Click power"}
          </span>
        </button>
      </div>

      {/* pokemon */}
      {!showFinal && !showSmoke && (
        <div className="absolute left-1/2 top-[16%] z-10 -translate-x-1/2">
          <DiddyMon result={result} />
        </div>
      )}

      {/* projectile */}
      {!showNuke && !showSmoke && !showFinal && (
        <div className={projectileClass}>
          {hasOil ? <span className="oil-label">OIL</span> : <span />}
        </div>
      )}

      {/* hand (with oil bottle if swapped) */}
      {!showNuke && !showSmoke && !showFinal && (
        <div className="throw-hand">
          <div className="sleeve" /><div className="palm" />
          <div className="finger f1" /><div className="finger f2" />
          {hasOil && <div className="hand-oil-bottle"><span /></div>}
        </div>
      )}

      {/* NUKE */}
      {showNuke && (
        <div className="nuke-container">
          <div className="nuke-bomb">
            <div className="nuke-body" />
            <div className="nuke-fin left" />
            <div className="nuke-fin right" />
            <div className="nuke-tip" />
          </div>
          <div className="nuke-explosion">
            <div className="nuke-ring r1" />
            <div className="nuke-ring r2" />
            <div className="nuke-ring r3" />
            <div className="nuke-flash" />
          </div>
        </div>
      )}

      {/* SMOKE */}
      {showSmoke && (
        <div className="smoke-container">
          <div className="smoke-cloud s1" />
          <div className="smoke-cloud s2" />
          <div className="smoke-cloud s3" />
          <div className="smoke-cloud s4" />
          <div className="smoke-cloud s5" />
        </div>
      )}

      {/* FINAL MESSAGE */}
      {showFinal && (
        <div className="ending-screen">
          <div className="ending-card">
            <p className="ending-text">It was cute though,</p>
            <p className="ending-text-big">but u aint catching me.</p>
            <div className="ending-emoji">😎🧴💨</div>
          </div>
        </div>
      )}

      {/* caption */}
      {!showFinal && (
        <div className="absolute inset-x-0 bottom-6 z-40 mx-auto max-w-3xl border-4 border-slate-950 bg-white p-5 text-center shadow-[8px_8px_0_#0f172a]">
          <p className="text-lg font-black sm:text-2xl">{caption}</p>
          <p className="mt-2 text-xs uppercase tracking-[0.3em] text-slate-500">
            {hasOil ? "🧴 BABY OIL equipped" : `Attempt ${throws} / 3`}
          </p>
        </div>
      )}
    </main>
  );
}

/* ═══════════════ ENDING ═══════════════ */
function EndingScreen({ onRestart }: { onRestart: () => void }) {
  return (
    <main className="ending-full min-h-screen overflow-hidden">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-6 text-center">
        <div className="border-6 border-white bg-slate-950 p-10 shadow-[12px_12px_0_#facc15]">
          <p className="font-mono text-6xl">💀</p>
          <h2 className="mt-4 font-mono text-3xl font-black text-white sm:text-5xl">GAME OVER</h2>
          <p className="mt-4 font-mono text-lg text-yellow-200">0 pokemon caught. 0 respect gained.</p>
          <p className="mt-2 font-mono text-sm text-white/60">Pikachu and P. Diddy-mon are both laughing at you rn.</p>
          <button onClick={onRestart}
            className="mt-8 border-4 border-white bg-red-600 px-6 py-3 font-mono text-lg font-bold uppercase tracking-widest text-white shadow-[6px_6px_0_#facc15] transition hover:-translate-y-1 hover:bg-red-500 active:translate-y-1 active:shadow-[2px_2px_0_#facc15]">
            Try Again (it won't help)
          </button>
        </div>
      </div>
    </main>
  );
}

/* ═══════════════ APP ═══════════════ */
export default function App() {
  const [phase, setPhase] = useState<Phase>("world");

  const handlePikaDone = useCallback(() => setPhase("world2"), []);
  const handleDiddyDone = useCallback(() => setPhase("ending"), []);

  if (phase === "world") return <WorldScreen encounterNum={1} onEncounter={() => setPhase("catch-pika")} />;
  if (phase === "catch-pika") return <CatchPikachu onDone={handlePikaDone} />;
  if (phase === "world2") return <WorldScreen encounterNum={2} onEncounter={() => setPhase("catch-diddy")} />;
  if (phase === "catch-diddy") return <CatchDiddy onDone={handleDiddyDone} />;
  return <EndingScreen onRestart={() => setPhase("world")} />;
}
