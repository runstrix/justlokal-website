import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Reorder, useDragControls } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowDown, ArrowUp, Check, GripVertical, Loader2, LogOut, Plus, Star, Trash2, X } from "lucide-react";

import { applySettings, currentSettings, setCatalogSettings, type CatalogSettings } from "@/data/catalog";
import { lanyardDesigns } from "@/data/lanyard-designs";
import { designImage } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * Owner-only page at /admin (not linked anywhere, hidden from search) to manage
 * the gallery: add / rename / reorder categories, rename designs, move them
 * between categories, choose homepage designs and sort the display order.
 * The server checks the password again on every save.
 */

const SESSION_KEY = "jl-admin-pass";
// The static preview has no server, so saving is simulated there.
const DEMO = import.meta.env.VITE_ROUTER === "hash";

interface Row {
  id: string;
  name: string;
  category: string;
  featured: boolean;
  image: string;
}
interface Draft {
  categories: string[];
  rows: Row[];
}

function draftFrom(settings: CatalogSettings): Draft {
  const c = applySettings(settings);
  return {
    categories: [...c.categories],
    rows: c.designs.map((d) => ({ id: d.id, name: d.name, category: d.category, featured: d.featured, image: d.image })),
  };
}

/** Only store what differs from the built-in list, so repo edits still show through. */
function settingsFrom(draft: Draft): CatalogSettings {
  const base = new Map(lanyardDesigns.map((d) => [d.id, d]));
  const designs: NonNullable<CatalogSettings["designs"]> = {};
  for (const r of draft.rows) {
    const b = base.get(r.id);
    const e: { name?: string; category?: string; featured?: boolean } = {};
    if (!b || r.name !== b.name) e.name = r.name;
    if (!b || r.category !== b.category) e.category = r.category;
    if (!b || r.featured !== b.featured) e.featured = r.featured;
    if (Object.keys(e).length) designs[r.id] = e;
  }
  return { categories: draft.categories, order: draft.rows.map((r) => r.id), designs };
}

async function callCatalog(payload: Record<string, unknown>) {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 600));
    if (payload.password !== "demo")
      return { ok: false, status: 401, data: { error: "Wrong password. (Preview: use “demo”)" } };
    return { ok: true, status: 200, data: { ok: true, settings: (payload.settings as CatalogSettings) ?? currentSettings() } };
  }
  const res = await fetch("/api/catalog", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({ error: "Server error." }));
  return { ok: res.ok, status: res.status, data };
}

const fieldLabel = "text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase";
const inputBase =
  "h-11 w-full min-w-0 rounded-[3px] border border-border bg-surface px-3 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring/40";
const primaryBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-[3px] bg-foreground px-5 text-sm font-semibold text-background outline-none transition-colors hover:bg-brand hover:text-white focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";
const ghostBtn =
  "inline-flex h-11 items-center justify-center gap-2 rounded-[3px] px-4 text-sm font-semibold text-muted-foreground ring-1 ring-border outline-none ring-inset transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";
const iconBtn =
  "grid size-9 shrink-0 place-items-center rounded-[3px] text-muted-foreground outline-none transition-colors hover:bg-surface hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25";

export default function AdminPage() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(SESSION_KEY) ?? "");
  const [saved, setSaved] = useState<CatalogSettings | null>(null);

  useEffect(() => {
    document.title = "Admin — JustLokal";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  // Re-open an existing session without asking for the password again.
  useEffect(() => {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (!stored) return;
    let alive = true;
    callCatalog({ password: stored })
      .then((r) => {
        if (!alive) return;
        if (r.ok) setSaved(r.data.settings ?? {});
        else sessionStorage.removeItem(SESSION_KEY);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setPassword("");
    setSaved(null);
  };

  return (
    <section aria-labelledby="admin-title" className="mx-auto max-w-4xl px-5 pt-12 pb-40 sm:px-8 sm:pt-20">
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
            Admin
          </p>
          <h1 id="admin-title" className="mt-5 text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.04em]">
            Manage gallery
          </h1>
        </div>
        {saved && (
          <button type="button" onClick={logout} className="mt-1 inline-flex h-10 shrink-0 items-center gap-2 rounded-[3px] px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </button>
        )}
      </div>

      {saved ? (
        <Manager
          password={password || sessionStorage.getItem(SESSION_KEY) || ""}
          saved={saved}
          onSaved={setSaved}
          onUnauthorized={logout}
        />
      ) : (
        <LoginForm
          password={password}
          setPassword={setPassword}
          onSuccess={(s) => {
            sessionStorage.setItem(SESSION_KEY, password);
            setSaved(s);
          }}
        />
      )}
    </section>
  );
}

function LoginForm({
  password,
  setPassword,
  onSuccess,
}: {
  password: string;
  setPassword: (v: string) => void;
  onSuccess: (settings: CatalogSettings) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setError("");
    try {
      const r = await callCatalog({ password });
      if (r.ok) onSuccess(r.data.settings ?? {});
      else setError(r.data.error ?? "Could not sign in.");
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-12 max-w-md border-t border-border pt-10">
      <label htmlFor="admin-pass" className={fieldLabel}>
        Password
      </label>
      <input
        id="admin-pass"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={cn(inputBase, "mt-3 h-12")}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "admin-pass-error" : undefined}
        autoFocus
      />
      {error && (
        <p id="admin-pass-error" role="alert" className="mt-3 text-sm font-medium text-brand">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !password} className={cn(primaryBtn, "mt-6 h-12 w-full sm:w-auto")}>
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Sign in
      </button>
    </form>
  );
}

function Manager({
  password,
  saved,
  onSaved,
  onUnauthorized,
}: {
  password: string;
  saved: CatalogSettings;
  onSaved: (s: CatalogSettings) => void;
  onUnauthorized: () => void;
}) {
  const initial = useMemo(() => draftFrom(saved), [saved]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [filter, setFilter] = useState<string>("All");
  const [newCat, setNewCat] = useState("");
  const [catError, setCatError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justSaved, setJustSaved] = useState(false);
  const [zoom, setZoom] = useState<Row | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of draft.rows) m.set(r.category, (m.get(r.category) ?? 0) + 1);
    return m;
  }, [draft.rows]);

  const update = (fn: (d: Draft) => Draft) => {
    setJustSaved(false);
    setDraft((d) => fn(d));
  };

  // ── categories ──
  const addCategory = (e: FormEvent) => {
    e.preventDefault();
    const name = newCat.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!name) return;
    if (name.toLowerCase() === "all" || draft.categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      setCatError(`"${name}" already exists.`);
      return;
    }
    setCatError("");
    setNewCat("");
    update((d) => ({ ...d, categories: [...d.categories, name] }));
  };

  const renameCategory = (i: number, value: string) =>
    update((d) => {
      const old = d.categories[i];
      const name = value.slice(0, 40);
      return {
        categories: d.categories.map((c, j) => (j === i ? name : c)),
        rows: d.rows.map((r) => (r.category === old ? { ...r, category: name } : r)),
      };
    });

  const moveCategory = (i: number, dir: -1 | 1) =>
    update((d) => {
      const cats = [...d.categories];
      [cats[i], cats[i + dir]] = [cats[i + dir], cats[i]];
      return { ...d, categories: cats };
    });

  const deleteCategory = (i: number) =>
    update((d) => ({ ...d, categories: d.categories.filter((_, j) => j !== i) }));

  // ── designs ──
  const visible = filter === "All" ? draft.rows : draft.rows.filter((r) => r.category === filter);

  const editRow = (id: string, patch: Partial<Row>) =>
    update((d) => ({ ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  /** Put the reordered visible rows back into the slots they occupied in the full list. */
  const reorderVisible = (next: Row[]) =>
    update((d) => {
      const ids = new Set(next.map((r) => r.id));
      let k = 0;
      return { ...d, rows: d.rows.map((r) => (ids.has(r.id) ? next[k++] : r)) };
    });

  const moveRow = (index: number, dir: -1 | 1) => {
    const next = [...visible];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    reorderVisible(next);
  };

  // ── save ──
  const problems = [
    ...draft.categories.filter((c) => !c.trim()).map(() => "A category has no name."),
    ...draft.categories
      .filter((c, i) => draft.categories.findIndex((x) => x.trim().toLowerCase() === c.trim().toLowerCase()) !== i)
      .map((c) => `Category "${c.trim()}" is listed twice.`),
    ...draft.categories.filter((c) => c.trim().toLowerCase() === "all").map(() => '"All" can\'t be used as a category name.'),
    ...draft.rows.filter((r) => !r.name.trim()).map((r) => `${r.id} has no name.`),
    ...draft.rows.filter((r) => !draft.categories.includes(r.category)).map((r) => `${r.id} needs a category.`),
  ];

  const save = async () => {
    if (problems.length) {
      setError(problems[0]);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const settings = settingsFrom({
        categories: draft.categories.map((c) => c.trim()),
        rows: draft.rows.map((r) => ({ ...r, name: r.name.trim(), category: r.category.trim() })),
      });
      const r = await callCatalog({ password, settings });
      if (r.status === 401) return onUnauthorized();
      if (!r.ok) return setError(r.data.error ?? "Could not save.");
      const savedSettings = r.data.settings as CatalogSettings;
      setCatalogSettings(savedSettings);
      onSaved(savedSettings);
      setDraft(draftFrom(savedSettings));
      setJustSaved(true);
    } catch {
      setError("No connection. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-12 grid gap-16 border-t border-border pt-10">
      {/* Categories */}
      <section aria-labelledby="cat-title">
        <h2 id="cat-title" className="text-xl font-semibold tracking-[-0.02em]">
          Categories
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">This order is the order of the filter buttons in the gallery.</p>

        <ul className="mt-6 divide-y divide-border border-y border-border">
          {draft.categories.map((c, i) => {
            const n = counts.get(c) ?? 0;
            return (
              <li key={i} className="flex items-center gap-2 py-2.5">
                <input
                  aria-label={`Category name ${i + 1}`}
                  value={c}
                  onChange={(e) => renameCategory(i, e.target.value)}
                  className={cn(inputBase, "flex-1")}
                />
                <span className="w-[4.5rem] shrink-0 text-right text-sm text-muted-foreground tabular-nums">{n} {n === 1 ? "design" : "designs"}</span>
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => moveCategory(i, -1)} className={iconBtn}>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Move down"
                  disabled={i === draft.categories.length - 1}
                  onClick={() => moveCategory(i, 1)}
                  className={iconBtn}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete category ${c}`}
                  title={n ? "Move its designs to another category first" : "Delete"}
                  disabled={n > 0 || draft.categories.length === 1}
                  onClick={() => deleteCategory(i)}
                  className={cn(iconBtn, "hover:text-brand")}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        <form onSubmit={addCategory} className="mt-4 flex gap-2">
          <input
            aria-label="New category name"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="New category, e.g. Sports"
            maxLength={40}
            className={cn(inputBase, "flex-1")}
          />
          <button type="submit" disabled={!newCat.trim()} className={ghostBtn}>
            <Plus className="size-4" aria-hidden="true" />
            Add
          </button>
        </form>
        {catError && (
          <p role="alert" className="mt-2 text-sm font-medium text-brand">
            {catError}
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">A category can only be deleted when it has no designs.</p>
      </section>

      {/* Designs */}
      <section aria-labelledby="designs-title">
        <h2 id="designs-title" className="text-xl font-semibold tracking-[-0.02em]">
          Designs
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Edit names and categories, tap <Star className="inline size-3.5 -translate-y-px" aria-label="star" /> to show a
          design on the homepage, and use the arrows (or drag, on a computer) to change the order. Tap a picture to view it
          larger.
        </p>

        <div role="group" aria-label="Filter by category" className="mt-6 flex flex-wrap gap-1.5">
          {["All", ...draft.categories].map((c) => {
            const active = filter === c;
            const n = c === "All" ? draft.rows.length : (counts.get(c) ?? 0);
            return (
              <button
                key={c || "(kosong)"}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(c)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-[3px] px-3.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "bg-foreground text-background" : "text-muted-foreground ring-1 ring-border ring-inset hover:text-foreground",
                )}
              >
                {c === "All" ? "All" : c || "(no name)"}
                <span className={cn("text-xs tabular-nums", active ? "text-background/60" : "text-foreground/35")}>{n}</span>
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <p className="mt-8 border-y border-border py-10 text-center text-sm text-muted-foreground">
            No designs in this category yet. Move designs here from the “All” tab.
          </p>
        ) : (
          <Reorder.Group axis="y" values={visible} onReorder={reorderVisible} className="mt-6 divide-y divide-border border-y border-border">
            {visible.map((r, i) => (
              <DesignRow
                key={r.id}
                row={r}
                index={i}
                last={i === visible.length - 1}
                categories={draft.categories}
                onEdit={(patch) => editRow(r.id, patch)}
                onMove={(dir) => moveRow(i, dir)}
                onZoom={() => setZoom(r)}
              />
            ))}
          </Reorder.Group>
        )}
      </section>

      <ImagePreview row={zoom} onClose={() => setZoom(null)} />

      {/* Save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <p className="min-w-0 text-sm" role="status">
            {error ? (
              <span className="font-medium text-brand">{error}</span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-2 font-medium">
                <Check className="size-4 text-brand" aria-hidden="true" />
                {DEMO ? "Saved (preview only)." : "Saved. Visitors will see it within about a minute."}
              </span>
            ) : dirty ? (
              <span className="text-muted-foreground">You have unsaved changes.</span>
            ) : (
              <span className="text-muted-foreground">
                No changes. <Link to="/gallery" className="underline underline-offset-4 hover:text-foreground">View gallery</Link>
              </span>
            )}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!dirty || busy}
              onClick={() => {
                setDraft(initial);
                setError("");
              }}
              className={ghostBtn}
            >
              Cancel
            </button>
            <button type="button" disabled={!dirty || busy} onClick={save} className={primaryBtn}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DesignRow({
  row,
  index,
  last,
  categories,
  onEdit,
  onMove,
  onZoom,
}: {
  row: Row;
  index: number;
  last: boolean;
  categories: string[];
  onEdit: (patch: Partial<Row>) => void;
  onMove: (dir: -1 | 1) => void;
  onZoom: () => void;
}) {
  const controls = useDragControls();
  const img = designImage(row.image, 480);
  const missing = !categories.includes(row.category);
  return (
    <Reorder.Item value={row} dragListener={false} dragControls={controls} className="relative bg-background">
      <div className="flex items-center gap-3 py-3">
        <button
          type="button"
          aria-label={`Drag to reorder ${row.id}`}
          onPointerDown={(e) => controls.start(e)}
          className={cn(iconBtn, "hidden cursor-grab touch-none active:cursor-grabbing sm:grid")}
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onZoom}
          aria-label={`View ${row.id} larger`}
          className="group relative shrink-0 cursor-zoom-in overflow-hidden rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src={img.src}
            srcSet={img.srcSet}
            sizes="80px"
            alt=""
            loading="lazy"
            className="size-16 object-cover transition-transform duration-300 group-hover:scale-105 sm:size-20"
          />
        </button>
        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_11rem]">
          <span className="text-xs font-semibold text-muted-foreground tabular-nums sm:hidden">{row.id}</span>
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden w-11 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums sm:block">{row.id}</span>
            <input
              aria-label={`Name of ${row.id}`}
              value={row.name}
              maxLength={40}
              onChange={(e) => onEdit({ name: e.target.value })}
              className={inputBase}
            />
          </div>
          <select
            aria-label={`Category of ${row.id}`}
            value={missing ? "" : row.category}
            onChange={(e) => onEdit({ category: e.target.value })}
            className={cn(inputBase, "pr-2", missing && "border-brand text-brand")}
          >
            {missing && <option value="">Choose a category…</option>}
            {categories.map((c, i) => (
              <option key={i} value={c}>
                {c || "(no name)"}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          aria-label={row.featured ? `Remove ${row.id} from the homepage` : `Show ${row.id} on the homepage`}
          aria-pressed={row.featured}
          onClick={() => onEdit({ featured: !row.featured })}
          className={cn(iconBtn, row.featured && "text-brand hover:text-brand")}
        >
          <Star className={cn("size-4", row.featured && "fill-current")} aria-hidden="true" />
        </button>
        <div className="flex flex-col">
          <button type="button" aria-label={`Move ${row.id} up`} disabled={index === 0} onClick={() => onMove(-1)} className={cn(iconBtn, "h-7")}>
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Move ${row.id} down`} disabled={last} onClick={() => onMove(1)} className={cn(iconBtn, "h-7")}>
            <ArrowDown className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Reorder.Item>
  );
}

function ImagePreview({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const img = row ? designImage(row.image, 1600) : null;
  return (
    <Dialog.Root open={row !== null} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0e0e0e]" />
        <Dialog.Content
          onClick={onClose}
          className="fixed inset-0 z-50 flex cursor-zoom-out flex-col items-center justify-center gap-4 p-4 outline-none sm:p-10"
        >
          <Dialog.Title className="sr-only">{row ? `${row.id} — ${row.name}` : "Preview"}</Dialog.Title>
          <Dialog.Description className="sr-only">Tap anywhere or press Esc to close.</Dialog.Description>
          {img && (
            <img
              src={img.src}
              srcSet={img.srcSet}
              sizes="min(90vw, 80vh)"
              alt={row?.name ?? ""}
              className="max-h-[80dvh] w-auto max-w-full rounded-[3px] object-contain"
            />
          )}
          {row && (
            <p className="text-sm">
              <span className="font-semibold">{row.name}</span>
              <span className="ml-2 text-muted-foreground tabular-nums">{row.id}</span>
            </p>
          )}
          <Dialog.Close
            aria-label="Close"
            className="absolute top-4 right-4 grid size-11 place-items-center rounded-[3px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-5" aria-hidden="true" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
