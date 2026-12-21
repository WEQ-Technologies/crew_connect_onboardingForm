"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";

export type Option = { id: string; name: string; group?: string; hint?: string };
type Row = { kind: "heading"; label: string; key: string } | { kind: "option"; opt: Option; key: string } | { kind: "add"; text: string; key: string };
const MAX_ROWS = 120;

type Common = {
  label: string; options: Option[]; placeholder?: string; invalid?: boolean; describedBy?: string; disabled?: boolean; emptyHint?: string;
  /** Lets people add a value that is not in the list (reported through onCustomChange). */
  allowCustom?: boolean; custom?: string[]; onCustomChange?: (v: string[]) => void; customLabel?: string;
};
type Props = Common & ({ multiple: true; value: string[]; onChange: (v: string[]) => void } | { multiple?: false; value: string; onChange: (v: string) => void });

/** Accessible searchable dropdown (ARIA 1.2 combobox with listbox). Multi mode shows removable tags. */
export function Combobox(p: Props) {
  const uid = useId(), listId = `${uid}-list`, wrap = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false), [q, setQ] = useState(""), [active, setActive] = useState(0);
  const multi = p.multiple === true;
  const selected = useMemo(() => new Set(multi ? (p.value as string[]) : p.value ? [p.value as string] : []), [multi, p.value]);
  const byId = useMemo(() => new Map(p.options.map((o) => [o.id, o])), [p.options]);
  const term = q.trim().toLowerCase();
  const typed = q.trim();
  const customs = p.custom ?? [];

  const { rows, total } = useMemo(() => {
    let matches = p.options;
    if (term) {
      const score = (o: Option) => { const n = o.name.toLowerCase(); return n === term ? 0 : n.startsWith(term) ? 1 : n.split(/[\s/&(),-]+/).some((w) => w.startsWith(term)) ? 2 : n.includes(term) || (o.group ?? "").toLowerCase().includes(term) ? 3 : 9; };
      matches = p.options.map((o) => [o, score(o)] as const).filter(([, s]) => s < 9).sort((a, b) => a[1] - b[1] || a[0].name.localeCompare(b[0].name)).map(([o]) => o);
    }
    const out: Row[] = [];
    const canAdd = !!p.allowCustom && typed.length >= 2 && typed.length <= 60 && !p.options.some((o) => o.name.toLowerCase() === term) && !customs.some((c) => c.toLowerCase() === term);
    let last = "";
    matches.slice(0, MAX_ROWS).forEach((o) => {
      if (!term && o.group && o.group !== last) { out.push({ kind: "heading", label: o.group, key: `h-${o.group}` }); last = o.group; }
      out.push({ kind: "option", opt: o, key: o.id });
    });
    // "Add" goes last so Enter picks the best match, not the custom value.
    if (canAdd) out.push({ kind: "add", text: typed, key: "add" });
    return { rows: out, total: matches.length };
  }, [p.options, term, typed, p.allowCustom, customs]);

  const selectable = useMemo(() => rows.map((r, i) => (r.kind === "heading" ? -1 : i)).filter((i) => i >= 0), [rows]);
  const activeRow = selectable[Math.min(active, Math.max(selectable.length - 1, 0))] ?? -1;

  useEffect(() => { setActive(0); }, [term, open]);
  useEffect(() => { if (open && activeRow >= 0) list.current?.querySelector<HTMLElement>(`[data-row="${activeRow}"]`)?.scrollIntoView({ block: "nearest" }); }, [activeRow, open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) { setOpen(false); setQ(""); } };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const commit = (row: Row | undefined) => {
    if (!row || row.kind === "heading") return;
    if (row.kind === "add") { p.onCustomChange?.([...customs, row.text]); setQ(""); return; }
    const id = row.opt.id;
    if (multi) { const v = p.value as string[]; (p.onChange as (v: string[]) => void)(v.includes(id) ? v.filter((x) => x !== id) : [...v, id]); setQ(""); input.current?.focus(); }
    else { (p.onChange as (v: string) => void)(id); setOpen(false); setQ(""); }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (!open) setOpen(true); else setActive((a) => Math.min(a + 1, selectable.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Home" && open) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && open) { e.preventDefault(); setActive(selectable.length - 1); }
    else if (e.key === "Enter") { if (open && activeRow >= 0) { e.preventDefault(); commit(rows[activeRow]); } }
    else if (e.key === "Escape") { if (open) { e.preventDefault(); setOpen(false); setQ(""); } }
    else if (e.key === "Backspace" && multi && !q) {
      if (customs.length && p.onCustomChange) p.onCustomChange(customs.slice(0, -1));
      else if ((p.value as string[]).length) (p.onChange as (v: string[]) => void)((p.value as string[]).slice(0, -1));
    } else if (e.key === "Tab") { setOpen(false); setQ(""); }
  };

  const singleName = !multi && p.value ? byId.get(p.value as string)?.name ?? "" : "";
  const tags = multi ? [...(p.value as string[]).map((id) => ({ key: id, label: byId.get(id)?.name ?? id, custom: false })), ...customs.map((c) => ({ key: `c:${c}`, label: c, custom: true }))] : [];
  const removeTag = (t: { key: string; custom: boolean }) => (t.custom ? p.onCustomChange?.(customs.filter((c) => c !== t.key.slice(2))) : (p.onChange as (v: string[]) => void)((p.value as string[]).filter((x) => x !== t.key)));

  return (
    <div ref={wrap} className="relative">
      <div className={`flex min-h-[52px] w-full flex-wrap items-center gap-1.5 rounded-2xl border bg-white px-3 py-2 transition focus-within:border-p600 focus-within:ring-4 focus-within:ring-p600/15 ${p.invalid ? "border-err" : "border-line"} ${p.disabled ? "opacity-60" : ""}`}
        onClick={() => { if (!p.disabled) { input.current?.focus(); setOpen(true); } }}>
        {tags.map((t) => (
          <span key={t.key} className="inline-flex max-w-full items-center gap-1 rounded-full bg-p100 py-1 pl-3 pr-1 text-[13px] font-semibold text-p700">
            <span className="truncate">{t.label}{t.custom && <span className="ml-1 text-[11px] font-medium opacity-70">(new)</span>}</span>
            <button type="button" className="grid size-6 place-items-center rounded-full hover:bg-p200" aria-label={`Remove ${t.label}`} onClick={(e) => { e.stopPropagation(); removeTag(t); }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>
          </span>))}
        <input ref={input} role="combobox" aria-label={p.label} aria-expanded={open} aria-controls={listId} aria-autocomplete="list" aria-haspopup="listbox"
          aria-activedescendant={open && activeRow >= 0 ? `${uid}-r${activeRow}` : undefined} aria-invalid={p.invalid || undefined} aria-describedby={p.describedBy}
          disabled={p.disabled} autoComplete="off" spellCheck={false}
          className="min-w-[8ch] flex-1 bg-transparent py-1 text-[16px] outline-none placeholder:text-ink3/70"
          placeholder={multi ? (tags.length ? "Search to add more" : p.placeholder ?? "Search and select") : singleName || (p.placeholder ?? "Search and select")}
          value={open || multi ? q : singleName} onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onKeyDown={onKey} />
        <button type="button" tabIndex={-1} aria-label={open ? "Close list" : "Open list"} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink3 hover:bg-p50" onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); input.current?.focus(); }} disabled={p.disabled}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`transition ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>

      {open && (
        <ul ref={list} id={listId} role="listbox" aria-label={p.label} aria-multiselectable={multi || undefined}
          className="absolute left-0 right-0 z-30 mt-2 max-h-[min(320px,50dvh)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-1.5 shadow-[0_24px_48px_-20px_rgba(62,26,134,.45)]">
          {rows.map((r, i) => {
            if (r.kind === "heading") return <li key={r.key} role="presentation" className="sticky top-0 bg-white/95 px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink3 backdrop-blur">{r.label}</li>;
            const on = i === activeRow;
            if (r.kind === "add") return (
              <li key={r.key} id={`${uid}-r${i}`} data-row={i} role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => commit(r)} onMouseMove={() => setActive(selectable.indexOf(i))}
                className={`cursor-pointer rounded-xl px-3 py-2.5 text-[14px] font-semibold text-p700 ${on ? "bg-p50" : ""}`}>+ {p.customLabel ?? "Add"} “{r.text}”</li>);
            const sel = selected.has(r.opt.id);
            return (
              <li key={r.key} id={`${uid}-r${i}`} data-row={i} role="option" aria-selected={sel} onMouseDown={(e) => e.preventDefault()} onClick={() => commit(r)} onMouseMove={() => setActive(selectable.indexOf(i))}
                className={`flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-[14px] ${on ? "bg-p50" : ""} ${sel ? "font-semibold text-p700" : "text-ink"}`}>
                <span className="min-w-0 flex-1"><span className="block truncate">{r.opt.name}</span>{(term || !r.opt.group) && (r.opt.hint || r.opt.group) ? <span className="block truncate text-[12px] font-normal text-ink3">{[r.opt.group, r.opt.hint].filter(Boolean).join(" · ")}</span> : r.opt.hint ? <span className="block truncate text-[12px] font-normal text-ink3">{r.opt.hint}</span> : null}</span>
                {sel && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5 9-10" /></svg>}
              </li>);
          })}
          {selectable.length === 0 && <li role="presentation" className="px-3 py-4 text-[14px] text-ink3">{p.emptyHint ?? "No matches."}{p.allowCustom ? " Type a name to add it." : ""}</li>}
          {total > MAX_ROWS && <li role="presentation" className="px-3 py-2 text-[12px] text-ink3">Showing {MAX_ROWS} of {total}. Keep typing to narrow the list.</li>}
        </ul>
      )}
    </div>
  );
}
