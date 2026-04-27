import { listFeatureModules, listSubjects } from "@/lib/server/app-repository";
import {
  listSupabaseFeatureModules,
  listSupabaseSubjects,
} from "@/lib/server/supabase-app-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [subjects, modules] = isSupabaseConfigured()
    ? await Promise.all([listSupabaseSubjects(), listSupabaseFeatureModules()])
    : [listSubjects(), listFeatureModules()];

  return (
    <main className="page-wrap py-8">
      <section className="glass-card rounded-[32px] p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
          Admin Catalog
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Subject and module model</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--muted)]">
          This page previews the admin-ready content model now stored in SQLite. It gives us a
          clean place to add subject-wise features later without redesigning the data layer.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-semibold tracking-tight">Subjects</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => (
            <article key={subject.id} className="glass-card rounded-[28px] p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-xl font-semibold tracking-tight">{subject.name}</h3>
                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[var(--primary-strong)]">
                  {subject.isPremium ? "Premium" : "Free"}
                </span>
              </div>
              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{subject.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-semibold tracking-tight">Feature Modules</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => (
            <article key={module.id} className="glass-card rounded-[28px] p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--primary-strong)]">
                {module.releaseStage}
              </p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight">{module.moduleName}</h3>
              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
                {module.adminNotes ?? "No admin notes yet."}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
