'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { interviewApi } from '@/lib/api';
import { PageHeader } from '@/components/PageHeader';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Mic,
  Brain,
  Code2,
  Users,
  Layers,
  BookOpen,
  MessageSquare,
  Clock,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Zap,
  Play,
  Award,
  Target,
  ChevronRight,
} from 'lucide-react';
import { formatDistanceToNow } from '@/lib/dateUtils';

// ─── Constants ────────────────────────────────────────────────────────────────

const JOB_ROLES = [
  'Software Engineer',
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'Machine Learning Engineer',
  'DevOps Engineer',
  'Product Manager',
  'System Architect',
  'Cloud Engineer',
];

const INTERVIEW_CATEGORIES = [
  { id: 'technical', label: 'Technical', icon: Code2, desc: 'Data structures, algorithms, system concepts', color: 'from-blue-500 to-blue-600' },
  { id: 'hr', label: 'HR Round', icon: Users, desc: 'Culture fit, motivation, soft skills', color: 'from-purple-500 to-purple-600' },
  { id: 'behavioral', label: 'Behavioral', icon: MessageSquare, desc: 'STAR-format situational questions', color: 'from-green-500 to-green-600' },
  { id: 'project_discussion', label: 'Project Deep Dive', icon: BookOpen, desc: 'Resume projects, architecture, decisions', color: 'from-orange-500 to-orange-600' },
  { id: 'system_design', label: 'System Design', icon: Layers, desc: 'Scalability, trade-offs, distributed systems', color: 'from-red-500 to-red-600' },
  { id: 'coding_explanation', label: 'Coding Logic', icon: Brain, desc: 'Walk through code & algorithms verbally', color: 'from-teal-500 to-teal-600' },
];

const DIFFICULTY_OPTIONS = [
  { id: 'beginner', label: 'Beginner', desc: 'Entry level questions' },
  { id: 'intermediate', label: 'Intermediate', desc: 'Mid-level depth & complexity' },
  { id: 'advanced', label: 'Advanced', desc: 'Senior / expert level', },
];

const READINESS_COLORS: Record<string, string> = {
  High: 'text-green-500 bg-green-500/10',
  Medium: 'text-yellow-500 bg-yellow-500/10',
  Low: 'text-red-500 bg-red-500/10',
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function InterviewCenterPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState('Software Engineer');
  const [selectedCategory, setSelectedCategory] = useState('technical');
  const [selectedDifficulty, setSelectedDifficulty] = useState('intermediate');
  const [jobDescription, setJobDescription] = useState('');
  const [showJdField, setShowJdField] = useState(false);

  // ── Fetch history ──
  const { data: historyData, isLoading: historyLoading, isError: historyError } = useQuery({
    queryKey: ['interview-engine-history'],
    queryFn: () => interviewApi.getHistory({ limit: 5 }),
  });

  const history = historyData?.data?.data?.interviews || [];

  // ── Start session mutation ──
  const startMutation = useMutation({
    mutationFn: () => interviewApi.startSession({
      jobRole: selectedRole,
      interviewCategory: selectedCategory,
      difficulty: selectedDifficulty,
      jobDescription: showJdField ? jobDescription : '',
    }),
    onSuccess: (res) => {
      const sessionId = res.data?.data?.session?._id;
      if (sessionId) router.push(`/dashboard/interview/${sessionId}`);
    },
  });

  const selectedCategoryMeta = INTERVIEW_CATEGORIES.find(c => c.id === selectedCategory);

  return (
    <div className="min-h-screen bg-background p-6 space-y-8">
      <PageHeader
        title="Interview Center"
        description="AI-powered interview practice that evaluates your technical ability, communication, and problem-solving."
        icon={Mic}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* ── Configuration Panel ── */}
        <div className="xl:col-span-2 space-y-6">

          {/* Step 1: Role */}
          <Card className="border border-border/50 bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">1</span>
                Target Role
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {JOB_ROLES.map(role => (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition-all border',
                      selectedRole === role
                        ? 'bg-primary text-primary-foreground border-primary shadow-md'
                        : 'border-border/50 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Step 2: Category */}
          <Card className="border border-border/50 bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">2</span>
                Interview Type
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {INTERVIEW_CATEGORIES.map(cat => {
                  const Icon = cat.icon;
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={cn(
                        'relative p-4 rounded-xl border text-left transition-all group',
                        isSelected
                          ? 'border-primary/60 bg-primary/10 shadow-md'
                          : 'border-border/40 hover:border-primary/30 hover:bg-muted/30'
                      )}
                    >
                      <div className={cn(
                        'flex items-center justify-center w-10 h-10 rounded-lg mb-2 bg-gradient-to-br text-white',
                        cat.color
                      )}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="font-semibold text-sm text-foreground">{cat.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{cat.desc}</p>
                      {isSelected && (
                        <CheckCircle2 className="absolute top-3 right-3 h-4 w-4 text-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Difficulty */}
          <Card className="border border-border/50 bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">3</span>
                Difficulty Level
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                {DIFFICULTY_OPTIONS.map(diff => (
                  <button
                    key={diff.id}
                    onClick={() => setSelectedDifficulty(diff.id)}
                    className={cn(
                      'flex-1 p-3 rounded-xl border text-center transition-all',
                      selectedDifficulty === diff.id
                        ? 'border-primary/60 bg-primary/10 shadow-md'
                        : 'border-border/40 hover:border-primary/30 hover:bg-muted/30'
                    )}
                  >
                    <p className="font-semibold text-sm">{diff.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{diff.desc}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Optional JD */}
          <div>
            <button
              onClick={() => setShowJdField(!showJdField)}
              className="text-sm text-primary hover:underline flex items-center gap-1"
            >
              {showJdField ? '− Hide' : '+ Add'} Job Description (optional — improves question relevance)
            </button>
            {showJdField && (
              <textarea
                value={jobDescription}
                onChange={e => setJobDescription(e.target.value)}
                placeholder="Paste the job description here…"
                className="mt-3 w-full h-32 p-3 text-sm rounded-lg border border-border/50 bg-muted/30 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              />
            )}
          </div>

          {/* Start Button */}
          <Button
            size="lg"
            className="w-full h-14 text-base font-semibold gap-3 shadow-lg"
            disabled={startMutation.isPending}
            onClick={() => startMutation.mutate()}
          >
            {startMutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Generating questions…
              </>
            ) : (
              <>
                <Play className="h-5 w-5" />
                Start {selectedCategoryMeta?.label} Interview — {selectedRole}
                <ArrowRight className="h-5 w-5" />
              </>
            )}
          </Button>

          {startMutation.isError && (
            <p className="text-sm text-destructive text-center">
              {(startMutation.error as Error)?.message || 'Failed to start interview. Please try again.'}
            </p>
          )}
        </div>

        {/* ── Info Panel + History ── */}
        <div className="space-y-6">
          {/* What gets evaluated */}
          <Card className="border border-border/50 bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                What Gets Evaluated
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: 'Technical Accuracy', desc: 'Concept correctness & depth', icon: Code2, weight: '45%' },
                { label: 'Communication', desc: 'Clarity, structure, STAR format', icon: MessageSquare, weight: '20%' },
                { label: 'Confidence', desc: 'Assertiveness, hedging detection', icon: Award, weight: '15%' },
                { label: 'Problem Solving', desc: 'Trade-offs, edge cases, approach', icon: Brain, weight: '20%' },
              ].map(d => (
                <div key={d.label} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <d.icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-foreground">{d.label}</p>
                      <span className="text-xs text-muted-foreground">{d.weight}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{d.desc}</p>
                  </div>
                </div>
              ))}
              <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-xs text-primary font-medium">
                  🎯 Interview contributes 20% to your Placement Readiness Score
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Session info */}
          <Card className="border border-border/50 bg-card/60 backdrop-blur-sm">
            <CardContent className="pt-5 space-y-3">
              {[
                { icon: Target, label: '7 targeted questions', desc: 'Adaptive to your level' },
                { icon: Clock, label: '~15–20 minutes', desc: 'Per session' },
                { icon: TrendingUp, label: 'Updates your readiness', desc: 'Immediately after completion' },
                { icon: Mic, label: 'Voice input supported', desc: 'Type or speak your answers' },
              ].map(i => (
                <div key={i.label} className="flex items-center gap-3">
                  <i.icon className="h-4 w-4 text-primary shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{i.label}</p>
                    <p className="text-xs text-muted-foreground">{i.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recent History */}
          <Card className="border border-border/50 bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Recent Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              {historyLoading && <LoadingState message="Loading history…" />}
              {historyError && <p className="text-sm text-muted-foreground">Could not load history.</p>}
              {!historyLoading && history.length === 0 && (
                <EmptyState icon={Clock} title="No interviews yet" description="Complete your first interview to see history here." />
              )}
              {history.map(session => (
                <div
                  key={session._id}
                  className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0 cursor-pointer hover:bg-muted/20 -mx-2 px-2 rounded-lg transition-colors"
                  onClick={() => router.push(`/dashboard/interview/${session._id}/report`)}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{session.jobRole}</p>
                    <p className="text-xs text-muted-foreground">{session.interviewCategory} · {formatDistanceToNow(new Date(session.startedAt))}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {session.overallScore != null && (
                      <span className="text-sm font-bold text-primary">{session.overallScore}%</span>
                    )}
                    {session.readinessLevel && (
                      <Badge className={cn('text-xs', READINESS_COLORS[session.readinessLevel])}>
                        {session.readinessLevel}
                      </Badge>
                    )}
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
