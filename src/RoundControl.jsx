import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Flag, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Round-by-round game control: one round per subject, every team is scored
 * each round. Teams and subjects come from Game Setup (GamePage.jsx).
 */

const SETUP_KEY = "teamChallenge:setup";
const ROUNDS_KEY = "teamChallenge:rounds";

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};

const loadSetup = () => {
  const d = read(SETUP_KEY);
  return {
    teams: Array.isArray(d?.teams) ? d.teams : [],
    subjects: Array.isArray(d?.subjects) ? d.subjects : [],
  };
};

// Saved rounds only count for the setup they were played with.
const signature = ({ teams, subjects }) =>
  JSON.stringify([teams.map((t) => t.id), subjects.map((s) => [s.id, s.points])]);

const loadRounds = (sig) => {
  const d = read(ROUNDS_KEY);
  return d?.sig === sig && Array.isArray(d.rounds) ? d.rounds : [];
};

// Each round and each team gets its own green.
const GRADIENTS = ["grad-emerald", "grad-teal", "grad-moss", "grad-forest", "grad-olive"];
const gradient = (i) => GRADIENTS[i % GRADIENTS.length];

// Keeps decimal scores exact enough for totals and ties (1.1 + 2.2 = 3.3).
const round2 = (n) => Math.round(n * 100) / 100;

export default function RoundControl() {
  const navigate = useNavigate();
  const [setup] = useState(loadSetup);
  const { teams, subjects } = setup;
  const sig = signature(setup);

  const [rounds, setRounds] = useState(() => loadRounds(sig)); // [{ [teamId]: score }]
  const [draft, setDraft] = useState({});
  const [error, setError] = useState("");
  const [askRestart, setAskRestart] = useState(false);
  const [showWinner, setShowWinner] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(ROUNDS_KEY, JSON.stringify({ sig, rounds }));
    } catch {
      // Storage unavailable: the game still works, it just won't survive a refresh.
    }
  }, [sig, rounds]);

  const totals = Object.fromEntries(
    teams.map((t) => [
      t.id,
      round2(rounds.reduce((sum, r) => sum + (Number(r[t.id]) || 0), 0)),
    ])
  );

  if (teams.length < 2 || subjects.length < 1) {
    return (
      <div className="flex min-h-screen items-center justify-center grad-stage p-6">
        <div className="max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <Flag className="mx-auto h-6 w-6 text-neutral-400" />
          <h1 className="mt-3 text-lg font-semibold text-neutral-900">No game to control</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Save at least two teams and one subject in Game Setup, then start the competition.
          </p>
          <Button
            onClick={() => navigate("/game")}
            className="mt-4 grad-btn text-white"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to setup
          </Button>
        </div>
      </div>
    );
  }

  const finished = rounds.length >= subjects.length;
  const index = Math.min(rounds.length, subjects.length - 1);
  const subject = subjects[index];
  const isLast = index === subjects.length - 1;

  const best = Math.max(...teams.map((t) => totals[t.id]));
  const winners = teams.filter((t) => totals[t.id] === best);
  const ranking = [...teams].sort((a, b) => totals[b.id] - totals[a.id]);

  const submitRound = (e) => {
    e.preventDefault();
    const max = Number(subject.points);
    const values = teams.map((t) => {
      const raw = (draft[t.id] ?? "").trim();
      return raw === "" ? NaN : Number(raw);
    });
    if (values.some(Number.isNaN)) return setError("Enter a score for every team.");
    if (values.some((v) => v < 0 || v > max))
      return setError(`Score must be between 0 and ${max}.`);

    setRounds([...rounds, Object.fromEntries(teams.map((t, i) => [t.id, values[i]]))]);
    setDraft({});
    setError("");
  };

  const reset = () => {
    setRounds([]);
    setDraft({});
    setError("");
    setAskRestart(false);
  };

  const goToSetup = () => {
    // A finished game is over: starting again from setup begins a new one.
    if (finished) {
      try {
        localStorage.removeItem(ROUNDS_KEY);
      } catch {
        // ignore
      }
    }
    navigate("/game");
  };

  return (
    <div className="min-h-screen overflow-x-clip grad-stage text-[#EAF3EC]">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#0b1a13]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={goToSetup}
              className="shrink-0 border-white/25 px-3 text-white hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 sm:mr-1.5" />
              <span className="sr-only sm:not-sr-only">Back</span>
            </Button>
            <h1 className="truncate text-lg font-bold tracking-tight text-white sm:text-xl">
              GAME CONTROL
            </h1>
            <span
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                finished ? "bg-white/15 text-white" : "grad-btn-bright"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  finished ? "bg-white/60" : "bg-[#0b4a31] motion-safe:animate-pulse"
                }`}
              />
              {finished ? "FINISHED" : "LIVE"}
            </span>
          </div>
          <div className="flex flex-1 items-center justify-between gap-4 sm:flex-none">
            <span className="text-base font-semibold tabular-nums text-[#C4D8CA]">
              {finished ? "All rounds done" : `Round ${index + 1} / ${subjects.length}`}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAskRestart(true)}
              className="border-white/25 text-white hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" />
              New Game
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {finished ? (
          <section className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Final scoreboard
            </h2>
            <ol className="mt-6 space-y-3">
              {ranking.map((t) => {
                const won = totals[t.id] === best;
                return (
                  <li
                    key={t.id}
                    className={`flex items-center justify-between gap-4 rounded-2xl p-5 text-white ${gradient(
                      teams.indexOf(t)
                    )} ${won ? "ring-4 ring-[#c9e88a]" : ""}`}
                  >
                    <TeamName name={t.name} />
                    <Total value={totals[t.id]} />
                  </li>
                );
              })}
            </ol>
            <Button
              onClick={() => setShowWinner(true)}
              className="mt-8 h-20 w-full rounded-2xl grad-btn-bright text-[#0b2418] text-2xl font-bold"
            >
              🏆 Winner
            </Button>
          </section>
        ) : (
          <form onSubmit={submitRound} noValidate>
            <section
              key={subject.id}
              className={`rounded-3xl p-6 text-white motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-8 motion-safe:duration-500 sm:p-10 ${gradient(
                index
              )}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-base text-white/90">Current round</p>
                  <p className="text-2xl font-bold sm:text-3xl">Round {index + 1}</p>
                </div>
                <span className="shrink-0 rounded-full bg-black/25 px-4 py-2 text-base font-bold tabular-nums sm:text-lg">
                  {subject.points} PTS
                </span>
              </div>
              <h2 className="mt-8 text-5xl font-black leading-tight tracking-tight wrap-anywhere sm:mt-12 sm:text-7xl lg:text-8xl">
                {subject.name}
              </h2>
              <div className="mt-8 flex gap-1.5 sm:mt-12" aria-hidden="true">
                {subjects.map((s, i) => (
                  <span
                    key={s.id}
                    className={`h-2.5 flex-1 rounded-full ${
                      i <= index ? "grad-progress" : "bg-black/30"
                    }`}
                  />
                ))}
              </div>
            </section>

            <div className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="text-2xl font-bold text-white">Teams</h2>
              <p className="text-base text-[#C4D8CA]">
                Enter each team&apos;s score for this subject
              </p>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {teams.map((t, i) => (
                <div
                  key={t.id}
                  className={`flex flex-col justify-between gap-5 rounded-2xl p-5 text-white focus-within:ring-4 focus-within:ring-[#c9e88a] sm:p-6 ${gradient(
                    i
                  )}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <TeamName name={t.name} />
                    <Total value={totals[t.id]} />
                  </div>
                  <Input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max={subject.points}
                    step="any"
                    value={draft[t.id] ?? ""}
                    onChange={(e) => {
                      setDraft({ ...draft, [t.id]: e.target.value });
                      if (error) setError("");
                    }}
                    placeholder={`Score (0 – ${subject.points})`}
                    aria-label={`${t.name} score`}
                    className="h-14 rounded-xl border-0 bg-white px-4 text-xl font-semibold text-[#0b2418] placeholder:font-normal placeholder:text-[#54685b] md:text-xl"
                  />
                </div>
              ))}
            </div>

            <p className="mt-4 min-h-6 text-base font-semibold text-[#ffb4a6]" role="alert">
              {error}
            </p>
            <Button
              type="submit"
              className="mt-2 h-16 w-full rounded-2xl grad-btn-bright text-[#0b2418] text-lg font-bold"
            >
              {isLast ? "Finish" : "Next round →"}
            </Button>
          </form>
        )}
      </main>

      <Dialog open={askRestart} onOpenChange={setAskRestart}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Start a new game?</DialogTitle>
            <DialogDescription>
              Start again with the same teams and subjects. All scores will be reset.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setAskRestart(false)}>
              Cancel
            </Button>
            <Button onClick={reset} className="grad-btn text-white">
              New Game
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {showWinner && (
        <WinnerScreen
          names={winners.map((t) => t.name)}
          points={best}
          onClose={() => setShowWinner(false)}
        />
      )}
    </div>
  );
}

function TeamName({ name }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/25 text-xl font-bold">
        {name.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 text-xl font-bold leading-snug wrap-anywhere sm:text-2xl">{name}</span>
    </span>
  );
}

function Total({ value }) {
  return (
    <span className="shrink-0 text-right">
      <span className="block text-5xl font-black leading-none tabular-nums sm:text-7xl">
        {value}
      </span>
      <span className="text-base text-white/90">pts</span>
    </span>
  );
}

function WinnerScreen({ names, points, onClose }) {
  const canvasRef = useRef(null);
  const tie = names.length > 1;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const fit = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    fit();
    window.addEventListener("resize", fit);

    const colors = ["#7fdcaa", "#c9e88a", "#2fb3a4", "#f2c14e", "#fff"];
    const pieces = Array.from({ length: 160 }, () => ({
      x: Math.random() * canvas.width,
      y: -Math.random() * canvas.height,
      size: 4 + Math.random() * 7,
      speed: 2 + Math.random() * 4,
      angle: Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frame;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.y += p.speed;
        p.angle += 0.05;
        p.x += Math.sin(p.angle);
        if (p.y > canvas.height) {
          p.y = -10;
          p.x = Math.random() * canvas.width;
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size * 0.6);
      });
      frame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Winner"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#0b1a13] bg-[radial-gradient(circle_at_50%_40%,#23805a,#0a4a40_38%,#0b1a13_78%)] p-6 text-center"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="relative flex max-w-full flex-col items-center motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-75 motion-safe:duration-700">
        <div className="text-8xl sm:text-9xl">🏆</div>
        <p className="mt-4 text-xl font-bold tracking-widest text-[#c9e88a]">WINNER</p>
        <p className="mt-2 max-w-full text-5xl font-black tracking-tight text-white wrap-anywhere sm:text-7xl md:text-8xl">
          {names.join(" & ")}
        </p>
        <p className="mt-5 text-2xl font-semibold tabular-nums text-[#D0DDC9]">
          {tie ? `Tie — ${points} pts each` : `${points} pts`}
        </p>
        <Button
          autoFocus
          variant="outline"
          onClick={onClose}
          className="mt-10 h-12 border-white/40 bg-black/40 text-sm text-white hover:bg-black/60 hover:text-white"
        >
          Close
        </Button>
      </div>
    </div>
  );
}
