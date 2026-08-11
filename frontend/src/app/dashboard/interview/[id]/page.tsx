'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { interviewApi, type InterviewEngineQuestion, type AnswerEvaluation } from '@/lib/api';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Mic, MicOff, Send, ChevronRight, Clock, CheckCircle2,
  Brain, MessageSquare, Code2, Target, Zap, AlertCircle,
  TrendingUp, ArrowRight, Volume2, Users, Layers, BookOpen,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type SessionPhase = 'loading' | 'questioning' | 'evaluating' | 'feedback' | 'completing' | 'completed';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  technical: Code2,
  hr: Users,
  behavioral: MessageSquare,
  project_discussion: BookOpen,
  system_design: Layers,
  coding_explanation: Brain,
};

const DIMENSION_COLORS: Record<string, string> = {
  technical: 'bg-blue-500',
  communication: 'bg-purple-500',
  confidence: 'bg-green-500',
  problemSolving: 'bg-orange-500',
  clarity: 'bg-teal-500',
};

// ─── Voice Recorder Hook ──────────────────────────────────────────────────────

function useVoiceRecorder(onTranscript: (text: string) => void) {
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map(r => r[0].transcript)
        .join(' ');
      onTranscript(transcript);
    };

    recognition.onend = () => setIsRecording(false);
    recognitionRef.current = recognition;
  }, [onTranscript]);

  const toggleRecording = useCallback(() => {
    if (!recognitionRef.current) return;
    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
    }
  }, [isRecording]);

  return { isRecording, isSupported, toggleRecording };
}

// ─── Score Bar ────────────────────────────────────────────────────────────────

function ScoreBar({ label, score, colorClass }: { label: string; score: number; colorClass: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground capitalize">{label}</span>
        <span className="font-semibold">{score}%</span>
      </div>
      <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-700', colorClass)}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

// ─── Question Card ────────────────────────────────────────────────────────────

function QuestionCard({ question, number, total }: { question: InterviewEngineQuestion; number: number; total: number }) {
  const Icon = CATEGORY_ICONS[question.category] || Brain;
  return (
    <Card className="border border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs capitalize">{question.category.replace('_', ' ')}</Badge>
                {question.isFollowUp && (
                  <Badge className="text-xs bg-orange-500/10 text-orange-500 border-orange-500/30">Follow-up</Badge>
                )}
                <Badge variant="secondary" className="text-xs capitalize">{question.difficulty}</Badge>
              </div>
            </div>
          </div>
          <span className="text-xs text-muted-foreground shrink-0">{number}/{total}</span>
        </div>
        <p className="text-lg font-medium text-foreground leading-relaxed">{question.questionText}</p>
        {question.resumeContext && (
          <p className="mt-3 text-xs text-muted-foreground italic">
            📌 Based on your resume: {question.resumeContext}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Answer Feedback Panel ────────────────────────────────────────────────────

function FeedbackPanel({ evaluation }: { evaluation: AnswerEvaluation }) {
  const overallScore = evaluation.scores.overall;
  const scoreColor = overallScore >= 75 ? 'text-green-500' : overallScore >= 55 ? 'text-yellow-500' : 'text-red-500';

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Overall score */}
      <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/20 border border-border/40">
        <div className={cn('text-4xl font-bold', scoreColor)}>{overallScore}</div>
        <div>
          <p className="font-semibold text-foreground">Answer Score</p>
          <p className="text-sm text-muted-foreground">{evaluation.feedback}</p>
        </div>
      </div>

      {/* Dimension scores */}
      <div className="grid grid-cols-2 gap-3">
        {Object.entries(evaluation.scores)
          .filter(([k]) => k !== 'overall')
          .map(([dim, score]) => (
            <ScoreBar key={dim} label={dim} score={score as number} colorClass={DIMENSION_COLORS[dim] || 'bg-primary'} />
          ))}
      </div>

      {/* Strengths / Improvements */}
      <div className="grid grid-cols-2 gap-3">
        {evaluation.strengths.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-green-500 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Strengths
            </p>
            {evaluation.strengths.slice(0, 3).map((s, i) => (
              <p key={i} className="text-xs text-muted-foreground">• {s}</p>
            ))}
          </div>
        )}
        {evaluation.improvements.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-orange-500 flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5" /> Improve
            </p>
            {evaluation.improvements.slice(0, 3).map((imp, i) => (
              <p key={i} className="text-xs text-muted-foreground">• {imp}</p>
            ))}
          </div>
        )}
      </div>

      {/* Evidence */}
      {evaluation.evidence.filter(e => e.proof).slice(0, 2).map((ev, i) => (
        <div key={i} className={cn('p-3 rounded-lg text-xs border', ev.verdict === 'positive' ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20')}>
          <p className={cn('font-medium mb-1', ev.verdict === 'positive' ? 'text-green-500' : 'text-red-500')}>
            {ev.verdict === 'positive' ? '✓' : '✗'} {ev.claim}
          </p>
          {ev.proof && <p className="text-muted-foreground italic">&quot;{ev.proof}&quot;</p>}
        </div>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function LiveInterviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [answer, setAnswer] = useState('');
  const [phase, setPhase] = useState<SessionPhase>('loading');
  const [currentQuestion, setCurrentQuestion] = useState<InterviewEngineQuestion | null>(null);
  const [lastEvaluation, setLastEvaluation] = useState<AnswerEvaluation | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Timer ──
  useEffect(() => {
    const timer = setInterval(() => setElapsedSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // ── Voice recorder ──
  const { isRecording, isSupported: voiceSupported, toggleRecording } = useVoiceRecorder((transcript) => {
    setAnswer(prev => (prev ? prev + ' ' + transcript : transcript).trim());
  });

  // ── Load session ──
  const { data: sessionData, isLoading, isError } = useQuery({
    queryKey: ['interview-session', id],
    queryFn: () => interviewApi.getSession(id),
    enabled: !!id,
  });

  useEffect(() => {
    const d = sessionData?.data?.data;
    if (!d) return;
    if (d.session.status === 'completed') {
      router.push(`/dashboard/interview/${id}/report`);
      return;
    }
    if (d.currentQuestion) {
      setCurrentQuestion(d.currentQuestion);
      setPhase('questioning');
    }
  }, [sessionData, id, router]);

  const session = sessionData?.data?.data?.session;

  // ── Submit answer ──
  const submitMutation = useMutation({
    mutationFn: (answerText: string) =>
      interviewApi.submitAnswer(id, { questionId: currentQuestion!.id, answerText }),
    onMutate: () => setPhase('evaluating'),
    onSuccess: (res) => {
      const d = res.data?.data;
      if (!d) return;
      setLastEvaluation(d.evaluation);
      setPhase('feedback');
    },
    onError: () => setPhase('questioning'),
  });

  // ── Next question ──
  const nextMutation = useMutation({
    mutationFn: () => interviewApi.nextQuestion(id),
    onSuccess: (res) => {
      const d = res.data?.data;
      setLastEvaluation(null);
      setAnswer('');
      if (d?.sessionComplete || !d?.question) {
        setPhase('completing');
        completeMutation.mutate();
      } else {
        setCurrentQuestion(d.question);
        setPhase('questioning');
        setTimeout(() => textareaRef.current?.focus(), 100);
      }
    },
  });

  // ── Complete ──
  const completeMutation = useMutation({
    mutationFn: () => interviewApi.completeSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-engine-history'] });
      router.push(`/dashboard/interview/${id}/report`);
    },
  });

  const handleSubmit = () => {
    if (!answer.trim() || !currentQuestion || phase !== 'questioning') return;
    submitMutation.mutate(answer.trim());
  };

  if (isLoading) return <LoadingState message="Loading interview session…" />;
  if (isError) return <ErrorState message="Could not load interview session." />;

  const progress = session ? Math.round((session.answeredCount / session.totalQuestions) * 100) : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Header Bar ── */}
      <div className="border-b border-border/50 bg-card/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="font-semibold text-sm">{session?.jobRole || 'Interview'}</span>
            <Badge variant="outline" className="text-xs capitalize">
              {session?.interviewCategory?.replace('_', ' ')}
            </Badge>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>{formatTime(elapsedSeconds)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">{session?.answeredCount || 0}/{session?.totalQuestions || 7}</span>
              <div className="w-24 h-1.5 bg-muted/40 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-8 space-y-6">

        {/* Loading / Evaluating states */}
        {(phase === 'evaluating' || phase === 'completing') && (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-muted-foreground font-medium animate-pulse">
              {phase === 'evaluating' ? 'AI is evaluating your answer…' : 'Generating your report…'}
            </p>
          </div>
        )}

        {/* Questioning phase */}
        {phase === 'questioning' && currentQuestion && (
          <div className="space-y-6">
            <QuestionCard
              question={currentQuestion}
              number={currentQuestion.number}
              total={currentQuestion.total}
            />

            {/* Answer Input */}
            <Card className="border border-border/50">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-muted-foreground">Your Answer</p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{answer.split(/\s+/).filter(Boolean).length} words</span>
                    {voiceSupported && (
                      <button
                        onClick={toggleRecording}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                          isRecording
                            ? 'bg-red-500/10 text-red-500 border border-red-500/30 animate-pulse'
                            : 'bg-muted/40 text-muted-foreground hover:bg-muted/60'
                        )}
                      >
                        {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {isRecording ? 'Stop Recording' : 'Voice Input'}
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  ref={textareaRef}
                  value={answer}
                  onChange={e => setAnswer(e.target.value)}
                  placeholder="Type your answer here… Be specific and use examples from your experience."
                  className="w-full h-40 p-3 text-sm rounded-lg border border-border/40 bg-muted/20 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && e.ctrlKey) handleSubmit();
                  }}
                />
                {isRecording && (
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex gap-0.5">
                      {[0, 1, 2, 3].map(i => (
                        <div
                          key={i}
                          className="w-1 bg-red-500 rounded-full animate-pulse"
                          style={{ height: `${8 + Math.random() * 16}px`, animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-red-500 font-medium">Recording… speak clearly</span>
                  </div>
                )}
                <div className="flex items-center justify-between mt-3">
                  <p className="text-xs text-muted-foreground">
                    Ctrl+Enter to submit · Minimum 15 characters
                  </p>
                  <Button
                    onClick={handleSubmit}
                    disabled={answer.trim().length < 15 || phase !== 'questioning'}
                    className="gap-2"
                  >
                    <Send className="h-4 w-4" />
                    Submit Answer
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Feedback phase */}
        {phase === 'feedback' && lastEvaluation && currentQuestion && (
          <div className="space-y-6">
            <QuestionCard
              question={currentQuestion}
              number={currentQuestion.number}
              total={currentQuestion.total}
            />

            {/* Original answer */}
            <Card className="border border-border/40">
              <CardContent className="pt-4">
                <p className="text-xs font-semibold text-muted-foreground mb-2">YOUR ANSWER</p>
                <p className="text-sm text-foreground leading-relaxed">{answer}</p>
              </CardContent>
            </Card>

            {/* Evaluation */}
            <Card className="border border-primary/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Brain className="h-4 w-4 text-primary" />
                  AI Evaluation
                </CardTitle>
              </CardHeader>
              <CardContent>
                <FeedbackPanel evaluation={lastEvaluation} />
              </CardContent>
            </Card>

            {/* Next button */}
            <div className="flex justify-end">
              <Button
                size="lg"
                onClick={() => nextMutation.mutate()}
                disabled={nextMutation.isPending}
                className="gap-2"
              >
                {nextMutation.isPending ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    {(session?.answeredCount || 0) + 1 >= (session?.totalQuestions || 7) ? 'Finish & Get Report' : 'Next Question'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
