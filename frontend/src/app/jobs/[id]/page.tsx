'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobApi, Job, JobRequirement } from '@/lib/api';
import { ArrowLeft, ShieldCheck, ShieldAlert, Shield, Building2, MapPin, Clock, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function JobDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params.id as string;
  
  const [job, setJob] = useState<Job | null>(null);
  const [matchPreview, setMatchPreview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      try {
        const response = await jobApi.getById(jobId);
        setJob(response.data.data.job);
        setMatchPreview(response.data.data.matchPreview);
      } catch (error) {
        console.error('Failed to fetch job', error);
      } finally {
        setLoading(false);
      }
    };
    if (jobId) fetchJob();
  }, [jobId]);

  const handleApply = async () => {
    setApplying(true);
    try {
      await jobApi.apply(jobId);
      router.push('/applications');
    } catch (error: any) {
      console.error('Apply failed', error);
      if (error.response?.status === 409) {
        alert('You have already applied to this role.');
        router.push('/applications');
      } else {
        alert('Failed to apply. Please try again.');
      }
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!job) return <div className="min-h-screen bg-black text-white p-8">Job not found.</div>;

  const isHighMatch = matchPreview?.overallMatch >= 80;

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans selection:bg-indigo-500/30 pt-24">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Jobs</span>
        </button>

        {/* Hero Section */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-8 md:p-12 backdrop-blur-md relative overflow-hidden">
          {/* Glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3"></div>
          
          <div className="flex flex-col md:flex-row gap-8 items-start relative z-10">
            <div className="w-24 h-24 bg-gradient-to-br from-zinc-800 to-black border border-zinc-700 rounded-3xl flex items-center justify-center shrink-0 shadow-2xl">
              <Building2 className="w-10 h-10 text-zinc-500" />
            </div>
            
            <div className="flex-1">
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white mb-4">
                {job.title}
              </h1>
              
              <div className="flex flex-wrap items-center gap-6 text-zinc-400 text-sm md:text-base font-medium">
                <span className="flex items-center gap-2 text-zinc-300">
                  <Building2 className="w-5 h-5" />
                  {typeof job.organization === 'string' ? 'Confido Partner' : (job.organization as any)?.name || 'Confido Partner'}
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" /> Remote
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="w-5 h-5" /> Posted {new Date(job.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
            
            {matchPreview && (
              <div className="w-full md:w-auto bg-black/60 border border-zinc-800 rounded-2xl p-6 text-center backdrop-blur-md min-w-[200px]">
                <p className="text-sm font-semibold text-zinc-400 mb-2 uppercase tracking-wider">Your Evidence Match</p>
                <div className="flex items-end justify-center gap-1">
                  <span className={`text-5xl font-extrabold ${isHighMatch ? 'text-emerald-400' : 'text-indigo-400'}`}>
                    {matchPreview.overallMatch}
                  </span>
                  <span className={`text-xl font-bold mb-1 ${isHighMatch ? 'text-emerald-400' : 'text-indigo-400'}`}>%</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Description */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-black border border-zinc-800/80 rounded-3xl p-8">
              <h2 className="text-2xl font-bold text-white mb-6">About the Role</h2>
              <div className="prose prose-invert prose-zinc max-w-none">
                <p className="whitespace-pre-wrap text-zinc-300 leading-relaxed">
                  {job.description}
                </p>
              </div>
            </div>
          </div>

          {/* Sidebar: Match Breakdown */}
          <div className="space-y-6">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 backdrop-blur-sm sticky top-24">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-400" />
                Capability Match
              </h3>
              
              <div className="space-y-4 mb-8">
                {matchPreview?.requirements?.map((req: JobRequirement, index: number) => {
                  const isVerified = req.status === 'VERIFIED';
                  const isClaimed = req.status === 'CLAIMED';
                  const isMissing = req.status === 'MISSING';
                  const isContradicted = req.status === 'CONTRADICTED';

                  return (
                    <div key={index} className="flex flex-col gap-2 p-3 bg-black/50 border border-zinc-800/80 rounded-xl">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-zinc-200">{req.skill}</span>
                        {req.type === 'REQUIRED' && (
                          <span className="text-[10px] uppercase font-bold tracking-wider text-indigo-400 px-2 py-0.5 bg-indigo-500/10 rounded border border-indigo-500/20">
                            Required
                          </span>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-2 text-xs font-medium">
                        {isVerified && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                        {isClaimed && <Shield className="w-4 h-4 text-indigo-400" />}
                        {isMissing && <div className="w-4 h-4 text-zinc-600 flex items-center justify-center">-</div>}
                        {isContradicted && <ShieldAlert className="w-4 h-4 text-red-400" />}
                        
                        <span className={
                          isVerified ? 'text-emerald-400' :
                          isClaimed ? 'text-indigo-400' :
                          isContradicted ? 'text-red-400' : 'text-zinc-500'
                        }>
                          {isVerified ? `Verified (Score: ${req.evidenceScore})` :
                           isClaimed ? 'Claimed on Profile' :
                           isContradicted ? 'Contradicted by Evidence' : 'Missing'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleApply}
                disabled={applying}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl font-bold text-white shadow-lg shadow-indigo-500/25 border border-indigo-500/50 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {applying ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                <span>{applying ? 'Applying...' : 'Apply with Evidence Profile'}</span>
              </button>
              
              <p className="text-center text-xs text-zinc-500 mt-4">
                Applying shares your verified evidence with the recruiter instantly.
              </p>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
