import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Reorder, useDragControls } from "framer-motion";
import { ArrowDown, ArrowUp, Check, GripVertical, Loader2, LogOut, Plus, Star, Trash2 } from "lucide-react";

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
      return { ok: false, status: 401, data: { error: "Kata laluan salah. (Preview: guna “demo”)" } };
    return { ok: true, status: 200, data: { ok: true, settings: (payload.settings as CatalogSettings) ?? currentSettings() } };
  }
  const res = await fetch("/api/catalog", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({ error: "Ralat pelayan." }));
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
            Urus gallery
          </h1>
        </div>
        {saved && (
          <button type="button" onClick={logout} className="mt-1 inline-flex h-10 shrink-0 items-center gap-2 rounded-[3px] px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <LogOut className="size-4" aria-hidden="true" />
            Log keluar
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
      else setError(r.data.error ?? "Tidak berjaya.");
    } catch {
      setError("Tiada sambungan. Cuba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-12 max-w-md border-t border-border pt-10">
      <label htmlFor="admin-pass" className={fieldLabel}>
        Kata laluan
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
        Masuk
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
      setCatError(`"${name}" sudah ada.`);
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
    ...draft.categories.filter((c) => !c.trim()).map(() => "Ada kategori tanpa nama."),
    ...draft.categories
      .filter((c, i) => draft.categories.findIndex((x) => x.trim().toLowerCase() === c.trim().toLowerCase()) !== i)
      .map((c) => `Kategori "${c.trim()}" berulang.`),
    ...draft.categories.filter((c) => c.trim().toLowerCase() === "all").map(() => 'Nama kategori "All" tidak dibenarkan.'),
    ...draft.rows.filter((r) => !r.name.trim()).map((r) => `${r.id} tiada nama.`),
    ...draft.rows.filter((r) => !draft.categories.includes(r.category)).map((r) => `${r.id} belum ada kategori.`),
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
      if (!r.ok) return setError(r.data.error ?? "Gagal simpan.");
      const savedSettings = r.data.settings as CatalogSettings;
      setCatalogSettings(savedSettings);
      onSaved(savedSettings);
      setDraft(draftFrom(savedSettings));
      setJustSaved(true);
    } catch {
      setError("Tiada sambungan. Cuba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-12 grid gap-16 border-t border-border pt-10">
      {/* Categories */}
      <section aria-labelledby="cat-title">
        <h2 id="cat-title" className="text-xl font-semibold tracking-[-0.02em]">
          Kategori
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">Susunan di sini ialah susunan butang tapis di gallery.</p>

        <ul className="mt-6 divide-y divide-border border-y border-border">
          {draft.categories.map((c, i) => {
            const n = counts.get(c) ?? 0;
            return (
              <li key={i} className="flex items-center gap-2 py-2.5">
                <input
                  aria-label={`Nama kategori ${i + 1}`}
                  value={c}
                  onChange={(e) => renameCategory(i, e.target.value)}
                  className={cn(inputBase, "flex-1")}
                />
                <span className="w-16 shrink-0 text-right text-sm text-muted-foreground tabular-nums">{n} design</span>
                <button type="button" aria-label="Naik" disabled={i === 0} onClick={() => moveCategory(i, -1)} className={iconBtn}>
                  <ArrowUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Turun"
                  disabled={i === draft.categories.length - 1}
                  onClick={() => moveCategory(i, 1)}
                  className={iconBtn}
                >
                  <ArrowDown className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Padam kategori ${c}`}
                  title={n ? "Pindahkan design ke kategori lain dahulu" : "Padam"}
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
            aria-label="Nama kategori baru"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            placeholder="Kategori baru, contoh: Sukan"
            maxLength={40}
            className={cn(inputBase, "flex-1")}
          />
          <button type="submit" disabled={!newCat.trim()} className={ghostBtn}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah
          </button>
        </form>
        {catError && (
          <p role="alert" className="mt-2 text-sm font-medium text-brand">
            {catError}
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">Kategori hanya boleh dipadam bila tiada design di dalamnya.</p>
      </section>

      {/* Designs */}
      <section aria-labelledby="designs-title">
        <h2 id="designs-title" className="text-xl font-semibold tracking-[-0.02em]">
          Design
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Tukar nama dan kategori, tandakan <Star className="inline size-3.5 -translate-y-px" aria-label="bintang" /> untuk
          homepage, dan guna anak panah (atau seret, di komputer) untuk menyusun.
        </p>

        <div role="group" aria-label="Tapis ikut kategori" className="mt-6 flex flex-wrap gap-1.5">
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
                {c === "All" ? "Semua" : c || "(tanpa nama)"}
                <span className={cn("text-xs tabular-nums", active ? "text-background/60" : "text-foreground/35")}>{n}</span>
              </button>
            );
          })}
        </div>

        {visible.length === 0 ? (
          <p className="mt-8 border-y border-border py-10 text-center text-sm text-muted-foreground">
            Tiada design dalam kategori ini lagi. Pindahkan design ke sini dari tab “Semua”.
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
              />
            ))}
          </Reorder.Group>
        )}
      </section>

      {/* Save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <p className="min-w-0 text-sm" role="status">
            {error ? (
              <span className="font-medium text-brand">{error}</span>
            ) : justSaved ? (
              <span className="inline-flex items-center gap-2 font-medium">
                <Check className="size-4 text-brand" aria-hidden="true" />
                {DEMO ? "Disimpan (preview sahaja)." : "Disimpan. Pelawat nampak dalam ~1 minit."}
              </span>
            ) : dirty ? (
              <span className="text-muted-foreground">Ada perubahan belum disimpan.</span>
            ) : (
              <span className="text-muted-foreground">
                Tiada perubahan. <Link to="/gallery" className="underline underline-offset-4 hover:text-foreground">Lihat gallery</Link>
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
              Batal
            </button>
            <button type="button" disabled={!dirty || busy} onClick={save} className={primaryBtn}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              Simpan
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
}: {
  row: Row;
  index: number;
  last: boolean;
  categories: string[];
  onEdit: (patch: Partial<Row>) => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const controls = useDragControls();
  const img = designImage(row.image, 480);
  const missing = !categories.includes(row.category);
  return (
    <Reorder.Item value={row} dragListener={false} dragControls={controls} className="relative bg-background">
      <div className="flex items-center gap-3 py-3">
        <button
          type="button"
          aria-label={`Seret untuk susun ${row.id}`}
          onPointerDown={(e) => controls.start(e)}
          className={cn(iconBtn, "hidden cursor-grab touch-none active:cursor-grabbing sm:grid")}
        >
          <GripVertical className="size-4" aria-hidden="true" />
        </button>
        <img
          src={img.src}
          srcSet={img.srcSet}
          sizes="64px"
          alt=""
          loading="lazy"
          className="size-14 shrink-0 rounded-[3px] object-cover sm:size-16"
        />
        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_11rem]">
          <span className="text-xs font-semibold text-muted-foreground tabular-nums sm:hidden">{row.id}</span>
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden w-11 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums sm:block">{row.id}</span>
            <input
              aria-label={`Nama ${row.id}`}
              value={row.name}
              maxLength={40}
              onChange={(e) => onEdit({ name: e.target.value })}
              className={inputBase}
            />
          </div>
          <select
            aria-label={`Kategori ${row.id}`}
            value={missing ? "" : row.category}
            onChange={(e) => onEdit({ category: e.target.value })}
            className={cn(inputBase, "pr-2", missing && "border-brand text-brand")}
          >
            {missing && <option value="">Pilih kategori…</option>}
            {categories.map((c, i) => (
              <option key={i} value={c}>
                {c || "(tanpa nama)"}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          aria-label={row.featured ? `Buang ${row.id} dari homepage` : `Tunjuk ${row.id} di homepage`}
          aria-pressed={row.featured}
          onClick={() => onEdit({ featured: !row.featured })}
          className={cn(iconBtn, row.featured && "text-brand hover:text-brand")}
        >
          <Star className={cn("size-4", row.featured && "fill-current")} aria-hidden="true" />
        </button>
        <div className="flex flex-col">
          <button type="button" aria-label={`Naikkan ${row.id}`} disabled={index === 0} onClick={() => onMove(-1)} className={cn(iconBtn, "h-7")}>
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
          <button type="button" aria-label={`Turunkan ${row.id}`} disabled={last} onClick={() => onMove(1)} className={cn(iconBtn, "h-7")}>
            <ArrowDown className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </Reorder.Item>
  );
}
