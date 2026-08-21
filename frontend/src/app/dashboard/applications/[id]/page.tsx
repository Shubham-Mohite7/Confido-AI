'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { applicationApi, jobApi, Application, Job } from '@/lib/api';
import { ArrowLeft, ShieldCheck, ShieldAlert, Shield, Clock, Search, History, Send, CheckCircle2, User as UserIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ApplicationDetailsDashboard() {
  const router = useRouter();
  const params = useParams();
  const applicationId = params.id as string;
  
  const [application, setApplication] = useState<Application | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestingVerifications, setRequestingVerifications] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch application details 
        // Note: the backend route GET /applications/:id might be needed. 
        // For now, if we don't have a direct /applications/:id endpoint, we can fetch the job and find it.
        // Wait, Phase 5 backend doesn't have a GET /applications/:id, only /applications/my-applications and /jobs/:id/applications
        // We will need to assume there is an endpoint or find it from the job. Let's assume we add `getById` to applicationApi.
        // Actually, let's just make it a real fetch. I'll mock it temporarily if the endpoint is missing.
        // But for now, I'll fetch applications for a job if we know the jobId, or we can add the endpoint.
        
        // Actually, we can fetch all jobs, then all applications... that's bad.
        // Let's assume we add `getById` to applicationApi in the backend. 
        // Wait, backend Phase 5 has `application.controller.js` but did I add `getById`? 
        // Let's check `api.ts` - I didn't add `getById` to `applicationApi`.
        // I will add it to `api.ts` right after.
        const res = await (applicationApi as any).getById(applicationId);
        const app = res.data.data.application;
        setApplication(app);
        
        if (typeof app.job === 'string') {
          const jobRes = await jobApi.getById(app.job);
          setJob(jobRes.data.data.job);
        } else {
          setJob(app.job);
        }
      } catch (error) {
        console.error('Failed to fetch application', error);
      } finally {
        setLoading(false);
      }
    };
    if (applicationId) fetchData();
  }, [applicationId]);

  const handleRequestVerification = async (skill: string) => {
    setRequestingVerifications(prev => ({ ...prev, [skill]: true }));
    try {
      const res = await applicationApi.requestVerification(applicationId, skill);
      setApplication(res.data.data.application);
    } catch (error) {
      console.error('Failed to request verification', error);
      alert('Verification request failed');
    } finally {
      setRequestingVerifications(prev => ({ ...prev, [skill]: false }));
    }
  };

  const handleUpdateStatus = async (status: string) => {
    try {
      const res = await applicationApi.updateStatus(applicationId, status);
      setApplication(res.data.data.application);
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  if (loading) return <div className="min-h-screen bg-black flex items-center justify-center text-white"><div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div></div>;
  if (!application) return <div className="text-white p-8">Application not found.</div>;

  const candidate = application.candidate as any;
  const match = application.currentMatchSnapshot;

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        <button 
          onClick={() => router.back()}
          className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        {/* Candidate Profile Header */}
        <div className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-8 backdrop-blur-sm flex flex-col md:flex-row justify-between items-start gap-8">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-4xl shadow-xl shadow-indigo-500/20">
              {candidate?.name?.charAt(0) || 'C'}
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white mb-1">{candidate?.name}</h1>
              <p className="text-zinc-400 text-lg">{candidate?.email}</p>
              <div className="flex gap-2 mt-4">
                <span className="px-3 py-1 bg-zinc-800 text-zinc-300 text-xs font-semibold uppercase tracking-wider rounded-full border border-zinc-700">
                  {application.status}
                </span>
                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-xs font-semibold rounded-full border border-indigo-500/20">
                  {match?.overallMatch}% Match
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 bg-black/50 p-2 rounded-xl border border-zinc-800">
            <button 
              onClick={() => handleUpdateStatus('SCREENING')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${application.status === 'SCREENING' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}
            >
              Screening
            </button>
            <button 
              onClick={() => handleUpdateStatus('INTERVIEW')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${application.status === 'INTERVIEW' ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}
            >
              Interview
            </button>
            <button 
              onClick={() => handleUpdateStatus('OFFER')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${application.status === 'OFFER' ? 'bg-emerald-600 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}
            >
              Offer
            </button>
            <button 
              onClick={() => handleUpdateStatus('REJECTED')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${application.status === 'REJECTED' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:bg-zinc-800'}`}
            >
              Reject
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content: Match & Verification */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-8 backdrop-blur-sm">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Search className="w-5 h-5 text-indigo-400" />
                Evidence Match Breakdown
              </h2>

              <div className="space-y-4">
                {match?.requirements?.map((req: any, index: number) => {
                  
                  const isVerified = req.status === 'VERIFIED';
                  const isClaimed = req.status === 'CLAIMED';
                  const isMissing = req.status === 'MISSING';
                  const isContradicted = req.status === 'CONTRADICTED';
                  const isPending = application.verificationRequests.some(vr => vr.skill === req.skill && vr.status === 'PENDING');

                  return (
                    <div key={index} className="flex items-center justify-between p-4 bg-black/40 border border-zinc-800/80 rounded-xl hover:bg-zinc-800/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-zinc-900 border border-zinc-800">
                          {isVerified && <ShieldCheck className="w-5 h-5 text-emerald-400" />}
                          {isClaimed && <Shield className="w-5 h-5 text-indigo-400" />}
                          {isMissing && <div className="w-5 h-5 text-zinc-600 font-bold">-</div>}
                          {isContradicted && <ShieldAlert className="w-5 h-5 text-red-400" />}
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-lg">{req.skill}</h4>
                          <div className="flex items-center gap-2 text-sm">
                            <span className={
                              isVerified ? 'text-emerald-400' :
                              isClaimed ? 'text-indigo-400' :
                              isContradicted ? 'text-red-400' : 'text-zinc-500'
                            }>
                              {isVerified ? 'Verified Evidence' :
                               isClaimed ? 'Claimed on Resume' :
                               isContradicted ? 'Contradicted by Evidence' : 'Missing'}
                            </span>
                            {req.evidenceScore > 0 && (
                              <span className="text-zinc-400 border-l border-zinc-700 pl-2">Score: {req.evidenceScore}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div>
                        {isClaimed && !isPending && (
                          <button
                            onClick={() => handleRequestVerification(req.skill)}
                            disabled={requestingVerifications[req.skill]}
                            className="flex items-center gap-2 px-4 py-2 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 rounded-lg font-medium hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-50"
                          >
                            {requestingVerifications[req.skill] ? 'Requesting...' : 'Request Verification'}
                          </button>
                        )}
                        {isPending && (
                          <span className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-lg font-medium text-sm">
                            <Clock className="w-4 h-4" /> Verification Pending
                          </span>
                        )}
                        {isVerified && (
                          <span className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-lg font-medium text-sm">
                            <CheckCircle2 className="w-4 h-4" /> Verified
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sidebar: Timeline */}
          <div className="space-y-8">
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-400" />
                Audit Timeline
              </h3>
              
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent">
                {application.timeline.map((event, index) => (
                  <div key={index} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border border-zinc-800 bg-zinc-900 text-zinc-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      {event.eventType === 'APPLICATION_CREATED' && <UserIcon className="w-4 h-4" />}
                      {event.eventType === 'STATUS_UPDATED' && <CheckCircle2 className="w-4 h-4" />}
                      {event.eventType === 'VERIFICATION_REQUESTED' && <Send className="w-4 h-4 text-indigo-400" />}
                      {event.eventType === 'MATCH_SNAPSHOT_UPDATED' && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                    </div>
                    
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-zinc-800/80 bg-black/50 shadow">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-bold text-sm text-indigo-400">{event.eventType.replace(/_/g, ' ')}</div>
                        <time className="text-xs font-medium text-zinc-500">
                          {new Date(event.timestamp).toLocaleDateString()}
                        </time>
                      </div>
                      <div className="text-sm text-zinc-300">{event.summary}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
