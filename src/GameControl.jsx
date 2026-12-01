
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Flag,
  History,
  Info,
  RotateCcw,
  SkipForward,
  Trophy,
  Users,
  Pencil,
  Trash2,
  ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";

const SETUP_KEY = "teamChallenge:setup";
const GAME_KEY = "teamChallenge:game";


const uid = () => Math.random().toString(36).slice(2, 10);

/* =====================================================
   LOAD DATA
===================================================== */
const loadSetup = () => {
  try {
    const d = JSON.parse(localStorage.getItem(SETUP_KEY) || "null");

    return {
      teams: Array.isArray(d?.teams) ? d.teams : [],
      subjects: Array.isArray(d?.subjects) ? d.subjects : [],
    };
  } catch {
    return { teams: [], subjects: [] };
  }
};

const loadGame = () => {
  try {
    const d = JSON.parse(localStorage.getItem(GAME_KEY) || "null");

    return {
      status: d?.status === "finished" ? "finished" : "live",
      history: Array.isArray(d?.history) ? d.history : [],
    };
  } catch {
    return { status: "live", history: [] };
  }
};

const formatTime = (ts) =>
  new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

/* =====================================================
   MAIN COMPONENT
===================================================== */

export default function GameControl({ onExit }) {
  const navigate = useNavigate();


  const setup = useMemo(loadSetup, []);
  const { teams, subjects } = setup;

  const [game, setGame] = useState(loadGame);

  const [teamId, setTeamId] = useState(null);
  const [subjectId, setSubjectId] = useState(null);

  const [pointsMode, setPointsMode] = useState("full");
  const [customPoints, setCustomPoints] = useState("");
  const [customError, setCustomError] = useState("");

  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);

  const [editingEntryId, setEditingEntryId] = useState(null);
  const [editPoints, setEditPoints] = useState("");
  const [editError, setEditError] = useState("");

  const [deletingEntryId, setDeletingEntryId] = useState(null);

  const submitting = useRef(false);

  const finished = game.status === "finished";

  /* ---------- Save game ---------- */

  useEffect(() => {
    try {
      localStorage.setItem(GAME_KEY, JSON.stringify(game));
    } catch {
      setToast({
        type: "info",
        text: "Could not save progress to this browser.",
      });
    }
  }, [game]);

  /* ---------- Toast timer ---------- */

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(null), 3500);

    return () => clearTimeout(timer);
  }, [toast]);

  /* ---------- Calculate scores ---------- */

  const scores = useMemo(() => {
    const map = Object.fromEntries(
      teams.map((t) => [t.id, 0])
    );

    game.history.forEach((h) => {
      if (h.type === "award" && h.teamId in map) {
        map[h.teamId] += Number(h.points) || 0;
      }
    });

    return map;
  }, [game.history, teams]);

  /* ---------- Ranking ---------- */

  const ranking = useMemo(
    () =>
      [...teams].sort(
        (a, b) =>
          scores[b.id] - scores[a.id] ||
          a.name.localeCompare(b.name)
      ),
    [teams, scores]
  );

  /* ---------- Resolved subjects ---------- */

  const resolved = useMemo(
    () =>
      new Set(
        game.history.map(
          (h) => `${h.teamId}:${h.subjectId}`
        )
      ),
    [game.history]
  );

  /* ---------- Current selection ---------- */

  const team = teams.find((t) => t.id === teamId) || null;

  const subject =
    subjects.find((s) => s.id === subjectId) || null;

  const alreadyDone = !!(
    team &&
    subject &&
    resolved.has(`${team.id}:${subject.id}`)
  );

  const ready =
    !!(team && subject) &&
    !alreadyDone &&
    !finished;

  const awardValue =
    pointsMode === "full"
      ? subject?.points ?? 0
      : Number(customPoints);

  /* =====================================================
     GENERAL ACTIONS
  ===================================================== */

  const resetSelection = () => {
    setSubjectId(null);
    setPointsMode("full");
    setCustomPoints("");
    setCustomError("");
  };

  const openAward = () => {
    if (!ready) return;

    if (pointsMode === "custom") {
      const n = Number(customPoints);

      if (
        customPoints.trim() === "" ||
        !Number.isInteger(n) ||
        n <= 0
      ) {
        setCustomError(
          "Enter a whole number greater than 0."
        );
        return;
      }
    }

    setCustomError("");
    setDialog("award");
  };

  /* ---------- Record award or skip ---------- */

  const record = (type) => {
    if (submitting.current || !ready || finished) return;

    submitting.current = true;

    const points = type === "award" ? awardValue : 0;

    const entry = {
      id: uid(),
      type,
      teamId: team.id,
      teamName: team.name,
      subjectId: subject.id,
      subjectName: subject.name,
      points,
      subjectPoints: subject.points,
      timestamp: Date.now(),
    };

    setGame((g) => ({
      ...g,
      history: [entry, ...g.history],
    }));

    setToast({
      type: "success",
      text:
        type === "award"
          ? `${points} point${points === 1 ? "" : "s"} awarded to ${team.name} for ${subject.name}.`
          : `${team.name} skipped ${subject.name}. No points awarded.`,
    });

    setDialog(null);
    resetSelection();

    setTimeout(() => {
      submitting.current = false;
    }, 300);
  };

  /* =====================================================
     EDIT POINTS
  ===================================================== */

  const openEdit = (entry) => {
    if (finished || entry.type !== "award") return;

    setEditingEntryId(entry.id);
    setEditPoints(String(entry.points));
    setEditError("");
    setDialog("edit");
  };

  const saveEdit = () => {
    if (finished || !editingEntryId) return;

    const value = Number(editPoints);

    if (
      editPoints.trim() === "" ||
      !Number.isInteger(value) ||
      value <= 0
    ) {
      setEditError("Enter a whole number greater than 0.");
      return;
    }

    const entry = game.history.find(
      (h) => h.id === editingEntryId
    );

    if (!entry || entry.type !== "award") {
      setDialog(null);
      return;
    }

    setGame((g) => ({
      ...g,
      history: g.history.map((h) =>
        h.id === editingEntryId
          ? { ...h, points: value }
          : h
      ),
    }));

    setToast({
      type: "success",
      text: `Points updated to ${value} for ${entry.teamName}.`,
    });

    setEditingEntryId(null);
    setEditPoints("");
    setEditError("");
    setDialog(null);
  };

  /* =====================================================
     DELETE RECORD
  ===================================================== */

  const openDelete = (entryId) => {
    if (finished) return;

    setDeletingEntryId(entryId);
    setDialog("delete");
  };

  const confirmDelete = () => {
    if (finished || !deletingEntryId) return;

    const entry = game.history.find(
      (h) => h.id === deletingEntryId
    );

    if (!entry) {
      setDialog(null);
      setDeletingEntryId(null);
      return;
    }

    setGame((g) => ({
      ...g,
      history: g.history.filter(
        (h) => h.id !== deletingEntryId
      ),
    }));

    setToast({
      type: "success",
      text: `Record deleted for ${entry.teamName} - ${entry.subjectName}.`,
    });

    setDeletingEntryId(null);
    setDialog(null);
  };

  /* =====================================================
     FINISH COMPETITION
  ===================================================== */

  const finishCompetition = () => {
    setGame((g) => ({
      ...g,
      status: "finished",
    }));

    setDialog("scoreboard");

    setToast({
      type: "success",
      text: "Competition finished. Final scores are locked.",
    });

    resetSelection();
  };

  /* =====================================================
     NEW GAME - SAME TEAMS
  ===================================================== */

  const restartWithSameTeams = () => {
    submitting.current = false;

    setGame({
      status: "live",
      history: [],
    });

    setTeamId(null);
    resetSelection();

    setEditingEntryId(null);
    setDeletingEntryId(null);

    setDialog(null);

    setToast({
      type: "success",
      text: "New game started with the same teams and subjects.",
    });
  };

  /* =====================================================
     NEW GAME - CHANGE TEAMS
  ===================================================== */

const changeTeams = () => {
  setDialog(null);
  setTeamId(null);
  resetSelection();

  setEditingEntryId(null);
  setDeletingEntryId(null);

  navigate("/game");
};

  /* ---------- Back to setup ---------- */
const goBack = () => {
  navigate("/game");
};

  /* =====================================================
     EMPTY STATE
  ===================================================== */

  if (teams.length < 2 || subjects.length < 1) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F3ED] p-6">
        <div className="max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 text-center shadow-sm">
          <Flag className="mx-auto h-6 w-6 text-neutral-400" />

          <h1 className="mt-3 text-lg font-semibold text-neutral-900">
            No game to control
          </h1>

          <p className="mt-1 text-sm text-neutral-500">
            Save at least two teams and one subject in Game Setup,
            then start the competition.
          </p>

          {onExit && (
            <Button
              onClick={onExit}
              className="mt-4 bg-[#687E61] text-white hover:bg-[#5a6e54]"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to setup
            </Button>
          )}
        </div>
      </div>
    );
  }

  /* ---------- History ---------- */

  const recent = game.history;

  const leaderScore = ranking.length
    ? scores[ranking[0].id]
    : 0;

  const editingEntry = game.history.find(
    (h) => h.id === editingEntryId
  );

  const deletingEntry = game.history.find(
    (h) => h.id === deletingEntryId
  );

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="min-h-screen bg-[#F4F3ED] text-neutral-800">

      {/* ================= HEADER ================= */}

      <header className="sticky top-0 z-10 border-b border-neutral-200/80 bg-[#F4F3ED]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">

          <div className="flex flex-wrap items-center gap-3">

            {onExit && (
              <Button
                variant="outline"
                size="sm"
                onClick={goBack}
                className="border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>
            )}

            <h1 className="text-lg font-semibold tracking-tight text-neutral-900 sm:text-xl">
              GAME CONTROL
            </h1>

            {finished ? (
              <Badge
                variant="outline"
                className="gap-1.5 border-neutral-300 bg-white px-2.5 py-1 text-neutral-600"
              >
                <span className="h-2 w-2 rounded-full bg-neutral-400" />
                FINISHED
              </Badge>
            ) : (
              <Badge className="gap-1.5 border-0 bg-[#687E61] px-2.5 py-1 text-white hover:bg-[#687E61]">
                <span className="h-2 w-2 rounded-full bg-white motion-safe:animate-pulse" />
                LIVE
              </Badge>
            )}

          </div>

          <div className="flex flex-wrap gap-2">

            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog("scoreboard")}
              className="border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
            >
              <Trophy className="mr-1.5 h-4 w-4" />
              Scoreboard
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialog("restart")}
              className="border-[#687E61] bg-white text-[#687E61] hover:bg-[#687E61]/10"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" />
              New Game
            </Button>

            <Button
              size="sm"
              onClick={() =>
                finished
                  ? onExit?.()
                  : setDialog("finish")
              }
              disabled={finished && !onExit}
              className="bg-neutral-900 text-white hover:bg-neutral-700 disabled:bg-neutral-300"
            >
              <Flag className="mr-1.5 h-4 w-4" />
              {finished ? "Exit" : "Finish competition"}
            </Button>

          </div>
        </div>
      </header>

      {/* ================= MAIN ================= */}

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[1fr_380px]">

        <div className="space-y-6">

          {/* ================= TEAMS ================= */}

          <Panel
            icon={<Users className="h-4 w-4" />}
            title="Active team"
            hint="Select one team"
          >
            <div
              role="radiogroup"
              aria-label="Active team"
              className="grid gap-2 sm:grid-cols-2"
            >
              {teams.map((t) => {
                const selected = t.id === teamId;

                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={finished}
                    onClick={() => setTeamId(t.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#687E61] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${
                      selected
                        ? "border-[#687E61] bg-[#687E61] text-white shadow-md"
                        : "border-neutral-200 bg-white hover:border-[#687E61]/50 hover:shadow-sm"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ${
                          selected
                            ? "bg-white/20 text-white"
                            : "bg-[#687E61]/10 text-[#687E61]"
                        }`}
                      >
                        {selected ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          t.name.charAt(0).toUpperCase()
                        )}
                      </span>

                      <span className="truncate font-medium">
                        {t.name}
                      </span>
                    </span>

                    <span className="shrink-0 text-right">
                      <span className="block text-xl font-semibold tabular-nums leading-none">
                        {scores[t.id]}
                      </span>

                      <span
                        className={`text-xs ${
                          selected
                            ? "text-white/80"
                            : "text-neutral-500"
                        }`}
                      >
                        pts
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>

          {/* ================= SUBJECTS ================= */}

          <Panel
            icon={<BookOpen className="h-4 w-4" />}
            title="Subject"
            hint="Shared by all teams"
          >
            <div
              role="radiogroup"
              aria-label="Subject"
              className="grid gap-2 sm:grid-cols-2"
            >
              {subjects.map((s) => {
                const selected = s.id === subjectId;

                const done =
                  !!team &&
                  resolved.has(`${team.id}:${s.id}`);

                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={finished}
                    onClick={() => setSubjectId(s.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#687E61] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${
                      selected
                        ? "border-[#687E61] bg-[#687E61]/10 shadow-sm ring-1 ring-[#687E61]"
                        : "border-neutral-200 bg-white hover:border-[#687E61]/50 hover:shadow-sm"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-neutral-900">
                        {s.name}
                      </span>

                      {done && (
                        <span className="mt-0.5 flex items-center gap-1 text-xs text-neutral-500">
                          <CheckCircle2 className="h-3 w-3" />
                          Done by {team.name}
                        </span>
                      )}
                    </span>

                    <Badge className="shrink-0 border-0 bg-[#687E61]/10 font-medium text-[#55674f] hover:bg-[#687E61]/10">
                      {s.points} pts
                    </Badge>
                  </button>
                );
              })}
            </div>
          </Panel>

        </div>

        {/* ================= RIGHT COLUMN ================= */}

        <div className="space-y-6">

          {/* ================= SCORING PANEL ================= */}

          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">

            <h2 className="text-base font-semibold text-neutral-900">
              Scoring panel
            </h2>

            <dl className="mt-4 divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-[#F4F3ED]/60 text-sm">

              <Row
                label="Team"
                value={team?.name}
                empty="Select a team"
              />

              <Row
                label="Subject"
                value={subject?.name}
                empty="Select a subject"
              />

              <Row
                label="Point value"
                value={subject ? `${subject.points} pts` : null}
                empty="–"
              />

            </dl>

            <fieldset className="mt-4" disabled={!ready}>

              <legend className="mb-2 text-sm font-medium text-neutral-700">
                Points to award
              </legend>

              <div className="grid grid-cols-2 gap-2">
                {[
                  ["full", "Full points"],
                  ["custom", "Custom"],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setPointsMode(val);
                      setCustomError("");
                    }}
                    aria-pressed={pointsMode === val}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#687E61] ${
                      pointsMode === val
                        ? "border-[#687E61] bg-[#687E61] text-white"
                        : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {pointsMode === "custom" && (
                <div className="mt-2">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={customPoints}
                    onChange={(e) => {
                      setCustomPoints(e.target.value);
                      setCustomError("");
                    }}
                    placeholder="Custom points"
                    aria-label="Custom points"
                    aria-invalid={!!customError}
                    className="border-neutral-300 focus-visible:ring-[#687E61]"
                  />

                  {customError && (
                    <p className="mt-1 text-sm text-red-600" role="alert">
                      {customError}
                    </p>
                  )}
                </div>
              )}

            </fieldset>

            {alreadyDone && !finished && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-2.5 text-sm text-amber-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                {team.name} has already played {subject.name}. Choose another subject.
              </p>
            )}

            {finished && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-neutral-100 p-2.5 text-sm text-neutral-600">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                The competition is finished. Scoring is locked.
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                onClick={openAward}
                disabled={!ready}
                className="bg-[#687E61] text-white hover:bg-[#5a6e54] disabled:bg-neutral-300 disabled:text-neutral-500"
              >
                <Award className="mr-1.5 h-4 w-4" />
                Award Points
              </Button>

              <Button
                variant="outline"
                onClick={() => ready && setDialog("skip")}
                disabled={!ready}
                className="border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
              >
                <SkipForward className="mr-1.5 h-4 w-4" />
                Skip Turn
              </Button>
            </div>

            <p className="mt-3 text-xs text-neutral-500">
              Points are only awarded when you confirm. Nothing is scored automatically.
            </p>

          </section>

          {/* ================= ACTIVITY HISTORY ================= */}

          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">

            <div className="mb-3 flex items-center gap-2">
              <History className="h-4 w-4 text-[#687E61]" />

              <h2 className="text-base font-semibold text-neutral-900">
                Activity history
              </h2>

              <Badge variant="outline" className="ml-auto">
                {recent.length}
              </Badge>
            </div>

            {recent.length === 0 ? (
              <p className="rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-sm text-neutral-500">
                No scoring yet. Awards and skipped turns will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {recent.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-neutral-900">
                        {h.teamName}
                      </p>

                      <p className="truncate text-xs text-neutral-500">
                        {h.subjectName} · {formatTime(h.timestamp)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {h.type === "award" ? (
                        <Badge className="border-0 bg-[#687E61]/10 font-semibold text-[#55674f] hover:bg-[#687E61]/10">
                          +{h.points}
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-neutral-300 text-neutral-500"
                        >
                          Skipped
                        </Badge>
                      )}

                      {!finished && (
                        <div className="flex items-center gap-1">
                          {h.type === "award" && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(h)}
                              title="Edit points"
                              aria-label="Edit points"
                              className="h-8 w-8 text-[#687E61] hover:bg-[#687E61]/10 hover:text-[#55674f]"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openDelete(h.id)}
                            title="Delete record"
                            aria-label="Delete record"
                            className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

          </section>

        </div>
      </main>

      {/* ================= TOAST ================= */}

      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
        role="status"
        aria-live="polite"
      >
        {toast && (
          <div className="pointer-events-auto flex max-w-md items-start gap-2 rounded-xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-lg">
            {toast.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#a9c0a1]" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
            )}

            {toast.text}
          </div>
        )}
      </div>

      {/* ================= AWARD DIALOG ================= */}

      <Dialog
        open={dialog === "award"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Award points?</DialogTitle>
            <DialogDescription>
              Check the details before confirming.
            </DialogDescription>
          </DialogHeader>

          {team && subject && (
            <dl className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 text-sm">
              <Row label="Team" value={team.name} />
              <Row label="Subject" value={subject.name} />
              <Row
                label="Points"
                value={`${awardValue} pts${
                  awardValue !== subject.points
                    ? ` (subject value ${subject.points})`
                    : ""
                }`}
              />
              <Row
                label="Score after"
                value={`${scores[team.id] + awardValue} pts`}
              />
            </dl>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDialog(null)}
            >
              Cancel
            </Button>

            <Button
              onClick={() => record("award")}
              className="bg-[#687E61] text-white hover:bg-[#5a6e54]"
            >
              Confirm award
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= EDIT DIALOG ================= */}

      <Dialog
        open={dialog === "edit"}
        onOpenChange={(o) => {
          if (!o) {
            setDialog(null);
            setEditingEntryId(null);
            setEditError("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit awarded points</DialogTitle>
            <DialogDescription>
              {editingEntry
                ? `Change the points awarded to ${editingEntry.teamName} for ${editingEntry.subjectName}.`
                : "Edit the recorded points."}
            </DialogDescription>
          </DialogHeader>

          {editingEntry && (
            <div className="space-y-3">
              <div className="rounded-xl border border-neutral-200 bg-[#F4F3ED]/60 p-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-neutral-500">Team</span>
                  <span className="font-medium">{editingEntry.teamName}</span>
                </div>

                <div className="mt-2 flex justify-between gap-3">
                  <span className="text-neutral-500">Subject</span>
                  <span className="font-medium">{editingEntry.subjectName}</span>
                </div>

                <div className="mt-2 flex justify-between gap-3">
                  <span className="text-neutral-500">Current points</span>
                  <span className="font-semibold">{editingEntry.points} pts</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-points"
                  className="mb-2 block text-sm font-medium text-neutral-700"
                >
                  New points
                </label>

                <Input
                  id="edit-points"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={editPoints}
                  onChange={(e) => {
                    setEditPoints(e.target.value);
                    setEditError("");
                  }}
                  aria-invalid={!!editError}
                  className="border-neutral-300 focus-visible:ring-[#687E61]"
                />

                {editError && (
                  <p className="mt-1 text-sm text-red-600" role="alert">
                    {editError}
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setDialog(null);
                setEditingEntryId(null);
                setEditError("");
              }}
            >
              Cancel
            </Button>

            <Button
              onClick={saveEdit}
              disabled={finished || !editingEntry}
              className="bg-[#687E61] text-white hover:bg-[#5a6e54]"
            >
              <Check className="mr-1.5 h-4 w-4" />
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= DELETE DIALOG ================= */}

      <Dialog
        open={dialog === "delete"}
        onOpenChange={(o) => {
          if (!o) {
            setDialog(null);
            setDeletingEntryId(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this record?</DialogTitle>
            <DialogDescription>
              {deletingEntry
                ? `This will delete the ${deletingEntry.type === "award" ? "points award" : "skipped turn"} for ${deletingEntry.teamName} - ${deletingEntry.subjectName}. This action cannot be undone.`
                : "This record will be permanently deleted."}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setDialog(null);
                setDeletingEntryId(null);
              }}
            >
              Cancel
            </Button>

            <Button
              onClick={confirmDelete}
              disabled={finished || !deletingEntry}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              Delete record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= SKIP DIALOG ================= */}

      <Dialog
        open={dialog === "skip"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Skip this turn?</DialogTitle>
            <DialogDescription>
              {team?.name} will get no points for {subject?.name},
              and this subject will be marked as played for them.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDialog(null)}
            >
              Cancel
            </Button>

            <Button
              onClick={() => record("skip")}
              className="bg-neutral-900 text-white hover:bg-neutral-700"
            >
              Confirm skip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= FINISH DIALOG ================= */}

      <Dialog
        open={dialog === "finish"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Finish the competition?</DialogTitle>
            <DialogDescription>
              Scoring will be locked and the final scoreboard shown.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDialog(null)}
            >
              Keep playing
            </Button>

            <Button
              onClick={finishCompetition}
              className="bg-neutral-900 text-white hover:bg-neutral-700"
            >
              Finish competition
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= NEW GAME DIALOG ================= */}

      <Dialog
        open={dialog === "restart"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">

          <DialogHeader>
            <DialogTitle>Start a new game?</DialogTitle>

            <DialogDescription>
              Would you like to continue with the same teams or change the teams?
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 py-2">

            {/* SAME TEAMS */}

            <button
              type="button"
              onClick={restartWithSameTeams}
              className="flex items-start gap-3 rounded-xl border border-[#687E61]/40 bg-[#687E61]/5 p-4 text-left transition hover:border-[#687E61] hover:bg-[#687E61]/10"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#687E61] text-white">
                <RotateCcw className="h-5 w-5" />
              </span>

              <span className="min-w-0">
                <span className="block font-semibold text-neutral-900">
                  Same Teams
                </span>

                <span className="mt-1 block text-sm text-neutral-500">
                  Start again with the same teams and subjects.
                  All scores and activity history will be reset.
                </span>
              </span>
            </button>

            {/* CHANGE TEAMS */}

            <button
              type="button"
              onClick={changeTeams}
              disabled={!onExit}
              className="flex items-start gap-3 rounded-xl border border-neutral-200 bg-white p-4 text-left transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700">
                <Users className="h-5 w-5" />
              </span>

              <span className="min-w-0">
                <span className="block font-semibold text-neutral-900">
                  Change Teams
                </span>

                <span className="mt-1 block text-sm text-neutral-500">
                  Return to the setup page to add or change teams and subjects.
                </span>
              </span>
            </button>

          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialog(null)}
            >
              Back
            </Button>
          </DialogFooter>

        </DialogContent>
      </Dialog>

      {/* ================= SCOREBOARD ================= */}

      <Dialog
        open={dialog === "scoreboard"}
        onOpenChange={(o) => !o && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {finished ? "Final scoreboard" : "Scoreboard"}
            </DialogTitle>

            <DialogDescription>
              {finished
                ? "Final results."
                : "Current standings. Scoring is still open."}
            </DialogDescription>
          </DialogHeader>

          <ol className="space-y-2">
            {ranking.map((t, i) => {
              const leading =
                scores[t.id] === leaderScore &&
                leaderScore > 0;

              return (
                <li
                  key={t.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    leading
                      ? "border-[#687E61] bg-[#687E61]/10"
                      : "border-neutral-200 bg-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="w-5 text-sm font-semibold tabular-nums text-neutral-500">
                      {i + 1}
                    </span>

                    <span className="truncate font-medium text-neutral-900">
                      {t.name}
                    </span>

                    {leading && (
                      <Trophy className="h-4 w-4 shrink-0 text-[#687E61]" />
                    )}
                  </span>

                  <span className="font-semibold tabular-nums">
                    {scores[t.id]} pts
                  </span>
                </li>
              );
            })}
          </ol>
        </DialogContent>
      </Dialog>

    </div>
  );
}

/* =====================================================
   HELPERS
===================================================== */

function Panel({ icon, title, hint, children }) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white/70 p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#687E61] text-white">
          {icon}
        </span>

        <div>
          <h2 className="text-base font-semibold leading-tight text-neutral-900">
            {title}
          </h2>

          <p className="text-xs text-neutral-500">
            {hint}
          </p>
        </div>
      </div>

      {children}
    </section>
  );
}

function Row({ label, value, empty }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <dt className="text-neutral-500">
        {label}
      </dt>

      <dd
        className={`truncate text-right font-medium ${
          value
            ? "text-neutral-900"
            : "text-neutral-400"
        }`}
      >
        {value || empty}
      </dd>
    </div>
  );
}
