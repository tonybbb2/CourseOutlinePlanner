import { useEffect, useMemo, useState } from "react";
import type { AppPageProps } from "../App";
import { listCourses, type BackendCourse } from "../api";
import { AppShell } from "../components/AppShell";
import { ghostButton, pill, primaryButton, softPill } from "../ui";

function courseLabel(course: BackendCourse) {
  return course.code || course.name || "Untitled course";
}

export function DashboardPage(props: AppPageProps) {
  const [courses, setCourses] = useState<BackendCourse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "review" | "synced">("all");

  useEffect(() => {
    (async () => {
      try {
        setCourses(await listCourses());
        setError(null);
      } catch (err: any) {
        setError(err?.message ?? "Could not load courses");
      }
    })();
  }, [props.coursesVersion]);

  const totalEvents = courses.reduce((sum, course) => sum + course.events.length, 0);
  const reviewedCourses = courses.filter((course) => course.reviewed).length;
  const nextEvent = useMemo(
    () =>
      courses
        .flatMap((course) => course.events.map((event) => ({ ...event, course })))
        .filter((event) => new Date(event.start).getTime() >= Date.now())
        .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())[0],
    [courses]
  );
  const visibleCourses = courses.filter((course) => {
    const haystack = `${course.code ?? ""} ${course.name ?? ""} ${course.term ?? ""}`.toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase().trim());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "review" && !course.reviewed) ||
      (statusFilter === "synced" && course.synced);
    return matchesQuery && matchesStatus;
  });

  const formatEventDate = (value: string) =>
    new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));

  return (
    <AppShell navigate={props.navigate} planStatus={props.planStatus}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="m-0 text-xs font-black uppercase tracking-[0.2em] text-orange-600">
            Dashboard
          </p>
          <h1 className="m-0 mt-1 text-4xl font-black tracking-tight text-black">
            Semester workspace
          </h1>
        </div>
        <button
          type="button"
          className={primaryButton}
          onClick={() => props.navigate("/upload")}
        >
          Upload syllabus
        </button>
      </div>

      <section className="grid gap-4 md:grid-cols-4">
        <div className="ai-panel rounded-2xl p-5">
          <p className="m-0 text-sm font-black uppercase tracking-[0.12em] text-orange-600">Courses</p>
          <p className="m-0 mt-2 text-5xl font-black text-black">{courses.length}</p>
        </div>
        <div className="ai-panel rounded-2xl p-5">
          <p className="m-0 text-sm font-black uppercase tracking-[0.12em] text-orange-600">Detected events</p>
          <p className="m-0 mt-2 text-5xl font-black text-black">{totalEvents}</p>
        </div>
        <div className="ai-panel rounded-2xl p-5">
          <p className="m-0 text-sm font-black uppercase tracking-[0.12em] text-orange-600">Reviewed courses</p>
          <p className="m-0 mt-2 text-5xl font-black text-black">{reviewedCourses}</p>
        </div>
        <div className="ai-panel rounded-2xl p-5">
          <p className="m-0 text-sm font-black uppercase tracking-[0.12em] text-orange-600">Next up</p>
          {nextEvent ? (
            <>
              <p className="m-0 mt-2 truncate text-lg font-black text-black">{nextEvent.title}</p>
              <p className="m-0 mt-1 text-sm font-bold text-zinc-600">{formatEventDate(nextEvent.start)}</p>
            </>
          ) : (
            <p className="m-0 mt-2 text-sm font-bold text-zinc-600">Your upcoming events will appear here.</p>
          )}
        </div>
      </section>

      <section className="ai-panel mt-6 overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-black px-5 py-4">
          <div>
            <h2 className="m-0 text-xl font-black text-black">Courses</h2>
            <p className="m-0 mt-1 text-sm font-bold text-zinc-600">{visibleCourses.length} of {courses.length} courses shown</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={pill}>{props.authStatus.connected ? "Calendar connected" : "Calendar not connected"}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b-[3px] border-black bg-orange-50 px-5 py-4 sm:flex-row">
          <label className="flex-1">
            <span className="sr-only">Search courses</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by course code or name" className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-sm font-bold outline-none focus:ring-4 focus:ring-orange-300" />
          </label>
          <label>
            <span className="sr-only">Filter courses</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="w-full rounded-xl border-2 border-black bg-white px-3 py-2 text-sm font-bold outline-none focus:ring-4 focus:ring-orange-300 sm:w-auto">
              <option value="all">All courses</option>
              <option value="review">Needs review</option>
              <option value="synced">Synced</option>
            </select>
          </label>
        </div>

        {error && <p className="px-5 py-4 text-sm font-bold text-orange-700">{error}</p>}

        {!courses.length && !error ? (
          <div className="px-5 py-8 text-sm font-bold text-zinc-700">
            No courses yet. Upload a syllabus to start building your semester.
          </div>
        ) : (
          <div className="divide-y-[3px] divide-black">
            {visibleCourses.map((course) => (
              <div
                key={course.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
              >
                <div>
                  <h3 className="m-0 text-base font-black text-black">
                    {courseLabel(course)}
                  </h3>
                  <p className="m-0 mt-1 text-sm font-bold text-zinc-600">
                    {course.term || "No term detected"} - {course.events.length} events
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={softPill}>
                    {course.reviewed ? "Reviewed" : "Needs review"}
                  </span>
                  <span className={softPill}>
                    {course.synced ? "Synced" : "Not synced"}
                  </span>
                  <button
                    type="button"
                    className={ghostButton}
                    onClick={() => props.navigate(`/courses/${course.id}/review`)}
                  >
                    Review
                  </button>
                </div>
              </div>
            ))}
            {!visibleCourses.length && <div className="px-5 py-8 text-sm font-bold text-zinc-700">No courses match that filter.</div>}
          </div>
        )}
      </section>
    </AppShell>
  );
}
