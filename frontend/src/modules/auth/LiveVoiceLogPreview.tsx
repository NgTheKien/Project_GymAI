import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { calculateEpley1RM, formatViKg } from "./StrengthCalculator";

export type ParsedExerciseName = "Squat" | "Bench Press" | "Deadlift";

export interface ParsedWorkoutPreview {
  exercise: ParsedExerciseName | null;
  weightKg: number | null;
  sets: number | null;
  reps: number | null;
  rpe: number | null;
  estimated1RM: number | null;
}

const SAMPLE_SENTENCES = [
  "Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8",
  "Bench Press 65 ký 4 hiệp 8 lần RPE 7",
  "Deadlift 110kg 3 hiệp 5 lần RPE 9",
];

function stripVietnameseAccents(input: string): string {
  return input
    .toLowerCase()
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function parseVietnameseWorkoutPreview(rawText: string): ParsedWorkoutPreview {
  const normalized = stripVietnameseAccents(rawText);

  let exercise: ParsedExerciseName | null = null;
  if (/\bsquat\b/.test(normalized)) {
    exercise = "Squat";
  } else if (/\bbench(?:\s+press)?\b|\bday\s+nguc\b/.test(normalized)) {
    exercise = "Bench Press";
  } else if (/\bdeadlift\b|\bkeo\s+ta\b/.test(normalized)) {
    exercise = "Deadlift";
  }

  let weightKg: number | null = null;
  const weightMatch = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|ky|ki|can)\b/);
  if (weightMatch) {
    const parsed = Number(weightMatch[1].replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) {
      weightKg = parsed;
    }
  }

  let sets: number | null = null;
  let reps: number | null = null;

  const compactSetRep = normalized.match(/(\d+)\s*[x×]\s*(\d+)/);
  if (compactSetRep) {
    sets = Number(compactSetRep[1]);
    reps = Number(compactSetRep[2]);
  } else {
    const setsMatch = normalized.match(/(\d+)\s*(?:hiep|set)\b/);
    if (setsMatch) {
      sets = Number(setsMatch[1]);
    }
    const repsMatch = normalized.match(/(\d+)\s*(?:cai|lan|rep)\b/);
    if (repsMatch) {
      reps = Number(repsMatch[1]);
    }
  }

  let rpe: number | null = null;
  const rpeMatch = normalized.match(/rpe\s*(\d{1,2})/);
  if (rpeMatch) {
    const clamped = Math.min(10, Math.max(1, parseInt(rpeMatch[1], 10)));
    if (Number.isFinite(clamped)) {
      rpe = clamped;
    }
  }

  const estimated1RM =
    weightKg !== null && reps !== null && weightKg > 0 && reps > 0
      ? calculateEpley1RM(weightKg, reps)
      : null;

  return {
    exercise,
    weightKg,
    sets,
    reps,
    rpe,
    estimated1RM,
  };
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function LiveVoiceLogPreview() {
  const [text, setText] = useState<string>(SAMPLE_SENTENCES[0]);
  const [listening, setListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const parsed = useMemo(() => parseVietnameseWorkoutPreview(text), [text]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleToggleMic = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechNotice(
        "Trình duyệt hiện tại chưa hỗ trợ nhập giọng nói trực tiếp. Bạn có thể gõ hoặc chọn mẫu bên dưới."
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = "vi-VN";
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = Array.from({ length: event.results.length }, (_, idx) =>
          event.results[idx]?.[0]?.transcript ?? ""
        )
          .join(" ")
          .trim();
        if (transcript) {
          setText(transcript);
        }
      };

      recognition.onerror = () => {
        setListening(false);
        setSpeechNotice("Không thể truy cập micro lúc này. Bạn có thể nhập trực tiếp bằng bàn phím.");
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setSpeechNotice(null);
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setSpeechNotice("Không thể khởi động nhận diện giọng nói. Hãy thử nhập trực tiếp.");
    }
  };

  const volumeLabel =
    parsed.sets !== null && parsed.reps !== null
      ? `${parsed.sets} hiệp × ${parsed.reps} lần`
      : parsed.sets !== null
        ? `${parsed.sets} hiệp`
        : parsed.reps !== null
          ? `${parsed.reps} lần`
          : "Chưa nhận diện";

  return (
    <section
      id="nhat-ky-thu"
      style={{
        maxWidth: 1200,
        width: "100%",
        margin: "0 auto",
        padding: "0 24px 96px",
      }}
    >
      <div className="gymai-voice-box">
        <div className="gymai-voice-box__header">
          <div>
            <div className="gymai-voice-box__eyebrow">Ghi nhật ký tiếng Việt tự nhiên</div>
            <h2 className="gymai-voice-box__title">Nói hoặc gõ một câu, tự tách thông số</h2>
            <p className="gymai-voice-box__sub">
              Thử nhập hoặc bấm micro để nói như khi nhắn tin. Hệ thống tự nhận diện bài tập, mức
              tạ, số hiệp, cường độ RPE và ước tính 1RM ngay lập tức.
            </p>
          </div>
          <span className="gymai-voice-box__badge">Mô phỏng minh họa</span>
        </div>

        <div className="gymai-voice-box__input-row">
          <label htmlFor="gymai-voice-input" className="sr-only">
            Câu mô tả buổi tập tiếng Việt
          </label>
          <input
            id="gymai-voice-input"
            type="text"
            className="gymai-voice-box__input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Ví dụ: Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8"
          />
          <Button
            type="button"
            variant={listening ? "primary" : "secondary"}
            size="md"
            onClick={handleToggleMic}
            aria-pressed={listening}
          >
            {listening ? "Đang nghe (vi-VN)…" : "Nói tiếng Việt"}
          </Button>
        </div>

        {speechNotice && (
          <p className="gymai-voice-box__notice" role="status">
            {speechNotice}
          </p>
        )}

        <div className="gymai-voice-box__samples" role="group" aria-label="Câu mẫu thử nhanh">
          {SAMPLE_SENTENCES.map((sample) => {
            const isActive = text.trim() === sample;
            return (
              <button
                key={sample}
                type="button"
                className={`gymai-voice-box__pill ${
                  isActive ? "gymai-voice-box__pill--active" : ""
                }`}
                onClick={() => {
                  setText(sample);
                  setSpeechNotice(null);
                }}
              >
                {sample}
              </button>
            );
          })}
        </div>

        <div className="gymai-voice-box__grid">
          <div className="gymai-voice-box__card">
            <div className="gymai-voice-box__card-label">Bài tập</div>
            <div className="gymai-voice-box__card-val">
              {parsed.exercise ?? "Chưa nhận diện"}
            </div>
          </div>

          <div className="gymai-voice-box__card">
            <div className="gymai-voice-box__card-label">Mức tạ</div>
            <div className="gymai-voice-box__card-val tabular-nums">
              {parsed.weightKg !== null ? formatViKg(parsed.weightKg) : "—"}
            </div>
          </div>

          <div className="gymai-voice-box__card">
            <div className="gymai-voice-box__card-label">Khối lượng</div>
            <div className="gymai-voice-box__card-val tabular-nums">{volumeLabel}</div>
          </div>

          <div className="gymai-voice-box__card">
            <div className="gymai-voice-box__card-label">Cường độ RPE</div>
            <div className="gymai-voice-box__card-val tabular-nums">
              {parsed.rpe !== null ? `RPE ${parsed.rpe}/10` : "—"}
            </div>
          </div>

          <div className="gymai-voice-box__card gymai-voice-box__card--accent">
            <div className="gymai-voice-box__card-label">Ước tính 1RM</div>
            <div className="gymai-voice-box__card-val tabular-nums">
              {parsed.estimated1RM !== null ? formatViKg(parsed.estimated1RM) : "—"}
            </div>
          </div>
        </div>

        <div className="gymai-voice-box__footer">
          <span className="gymai-voice-box__footnote">
            Hỗ trợ cả định dạng “3 hiệp 5 cái” lẫn “4x8”, “ký”, “đẩy ngực” và “kéo tạ”.
          </span>
          <Link to="/register">
            <Button variant="primary" size="md">
              Dùng nhật ký thật miễn phí →
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
