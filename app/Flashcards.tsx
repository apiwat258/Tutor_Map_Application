"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Check, Layers3, Plus, RotateCcw, Trash2 } from "lucide-react";
import { decks, type DeckId, type ReviewRating } from "@/lib/flashcards";

type Card = { id: string; learnerId: string; deckId: DeckId; front: string; back: string; source: string; dueAt: string; intervalDays: number; repetitions: number };
type View = "decks" | "review" | "add" | "library";

const ratings: { id: ReviewRating; label: string; hint: string }[] = [
  { id: "again", label: "จำไม่ได้", hint: "อีก 10 นาที" },
  { id: "hard", label: "ยาก", hint: "ทวนเร็วขึ้น" },
  { id: "good", label: "จำได้", hint: "ทวนตามรอบ" },
  { id: "easy", label: "ง่าย", hint: "เว้นนานขึ้น" },
];

export function Flashcards({ learnerId, learnerName, initialDeckId = null, onBack }: { learnerId: string; learnerName: string; initialDeckId?: DeckId | null; onBack: () => void }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [deckId, setDeckId] = useState<DeckId | null>(initialDeckId);
  const [view, setView] = useState<View>(initialDeckId ? "review" : "decks");
  const [revealed, setRevealed] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clock, setClock] = useState(0);
  const myDecks = decks.filter((deck) => deck.learnerId === learnerId);
  const activeDeck = myDecks.find((deck) => deck.id === deckId);
  const deckCards = useMemo(() => cards.filter((card) => card.deckId === deckId), [cards, deckId]);
  const dueCards = useMemo(() => deckCards.filter((card) => new Date(card.dueAt).getTime() <= clock).sort((a, b) => a.dueAt.localeCompare(b.dueAt)), [deckCards, clock]);
  const current = dueCards[0];
  const nextDue = deckCards.filter((card) => new Date(card.dueAt).getTime() > clock).sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0];

  const loadCards = useCallback(async () => {
    const response = await fetch(`/api/flashcards?learner=${encodeURIComponent(learnerId)}`, { cache: "no-store" });
    const data = await response.json() as { cards?: Card[]; error?: string };
    if (!response.ok) throw new Error(data.error ?? "โหลดการ์ดไม่สำเร็จ");
    return data.cards ?? [];
  }, [learnerId]);

  const reload = useCallback(async () => {
    setCards(await loadCards()); setClock(Date.now());
  }, [loadCards]);

  useEffect(() => {
    let active = true;
    loadCards().then((result) => { if (active) { setCards(result); setClock(Date.now()); } }).catch((reason: Error) => { if (active) setError(reason.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadCards]);
  useEffect(() => { const interval = window.setInterval(() => setClock(Date.now()), 60_000); return () => window.clearInterval(interval); }, []);

  async function post(body: Record<string, unknown>) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/flashcards", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId, deckId, ...body }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "บันทึกการ์ดไม่สำเร็จ");
      await reload();
      return true;
    } catch (reason) { setError(reason instanceof Error ? reason.message : "บันทึกการ์ดไม่สำเร็จ"); return false; }
    finally { setBusy(false); }
  }

  function chooseDeck(next: DeckId) { setDeckId(next); setView("review"); setRevealed(false); setError(""); }
  async function rate(rating: ReviewRating) {
    if (!current) return;
    if (await post({ action: "review", cardId: current.id, rating })) setRevealed(false);
  }
  async function addCard(event: React.FormEvent) {
    event.preventDefault();
    if (await post({ action: "create", front, back })) { setFront(""); setBack(""); setView("review"); setRevealed(false); }
  }
  async function removeCard(card: Card) {
    if (!window.confirm(`ลบการ์ด “${card.front.slice(0, 60)}” หรือไม่?`)) return;
    await post({ action: "delete", cardId: card.id });
  }

  return <div className="flashcards-page">
    <div className="cards-heading"><div><button className="back-button" onClick={view === "decks" || initialDeckId ? onBack : () => { setDeckId(null); setView("decks"); setRevealed(false); }}><ArrowLeft size={17} /> {initialDeckId ? "กลับโมดูล" : view === "decks" ? "กลับหน้าเรียน" : "ทุกชุดการ์ด"}</button><h1>{activeDeck ? activeDeck.title : "การ์ดทบทวน"}</h1><p>{activeDeck ? `ของ${learnerName} · ${activeDeck.description}` : `จำทีละใบ แล้วเลือกว่าแม่นแค่ไหน ระบบจะนัดทวนให้อีกครั้ง`}</p></div>{activeDeck && <span className="cards-due-badge">ถึงเวลาทวน {dueCards.length} ใบ</span>}</div>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {loading ? <div className="cards-empty">กำลังโหลดการ์ด...</div> : view === "decks" ? <div className="deck-list">{myDecks.map((deck) => { const list = cards.filter((card) => card.deckId === deck.id); const due = list.filter((card) => new Date(card.dueAt).getTime() <= clock).length; return <button key={deck.id} className={`deck-row ${deck.tone}`} onClick={() => chooseDeck(deck.id)}><span className="deck-symbol"><Layers3 size={21} /></span><span className="deck-copy"><strong>{deck.title}</strong><small>{deck.description}</small></span><span className="deck-count">{due > 0 ? `${due} ใบรอทวน` : list.length ? "ทวนครบแล้ว" : "ยังไม่มีการ์ด"}</span></button>; })}</div> : <>
      <div className="cards-tabs"><button className={view === "review" ? "active" : ""} onClick={() => { setView("review"); setRevealed(false); }}><RotateCcw size={16} /> ทวนการ์ด</button><button className={view === "add" ? "active" : ""} onClick={() => setView("add")}><Plus size={16} /> เพิ่มการ์ด</button><button className={view === "library" ? "active" : ""} onClick={() => setView("library")}><BookOpen size={16} /> ทั้งหมด {deckCards.length}</button></div>
      {view === "review" && (current ? <div className="review-workspace"><div className="review-progress"><span>การ์ดที่ต้องทวน</span><strong>{dueCards.length} ใบ</strong></div><button type="button" className={`study-flashcard ${revealed ? "is-revealed" : ""} ${current.source === "exam" ? "is-exam" : ""}`} onClick={() => setRevealed(true)} aria-label={revealed ? "ด้านหน้าการ์ดและคำตอบ" : "เปิดดูคำตอบ"} aria-expanded={revealed}><span className="card-face-label">คำถาม</span><strong>{current.front}</strong>{revealed ? <span className="card-answer"><span className="card-face-label">คำตอบ</span><span>{current.back}</span></span> : <small>แตะเพื่อดูคำตอบ</small>}</button>{revealed && <div className="rating-panel"><p>จำข้อนี้ได้แค่ไหน?</p><div className="rating-grid">{ratings.map((item) => <button type="button" key={item.id} className={`rating-button ${item.id}`} disabled={busy} onClick={() => rate(item.id)}><strong>{item.label}</strong><small>{item.hint}</small></button>)}</div></div>}</div> : <div className="cards-empty"><Check size={30} /><h2>{deckCards.length ? "ทวนครบแล้วตอนนี้" : "เริ่มจากการ์ดใบแรก"}</h2><p>{deckCards.length && nextDue ? `นัดทวนครั้งถัดไป ${new Date(nextDue.dueAt).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : `เพิ่มการ์ดเอง หรือเริ่มจากชุดตัวอย่างที่เตรียมไว้`}</p><div className="empty-actions">{deckCards.length === 0 && <button className="primary-button" disabled={busy} onClick={() => post({ action: "seed" })}>เพิ่มชุดตัวอย่าง</button>}<button className="secondary-button" onClick={() => setView("add")}>สร้างการ์ดเอง</button></div></div>)}
      {view === "add" && <form className="card-editor" onSubmit={addCard}><h2>สร้างการ์ดใหม่</h2><p>เขียนคำถามสั้น ๆ ด้านหน้า แล้วใส่คำตอบด้านหลัง</p><label htmlFor="card-front">ด้านหน้า · สิ่งที่อยากจำ</label><textarea id="card-front" required maxLength={500} rows={3} value={front} onChange={(event) => setFront(event.target.value)} placeholder="เช่น คำนี้แปลว่าอะไร?" /><label htmlFor="card-back">ด้านหลัง · คำตอบ</label><textarea id="card-back" required maxLength={1000} rows={4} value={back} onChange={(event) => setBack(event.target.value)} placeholder="ใส่คำตอบและตัวอย่างสั้น ๆ" /><button className="primary-button" disabled={busy} type="submit">{busy ? "กำลังบันทึก..." : "บันทึกการ์ด"}</button></form>}
      {view === "library" && (deckCards.length ? <div className="card-library">{deckCards.map((card) => <div className="library-row" key={card.id}><div><strong>{card.front}</strong><p>{card.back}</p><small>{card.intervalDays ? `นัดทวน ${new Date(card.dueAt).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "การ์ดใหม่"}</small></div><button type="button" className="icon-action" disabled={busy} aria-label={`ลบการ์ด ${card.front}`} onClick={() => removeCard(card)}><Trash2 size={17} /></button></div>)}</div> : <div className="cards-empty"><h2>ยังไม่มีการ์ดในชุดนี้</h2><button className="secondary-button" onClick={() => setView("add")}>สร้างการ์ด</button></div>)}
    </>}
  </div>;
}
