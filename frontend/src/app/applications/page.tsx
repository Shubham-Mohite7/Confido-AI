'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { applicationApi, Application } from '@/lib/api';
import { Briefcase, Building2, ChevronRight, MapPin, Clock, Search, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';

export default function MyApplicationsPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const response = await applicationApi.getMyApplications();
        setApplications(response.data.data.applications);
      } catch (error) {
        console.error('Failed to fetch applications', error);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'APPLIED': return { label: 'Application Received', color: 'bg-zinc-800 text-zinc-300 border-zinc-700' };
      case 'SCREENING': return { label: 'Under Review', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' };
      case 'VERIFICATION_REQUESTED': return { label: 'Verification Required', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' };
      case 'INTERVIEW': return { label: 'Interview Phase', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' };
      case 'OFFER': return { label: 'Offer Received', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' };
      case 'REJECTED': return { label: 'Not Moving Forward', color: 'bg-red-500/10 text-red-500 border-red-500/20' };
      default: return { label: status, color: 'bg-zinc-800 text-zinc-300 border-zinc-700' };
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans selection:bg-indigo-500/30 pt-24">
      <div className="max-w-5xl mx-auto">
        
        {/* Header Section */}
        <div className="mb-12">
          <h1 className="text-4xl font-extrabold tracking-tight text-white mb-4">
            My Applications
          </h1>
          <p className="text-zinc-400 text-lg">
            Track your job applications and respond to verification requests from recruiters.
          </p>
        </div>

        {/* Applications List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="w-full h-32 bg-zinc-900/40 border border-zinc-800 rounded-3xl animate-pulse"></div>
            ))}
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900/20 border border-zinc-800/50 rounded-3xl border-dashed">
            <Briefcase className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No applications yet</h3>
            <p className="text-zinc-400 mb-6">Discover roles that match your evidence profile and apply with one click.</p>
            <Link href="/jobs">
              <button className="px-6 py-3 bg-white text-black rounded-full font-medium hover:bg-zinc-200 transition-colors">
                Browse Jobs
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {applications.map((app, index) => {
              const job = app.job as any;
              const match = app.currentMatchSnapshot;
              const status = getStatusDisplay(app.status);
              const hasPendingVerifications = app.verificationRequests?.some(vr => vr.status === 'PENDING');

              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  key={app._id}
                  className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 hover:bg-zinc-800/60 hover:border-zinc-700 transition-all group backdrop-blur-sm relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl group-hover:bg-indigo-500/10 transition-all"></div>
                  
                  <div className="flex flex-col md:flex-row gap-6 relative z-10">
                    <div className="w-16 h-16 bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 rounded-2xl flex items-center justify-center shrink-0 shadow-lg">
                      <Building2 className="w-8 h-8 text-zinc-500" />
                    </div>

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between mb-2 gap-4">
                        <h2 className="text-2xl font-bold text-white group-hover:text-indigo-400 transition-colors">
                          {job?.title}
                        </h2>
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${status.color}`}>
                          {status.label}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-400 mb-4">
                        <span className="font-medium text-zinc-300">
                          {typeof job?.organization === 'string' ? 'Confido Partner' : (job?.organization as any)?.name || 'Confido Partner'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" /> Applied {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1.5 text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          <ShieldCheck className="w-3.5 h-3.5" /> {match?.overallMatch || 0}% Match
                        </span>
                      </div>

                      {hasPendingVerifications && (
                        <div className="mt-4 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-3 text-indigo-300">
                            <ShieldCheck className="w-5 h-5" />
                            <span className="text-sm font-medium">Recruiter requested verification for a claimed skill.</span>
                          </div>
                          <button 
                            onClick={() => router.push(`/dashboard/claims`)}
                            className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20"
                          >
                            Verify Now
                          </button>
                        </div>
                      )}
                    </div>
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
