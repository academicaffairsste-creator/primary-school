"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Maximize2, Play, RotateCcw, X } from "lucide-react";
import { PageHead } from "@/components/classes/bits";
import { Button, Card } from "@/components/ui/primitives";
import { GAME_COUNTS, GAME_TEAMS, gameQuestions, teamOfTurn, teamScores } from "@/lib/class-game";
import { lessonGroups, poolFor, QUIZ_SUBJECTS } from "@/lib/quiz-bank";
import type { QuizQuestion } from "@/lib/quiz-core";
import type { QuizChoice } from "@/lib/db/types";
import { subjectName } from "@/lib/subjects";

const CHOICES: QuizChoice[] = ["A", "B", "C", "D"];
const SELECT = "min-h-12 w-full rounded-xl border border-line-200 bg-surface px-3 text-content text-ink-900";

export function GamePage() {
  const [subjectId, setSubjectId] = useState<string>(QUIZ_SUBJECTS[0]);
  const [topic, setTopic] = useState(0); // 0 = tất cả chủ đề
  const [count, setCount] = useState<number>(GAME_COUNTS[1]);
  const [teams, setTeams] = useState(2);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [picks, setPicks] = useState<(QuizChoice | null)[]>([]);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => lessonGroups(subjectId), [subjectId]);
  const pool = useMemo(() => {
    const lessons = groups.find((g) => g.topicNumber === topic)?.lessons.map((l) => l.lesson.id) ?? [];
    return poolFor(subjectId, lessons);
  }, [groups, subjectId, topic]);

  const playing = questions.length > 0 && !done;
  const q = questions[index];
  const revealed = index < picks.length; // đã chọn (hoặc bấm "Hiện đáp án") cho câu đang xem
  const picked = picks[index];
  const scores = teamScores(questions, picks, teams);
  const turn = teamOfTurn(index, teams);

  const start = () => {
    setQuestions(gameQuestions(pool, count, teams));
    setPicks([]);
    setIndex(0);
    setDone(false);
  };
  const quit = () => {
    setQuestions([]);
    setDone(false);
  };
  const answer = (c: QuizChoice | null) => {
    if (!revealed) setPicks([...picks, c]);
  };
  const next = () => {
    if (!revealed) return;
    if (index < questions.length - 1) setIndex(index + 1);
    else setDone(true);
  };

  // Phím tắt khi chiếu lên bảng: A–D hoặc 1–4 để chọn, mũi tên phải để qua câu.
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const k = e.key.toUpperCase();
      const i = CHOICES.indexOf(k as QuizChoice) >= 0 ? CHOICES.indexOf(k as QuizChoice) : ["1", "2", "3", "4"].indexOf(k);
      if (i >= 0) answer(CHOICES[i]);
      else if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Lời giải hiện ra làm thẻ dài thêm: cuộn để nút "Câu tiếp theo" không bị khuất trên màn thấp.
  useEffect(() => {
    if (revealed) actions.current?.scrollIntoView({ block: "nearest" });
  }, [revealed, index]);

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.current?.requestFullscreen?.();
  };

  return (
    <div ref={stage} className="[&:fullscreen]:overflow-auto [&:fullscreen]:bg-surface-alt [&:fullscreen]:p-8">
      <PageHead title="Đố vui cả lớp" sub="Chiếu lên bảng, cả lớp hoặc từng đội cùng trả lời. Không chấm và không xếp hạng từng em." />

      {questions.length === 0 && (
        <Card className="flex max-w-[640px] flex-col gap-4" aria-label="Chuẩn bị ván chơi">
          <label className="flex flex-col gap-1 text-content font-semibold text-ink-900">
            Môn
            <select
              className={SELECT}
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setTopic(0);
              }}
            >
              {QUIZ_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {subjectName(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-content font-semibold text-ink-900">
            Chủ đề
            <select className={SELECT} value={topic} onChange={(e) => setTopic(Number(e.target.value))}>
              <option value={0}>Tất cả chủ đề</option>
              {groups.map((g) => (
                <option key={g.topicNumber} value={g.topicNumber}>
                  {g.topicNumber}. {g.topicTitle}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-content font-semibold text-ink-900">
              Số câu
              <select className={SELECT} value={count} onChange={(e) => setCount(Number(e.target.value))}>
                {GAME_COUNTS.map((n) => (
                  <option key={n} value={n}>
                    {n} câu
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-content font-semibold text-ink-900">
              Cách chơi
              <select className={SELECT} value={teams} onChange={(e) => setTeams(Number(e.target.value))}>
                <option value={1}>Cả lớp cùng trả lời</option>
                {[2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} đội thay phiên
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Button className="min-h-12 self-start px-6 text-[18px]" disabled={pool.length === 0} onClick={start}>
            <Play className="size-5" aria-hidden /> Bắt đầu chơi
          </Button>
        </Card>
      )}

      {playing && q && (
        <div className="max-w-[1100px]">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {teams > 1 &&
              scores.map((s, i) => (
                <span key={GAME_TEAMS[i]} aria-current={i === turn ? "true" : undefined} className={`rounded-full px-4 py-2 text-[18px] font-bold tabular ${i === turn ? "bg-brand-600 text-white" : "bg-surface text-ink-900 shadow-card"}`}>
                  {GAME_TEAMS[i]}: {s}
                </span>
              ))}
            <span className="ml-auto flex gap-2">
              <Button variant="outline" onClick={fullscreen}>
                <Maximize2 className="size-4" aria-hidden /> Toàn màn hình
              </Button>
              <Button variant="ghost" onClick={quit}>
                Dừng ván
              </Button>
            </span>
          </div>

          <Card aria-label={`Câu ${index + 1}`}>
            <p className="text-[18px] font-semibold text-brand-700">
              Câu {index + 1} / {questions.length}
              {teams > 1 && ` · Lượt của ${GAME_TEAMS[turn]}`}
            </p>
            <p className="mt-2 text-[30px] leading-[42px] font-bold text-ink-900">{q.q}</p>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {CHOICES.map((c, i) => {
                const right = revealed && c === q.ans;
                const wrong = revealed && c === picked && c !== q.ans;
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={revealed}
                    onClick={() => answer(c)}
                    className={`flex min-h-20 items-center gap-4 rounded-2xl border-2 px-5 py-3 text-left text-[24px] leading-8 text-ink-900 ${right ? "border-success-600 bg-success-50" : wrong ? "border-danger-700 bg-danger-50" : "border-line-200 bg-surface enabled:hover:bg-brand-50"}`}
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-muted text-[22px] font-bold">{right ? <Check className="size-6 text-success-700" aria-label="Đúng" /> : wrong ? <X className="size-6 text-danger-700" aria-label="Chưa đúng" /> : c}</span>
                    <span className="min-w-0 grow">{q.opt[i]}</span>
                  </button>
                );
              })}
            </div>

            <div aria-live="polite">
              {revealed && (
                <div className="mt-4 rounded-xl bg-surface-alt px-4 py-3 text-[20px] leading-8 text-ink-900">
                  <p className="font-bold">{picked === q.ans ? "Chính xác!" : `Đáp án đúng là ${q.ans}.`}</p>
                  {q.exp && <p>{q.exp}</p>}
                </div>
              )}
            </div>

            <div ref={actions} className="mt-4 flex scroll-mb-24 flex-wrap justify-end gap-2 lg:scroll-mb-8">
              {revealed ? (
                <>
                  <Button variant="ghost" onClick={() => setPicks(picks.slice(0, index))}>
                    <RotateCcw className="size-4" aria-hidden /> Bấm nhầm, chọn lại
                  </Button>
                  <Button className="min-h-12 px-6 text-[18px]" onClick={next}>
                    {index < questions.length - 1 ? "Câu tiếp theo" : "Xem kết quả"} <ArrowRight className="size-5" aria-hidden />
                  </Button>
                </>
              ) : (
                <Button variant="outline" className="min-h-12 px-6 text-[18px]" onClick={() => answer(null)}>
                  Chưa ai trả lời, hiện đáp án
                </Button>
              )}
            </div>
          </Card>
        </div>
      )}

      {done && (
        <Card className="max-w-[640px] text-center" aria-label="Kết thúc ván">
          <p className="text-[30px] leading-[42px] font-bold text-ink-900">Cả lớp đã chơi rất hay!</p>
          <p className="mt-1 text-[20px] text-ink-700">
            Trả lời đúng {scores.reduce((a, b) => a + b, 0)} / {questions.length} câu
          </p>
          {teams > 1 && (
            <ul className="mx-auto mt-4 flex max-w-[360px] flex-col gap-2">
              {scores.map((s, i) => (
                <li key={GAME_TEAMS[i]} className="flex justify-between rounded-xl bg-surface-alt px-4 py-2 text-[20px] font-semibold text-ink-900">
                  <span>{GAME_TEAMS[i]}</span>
                  <span className="tabular">{s} điểm</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button className="min-h-12 px-6 text-[18px]" onClick={start}>
              <Play className="size-5" aria-hidden /> Ván mới
            </Button>
            <Button variant="outline" className="min-h-12 px-6 text-[18px]" onClick={quit}>
              Đổi môn / cách chơi
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
