"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { api, API_BASE } from "@/lib/api";

export interface ParsedVoiceIntent {
  rawTranscript: string;
  serviceFilter?: "CHARGING_CAR" | "CHARGING_SCOOTER" | "BATTERY_SWAP";
  city?: string;
  nearby?: boolean;
  radiusKm?: number;
  autoRoute?: boolean;
  query?: string;
}

const CITY_PATTERNS: Array<{ pattern: RegExp; id: string }> = [
  { pattern: /\b(hà nội|ha noi)\b/i, id: "Hanoi" },
  { pattern: /\b(hồ chí minh|ho chi minh|tp\.?\s*hcm|sài gòn|sai gon)\b/i, id: "HCMC" },
  { pattern: /\b(đà nẵng|da nang)\b/i, id: "Da Nang" },
  { pattern: /\b(hải phòng|hai phong)\b/i, id: "Hai Phong" },
  { pattern: /\b(cần thơ|can tho)\b/i, id: "Can Tho" },
  { pattern: /\b(nam định|nam dinh)\b/i, id: "Nam Dinh" },
  { pattern: /\b(toàn quốc|toan quoc|cả nước)\b/i, id: "ALL" },
];

export function parseVoiceCommand(transcript: string): ParsedVoiceIntent {
  const lower = transcript.toLowerCase().trim();
  const intent: ParsedVoiceIntent = { rawTranscript: transcript };

  if (/(đổi pin|tủ đổi pin|thay pin)/i.test(lower)) {
    intent.serviceFilter = "BATTERY_SWAP";
  } else if (/(xe máy|xe hai bánh|xe 2 bánh|xe điện nhỏ)/i.test(lower)) {
    intent.serviceFilter = "CHARGING_SCOOTER";
  } else if (/(ô tô|xe hơi|xe con|suv|vf\s?[356789e])/i.test(lower)) {
    intent.serviceFilter = "CHARGING_CAR";
  }

  for (const c of CITY_PATTERNS) {
    if (c.pattern.test(lower)) {
      intent.city = c.id;
      break;
    }
  }

  if (/(gần đây|gần tôi|gần nhất|quanh đây|xung quanh)/i.test(lower)) {
    intent.nearby = true;
  }

  if (/(chỉ đường|dẫn đường|đi tới|đến trạm)/i.test(lower)) {
    intent.autoRoute = true;
  }

  const radiusMatch = lower.match(/(\d+)\s*(km|cây|ki lô mét|kilomet)/i);
  if (radiusMatch) {
    const val = Number(radiusMatch[1]);
    if (val <= 1) intent.radiusKm = 1;
    else if (val <= 3) intent.radiusKm = 3;
    else if (val <= 5) intent.radiusKm = 5;
    else intent.radiusKm = 10;
  }

  // Extract remaining meaningful location/street keywords
  const cleaned = lower
    .replace(/(tìm kiếm|tìm|kiếm|cho tao|cho mình|cho tôi|giúp tôi|giùm|nhé|nha|với|đi|ạ|kiểm tra|xem|mở|ở đâu)/gi, " ")
    .replace(/(trạm sạc|điểm sạc|trụ sạc|tủ đổi pin|trạm đổi pin|trạm)/gi, " ")
    .replace(/(ô tô điện|ô tô|xe hơi|xe máy điện|xe máy|vinfast|v-green|v green)/gi, " ")
    .replace(/(gần đây|gần tôi|gần nhất|quanh đây|xung quanh|đang hoạt động|còn trống)/gi, " ")
    .replace(/(chỉ đường|dẫn đường|đi tới|đến|trên đường đi|trên đường|tại|ở|khu vực|bán kính)/gi, " ")
    .replace(/\b(\d+)\s*(km|cây|ki lô mét|kilomet)\b/gi, " ")
    .replace(/(hà nội|hồ chí minh|tp\.?\s*hcm|sài gòn|đà nẵng|hải phòng|cần thơ|nam định|toàn quốc)/gi, " ")
    .replace(/[.,!?]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length >= 2) {
    intent.query = cleaned;
  }

  return intent;
}

let activeAudio: HTMLAudioElement | null = null;
let speakSeq = 0;

export function speakVietnamese(text: string) {
  if (typeof window === "undefined" || !text.trim()) return;
  stopSpeaking();
  const mySeq = ++speakSeq;

  // Try VieNeu-TTS (giọng Hải Đăng) first, fallback to browser Web Speech Synthesis ONLY on real load error
  const ttsUrl = `${API_BASE}/voice/tts?text=${encodeURIComponent(text)}&voice=${encodeURIComponent("Hải Đăng")}`;
  try {
    const audio = new Audio(ttsUrl);
    activeAudio = audio;
    let fallbackDone = false;

    const triggerFallback = () => {
      if (fallbackDone || mySeq !== speakSeq) return;
      fallbackDone = true;
      speakBrowserFallback(text);
    };

    audio.onerror = () => {
      if (activeAudio === audio) {
        triggerFallback();
      }
    };
    audio.play().catch((err) => {
      // Ignore AbortError caused by stopSpeaking() when a newer announcement interrupts
      if (err && (err as { name?: string }).name === "AbortError") return;
      if (mySeq === speakSeq) triggerFallback();
    });
  } catch {
    speakBrowserFallback(text);
  }
}

function speakBrowserFallback(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "vi-VN";
    // Prefer an explicit Vietnamese voice if installed so it doesn't speak with an English accent
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith("vi"));
    if (viVoice) utter.voice = viVoice;
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

export function stopSpeaking() {
  speakSeq += 1;
  if (activeAudio) {
    try {
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = "";
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

interface SpeechRecInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceSearchButtonProps {
  onCommand: (intent: ParsedVoiceIntent) => void;
  voiceMuted: boolean;
  onToggleMute: () => void;
}

export function VoiceSearchButton({
  onCommand,
  voiceMuted,
  onToggleMute,
}: VoiceSearchButtonProps) {
  const [listening, setListening] = useState(false);
  const [processingAi, setProcessingAi] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recRef = useRef<SpeechRecInstance | null>(null);
  const latestTranscriptRef = useRef("");
  const dispatchedRef = useRef(false);

  const dispatchVoice = (raw: string) => {
    const clean = raw.trim();
    if (!clean || dispatchedRef.current) return;
    dispatchedRef.current = true;
    setProcessingAi(true);
    api
      .parseVoiceIntent(clean)
      .then((aiIntent) => {
        onCommand({
          rawTranscript: aiIntent.rawTranscript || clean,
          serviceFilter: aiIntent.serviceFilter,
          city: aiIntent.city,
          nearby: aiIntent.nearby,
          radiusKm: aiIntent.radiusKm,
          autoRoute: aiIntent.autoRoute,
          query: aiIntent.query,
        });
      })
      .catch(() => {
        onCommand(parseVoiceCommand(clean));
      })
      .finally(() => {
        setProcessingAi(false);
      });
  };

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const startListening = () => {
    setErrorMsg(null);
    if (listening && recRef.current) {
      recRef.current.stop();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg("Trình duyệt chưa hỗ trợ giọng nói (khuyên dùng Chrome/Edge).");
      setTimeout(() => setErrorMsg(null), 4000);
      return;
    }

    try {
      stopSpeaking();
      const rec = new SpeechRec();
      rec.lang = "vi-VN";
      rec.interimResults = true;
      rec.continuous = false;
      latestTranscriptRef.current = "";
      dispatchedRef.current = false;
      setTranscript("");
      setListening(true);

      rec.onresult = (event) => {
        let full = "";
        let isFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item && item[0]) {
            full += item[0].transcript + " ";
          }
          if (item.isFinal) isFinal = true;
        }
        const clean = full.trim();
        latestTranscriptRef.current = clean;
        setTranscript(clean);
        if (isFinal && clean) {
          dispatchVoice(clean);
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === "not-allowed") {
          setErrorMsg("Vui lòng cấp quyền Micro trên trình duyệt để tìm bằng giọng nói.");
        } else if (ev.error !== "aborted") {
          setErrorMsg("Không nghe rõ, bạn bấm Micro nói lại nhé.");
        }
        setTimeout(() => setErrorMsg(null), 4000);
      };

      rec.onend = () => {
        setListening(false);
        if (!dispatchedRef.current && latestTranscriptRef.current) {
          dispatchVoice(latestTranscriptRef.current);
        }
        setTimeout(() => setTranscript(""), 2500);
      };

      recRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      setErrorMsg("Không thể khởi động Micro.");
    }
  };

  return (
    <div className="relative flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={startListening}
        aria-label={listening ? "Dừng nghe giọng nói" : "Tìm trạm bằng giọng nói"}
        title="Tìm trạm bằng giọng nói (VD: Tìm trạm sạc ô tô gần đây)"
        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
          listening
            ? "border-rose-500 bg-rose-600 text-white animate-pulse shadow-md shadow-rose-500/30"
            : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-800"
        }`}
      >
        {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
      </button>

      <button
        type="button"
        onClick={() => {
          stopSpeaking();
          onToggleMute();
        }}
        aria-label={voiceMuted ? "Bật đọc kết quả giọng nói" : "Tắt đọc kết quả giọng nói"}
        title={voiceMuted ? "Đang tắt đọc kết quả" : "Đang bật đọc kết quả bằng giọng nói"}
        className="inline-flex h-9 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
      >
        {voiceMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />}
      </button>

      {(listening || processingAi || transcript || errorMsg) && (
        <div className="absolute right-0 top-11 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs shadow-xl">
          {errorMsg ? (
            <span className="text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</span>
          ) : listening ? (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                Đang nghe tiếng Việt...
              </div>
              <div className="text-slate-700 dark:text-slate-200 italic">
                {transcript || "Hãy nói: \"Tìm trạm sạc Linh Đàm\""}
              </div>
            </div>
          ) : processingAi ? (
            <div className="text-emerald-600 dark:text-emerald-400 font-semibold animate-pulse">
              AI đang phân tích: &ldquo;{transcript}&rdquo;...
            </div>
          ) : (
            <div className="text-slate-700 dark:text-slate-200">
              <span className="font-semibold text-emerald-600">Đã nhận:</span> &ldquo;{transcript}&rdquo;
            </div>
          )}
        </div>
      )}
    </div>
  );
}
