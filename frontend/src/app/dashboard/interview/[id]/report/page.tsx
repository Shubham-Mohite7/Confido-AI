'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { interviewApi, type DimensionScores } from '@/lib/api';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from 'recharts';
import {
  Trophy, TrendingUp, TrendingDown, Brain, MessageSquare,
  Code2, Target, CheckCircle2, AlertCircle, ArrowRight,
  Users, Clock, Layers, BookOpen, Mic, ChevronDown, ChevronUp,
  Zap, Award,
} from 'lucide-react';
import { formatDistanceToNow, formatDate } from '@/lib/dateUtils';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const scoreColor = (s: number) =>
  s >= 75 ? 'text-green-500' : s >= 55 ? 'text-yellow-500' : 'text-red-500';

const scoreBg = (s: number) =>
  s >= 75 ? 'bg-green-500/10 border-green-500/30' : s >= 55 ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-red-500/10 border-red-500/30';

const DIMENSION_LABELS: Record<string, string> = {
  technical: 'Technical',
  communication: 'Communication',
  confidence: 'Confidence',
  problemSolving: 'Problem Solving',
  clarity: 'Clarity',
};

const DIMENSION_ICONS: Record<string, React.ElementType> = {
  technical: Code2,
  communication: MessageSquare,
  confidence: Award,
  problemSolving: Brain,
  clarity: Target,
};

// ─── Score Gauge ──────────────────────────────────────────────────────────────

function ScoreGauge({ score }: { score: number }) {
  const angle = (score / 100) * 180;
  const color = score >= 75 ? '#22c55e' : score >= 55 ? '#eab308' : '#ef4444';

  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 200 110" className="w-56 h-32">
        {/* Background arc */}
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#3f3f46" strokeWidth="16" strokeLinecap="round" />
        {/* Score arc */}
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={`${(angle / 180) * 251.3} 251.3`}
          style={{ transition: 'stroke-dasharray 1.5s ease-out' }}
        />
        {/* Score text */}
        <text x="100" y="95" textAnchor="middle" fontSize="36" fontWeight="bold" fill={color}>{score}</text>
        <text x="100" y="108" textAnchor="middle" fontSize="12" fill="#71717a">out of 100</text>
      </svg>
    </div>
  );
}

// ─── Q&A Item ─────────────────────────────────────────────────────────────────

function QAItem({ item }: { item: any }) {
  const [expanded, setExpanded] = React.useState(false);
  const overall = item.answer?.scores?.overall ?? null;

  return (
    <div className="border border-border/40 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between p-4 hover:bg-muted/20 transition-colors text-left"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', overall != null ? scoreBg(overall) : 'bg-muted/30')}>
            {overall != null ? (
              <span className={cn('text-xs font-bold', scoreColor(overall))}>{overall}</span>
            ) : (
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{item.question.text}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge variant="outline" className="text-xs capitalize">{item.question.category.replace('_', ' ')}</Badge>
              {item.question.isFollowUp && <Badge className="text-xs bg-orange-500/10 text-orange-500 border-orange-500/30">Follow-up</Badge>}
            </div>
          </div>
        </div>
        {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
      </button>

      {expanded && item.answer && (
        <div className="border-t border-border/30 p-4 space-y-4 bg-muted/10">
          {/* Answer text */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-1">YOUR ANSWER</p>
            <p className="text-sm text-foreground leading-relaxed">{item.answer.text}</p>
            <p className="text-xs text-muted-foreground mt-1">{item.answer.wordCount} words · {item.answer.fillerWordCount} filler words</p>
          </div>

          {/* Dimension scores */}
          <div className="grid grid-cols-5 gap-2">
            {Object.entries(item.answer.scores)
              .filter(([k]) => k !== 'overall')
              .map(([dim, score]) => {
                const Icon = DIMENSION_ICONS[dim] || Target;
                return (
                  <div key={dim} className="text-center space-y-1">
                    <Icon className="h-4 w-4 mx-auto text-muted-foreground" />
                    <p className={cn('text-sm font-bold', scoreColor(score as number))}>{score as number}%</p>
                    <p className="text-xs text-muted-foreground leading-tight">{DIMENSION_LABELS[dim] || dim}</p>
                  </div>
                );
              })}
          </div>

          {/* Feedback */}
          {item.answer.feedback && (
            <p className="text-sm text-muted-foreground italic border-l-2 border-primary/40 pl-3">{item.answer.feedback}</p>
          )}

          {/* Strengths / Improvements */}
          <div className="grid grid-cols-2 gap-3">
            {item.answer.strengths?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-green-500 mb-1">Strengths</p>
                {item.answer.strengths.map((s: string, i: number) => (
                  <p key={i} className="text-xs text-muted-foreground">• {s}</p>
                ))}
              </div>
            )}
            {item.answer.improvements?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-orange-500 mb-1">Improve</p>
                {item.answer.improvements.map((imp: string, i: number) => (
                  <p key={i} className="text-xs text-muted-foreground">• {imp}</p>
                ))}
              </div>
            )}
          </div>

          {/* Evidence items with quotes */}
          {item.answer.evidence?.filter((e: any) => e.proof).slice(0, 2).map((ev: any, i: number) => (
            <div key={i} className={cn('p-2.5 rounded-lg text-xs border', ev.verdict === 'positive' ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20')}>
              <p className={cn('font-medium', ev.verdict === 'positive' ? 'text-green-500' : 'text-red-500')}>
                {ev.verdict === 'positive' ? '✓' : '✗'} {ev.claim}
              </p>
              {ev.proof && <p className="text-muted-foreground italic mt-0.5">&quot;{ev.proof}&quot;</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function InterviewReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['interview-report', id],
    queryFn: () => interviewApi.getReport(id),
    enabled: !!id,
    retry: 1,
  });

  if (isLoading) return <LoadingState message="Generating your interview report…" />;
  if (isError) return (
    <ErrorState
      message={(error as Error)?.message || 'Failed to load report. The interview may still be in progress.'}
      onRetry={refetch}
    />
  );

  const report = data?.data?.data?.report;
  if (!report) return <ErrorState message="Report not found." />;

  const { session, summary, readinessImpact, qaBreakdown } = report;

  // Radar chart data
  const radarData = summary?.dimensionScores
    ? Object.entries(summary.dimensionScores)
        .filter(([key]) => key !== 'overall')
        .map(([key, value]) => ({
          dimension: DIMENSION_LABELS[key] || key,
          score: value as number,
        }))
    : [];

  // Bar chart for dimension scores
  const categoryData = summary?.dimensionScores
    ? Object.entries(summary.dimensionScores)
        .filter(([cat, v]) => cat !== 'overall' && v != null && v > 0)
        .map(([cat, score]) => ({ category: cat.replace('_', ' '), score: score as number }))
    : [];

  const overallScore = summary?.overallScore ?? 0;
  const readinessLevel = summary?.readinessLevel;
  const readinessColors = { High: 'text-green-500', Medium: 'text-yellow-500', Low: 'text-red-500' };

  return (
    <div className="min-h-screen bg-background p-6 space-y-8 max-w-5xl mx-auto">
      <PageHeader
        title="Interview Report"
        description={`${session.jobRole} · ${session.interviewCategory?.replace('_', ' ')} · ${formatDate(session.startedAt)}`}
        icon={<Trophy className="h-6 w-6" />}
      />

      {/* ── Hero Score ── */}
      <Card className="border border-border/50 bg-gradient-to-br from-card to-primary/5">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            {/* Gauge */}
            <div className="flex flex-col items-center">
              <ScoreGauge score={overallScore} />
              <div className="flex items-center gap-2 mt-2">
                {readinessLevel && (
                  <Badge className={cn('text-sm px-3 py-1', readinessLevel === 'High' ? 'bg-green-500/10 text-green-500 border-green-500/30' : readinessLevel === 'Medium' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' : 'bg-red-500/10 text-red-500 border-red-500/30')}>
                    {readinessLevel} Readiness
                  </Badge>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="space-y-4">
              {[
                { label: 'Questions Answered', value: `${session.answeredCount}/${session.totalQuestions}` },
                { label: 'Duration', value: `${Math.round(session.durationSeconds / 60)} min` },
                { label: 'Category', value: session.interviewCategory?.replace('_', ' ') },
                { label: 'Difficulty', value: session.difficulty, capitalize: true },
              ].map(s => (
                <div key={s.label} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="font-semibold capitalize">{s.value}</span>
                </div>
              ))}
            </div>

            {/* Readiness Impact */}
            <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-muted/20 border border-border/40">
              <p className="text-xs text-muted-foreground mb-2">Placement Readiness Impact</p>
              {readinessImpact?.previousScore != null ? (
                <>
                  <div className="flex items-center gap-2 text-2xl font-bold">
                    <span className="text-muted-foreground">{readinessImpact.previousScore}%</span>
                    <ArrowRight className="h-5 w-5" />
                    <span className="text-foreground">{readinessImpact.newScore}%</span>
                  </div>
                  <div className={cn('flex items-center gap-1 mt-1 text-sm font-semibold', readinessImpact.delta >= 0 ? 'text-green-500' : 'text-red-500')}>
                    {readinessImpact.delta >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    {readinessImpact.delta >= 0 ? '+' : ''}{readinessImpact.delta} points
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 text-center">20% interview weight applied</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground text-center">Complete Placement Readiness analysis first to see impact</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Dimension Radar + Bar ── */}
      {radarData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Skill Dimensions (Radar)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#3f3f46" />
                  <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: '#71717a' }} />
                  <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {categoryData.length > 0 && (
            <Card className="border border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Category Scores</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryData} layout="vertical" margin={{ left: 10 }}>
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#71717a' }} />
                    <YAxis type="category" dataKey="category" tick={{ fontSize: 11, fill: '#71717a' }} width={90} />
                    <Tooltip
                      contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: 8 }}
                      formatter={(v: number) => [`${v}%`, 'Score']}
                    />
                    <Bar dataKey="score" radius={4}>
                      {categoryData.map((entry, i) => (
                        <Cell key={i} fill={entry.score >= 75 ? '#22c55e' : entry.score >= 55 ? '#eab308' : '#ef4444'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ── Strengths & Weak Areas ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border border-green-500/20 bg-green-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-green-500 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Strong Areas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {summary?.strongAreas?.length > 0
              ? summary.strongAreas.map((s: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                    <span className="capitalize">{s}</span>
                  </div>
                ))
              : <p className="text-sm text-muted-foreground">Score higher on more questions to unlock strong areas.</p>
            }
          </CardContent>
        </Card>

        <Card className="border border-red-500/20 bg-red-500/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-red-500 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" /> Areas to Improve
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5">
            {summary?.weakAreas?.length > 0
              ? summary.weakAreas.map((w: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                    <span className="capitalize">{w}</span>
                  </div>
                ))
              : <p className="text-sm text-muted-foreground">Great job — no major weak areas identified!</p>
            }
          </CardContent>
        </Card>
      </div>

      {/* ── Improvement Plan ── */}
      {summary?.improvementPlan?.length > 0 && (
        <Card className="border border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" /> Improvement Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {summary.improvementPlan.map((step: string, i: number) => (
              <div key={i} className="flex items-start gap-3">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                <p className="text-sm text-muted-foreground">{step}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── Full Q&A Breakdown ── */}
      <Card className="border border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Full Q&A Breakdown
            <span className="text-xs text-muted-foreground font-normal">({qaBreakdown?.length || 0} questions)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {qaBreakdown?.map((item: any, i: number) => (
            <QAItem key={item.question.id || i} item={item} />
          ))}
        </CardContent>
      </Card>

      {/* ── Evidence from recruiter view ── */}
      {summary?.evidenceItems?.filter((e: any) => e.quote).length > 0 && (
        <Card className="border border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" /> Interview Evidence Trail
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {summary.evidenceItems.filter((e: any) => e.quote).slice(0, 6).map((ev: any, i: number) => (
              <div key={i} className={cn('p-3 rounded-lg border text-sm', ev.positive ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20')}>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="text-xs capitalize">{ev.dimension?.replace('_', ' ')}</Badge>
                  <span className={cn('text-xs font-medium', ev.positive ? 'text-green-500' : 'text-red-500')}>
                    {ev.positive ? '✓' : '✗'} {ev.observation}
                  </span>
                </div>
                {ev.quote && <p className="text-muted-foreground italic text-xs">&quot;{ev.quote}&quot;</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ── CTA ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => router.push('/dashboard/interview')}
        >
          Practice Again
        </Button>
        <Button
          className="flex-1 gap-2"
          onClick={() => router.push('/dashboard/readiness')}
        >
          <TrendingUp className="h-4 w-4" />
          View Placement Readiness
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
