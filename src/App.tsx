import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/* ───────────── types ───────────── */
type Phase = "world" | "catch-pika" | "world2" | "catch-diddy" | "world3" | "catch-charizard" | "world-final";
type PikaResult = "idle" | "blast" | "headshot" | "flash" | "fled";
type DiddyResult = "idle" | "dodge" | "swap" | "hit" | "nuke" | "done";
type CharResult = "idle" | "signed" | "caught" | "wiggling" | "done";

type CaughtMon = {
  id: string;
  name: string;
  emoji: string;
  type: string;
  atk: number;
  def: number;
  spd: number;
  color: string;
};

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
  caughtPokemon,
  onOpenPokedex,
}: {
  encounterNum: 1 | 2 | 3 | 4;
  onEncounter?: () => void;
  caughtPokemon?: CaughtMon[];
  onOpenPokedex?: () => void;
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

  const isTimedEncounter = encounterNum === 2 || encounterNum === 3;
  const isFinalRoam = encounterNum === 4;

  /* grass-timer for encounters 2 & 3 */
  useEffect(() => {
    if (!isTimedEncounter || found) return;
    lastTickRef.current = performance.now();
    function tick(now: number) {
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;
      if (inGrassRef.current) {
        grassTimeRef.current += dt;
        setGrassTimer(Math.floor(grassTimeRef.current / 1000));
        if (grassTimeRef.current >= 20000) {
          setFound(true);
          if (onEncounter) window.setTimeout(onEncounter, 850);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isTimedEncounter, found, onEncounter]);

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
          if (onEncounter) window.setTimeout(onEncounter, 850);
        }
        return n;
      });
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [found, onEncounter, encounterNum]);

  const encounterName =
    encounterNum === 1 ? "Wild Pikachu appeared!"
    : encounterNum === 2 ? "Wild P. Diddy-mon appeared!"
    : encounterNum === 3 ? "Wild Charizard appeared!"
    : "";

  const routeLabel =
    encounterNum === 1 ? "Route 404"
    : encounterNum === 2 ? "Route 404 – Round 2"
    : encounterNum === 3 ? "Route 404 – Round 3"
    : "Route 404 – Free Roam";

  const hint =
    isFinalRoam ? "You did it. Charizard is yours. Check your Pokedex →"
    : encounterNum === 1 ? "Walk into the dark grass patch to trigger your first encounter."
    : found ? "Something stirs in the grass..."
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
        {isTimedEncounter && (
          <div className="sign" style={{ left: 870, top: 380, background: "#f87171" }}>
            ⚠ stay 20s in grass
          </div>
        )}
        {encounterNum === 3 && (
          <div className="sign" style={{ left: 870, top: 760, background: "#fb923c" }}>
            🔥 something fiery
          </div>
        )}
      </div>
      <Trainer />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 border-4 border-dashed border-white/35" />

      {/* Pokedex button (top-right, only after Charizard caught) */}
      {isFinalRoam && onOpenPokedex && (
        <button
          onClick={onOpenPokedex}
          className="absolute right-6 top-6 z-40 flex items-center gap-2 border-4 border-white bg-red-600 px-5 py-3 font-mono text-base font-black uppercase tracking-wider text-white shadow-[6px_6px_0_#0f172a] transition hover:-translate-y-1 hover:bg-red-500 active:translate-y-1 active:shadow-[2px_2px_0_#0f172a]"
        >
          <span className="text-xl">📕</span> Pokedex
          <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow-300 px-1 text-xs font-black text-slate-900">
            {caughtPokemon?.length ?? 0}
          </span>
        </button>
      )}

      <div className="absolute left-6 top-6 max-w-sm border-4 border-white bg-slate-950/80 p-4 shadow-[6px_6px_0_#0f172a]">
        <p className="text-lg font-bold">{routeLabel}</p>
        <p className="mt-1 text-sm text-white/80">{hint}</p>
        {isTimedEncounter && !found && (
          <div className="mt-2 h-3 w-full border-2 border-white bg-slate-800">
            <div
              className="h-full bg-green-400 transition-all"
              style={{ width: `${Math.min((grassTimer / 20) * 100, 100)}%` }}
            />
          </div>
        )}
      </div>
      {found && encounterName && (
        <div className="encounter-flash absolute inset-0 z-40 grid place-items-center bg-white text-3xl font-black text-slate-950 sm:text-4xl">
          {encounterName}
        </div>
      )}
    </main>
  );
}

/* ═══════════════ PIKACHU ═══════════════ */
function Pikachu({ result }: { result: PikaResult }) {
  const classes = [
    "pikachu",
    result === "blast" ? "annoyed" : "",
    result === "headshot" ? "catching smug" : "",
    result === "fled" ? "gone" : "",
  ].filter(Boolean).join(" ");
  return (
    <div className={classes}>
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
        <div className="pika-arm right catching-arm">
          {/* held pokeball appears when pikachu catches */}
          {result === "headshot" && <div className="held-ball"><span /></div>}
        </div>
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

      {/* mid-air explosion (throw 1) */}
      {result === "blast" && (
        <div className="midair-blast">
          <div className="blast-core" />
          <div className="blast-ring r1" />
          <div className="blast-ring r2" />
          <div className="blast-smoke" />
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className={`blast-spark s${i}`} />
          ))}
          <div className="blast-text">BOOM!</div>
        </div>
      )}

      {/* screen impact when pikachu's return throw lands (throw 2) */}
      {result === "headshot" && (
        <div className="screen-impact">
          <div className="impact-flash" />
          <div className="impact-crack" />
          <div className="impact-text">💥 OW!</div>
        </div>
      )}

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

/* ═══════════════ CHARIZARD ═══════════════ */
function Charizard({ result }: { result: CharResult }) {
  return (
    <div className={`charizard ${result === "signed" ? "smug" : ""} ${result === "caught" || result === "wiggling" || result === "done" ? "gone" : ""}`}>
      {/* wings */}
      <div className="char-wing left" />
      <div className="char-wing right" />
      {/* head */}
      <div className="char-head">
        <div className="char-horn left" />
        <div className="char-horn right" />
        <div className="char-eye left" />
        <div className="char-eye right" />
        <div className="char-nostril left" />
        <div className="char-nostril right" />
        <div className={`char-mouth ${result === "signed" ? "smirk" : ""}`}>
          <div className="char-fang left" />
          <div className="char-fang right" />
        </div>
        {/* signing pen on first throw */}
        {result === "signed" && (
          <div className="char-signing">
            <div className="signed-ball">
              <span className="ball-top" />
              <span className="ball-mid" />
              <span className="ball-bot" />
              <span className="ball-center" />
              <span className="ball-signature">~Z</span>
            </div>
            <div className="char-pen" />
          </div>
        )}
      </div>
      {/* body */}
      <div className="char-body">
        <div className="char-belly" />
      </div>
      {/* tail with flame */}
      <div className="char-tail">
        <div className="char-flame">
          <div className="flame-inner" />
        </div>
      </div>
      {/* arm reaching out (for catching ball) */}
      <div className={`char-arm ${result === "signed" ? "reaching" : ""}`} />
    </div>
  );
}

/* ═══════════════ CHARIZARD CATCH ═══════════════ */
function CatchCharizard({ onCaught }: { onCaught: () => void }) {
  const [throws, setThrows] = useState(0);
  const [result, setResult] = useState<CharResult>("idle");
  const [activeThrow, setActiveThrow] = useState(0);
  const [wiggleSec, setWiggleSec] = useState(0);

  const busy = result !== "idle" && result !== "done";

  function throwBall() {
    if (busy) return;
    const next = throws + 1;
    setThrows(next);
    setActiveThrow(next);
    setResult(next === 1 ? "signed" : "caught");
  }

  /* sequence timers */
  useEffect(() => {
    if (result === "idle" || result === "done") return;

    if (result === "signed") {
      /* show pokeball flying back signed */
      const t = window.setTimeout(() => { setResult("idle"); setActiveThrow(0); }, 3800);
      return () => clearTimeout(t);
    }

    if (result === "caught") {
      /* pokeball lands, charizard disappears, then wiggle */
      const t1 = window.setTimeout(() => setResult("wiggling"), 1300);
      return () => clearTimeout(t1);
    }

    if (result === "wiggling") {
      /* count up to 3 seconds of wiggling */
      let count = 0;
      const interval = window.setInterval(() => {
        count += 1;
        setWiggleSec(count);
        if (count >= 3) {
          window.clearInterval(interval);
          setResult("done");
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [result]);

  /* auto-advance after caught animation */
  useEffect(() => {
    if (result !== "done") return;
    const t = window.setTimeout(onCaught, 2800);
    return () => clearTimeout(t);
  }, [result, onCaught]);

  const caption =
    result === "signed" ? '"Nice Try Chigga!" — Charizard signed your pokeball 🖊️'
    : result === "caught" ? "*pokeball hits Charizard*..."
    : result === "wiggling" ? `Pokeball wiggling... ${wiggleSec}/3 🔴`
    : result === "done" ? '"Gotcha! noob." 🎉'
    : throws === 0 ? "Try to catch the legendary Charizard!"
    : "Throw again!";

  return (
    <main className="catch-scene relative h-screen overflow-hidden bg-gradient-to-b from-orange-300 via-rose-300 to-amber-200 font-mono text-slate-950">
      <div className="absolute inset-x-0 bottom-0 h-[46%] bg-gradient-to-b from-orange-400 to-red-700" />
      <div className="cloud c1" /><div className="cloud c2" />
      <div className="arena-line" style={{ background: "#7f1d1d" }} />

      {/* power slider */}
      <div className="absolute left-8 top-1/2 z-30 -translate-y-1/2">
        <button onClick={throwBall} disabled={busy}
          className="power-slider group relative h-80 w-16 border-4 border-slate-950 bg-slate-100 shadow-[8px_8px_0_#0f172a] disabled:opacity-60"
          aria-label="Throw pokeball at Charizard">
          <span className="power-fill" />
          <span className="power-tick" />
          <span className="absolute -right-36 top-1/2 w-28 -translate-y-1/2 text-left text-sm font-black uppercase tracking-wider text-slate-950">
            Click power
          </span>
        </button>
      </div>

      {/* charizard */}
      <div className="absolute left-1/2 top-[12%] z-10 -translate-x-1/2">
        <Charizard result={result} />
      </div>

      {/* wiggling pokeball on the ground */}
      {(result === "wiggling" || result === "done") && (
        <div className={`ground-pokeball ${result === "done" ? "caught-pop" : "wiggle"}`}>
          <span />
          {result === "done" && <div className="caught-stars">✨</div>}
        </div>
      )}

      {/* projectile pokeball */}
      {result !== "wiggling" && result !== "done" && (
        <div className={`pokeball ${activeThrow === 1 ? "char-throw-1" : activeThrow === 2 ? "char-throw-2" : ""}`}>
          <span />
        </div>
      )}

      {/* hand */}
      {result !== "wiggling" && result !== "done" && (
        <div className="throw-hand">
          <div className="sleeve" /><div className="palm" />
          <div className="finger f1" /><div className="finger f2" />
        </div>
      )}

      {/* caption */}
      <div className="absolute inset-x-0 bottom-6 z-40 mx-auto max-w-3xl border-4 border-slate-950 bg-white p-5 text-center shadow-[8px_8px_0_#0f172a]">
        <p className="text-lg font-black sm:text-2xl">{caption}</p>
        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-slate-500">Attempt {throws} / 2</p>
      </div>
    </main>
  );
}

/* ═══════════════ POKEDEX ═══════════════ */
function Pokedex({ caught, onClose }: { caught: CaughtMon[]; onClose: () => void }) {
  const [selected, setSelected] = useState<CaughtMon | null>(null);
  const slots = Array.from({ length: 6 }, (_, i) => caught[i] ?? null);

  return (
    <div className="pokedex-overlay">
      <div className="pokedex-card">
        <div className="pokedex-header">
          <div className="flex items-center gap-3">
            <div className="pokedex-led" />
            <div className="pokedex-led-mini r" />
            <div className="pokedex-led-mini y" />
            <div className="pokedex-led-mini g" />
          </div>
          <h2 className="font-mono text-2xl font-black text-white">POKÉDEX</h2>
          <button onClick={onClose}
            className="border-4 border-slate-950 bg-white px-3 py-1 font-mono text-sm font-black text-slate-950 shadow-[3px_3px_0_#0f172a] hover:bg-slate-100">
            ✕ CLOSE
          </button>
        </div>

        <div className="pokedex-screen">
          {selected ? (
            <div className="pokedex-detail">
              <button onClick={() => setSelected(null)}
                className="mb-4 self-start border-2 border-slate-950 bg-yellow-300 px-3 py-1 font-mono text-xs font-black text-slate-950 hover:bg-yellow-400">
                ← BACK
              </button>
              <div className="detail-portrait" style={{ background: selected.color }}>
                <span className="text-7xl">{selected.emoji}</span>
              </div>
              <h3 className="mt-4 font-mono text-3xl font-black text-slate-950">{selected.name}</h3>
              <p className="font-mono text-sm font-bold uppercase tracking-widest text-slate-700">
                Type: {selected.type}
              </p>
              <div className="mt-5 w-full space-y-3">
                <StatBar label="ATK" value={selected.atk} color="#dc2626" />
                <StatBar label="DEF" value={selected.def} color="#2563eb" />
                <StatBar label="SPD" value={selected.spd} color="#16a34a" />
              </div>
              <p className="mt-5 text-center font-mono text-xs italic text-slate-600">
                "Caught after a wild ride. Total noob moment for it." — Pokedex Notes
              </p>
            </div>
          ) : (
            <>
              <p className="mb-3 text-center font-mono text-xs font-black uppercase tracking-widest text-slate-700">
                Inventory · {caught.length}/6
              </p>
              <div className="pokedex-grid">
                {slots.map((mon, i) => (
                  <button key={i} onClick={() => mon && setSelected(mon)}
                    disabled={!mon}
                    className={`pokedex-slot ${mon ? "filled" : ""}`}
                    aria-label={mon ? `View ${mon.name}` : `Empty slot ${i + 1}`}>
                    {mon ? <span className="slot-ball">⚪</span> : <span className="slot-empty" />}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-center font-mono text-xs text-slate-600">
                {caught.length > 0 ? "Click the pokeball to view details." : "No pokemon caught yet."}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-xs font-black text-slate-950">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="mt-1 h-4 w-full border-2 border-slate-950 bg-slate-200">
        <div className="h-full transition-all" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

/* ═══════════════ APP ═══════════════ */
const CHARIZARD_MON: CaughtMon = {
  id: "charizard",
  name: "Charizard",
  emoji: "🐉",
  type: "Fire / Flying",
  atk: 96,
  def: 92,
  spd: 94,
  color: "linear-gradient(135deg, #fb923c, #dc2626)",
};

export default function App() {
  const [phase, setPhase] = useState<Phase>("world");
  const [caught, setCaught] = useState<CaughtMon[]>([]);
  const [showPokedex, setShowPokedex] = useState(false);

  const handlePikaDone = useCallback(() => setPhase("world2"), []);
  const handleDiddyDone = useCallback(() => setPhase("world3"), []);
  const handleCharCaught = useCallback(() => {
    setCaught((c) => (c.find((m) => m.id === CHARIZARD_MON.id) ? c : [...c, CHARIZARD_MON]));
    setPhase("world-final");
  }, []);

  let scene;
  if (phase === "world") scene = <WorldScreen encounterNum={1} onEncounter={() => setPhase("catch-pika")} />;
  else if (phase === "catch-pika") scene = <CatchPikachu onDone={handlePikaDone} />;
  else if (phase === "world2") scene = <WorldScreen encounterNum={2} onEncounter={() => setPhase("catch-diddy")} />;
  else if (phase === "catch-diddy") scene = <CatchDiddy onDone={handleDiddyDone} />;
  else if (phase === "world3") scene = <WorldScreen encounterNum={3} onEncounter={() => setPhase("catch-charizard")} />;
  else if (phase === "catch-charizard") scene = <CatchCharizard onCaught={handleCharCaught} />;
  else scene = (
    <WorldScreen
      encounterNum={4}
      caughtPokemon={caught}
      onOpenPokedex={() => setShowPokedex(true)}
    />
  );

  return (
    <>
      {scene}
      {showPokedex && <Pokedex caught={caught} onClose={() => setShowPokedex(false)} />}
    </>
  );
}
