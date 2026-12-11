import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Coins,
  FileCode2,
  GraduationCap,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { practiceService } from '../../services/skillSwapService';
import { getErrorMessage } from '../../services/api';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input, Textarea } from '../../components/common/FormControls';
import { Modal } from '../../components/common/Modal';
import { PageHeroBanner } from '../../components/common/PageHeroBanner';
import { RevealOnScroll } from '../../components/common/RevealOnScroll';
import { CardSkeleton, EmptyState, ErrorState } from '../../components/common/States';

const TYPE_TABS = [
  { id: 'practice', label: 'Practice Drills (+10 cr)', icon: Code2 },
  { id: 'assignment', label: 'Assignments (+25 cr)', icon: FileCode2 },
  { id: 'exam', label: 'Certification Exams (+40 cr)', icon: GraduationCap },
];

const DIFFICULTY_VARIANTS = {
  beginner: 'emerald',
  intermediate: 'indigo',
  advanced: 'amber',
};

const formatTimer = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const PracticePlatformPage = () => {
  const { wallet, refreshAuth } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('practice');
  const [selectedTrack, setSelectedTrack] = useState('All');

  // Active Runner Modal State
  const [activeItem, setActiveItem] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState([]);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [checkedDeliverables, setCheckedDeliverables] = useState([]);
  const [submitResult, setSubmitResult] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['practice-catalog'],
    queryFn: () => practiceService.getCatalog(),
  });

  const items = useMemo(() => data?.items || [], [data]);
  const summary = data?.summary || {};

  const tracks = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.skillTrack).filter(Boolean)));
    return ['All', ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (item.type !== activeTab) return false;
      if (selectedTrack !== 'All' && item.skillTrack !== selectedTrack) return false;
      return true;
    });
  }, [items, activeTab, selectedTrack]);

  // Countdown timer for timed exams
  useEffect(() => {
    if (!activeItem || activeItem.type !== 'exam' || submitResult || secondsLeft <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeItem, submitResult, secondsLeft]);

  const openModuleRunner = (item) => {
    setActiveItem(item);
    setSubmitResult(null);
    if (item.type === 'assignment') {
      setSubmissionText(item.submission?.submissionText || '');
      setSubmissionUrl(item.submission?.submissionUrl || '');
      setCheckedDeliverables(item.submission?.completedDeliverables || []);
      setSelectedAnswers([]);
      setSecondsLeft(0);
    } else {
      setSelectedAnswers(new Array(item.questions?.length || 0).fill(-1));
      setSecondsLeft((item.estimatedMinutes || 15) * 60);
    }
  };

  const closeModuleRunner = () => {
    setActiveItem(null);
    setSubmitResult(null);
  };

  const submitMutation = useMutation({
    mutationFn: ({ id, payload }) => practiceService.submit(id, payload),
    onSuccess: async (res) => {
      setSubmitResult(res);
      await refreshAuth();
      queryClient.invalidateQueries({ queryKey: ['practice-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['my-achievements'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (res.creditsAwarded > 0) {
        toast.success(res.message);
      } else if (res.passed) {
        toast.success(res.message);
      } else {
        toast.info(res.message);
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleToggleDeliverable = (label) => {
    setCheckedDeliverables((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const handleSubmitRunner = (e) => {
    e.preventDefault();
    if (!activeItem) return;

    if (activeItem.type === 'assignment') {
      submitMutation.mutate({
        id: activeItem._id,
        payload: {
          submissionText,
          submissionUrl,
          completedDeliverables: checkedDeliverables,
        },
      });
      return;
    }

    if (selectedAnswers.some((ans) => ans < 0)) {
      toast.error('Please answer every question before submitting.');
      return;
    }

    submitMutation.mutate({
      id: activeItem._id,
      payload: { answers: selectedAnswers },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        compact
        livePulse
        image="/images/skills-workshop.jpg"
        imageAlt="Learner practicing skills and solving assessments"
        eyebrow="Practice & Earn Credits"
        title="Learner Practice Platform"
        subtitle="Sharpen real-world skills with interactive drills, hands-on assignments, and timed certification exams—and earn SkillSwap Credits as you complete them."
        rightContent={
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-2.5 text-center backdrop-blur-md">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                {summary.totalCompleted ?? 0}/{summary.totalItems ?? 0}
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-indigo-100">
                Completed
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-300/30 bg-emerald-500/20 px-4 py-2.5 text-center backdrop-blur-md">
              <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                +{summary.totalPracticeCredits ?? 0} cr
              </p>
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-100">
                Earned Here
              </p>
            </div>
          </div>
        }
      />

      {/* Quick Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
            <Coins className="h-4 w-4 text-[#4338CA]" />
            Available Wallet Balance
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
            {wallet?.balance ?? 0} cr
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
            <Code2 className="h-4 w-4 text-emerald-600" />
            Practice Drills Done
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
            {summary.practiceCompleted ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
            <ClipboardCheck className="h-4 w-4 text-indigo-600" />
            Assignments Completed
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
            {summary.assignmentsCompleted ?? 0}
          </p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#64748B] dark:text-slate-400">
            <Trophy className="h-4 w-4 text-amber-600" />
            Exams Passed
          </div>
          <p className="mt-1 font-display text-2xl font-bold text-[#172033] tabular-nums dark:text-white">
            {summary.examsPassed ?? 0}
          </p>
        </Card>
      </div>

      {/* Category Tabs & Skill Track Filter */}
      <Card className="p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2 border-b border-[#E5E7EB] pb-3 dark:border-slate-800">
            {TYPE_TABS.map((t) => {
              const Icon = t.icon;
              const count = items.filter((i) => i.type === t.id).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    activeTab === t.id
                      ? 'bg-[#4338CA] text-white'
                      : 'border border-[#E5E7EB] bg-[#F8F9FC] text-[#64748B] hover:bg-[#EEF2FF] hover:text-[#4338CA] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      activeTab === t.id
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-[#172033] dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748B]">Skill Track:</span>
            {tracks.map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  selectedTrack === track
                    ? 'bg-[#EEF2FF] text-[#4338CA] ring-1 ring-[#C7D2FE] dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'bg-[#F8F9FC] text-[#64748B] hover:text-[#172033] dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {track}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Module Cards */}
      {isLoading ? (
        <CardSkeleton count={4} />
      ) : isError ? (
        <ErrorState description={getErrorMessage(error)} onRetry={refetch} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No modules in this track"
          description="Switch skill tracks or tabs to explore more practice drills, assignments, and exams."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredItems.map((item, idx) => {
            const isPassed = Boolean(item.submission?.passed);
            return (
              <RevealOnScroll key={item._id} delay={Math.min(idx * 50, 200)}>
                <Card hover className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="indigo">{item.skillTrack}</Badge>
                        <Badge
                          variant={DIFFICULTY_VARIANTS[item.difficulty] || 'neutral'}
                          className="capitalize"
                        >
                          {item.difficulty}
                        </Badge>
                      </div>
                      <Badge variant={isPassed ? 'emerald' : 'amber'} className="tabular-nums">
                        {isPassed ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            Earned +{item.submission?.creditsAwarded || item.creditReward} cr
                          </>
                        ) : (
                          <>
                            <Coins className="h-3 w-3" />+{item.creditReward} cr reward
                          </>
                        )}
                      </Badge>
                    </div>

                    <h2 className="mt-3 font-display text-base font-bold text-[#172033] dark:text-white">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {item.estimatedMinutes} min
                      </span>
                      {item.type !== 'assignment' ? (
                        <span>
                          {item.questionCount} questions • Pass {item.passingPercent}%+
                        </span>
                      ) : (
                        <span>{item.assignmentDeliverables?.length || 0} deliverables</span>
                      )}
                      {item.submission && (
                        <span className="font-semibold text-[#4338CA] dark:text-indigo-300">
                          Best: {item.submission.percentage}%
                        </span>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant={isPassed ? 'outline' : 'primary'}
                      onClick={() => openModuleRunner(item)}
                    >
                      {isPassed ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Review / Retake
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          {item.type === 'assignment'
                            ? 'Start Assignment'
                            : item.type === 'exam'
                            ? 'Start Exam'
                            : 'Start Practice'}
                        </>
                      )}
                    </Button>
                  </div>
                </Card>
              </RevealOnScroll>
            );
          })}
        </div>
      )}

      {/* Interactive Practice / Assignment / Exam Runner Modal */}
      <Modal
        isOpen={Boolean(activeItem)}
        onClose={closeModuleRunner}
        title={activeItem?.title || 'Practice Module'}
        subtitle={
          activeItem?.type === 'assignment'
            ? `Complete all deliverables and submit your solution to earn +${activeItem?.creditReward} credits.`
            : `${activeItem?.questionCount || 0} questions • Pass with ${
                activeItem?.passingPercent || 60
              }%+ to earn +${activeItem?.creditReward} credits.`
        }
        size="lg"
      >
        {activeItem && (
          <div className="space-y-5">
            {activeItem.type === 'exam' && !submitResult && (
              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  Timed Skill Assessment
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3.5 w-3.5" />
                  Time remaining: {formatTimer(secondsLeft)}
                </span>
              </div>
            )}

            {submitResult ? (
              <div className="space-y-4">
                <div
                  className={`rounded-2xl border p-4 ${
                    submitResult.passed
                      ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100'
                      : 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {submitResult.passed ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      )}
                      <div>
                        <p className="font-display text-base font-bold">
                          {submitResult.passed ? 'Passed!' : 'Keep Practicing!'}{' '}
                          {typeof submitResult.percentage === 'number'
                            ? `(${submitResult.percentage}%)`
                            : ''}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed">{submitResult.message}</p>
                      </div>
                    </div>
                    {submitResult.creditsAwarded > 0 && (
                      <Badge variant="emerald" className="shrink-0 tabular-nums">
                        <Award className="h-3 w-3" />+{submitResult.creditsAwarded} cr
                      </Badge>
                    )}
                  </div>
                </div>

                {Array.isArray(submitResult.breakdown) && submitResult.breakdown.length > 0 && (
                  <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                    {submitResult.breakdown.map((b, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border p-3.5 text-xs ${
                          b.isCorrect
                            ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/20'
                            : 'border-rose-200 bg-rose-50/40 dark:border-rose-900/40 dark:bg-rose-950/20'
                        }`}
                      >
                        <p className="font-semibold text-[#172033] dark:text-white">
                          Q{idx + 1}. {b.question}
                        </p>
                        <p className="mt-1 text-[#475569] dark:text-slate-300">
                          Your answer:{' '}
                          <span className="font-medium">
                            {b.options?.[b.selectedIndex] ?? '—'}
                          </span>{' '}
                          • Correct:{' '}
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                            {b.options?.[b.correctIndex]}
                          </span>
                        </p>
                        {b.explanation && (
                          <p className="mt-1 text-[#64748B] dark:text-slate-400">
                            {b.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-2">
                  {!submitResult.passed && (
                    <Button
                      variant="outline"
                      onClick={() => openModuleRunner(activeItem)}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Try Again
                    </Button>
                  )}
                  <Button onClick={closeModuleRunner}>Done</Button>
                </div>
              </div>
            ) : activeItem.type === 'assignment' ? (
              <form onSubmit={handleSubmitRunner} className="space-y-4">
                <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/60 p-4 text-sm text-[#172033] dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-slate-200">
                  <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#4338CA] dark:text-indigo-300">
                    Assignment Brief
                  </p>
                  <p className="leading-relaxed">{activeItem.assignmentPrompt}</p>
                </div>

                {activeItem.assignmentDeliverables?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Required Deliverables Checklist
                    </p>
                    {activeItem.assignmentDeliverables.map((deliv) => (
                      <label
                        key={deliv}
                        className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5E7EB] p-3 text-sm hover:bg-[#F8F9FC] dark:border-slate-800 dark:hover:bg-slate-800/50"
                      >
                        <input
                          type="checkbox"
                          checked={checkedDeliverables.includes(deliv)}
                          onChange={() => handleToggleDeliverable(deliv)}
                          className="mt-0.5 h-4 w-4 rounded accent-[#4338CA]"
                        />
                        <span className="text-[#172033] dark:text-slate-200">{deliv}</span>
                      </label>
                    ))}
                  </div>
                )}

                <Textarea
                  label="Your Solution & Explanation"
                  rows={5}
                  required
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  placeholder="Write your solution code, architecture notes, or step-by-step explanation (min 30 characters)..."
                />

                <Input
                  label="GitHub / Gist / Demo URL (optional)"
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  placeholder="https://github.com/..."
                />

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={closeModuleRunner}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={submitMutation.isPending}>
                    <CheckCircle2 className="h-4 w-4" />
                    Submit Assignment (+{activeItem.creditReward} cr)
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSubmitRunner} className="space-y-4">
                <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
                  {(activeItem.questions || []).map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-[#E5E7EB] p-4 dark:border-slate-800"
                    >
                      <p className="text-sm font-semibold text-[#172033] dark:text-white">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="mt-3 space-y-2">
                        {(q.options || []).map((opt, optIdx) => {
                          const chosen = selectedAnswers[qIdx] === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setSelectedAnswers((prev) => {
                                  const next = [...prev];
                                  next[qIdx] = optIdx;
                                  return next;
                                })
                              }
                              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                                chosen
                                  ? 'border-[#4338CA] bg-[#EEF2FF] text-[#4338CA] dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200'
                                  : 'border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F8F9FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                                  chosen
                                    ? 'border-[#4338CA] bg-[#4338CA] text-white'
                                    : 'border-[#CBD5E1] dark:border-slate-600'
                                }`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3 dark:border-slate-800">
                  <span className="text-xs text-[#64748B] tabular-nums">
                    Answered {selectedAnswers.filter((a) => a >= 0).length} of{' '}
                    {activeItem.questions?.length || 0}
                  </span>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={closeModuleRunner}>
                      Cancel
                    </Button>
                    <Button type="submit" loading={submitMutation.isPending}>
                      Submit Answers
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
