import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Check, ImagePlus, Loader2, LogOut, RotateCcw, X } from "lucide-react";

import { categories, type LanyardCategory } from "@/data/lanyard-designs";
import { addUploadedDesign, staticMaxId } from "@/data/use-designs";
import { cn } from "@/lib/utils";

/**
 * Owner-only upload page at /admin (not linked anywhere, hidden from search).
 * Everything is checked again on the server in /api/upload — this page only
 * collects the image and details. Visitors without the password can't upload.
 */

const SESSION_KEY = "jl-admin-pass";
// The static preview has no server, so it simulates the upload instead.
const DEMO = import.meta.env.VITE_ROUTER === "hash";

const MAX_EDGE = 2400;

interface UploadResult {
  id: string;
  name: string;
  category: string;
  featured: boolean;
  autoBy: "ai" | "default" | null;
  image?: string;
  commitUrl?: string;
}

/** Resize in the browser so uploads stay well under the server's size limit. */
async function toJpegBase64(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  for (const [edge, quality] of [
    [MAX_EDGE, 0.9],
    [2000, 0.85],
    [1600, 0.82],
  ] as const) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", quality).split(",")[1];
    if (data.length < 3_200_000) return data; // ≈2.4 MB of JPEG
  }
  throw new Error("Gambar terlalu besar.");
}

async function callUpload(payload: Record<string, unknown>) {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 900));
    if (payload.password !== "demo") return { ok: false, status: 401, data: { error: "Kata laluan salah. (Preview: guna “demo”)" } };
    if (!("image" in payload)) return { ok: true, status: 200, data: { ok: true } };
    const nextNum = staticMaxId + 1;
    const id = `JL-${String(nextNum).padStart(2, "0")}`;
    return {
      ok: true,
      status: 200,
      data: {
        id,
        name: (payload.name as string) || "Rose Meridian",
        category: (payload.category as string) || "Batik",
        featured: payload.featured,
        autoBy: payload.name && payload.category ? null : "ai",
      },
    };
  }
  const res = await fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({ error: "Ralat pelayan." }));
  return { ok: res.ok, status: res.status, data };
}

const fieldLabel = "text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase";
const inputBase =
  "h-12 w-full rounded-[3px] border border-border bg-surface px-4 text-base text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-foreground/50 focus-visible:ring-2 focus-visible:ring-ring/40";
const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-[3px] bg-foreground px-6 text-sm font-semibold text-background outline-none transition-colors hover:bg-brand hover:text-white focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";

export default function AdminPage() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(SESSION_KEY) ?? "");
  const [authed, setAuthed] = useState(() => Boolean(sessionStorage.getItem(SESSION_KEY)));

  useEffect(() => {
    document.title = "Admin — JustLokal";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const logout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setPassword("");
    setAuthed(false);
  };

  return (
    <section aria-labelledby="admin-title" className="mx-auto max-w-2xl px-5 pt-12 pb-24 sm:px-8 sm:pt-20 sm:pb-32">
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
            Admin
          </p>
          <h1 id="admin-title" className="mt-5 text-[clamp(2rem,5vw,3.25rem)] leading-[1.05] font-semibold tracking-[-0.04em]">
            Upload design baru
          </h1>
        </div>
        {authed && (
          <button
            type="button"
            onClick={logout}
            className="mt-1 inline-flex h-10 shrink-0 items-center gap-2 rounded-[3px] px-3 whitespace-nowrap text-sm font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log keluar
          </button>
        )}
      </div>

      {authed ? (
        <UploadForm password={password} onUnauthorized={logout} />
      ) : (
        <LoginForm
          password={password}
          setPassword={setPassword}
          onSuccess={() => {
            sessionStorage.setItem(SESSION_KEY, password);
            setAuthed(true);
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
  onSuccess: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setError("");
    try {
      const r = await callUpload({ password });
      if (r.ok) onSuccess();
      else setError(r.data.error ?? "Tidak berjaya.");
    } catch {
      setError("Tiada sambungan. Cuba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-12 border-t border-border pt-10">
      <label htmlFor="admin-pass" className={fieldLabel}>
        Kata laluan
      </label>
      <input
        id="admin-pass"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={cn(inputBase, "mt-3")}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "admin-pass-error" : undefined}
        autoFocus
      />
      {error && (
        <p id="admin-pass-error" role="alert" className="mt-3 text-sm font-medium text-brand">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy || !password} className={cn(primaryBtn, "mt-6 w-full sm:w-auto")}>
        {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
        Masuk
      </button>
    </form>
  );
}

function UploadForm({ password, onUnauthorized }: { password: string; onUnauthorized: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [featured, setFeatured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const showPreview = (url: string) =>
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return url;
    });

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Sila pilih fail gambar (JPG, PNG atau WebP).");
      return;
    }
    setError("");
    setFile(f);
    showPreview(URL.createObjectURL(f));
  };

  const reset = () => {
    setFile(null);
    showPreview("");
    setName("");
    setCategory("");
    setFeatured(false);
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Sila pilih gambar dahulu.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const image = await toJpegBase64(file);
      const r = await callUpload({ password, image, name: name.trim(), category, featured, staticMax: staticMaxId });
      if (r.status === 401) {
        onUnauthorized();
        return;
      }
      if (!r.ok) setError(r.data.error ?? "Upload gagal.");
      else {
        const done = r.data as UploadResult;
        setResult(done);
        if (done.image) {
          addUploadedDesign({
            id: done.id,
            name: done.name,
            category: done.category as LanyardCategory,
            image: done.image,
            featured: done.featured,
          });
        }
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Upload gagal. Cuba lagi.");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <div className="mt-12 border-t border-border pt-10" role="status">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-[3px] bg-brand text-white">
            <Check className="size-5" aria-hidden="true" />
          </span>
          <p className="text-lg font-semibold">Berjaya ditambah</p>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-[160px_1fr]">
          {preview && <img src={preview} alt="" className="aspect-square w-40 rounded-[3px] object-cover" />}
          <dl className="grid grid-cols-[auto_1fr] content-start gap-x-6 gap-y-3 text-sm">
            <dt className="text-muted-foreground">Kod</dt>
            <dd className="font-semibold tabular-nums">{result.id}</dd>
            <dt className="text-muted-foreground">Nama</dt>
            <dd className="font-semibold">{result.name}</dd>
            <dt className="text-muted-foreground">Kategori</dt>
            <dd className="font-semibold">{result.category}</dd>
            <dt className="text-muted-foreground">Featured</dt>
            <dd className="font-semibold">{result.featured ? "Ya" : "Tidak"}</dd>
          </dl>
        </div>
        {result.autoBy && (
          <p className="mt-6 text-sm text-muted-foreground">
            {result.autoBy === "ai"
              ? "Nama / kategori yang kosong dipilih secara automatik berdasarkan gambar."
              : "Nama / kategori yang kosong diisi dengan nilai lalai. Boleh tukar kemudian."}
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          {DEMO
            ? "Ini preview sahaja — tiada apa yang dihantar."
            : "Design ini dah ada di gallery. Pelawat lain akan nampak dalam masa kira-kira satu minit."}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className={primaryBtn}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Upload satu lagi
          </button>
          <Link
            to="/gallery"
            className="inline-flex h-12 items-center rounded-[3px] px-5 text-sm font-semibold text-foreground ring-1 ring-border outline-none ring-inset hover:bg-surface focus-visible:ring-2 focus-visible:ring-ring"
          >
            Lihat gallery
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-12 grid gap-10 border-t border-border pt-10">
      {/* Image */}
      <div>
        <p className={fieldLabel} id="img-label">
          Gambar design
        </p>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "relative mt-3 overflow-hidden rounded-[3px] border border-dashed transition-colors",
            dragging ? "border-brand bg-brand/5" : "border-border bg-surface",
          )}
        >
          {preview ? (
            <div className="flex items-center gap-5 p-4">
              <img src={preview} alt="Pratonton design" className="size-28 shrink-0 rounded-[3px] object-cover sm:size-36" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{file?.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : ""}
                </p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-3 text-sm font-semibold text-foreground underline underline-offset-4 outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Tukar gambar
                </button>
              </div>
              <button
                type="button"
                onClick={reset}
                aria-label="Buang gambar"
                className="grid size-10 shrink-0 place-items-center rounded-[3px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              aria-labelledby="img-label"
              className="flex w-full flex-col items-center justify-center gap-3 px-6 py-14 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <ImagePlus className="size-7 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm font-semibold">Tekan untuk pilih gambar</span>
              <span className="text-sm text-muted-foreground">atau tarik & lepas di sini · JPG, PNG, WebP</span>
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </div>
      </div>

      {/* Name */}
      <div>
        <label htmlFor="design-name" className={fieldLabel}>
          Nama <span className="font-medium tracking-normal normal-case">(tak wajib)</span>
        </label>
        <input
          id="design-name"
          type="text"
          maxLength={40}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Kosongkan, saya pilihkan"
          className={cn(inputBase, "mt-3")}
        />
      </div>

      {/* Category */}
      <fieldset>
        <legend className={fieldLabel}>
          Kategori <span className="font-medium tracking-normal normal-case">(tak wajib)</span>
        </legend>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[{ value: "", label: "Auto" }, ...categories.map((c) => ({ value: c, label: c }))].map((opt) => {
            const active = category === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(opt.value)}
                className={cn(
                  "inline-flex h-10 items-center rounded-[3px] px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "bg-foreground text-background" : "text-muted-foreground ring-1 ring-border ring-inset hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Featured */}
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={featured}
          onChange={(e) => setFeatured(e.target.checked)}
          className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]"
        />
        <span>
          <span className="block text-sm font-semibold">Tunjuk di homepage (Featured)</span>
          <span className="mt-1 block text-sm text-muted-foreground">Design ini akan muncul dalam carousel utama.</span>
        </span>
      </label>

      <div className="border-t border-border pt-8">
        {error && (
          <p role="alert" className="mb-4 text-sm font-medium text-brand">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || !file} className={cn(primaryBtn, "w-full sm:w-auto")}>
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {busy ? "Sedang upload…" : "Upload design"}
        </button>
        <p className="mt-4 text-sm text-muted-foreground">
          Kod design (contoh JL-32) diberi secara automatik.
        </p>
      </div>
    </form>
  );
}
