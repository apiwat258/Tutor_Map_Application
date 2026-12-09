"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Headphones, Play, Square } from "lucide-react";

type ListeningQuestion = { id: string; audioText?: string; audioUrl?: string; groupId?: string };
type PlaybackState = "idle" | "starting" | "playing" | "paused" | "ended" | "error";

function speechLanguage(text: string, hint?: string) {
  if (/\p{Script=Han}/u.test(text)) return "zh-CN";
  if (/[a-z]/i.test(text)) return "en-US";
  return hint?.startsWith("zh") ? "zh-CN" : "en-US";
}

function matchingVoice(voices: SpeechSynthesisVoice[], language: string) {
  const normalize = (value: string) => value.toLowerCase().replaceAll("_", "-");
  const exact = normalize(language);
  const prefix = exact.split("-")[0];
  return voices.find((voice) => normalize(voice.lang) === exact && voice.localService)
    ?? voices.find((voice) => normalize(voice.lang) === exact)
    ?? voices.find((voice) => normalize(voice.lang).split("-")[0] === prefix && voice.localService)
    ?? voices.find((voice) => normalize(voice.lang).split("-")[0] === prefix);
}

export function ListeningAudio({ question, languageHint, compact = false }: { question: ListeningQuestion; languageHint?: string; compact?: boolean }) {
  return <ListeningAudioPlayer key={`${question.id}:${question.audioUrl ?? "speech"}`} question={question} languageHint={languageHint} compact={compact} />;
}

function ListeningAudioPlayer({ question, languageHint, compact }: { question: ListeningQuestion; languageHint?: string; compact: boolean }) {
  const [state, setState] = useState<PlaybackState>("idle");
  const [error, setError] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const startTimer = useRef<number | null>(null);
  const audioText = question.audioText ?? "";
  const language = speechLanguage(audioText, languageHint);

  const clearStartTimer = useCallback(() => {
    if (startTimer.current !== null) window.clearTimeout(startTimer.current);
    startTimer.current = null;
  }, []);

  const stopSpeech = useCallback(() => {
    clearStartTimer();
    const utterance = utteranceRef.current;
    utteranceRef.current = null;
    if (!utterance) return;
    utterance.onstart = null;
    utterance.onend = null;
    utterance.onerror = null;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, [clearStartTimer]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => { audio?.pause(); stopSpeech(); };
  }, [audioText, stopSpeech]);

  useEffect(() => {
    if (question.audioUrl) return;
    const supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    setSpeechSupported(supported);
    if (!supported) return;
    const synthesis = window.speechSynthesis;
    const refreshVoices = () => setVoices(synthesis.getVoices());
    refreshVoices();
    synthesis.addEventListener("voiceschanged", refreshVoices);
    return () => synthesis.removeEventListener("voiceschanged", refreshVoices);
  }, [question.audioUrl]);

  function fail(message: string) {
    stopSpeech();
    setState("error");
    setError(message);
  }

  function playSpeech() {
    stopSpeech();
    setError("");
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      fail("เบราว์เซอร์นี้ไม่รองรับเสียงอ่าน กรุณาเปิดข้อสอบในเบราว์เซอร์ที่รองรับเสียง");
      return;
    }
    if (!audioText.trim()) { fail("ข้อนี้ยังไม่มีเสียงสำหรับเล่น กรุณาแจ้งผู้จัดทำข้อสอบ"); return; }
    const synthesis = window.speechSynthesis;
    const available = synthesis.getVoices();
    setVoices(available);
    const voice = matchingVoice(available, language);
    if (available.length > 0 && !voice) {
      fail(`เครื่องนี้ไม่มีเสียงอ่านภาษา${language.startsWith("zh") ? "จีน" : "อังกฤษ"} กรุณาใช้เบราว์เซอร์หรืออุปกรณ์ที่มีเสียงภาษานี้`);
      return;
    }
    try {
      synthesis.cancel();
      if (synthesis.paused) synthesis.resume();
      const utterance = new SpeechSynthesisUtterance(audioText);
      utterance.lang = language;
      utterance.rate = 0.9;
      if (voice) utterance.voice = voice;
      utteranceRef.current = utterance;
      utterance.onstart = () => {
        if (utteranceRef.current !== utterance) return;
        clearStartTimer(); setState("playing");
      };
      utterance.onend = () => {
        if (utteranceRef.current !== utterance) return;
        clearStartTimer(); utteranceRef.current = null; setState("ended");
      };
      utterance.onerror = (event) => {
        if (utteranceRef.current !== utterance) return;
        clearStartTimer(); utteranceRef.current = null;
        if (event.error === "canceled" || event.error === "interrupted") { setState("idle"); return; }
        const message = event.error === "not-allowed"
          ? "เบราว์เซอร์ไม่อนุญาตให้เล่นเสียง กรุณาอนุญาตเสียงของเว็บไซต์แล้วลองใหม่"
          : event.error === "language-unavailable" || event.error === "voice-unavailable"
            ? "เสียงอ่านภาษานี้ยังใช้ไม่ได้ กรุณาลองใหม่หรือเปิดด้วยเบราว์เซอร์ที่มีเสียงภาษานี้"
            : "เสียงอ่านเริ่มเล่นไม่ได้ กรุณาลองใหม่หรือเปิดด้วยเบราว์เซอร์อื่น";
        setState("error"); setError(message);
      };
      setState("starting");
      startTimer.current = window.setTimeout(() => {
        if (utteranceRef.current === utterance) fail("เครื่องนี้ยังไม่เริ่มเล่นเสียง กรุณาลองใหม่หรือเปิดด้วยเบราว์เซอร์อื่น");
      }, 6000);
      synthesis.speak(utterance);
    } catch {
      fail("เสียงอ่านเริ่มเล่นไม่ได้ กรุณาลองใหม่หรือเปิดด้วยเบราว์เซอร์อื่น");
    }
  }

  async function retryAudio() {
    const audio = audioRef.current;
    if (!audio) return;
    setError(""); setState("starting");
    audio.load();
    try { await audio.play(); }
    catch (reason) {
      if (audioRef.current !== audio) return;
      setState("error");
      setError(reason instanceof DOMException && reason.name === "NotAllowedError"
        ? "เบราว์เซอร์ไม่อนุญาตให้เล่นเสียง กรุณากดเล่นบนแถบเสียงหรือเปิดไฟล์เสียงแยก"
        : "โหลดหรือเล่นไฟล์เสียงไม่ได้ กรุณาลองใหม่หรือเปิดไฟล์เสียงแยก");
    }
  }

  const unavailable = !question.audioUrl && speechSupported === false;
  const busy = state === "starting" || state === "playing";
  const status = state === "starting" ? "กำลังเริ่มเสียง…"
    : state === "playing" ? "กำลังเล่นเสียง"
      : state === "paused" ? "พักเสียงแล้ว"
        : state === "ended" ? "เล่นเสียงจบแล้ว"
          : "กดเล่นเพื่อฟังโจทย์";

  return <section className="audio-prompt listening-audio" aria-label="เสียงโจทย์">
    <Headphones size={19} aria-hidden="true" />
    <div className="listening-audio-heading"><strong>ฟังโจทย์</strong>{(!compact || question.groupId) && <p>{!compact && (question.audioUrl ? "ไฟล์เสียงประกอบข้อสอบ" : "เสียงอ่านจากเครื่องของคุณ")}{!compact && question.groupId ? " · " : ""}{question.groupId ? "เสียงชุดเดียวใช้ตอบหลายข้อ" : ""}</p>}</div>
    {question.audioUrl ? <audio ref={audioRef} controls preload="metadata" src={question.audioUrl} aria-label="เล่นเสียงโจทย์"
      onPlay={() => { setError(""); setState("starting"); }}
      onPlaying={() => { setError(""); setState("playing"); }}
      onPause={(event) => { if (!event.currentTarget.ended && !event.currentTarget.error) setState("paused"); }}
      onEnded={() => setState("ended")}
      onError={() => { setState("error"); setError("โหลดไฟล์เสียงไม่ได้ กรุณาลองใหม่หรือเปิดไฟล์เสียงแยก"); }} />
      : <div className="listening-audio-actions"><button type="button" className="secondary-button" onClick={playSpeech} disabled={busy}><Play size={16} aria-hidden="true" />{state === "ended" ? "เล่นอีกครั้ง" : "เล่นเสียง"}</button>{busy && <button type="button" className="secondary-button" onClick={() => { stopSpeech(); setState("idle"); }}><Square size={16} aria-hidden="true" />หยุดเสียง</button>}</div>}
    {!error && !unavailable && (!compact || state !== "idle") && <p className="listening-audio-status" role="status" aria-live="polite">{status}{!compact && !question.audioUrl && !busy && voices.length === 0 ? " · หากเสียงไม่เริ่ม ระบบจะแจ้งให้ลองใหม่" : ""}</p>}
    {(error || unavailable) && <div className="listening-audio-error" role="alert"><p>{error || "เบราว์เซอร์นี้ไม่รองรับเสียงอ่าน กรุณาเปิดข้อสอบด้วยเบราว์เซอร์ที่รองรับเสียง"} พักข้อฟังไว้ก่อนจนกว่าจะได้ยินเสียง</p><div className="listening-audio-actions"><button type="button" className="secondary-button" onClick={question.audioUrl ? retryAudio : playSpeech}>ลองเล่นอีกครั้ง</button>{question.audioUrl && <a className="secondary-button" href={question.audioUrl} target="_blank" rel="noreferrer">เปิดไฟล์เสียงแยก</a>}</div></div>}
  </section>;
}
