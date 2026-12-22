
    import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Flag,
  Pencil,
  Play,
  Plus,
  Save,
  Star,
  Trash2,
  Users,
  X,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

/**
 * GameSetup
 * Props (all optional):
 *  - onBack():  called when the Back button is clicked (defaults to history.back())
 *  - onStart(): called after a valid setup is saved (defaults to /game-control)
 * With react-router: <GameSetup onBack={() => navigate(-1)} onStart={() => navigate("/game-control")} />
 */

const STORAGE_KEY = "teamChallenge:setup";
const uid = () => Math.random().toString(36).slice(2, 10);
const norm = (s) => s.trim().toLowerCase();

const loadSetup = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { teams: [], subjects: [] };
    const data = JSON.parse(raw);
    return {
      teams: Array.isArray(data.teams) ? data.teams : [],
      subjects: Array.isArray(data.subjects) ? data.subjects : [],
    };
  } catch {
    return { teams: [], subjects: [] };
  }
};

export default function GamePage({ onBack, onStart }) {
  const initial = useMemo(loadSetup, []);
  const [teams, setTeams] = useState(initial.teams);
  const [subjects, setSubjects] = useState(initial.subjects);
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(initial));
  const [notice, setNotice] = useState("");

  // Team form
  const [teamName, setTeamName] = useState("");
  const [teamError, setTeamError] = useState("");
  const [editingTeam, setEditingTeam] = useState(null); // { id, name }

  // Subject form
  const [subjName, setSubjName] = useState("");
  const [subjPoints, setSubjPoints] = useState("");
  const [subjError, setSubjError] = useState("");
  const [editingSubj, setEditingSubj] = useState(null); // { id, name, points }

  const totalPoints = subjects.reduce((sum, s) => sum + Number(s.points), 0);
  const isDirty = JSON.stringify({ teams, subjects }) !== savedSnapshot;
  const canStart = teams.length >= 2 && subjects.length >= 1;

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  const persist = () => {
    const payload = { teams, subjects, status: "not_started" };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setSavedSnapshot(JSON.stringify({ teams, subjects }));
      return true;
    } catch {
      setNotice("Could not save. Check that browser storage is available.");
      return false;
    }
  };

  /* ---------- Teams ---------- */
  const validateTeam = (name, ignoreId) => {
    if (!name.trim()) return "Enter a team name.";
    if (teams.some((t) => t.id !== ignoreId && norm(t.name) === norm(name)))
      return "A team with this name already exists.";
    return "";
  };

  const addTeam = (e) => {
    e.preventDefault();
    const err = validateTeam(teamName);
    if (err) return setTeamError(err);
    setTeams([...teams, { id: uid(), name: teamName.trim() }]);
    setTeamName("");
    setTeamError("");
  };

  const saveTeamEdit = () => {
    const err = validateTeam(editingTeam.name, editingTeam.id);
    if (err) return setEditingTeam({ ...editingTeam, error: err });
    setTeams(
      teams.map((t) =>
        t.id === editingTeam.id ? { ...t, name: editingTeam.name.trim() } : t
      )
    );
    setEditingTeam(null);
  };

  /* ---------- Subjects ---------- */
  const validateSubject = (name, points, ignoreId) => {
    if (!name.trim()) return "Enter a subject name.";
    if (String(points).trim() === "") return "Enter a point value.";
    const n = Number(points);
    if (!Number.isInteger(n) || n <= 0)
      return "Points must be a whole number greater than 0.";
    if (subjects.some((s) => s.id !== ignoreId && norm(s.name) === norm(name)))
      return "A subject with this name already exists.";
    return "";
  };

  const addSubject = (e) => {
    e.preventDefault();
    const err = validateSubject(subjName, subjPoints);
    if (err) return setSubjError(err);
    setSubjects([
      ...subjects,
      { id: uid(), name: subjName.trim(), points: Number(subjPoints) },
    ]);
    setSubjName("");
    setSubjPoints("");
    setSubjError("");
  };

  const saveSubjectEdit = () => {
    const err = validateSubject(
      editingSubj.name,
      editingSubj.points,
      editingSubj.id
    );
    if (err) return setEditingSubj({ ...editingSubj, error: err });
    setSubjects(
      subjects.map((s) =>
        s.id === editingSubj.id
          ? { ...s, name: editingSubj.name.trim(), points: Number(editingSubj.points) }
          : s
      )
    );
    setEditingSubj(null);
  };

  /* ---------- Actions ---------- */
  const handleSave = () => {
    if (persist()) setNotice("Setup saved.");
  };

  const handleStart = () => {
    if (!canStart) return;
    if (!persist()) return;
    if (onStart) onStart();
    else window.location.assign("/game-control");
  };

const handleBack = () => {
  onBack?.();
};
  const startHint =
    teams.length < 2 && subjects.length < 1
      ? "Add at least 2 teams and 1 subject to start."
      : teams.length < 2
      ? `Add ${2 - teams.length} more team${teams.length === 0 ? "s" : ""} to start.`
      : subjects.length < 1
      ? "Add at least 1 subject to start."
      : "";

  return (
    <div className="min-h-screen grad-paper text-neutral-800">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-neutral-200/80 bg-[#f1f4ea]/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleBack}
              className="shrink-0 border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back
            </Button>
            <h1 className="truncate text-lg font-semibold tracking-tight text-neutral-900 sm:text-xl">
              GAME SETUP
            </h1>
          </div>
          <Badge
            variant="outline"
            className="shrink-0 gap-1.5 border-neutral-300 bg-white px-2.5 py-1 font-medium text-neutral-600"
          >
            <span className="h-2 w-2 rounded-full bg-neutral-400" />
            Not Started
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Teams */}
          <Section
            icon={<Users className="h-4 w-4" />}
            title="Teams"
            count={teams.length}
            description="Each team needs a unique name."
          >
            <form onSubmit={addTeam} className="space-y-2">
              <div className="flex gap-2">
                <Input
                  value={teamName}
                  onChange={(e) => {
                    setTeamName(e.target.value);
                    if (teamError) setTeamError("");
                  }}
                  placeholder="Team name"
                  aria-label="Team name"
                  aria-invalid={!!teamError}
                  className="rounded-lg border-neutral-300 bg-white px-3 focus-visible:ring-[#1f7550]"
                />
                <AddButton label="Add team" />
              </div>
              <FieldError message={teamError} />
            </form>

            <ul className="mt-4 space-y-2">
              {teams.length === 0 && (
                <Empty text="No teams yet. Add at least two to run a competition." />
              )}
              {teams.map((team) => {
                const editing = editingTeam?.id === team.id;
                return (
                  <li
                    key={team.id}
                    className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm"
                  >
                    {editing ? (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input
                            autoFocus
                            value={editingTeam.name}
                            onChange={(e) =>
                              setEditingTeam({ ...editingTeam, name: e.target.value, error: "" })
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveTeamEdit();
                              if (e.key === "Escape") setEditingTeam(null);
                            }}
                            aria-label="Edit team name"
                            className="rounded-lg border-neutral-300 px-3 focus-visible:ring-[#1f7550]"
                          />
                          <IconBtn label="Save team" onClick={saveTeamEdit} tone="primary">
                            <Check className="h-4 w-4" />
                          </IconBtn>
                          <IconBtn label="Cancel" onClick={() => setEditingTeam(null)}>
                            <X className="h-4 w-4" />
                          </IconBtn>
                        </div>
                        <FieldError message={editingTeam.error} />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1f7550]/10 text-sm font-semibold text-[#1f7550]">
                            {team.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate font-medium text-neutral-900">
                            {team.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <IconBtn
                            label={`Edit ${team.name}`}
                            onClick={() => setEditingTeam({ id: team.id, name: team.name })}
                          >
                            <Pencil className="h-4 w-4" />
                          </IconBtn>
                          <IconBtn
                            label={`Delete ${team.name}`}
                            tone="danger"
                            onClick={() => setTeams(teams.filter((t) => t.id !== team.id))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconBtn>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Section>

          {/* Subjects */}
          <Section
            icon={<BookOpen className="h-4 w-4" />}
            title="Subjects"
            count={subjects.length}
            description="Shared by every team."
          >
            <form onSubmit={addSubject} className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={subjName}
                  onChange={(e) => {
                    setSubjName(e.target.value);
                    if (subjError) setSubjError("");
                  }}
                  placeholder="Subject name"
                  aria-label="Subject name"
                  aria-invalid={!!subjError}
                  className="rounded-lg border-neutral-300 bg-white px-3 focus-visible:ring-[#1f7550]"
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={subjPoints}
                    onChange={(e) => {
                      setSubjPoints(e.target.value);
                      if (subjError) setSubjError("");
                    }}
                    placeholder="Points"
                    aria-label="Point value"
                    className="w-full rounded-lg border-neutral-300 bg-white px-3 focus-visible:ring-[#1f7550] sm:w-24"
                  />
                  <AddButton label="Add subject" />
                </div>
              </div>
              <FieldError message={subjError} />
            </form>

            <ul className="mt-4 space-y-2">
              {subjects.length === 0 && (
                <Empty text="No subjects yet. Add a subject and the points it is worth." />
              )}
              {subjects.map((s) => {
                const editing = editingSubj?.id === s.id;
                return (
                  <li
                    key={s.id}
                    className="rounded-xl border border-neutral-200 bg-white p-3 shadow-sm"
                  >
                    {editing ? (
                      <div className="space-y-2">
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Input
                            autoFocus
                            value={editingSubj.name}
                            onChange={(e) =>
                              setEditingSubj({ ...editingSubj, name: e.target.value, error: "" })
                            }
                            onKeyDown={(e) => e.key === "Escape" && setEditingSubj(null)}
                            aria-label="Edit subject name"
                            className="rounded-lg border-neutral-300 px-3 focus-visible:ring-[#1f7550]"
                          />
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              min="1"
                              step="1"
                              value={editingSubj.points}
                              onChange={(e) =>
                                setEditingSubj({ ...editingSubj, points: e.target.value, error: "" })
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveSubjectEdit();
                                if (e.key === "Escape") setEditingSubj(null);
                              }}
                              aria-label="Edit point value"
                              className="w-full rounded-lg border-neutral-300 px-3 focus-visible:ring-[#1f7550] sm:w-24"
                            />
                            <IconBtn label="Save subject" onClick={saveSubjectEdit} tone="primary">
                              <Check className="h-4 w-4" />
                            </IconBtn>
                            <IconBtn label="Cancel" onClick={() => setEditingSubj(null)}>
                              <X className="h-4 w-4" />
                            </IconBtn>
                          </div>
                        </div>
                        <FieldError message={editingSubj.error} />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="truncate font-medium text-neutral-900">{s.name}</span>
                          <Badge className="shrink-0 gap-1 border-0 bg-[#1f7550]/10 font-medium text-[#17603f] hover:bg-[#1f7550]/10">
                            <Star className="h-3 w-3" />
                            {s.points} pts
                          </Badge>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <IconBtn
                            label={`Edit ${s.name}`}
                            onClick={() =>
                              setEditingSubj({ id: s.id, name: s.name, points: String(s.points) })
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </IconBtn>
                          <IconBtn
                            label={`Delete ${s.name}`}
                            tone="danger"
                            onClick={() => setSubjects(subjects.filter((x) => x.id !== s.id))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconBtn>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Section>
        </div>

        {/* Summary + actions */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold text-neutral-900">Game summary</h2>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            <Stat label="Teams" value={teams.length} />
            <Stat label="Subjects" value={subjects.length} />
            <Stat label="Possible points" value={totalPoints} accent />
          </dl>

          <div className="mt-6 flex flex-col gap-3 border-t border-neutral-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-neutral-500" role="status" aria-live="polite">
              {notice ||
                startHint ||
                (isDirty ? "You have unsaved changes." : "Setup is saved and ready.")}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={handleSave}
                disabled={!isDirty}
                className="border-[#1f7550] bg-white text-[#17603f] hover:bg-[#1f7550]/10 hover:text-[#17603f]"
              >
                <Save className="mr-2 h-4 w-4" />
                Save Setup
              </Button>
              <Button
                onClick={handleStart}
                disabled={!canStart}
                className="grad-btn text-white disabled:bg-neutral-300 disabled:text-neutral-500"
              >
                <Play className="mr-2 h-4 w-4" />
                Start Competition
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ---------- Small presentational helpers ---------- */

function Section({ icon, title, count, description, children }) {
  return (
    <section className="rounded-2xl border border-neutral-200 bg-white/70 p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg grad-emerald text-white">
            {icon}
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight text-neutral-900">{title}</h2>
            <p className="text-xs text-neutral-500">{description}</p>
          </div>
        </div>
        <span className="rounded-full bg-[#F4F3ED] px-2.5 py-0.5 text-sm font-medium text-neutral-600">
          {count}
        </span>
      </div>
      {children}
    </section>
  );
}

function AddButton({ label }) {
  return (
    <Button type="submit" className="shrink-0 grad-btn text-white">
      <Plus className="mr-1 h-4 w-4" />
      <span className="sr-only sm:not-sr-only">{label.split(" ")[0]}</span>
    </Button>
  );
}

function IconBtn({ label, onClick, tone, children }) {
  const tones = {
    primary: "grad-btn text-white hover:text-white",
    danger: "text-neutral-500 hover:bg-red-50 hover:text-red-600",
    default: "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800",
  };
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`h-9 w-9 shrink-0 ${tones[tone || "default"]}`}
    >
      {children}
    </Button>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="text-sm text-red-600" role="alert">
      {message}
    </p>
  );
}

function Empty({ text }) {
  return (
    <li className="flex items-center gap-2 rounded-xl border border-dashed border-neutral-300 px-4 py-6 text-sm text-neutral-500">
      <Flag className="h-4 w-4 shrink-0 text-neutral-400" />
      {text}
    </li>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div
      className={`rounded-xl border p-3 sm:p-4 ${
        accent ? "border-transparent grad-emerald text-white" : "border-neutral-200 bg-[#F4F3ED]"
      }`}
    >
      <dt className={`text-xs sm:text-sm ${accent ? "text-white/90" : "text-neutral-500"}`}>
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">{value}</dd>
    </div>
  );
}
  


