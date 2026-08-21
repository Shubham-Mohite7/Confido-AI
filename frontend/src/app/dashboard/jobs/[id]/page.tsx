'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobApi, Job, Application } from '@/lib/api';
import { ArrowLeft, Users, ShieldCheck, Clock, CheckCircle2, AlertCircle, ChevronRight, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function JobApplicationsDashboard() {
  const router = useRouter();
  const params = useParams();
  const jobId = params.id as string;
  
  const [job, setJob] = useState<Job | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [jobRes, appsRes] = await Promise.all([
          jobApi.getById(jobId),
          jobApi.getApplications(jobId)
        ]);
        setJob(jobRes.data.data.job);
        setApplications(appsRes.data.data.applications);
      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    if (jobId) fetchData();
  }, [jobId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-zinc-400 animate-pulse">Loading Candidate Profiles...</p>
        </div>
      </div>
    );
  }

  if (!job) return <div className="text-white p-8">Job not found.</div>;

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans">
      <div className="max-w-7xl mx-auto">
        <button 
          onClick={() => router.push('/dashboard/jobs')}
          className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Roles</span>
        </button>

        {/* Job Header */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-8 mb-8 backdrop-blur-md relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
          
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 relative z-10">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-xs font-semibold rounded-full border border-indigo-500/20">
                  {job.status}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <Clock className="w-3.5 h-3.5" />
                  Posted {new Date(job.createdAt).toLocaleDateString()}
                </span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">{job.title}</h1>
              <div className="flex flex-wrap gap-2 mt-4">
                {job.requirements.map((req, i) => (
                  <span key={i} className={`text-xs px-2.5 py-1 rounded-md border ${req.type === 'REQUIRED' ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20' : 'bg-zinc-800 text-zinc-400 border-zinc-700'}`}>
                    {req.skill} {req.type === 'REQUIRED' ? '*' : ''}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="bg-black/50 border border-zinc-800 rounded-2xl p-4 min-w-[200px] text-center">
              <p className="text-zinc-400 text-sm font-medium mb-1">Total Applicants</p>
              <p className="text-4xl font-bold text-white">{applications.length}</p>
            </div>
          </div>
        </div>

        {/* Applications List */}
        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-400" />
          Candidate Pipeline
        </h2>

        {applications.length === 0 ? (
          <div className="text-center py-20 bg-zinc-900/30 border border-zinc-800/50 rounded-3xl border-dashed">
            <Users className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
            <p className="text-zinc-400">No candidates have applied yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {applications.map((app, index) => {
              const candidate = app.candidate as any;
              const match = app.currentMatchSnapshot;
              const isHighMatch = match?.overallMatch >= 80;
              
              return (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  key={app._id}
                  onClick={() => router.push(`/dashboard/applications/${app._id}`)}
                  className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 hover:bg-zinc-800/80 transition-all cursor-pointer flex flex-col md:flex-row items-center gap-6 group"
                >
                  <div className="flex-1 flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg">
                      {candidate?.name?.charAt(0) || 'C'}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-white group-hover:text-indigo-300 transition-colors">
                        {candidate?.name || 'Unknown Candidate'}
                      </h3>
                      <p className="text-sm text-zinc-400">{candidate?.email}</p>
                    </div>
                  </div>

                  {/* Trust Score */}
                  <div className="flex-1 max-w-[300px]">
                    <div className="flex items-end justify-between mb-2">
                      <div className="flex items-center gap-1.5 text-sm font-medium text-zinc-300">
                        <ShieldCheck className={`w-4 h-4 ${isHighMatch ? 'text-emerald-400' : 'text-indigo-400'}`} />
                        Evidence Match
                      </div>
                      <span className={`text-2xl font-bold ${isHighMatch ? 'text-emerald-400' : 'text-indigo-400'}`}>
                        {match?.overallMatch || 0}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${isHighMatch ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                        style={{ width: `${match?.overallMatch || 0}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between mt-1 text-xs text-zinc-500">
                      <span>{match?.evidenceCoverage}% Evidence Verified</span>
                      <span>{match?.requiredCoveragePercentage}% Required Skills</span>
                    </div>
                  </div>

                  {/* Status & Action */}
                  <div className="flex items-center gap-6 pl-4 md:border-l border-zinc-800">
                    <div className="text-right">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">Status</span>
                      <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-xs font-medium rounded-full border border-zinc-700">
                        {app.status}
                      </span>
                    </div>
                    <button className="w-10 h-10 rounded-full bg-zinc-800 text-white flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
