'use client';

import { useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { verificationApi, VerificationQuestion } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';
import {
    ShieldCheck,
    ShieldAlert,
    ChevronRight,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    ArrowLeft,
    Loader2,
    FileText,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

// ─── Status badge helper ─────────────────────────────────────────────────────

const VerificationStatusBadge = ({ status }: { status: string }) => {
    const configs: Record<string, { label: string; className: string }> = {
        VERIFIED:           { label: 'Verified',            className: 'border-evidence-verified text-evidence-verified bg-evidence-verified/10' },
        PARTIALLY_VERIFIED: { label: 'Partially Verified',  className: 'border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/20' },
        UNVERIFIED:         { label: 'Unverified',          className: 'border-evidence-review text-evidence-review bg-evidence-review/10' },
        CONTRADICTED:       { label: 'Contradicted',        className: 'border-evidence-risk text-evidence-risk bg-evidence-risk/10' },
    };
    const cfg = configs[status] || configs.UNVERIFIED;
    return <Badge variant="outline" className={`text-xs font-mono ${cfg.className}`}>{cfg.label}</Badge>;
};

// ─── Main Verification Session Page ─────────────────────────────────────────

export default function VerificationSessionPage() {
    const params = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();
    const sessionId = params.sessionId as string;

    const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [completionResult, setCompletionResult] = useState<any>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['verification-session', sessionId],
        queryFn: () => verificationApi.getSession(sessionId),
        enabled: !!sessionId,
        refetchInterval: false,
    });

    const submitAnswerMutation = useMutation({
        mutationFn: ({ questionId, answerText }: { questionId: string; answerText: string }) =>
            verificationApi.submitAnswer(sessionId, questionId, answerText),
        onSuccess: (res, variables) => {
            setSubmitError(null);
            const isComplete = res.data?.data?.isComplete;
            if (isComplete) {
                // All questions answered — ready to complete
            } else {
                setCurrentQuestionIdx(prev => prev + 1);
            }
            queryClient.invalidateQueries({ queryKey: ['verification-session', sessionId] });
        },
        onError: (err: any) => {
            setSubmitError(err?.response?.data?.error?.message || 'Failed to submit answer. Please try again.');
        },
    });

    const completeMutation = useMutation({
        mutationFn: () => verificationApi.completeSession(sessionId),
        onSuccess: (res) => {
            setCompletionResult(res.data?.data);
            queryClient.invalidateQueries({ queryKey: ['my-claims'] });
        },
        onError: (err: any) => {
            setSubmitError(err?.response?.data?.error?.message || 'Failed to complete session. Please try again.');
        },
    });

    if (isLoading) return <LoadingState message="Loading verification session..." />;
    if (isError) return (
        <ErrorState
            message={error instanceof Error ? error.message : 'Failed to load session.'}
            onRetry={() => queryClient.invalidateQueries({ queryKey: ['verification-session', sessionId] })}
        />
    );

    const session = data?.data?.data?.session;
    if (!session) return <ErrorState message="Session not found." onRetry={() => router.push('/dashboard/claims')} />;

    if (session.status === 'expired') {
        return (
            <div className="max-w-2xl mx-auto space-y-6">
                <div className="flex items-center gap-3 p-4 rounded-lg bg-evidence-risk/5 border border-evidence-risk/20">
                    <XCircle className="h-5 w-5 text-evidence-risk" />
                    <div>
                        <p className="text-sm font-semibold text-evidence-risk">Session Expired</p>
                        <p className="text-xs text-muted-foreground">This verification session has expired. Start a new session from your Claims Inbox.</p>
                    </div>
                </div>
                <Link href="/dashboard/claims"><Button variant="outline" className="gap-2"><ArrowLeft className="h-4 w-4" />Back to Claims</Button></Link>
            </div>
        );
    }

    // ── Completion Result View ────────────────────────────────────────────────
    if (completionResult) {
        const { verificationStatus, confidenceScore, evidence } = completionResult;
        const pct = Math.round(confidenceScore * 100);
        return (
            <div className="max-w-2xl mx-auto space-y-6 pb-10">
                <div className="text-center space-y-3 py-6">
                    {verificationStatus === 'VERIFIED' ? (
                        <CheckCircle2 className="h-14 w-14 text-evidence-verified mx-auto" />
                    ) : verificationStatus === 'CONTRADICTED' ? (
                        <XCircle className="h-14 w-14 text-evidence-risk mx-auto" />
                    ) : (
                        <ShieldAlert className="h-14 w-14 text-amber-500 mx-auto" />
                    )}
                    <h1 className="text-2xl font-bold">Verification Complete</h1>
                    <VerificationStatusBadge status={verificationStatus} />
                    <p className="text-muted-foreground text-sm">
                        Evidence has been recorded and your profile has been updated.
                    </p>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold">Evidence Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Confidence bar */}
                        <div>
                            <div className="flex justify-between text-xs mb-1.5">
                                <span className="text-muted-foreground font-medium">Confidence Score</span>
                                <span className="font-mono font-bold">{pct}%</span>
                            </div>
                            <div className="h-2 rounded-full bg-muted overflow-hidden">
                                <div
                                    className={cn(
                                        'h-full rounded-full transition-all',
                                        pct >= 70 ? 'bg-evidence-verified' : pct >= 30 ? 'bg-amber-500' : 'bg-evidence-risk'
                                    )}
                                    style={{ width: `${pct}%` }}
                                />
                            </div>
                        </div>

                        {/* Dimension scores */}
                        {evidence?.structuredEvaluation && (
                            <div className="grid grid-cols-2 gap-3 pt-2">
                                {[
                                    ['Technical Correctness', evidence.structuredEvaluation.technical_correctness],
                                    ['Depth', evidence.structuredEvaluation.depth],
                                    ['Specificity', evidence.structuredEvaluation.specificity],
                                    ['Reasoning', evidence.structuredEvaluation.reasoning],
                                    ['Consistency', evidence.structuredEvaluation.consistency],
                                    ['Evidence Strength', evidence.structuredEvaluation.evidence_strength],
                                ].map(([label, score]) => (
                                    <div key={label as string} className="bg-muted/30 rounded-md p-3">
                                        <p className="text-2xs text-muted-foreground mb-1">{label}</p>
                                        <p className={cn(
                                            'text-lg font-bold font-mono',
                                            (score as number) >= 70 ? 'text-evidence-verified' :
                                            (score as number) >= 40 ? 'text-amber-600' : 'text-evidence-risk'
                                        )}>{score}/100</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Supported/Unsupported observations */}
                        {evidence?.structuredEvaluation?.supported_claims?.length > 0 && (
                            <div className="space-y-1.5">
                                <p className="text-xs font-semibold text-evidence-verified">Evidence Observed</p>
                                {evidence.structuredEvaluation.supported_claims.slice(0, 3).map((obs: string, i: number) => (
                                    <div key={i} className="flex items-start gap-2 text-xs">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-evidence-verified mt-0.5 shrink-0" />
                                        <span className="text-foreground/80">{obs}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {evidence?.structuredEvaluation?.unsupported_claims?.length > 0 && (
                            <div className="space-y-1.5">
                                <p className="text-xs font-semibold text-muted-foreground">Gaps Identified</p>
                                {evidence.structuredEvaluation.unsupported_claims.slice(0, 3).map((gap: string, i: number) => (
                                    <div key={i} className="flex items-start gap-2 text-xs">
                                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                                        <span className="text-foreground/80">{gap}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                    <CardFooter className="border-t border-border/40">
                        <Link href="/dashboard/claims" className="w-full">
                            <Button className="w-full">View My Evidence Profile</Button>
                        </Link>
                    </CardFooter>
                </Card>
            </div>
        );
    }

    const questions: VerificationQuestion[] = session.questions || [];
    const currentQ = questions[currentQuestionIdx];
    const answeredCount = session.answeredCount ?? Object.keys(answers).length;
    const allAnswered = answeredCount >= questions.length;

    // ── Active Session View ───────────────────────────────────────────────────
    return (
        <div className="max-w-2xl mx-auto space-y-6 pb-10">
            {/* Header */}
            <div>
                <Link href="/dashboard/claims" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-4 transition-colors">
                    <ArrowLeft className="h-3 w-3" /> Back to Claims
                </Link>
                <div className="space-y-2">
                    <Badge variant="outline" className="text-xs border-primary/30 text-primary bg-primary/5">
                        Claim Verification Session
                    </Badge>
                    <h1 className="text-xl font-bold">Verify Your Capability</h1>
                    <p className="text-sm text-muted-foreground">{session.strategyRationale}</p>
                </div>
            </div>

            {/* Progress bar */}
            <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span>{answeredCount} of {questions.length} answered</span>
                    <span>{Math.round((answeredCount / Math.max(questions.length, 1)) * 100)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${(answeredCount / Math.max(questions.length, 1)) * 100}%` }}
                    />
                </div>
            </div>

            {/* Anti-BS disclaimer */}
            <div className="flex items-start gap-2.5 text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 border border-border/40">
                <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <p>
                    Your answers will be evaluated on <strong>technical correctness, specificity, and reasoning depth</strong> — not fluency or confidence of language. Be specific about real implementations, real tradeoffs, and real decisions you made.
                </p>
            </div>

            {/* All answered → ready to complete */}
            {allAnswered ? (
                <Card className="border-evidence-verified/30 bg-evidence-verified/5">
                    <CardContent className="p-6 text-center space-y-4">
                        <CheckCircle2 className="h-10 w-10 text-evidence-verified mx-auto" />
                        <div>
                            <p className="font-semibold text-sm">All questions answered</p>
                            <p className="text-xs text-muted-foreground mt-1">Click below to complete verification and generate your Evidence record.</p>
                        </div>
                        {submitError && (
                            <p className="text-xs text-evidence-risk bg-evidence-risk/10 p-2 rounded">{submitError}</p>
                        )}
                        <Button
                            onClick={() => completeMutation.mutate()}
                            disabled={completeMutation.isPending}
                            className="gap-2"
                        >
                            {completeMutation.isPending
                                ? <><Loader2 className="h-4 w-4 animate-spin" />Generating Evidence...</>
                                : <><ShieldCheck className="h-4 w-4" />Complete Verification</>
                            }
                        </Button>
                    </CardContent>
                </Card>
            ) : currentQ ? (
                /* Current Question */
                <QuestionCard
                    question={currentQ}
                    questionNumber={currentQuestionIdx + 1}
                    totalQuestions={questions.length}
                    onSubmit={(answerText) => {
                        setAnswers(prev => ({ ...prev, [currentQ.id]: answerText }));
                        submitAnswerMutation.mutate({ questionId: currentQ.id, answerText });
                    }}
                    isSubmitting={submitAnswerMutation.isPending}
                    error={submitError}
                />
            ) : null}
        </div>
    );
}

// ─── Question Card Component ─────────────────────────────────────────────────

function QuestionCard({
    question, questionNumber, totalQuestions, onSubmit, isSubmitting, error
}: {
    question: VerificationQuestion;
    questionNumber: number;
    totalQuestions: number;
    onSubmit: (text: string) => void;
    isSubmitting: boolean;
    error: string | null;
}) {
    const [text, setText] = useState('');
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    const minWords = 50;

    return (
        <Card className="border-border">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground font-medium">Question {questionNumber} of {totalQuestions}</span>
                    {question.isFollowUp && (
                        <Badge variant="outline" className="text-2xs">Follow-up</Badge>
                    )}
                </div>
                <CardTitle className="text-base leading-relaxed font-semibold">
                    {question.questionText}
                </CardTitle>
                {question.expectedConcepts?.length > 0 && (
                    <CardDescription className="text-xs pt-1">
                        Consider covering: {question.expectedConcepts.join(', ')}
                    </CardDescription>
                )}
            </CardHeader>
            <CardContent>
                <textarea
                    className={cn(
                        "w-full min-h-[160px] p-3 text-sm rounded-md border bg-background resize-none",
                        "focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40",
                        "placeholder:text-muted-foreground/50 transition-all"
                    )}
                    placeholder="Be specific. Describe real implementations, actual decisions you made, and concrete tradeoffs you considered. Vague or generic answers will not verify the claim."
                    value={text}
                    onChange={e => setText(e.target.value)}
                    disabled={isSubmitting}
                    maxLength={3000}
                />
                <div className="flex justify-between items-center mt-2">
                    <span className={cn(
                        'text-xs',
                        wordCount < minWords ? 'text-muted-foreground' : 'text-evidence-verified'
                    )}>
                        {wordCount} words {wordCount < minWords ? `(minimum ${minWords} recommended)` : '✓'}
                    </span>
                    <span className="text-xs text-muted-foreground">{text.length}/3000</span>
                </div>
                {error && (
                    <p className="text-xs text-evidence-risk mt-2 bg-evidence-risk/10 p-2 rounded">{error}</p>
                )}
            </CardContent>
            <CardFooter className="border-t border-border/40 bg-background/50">
                <Button
                    onClick={() => onSubmit(text)}
                    disabled={isSubmitting || text.trim().length < 20}
                    className="ml-auto gap-2"
                >
                    {isSubmitting
                        ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting...</>
                        : <>Submit Answer <ChevronRight className="h-4 w-4" /></>
                    }
                </Button>
            </CardFooter>
        </Card>
    );
}
