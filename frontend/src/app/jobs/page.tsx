'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { jobApi, Job } from '@/lib/api';
import { Search, Briefcase, ChevronRight, ShieldCheck, Clock, MapPin, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function StudentJobsBoard() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await jobApi.getAll();
        setJobs(response.data.data.jobs);
      } catch (error) {
        console.error('Failed to fetch jobs', error);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans selection:bg-indigo-500/30 pt-24">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Section */}
        <div className="mb-12 text-center md:text-left">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-4">
            Discover Roles That Match Your Proven Skills
          </h1>
          <p className="text-zinc-400 text-lg md:text-xl max-w-2xl">
            Confido connects you with companies that value verified evidence over keywords. 
            Apply with your Evidence Profile for an instant capability match.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-10">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            <input 
              type="text" 
              placeholder="Search by role, skill, or company..."
              className="w-full bg-zinc-900/60 border border-zinc-800 rounded-full py-4 pl-12 pr-6 text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
          </div>
          <button className="px-8 py-4 bg-zinc-900 border border-zinc-800 rounded-full font-medium hover:bg-zinc-800 transition-colors">
            Filters
          </button>
        </div>

        {/* Jobs List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-full h-40 bg-zinc-900/40 border border-zinc-800 rounded-3xl animate-pulse"></div>
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900/20 border border-zinc-800/50 rounded-3xl border-dashed">
            <Briefcase className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No active roles right now</h3>
            <p className="text-zinc-400">Check back soon for new opportunities.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.filter(j => j.status === 'PUBLISHED').map((job, index) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                key={job._id}
                onClick={() => router.push(`/jobs/${job._id}`)}
                className="group relative bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 hover:bg-zinc-800/60 hover:border-zinc-700 transition-all cursor-pointer overflow-hidden backdrop-blur-sm"
              >
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl group-hover:bg-indigo-500/10 transition-all"></div>
                
                <div className="flex flex-col md:flex-row gap-6 items-start md:items-center relative z-10">
                  {/* Company Logo Placeholder */}
                  <div className="w-16 h-16 bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 rounded-2xl flex items-center justify-center shrink-0">
                    <Building2 className="w-8 h-8 text-zinc-500" />
                  </div>

                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-white group-hover:text-indigo-400 transition-colors mb-1">
                      {job.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-400 mb-4">
                      <span className="flex items-center gap-1.5 font-medium text-zinc-300">
                        {typeof job.organization === 'string' ? 'Confido Partner' : (job.organization as any)?.name || 'Confido Partner'}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" /> Remote
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" /> Posted {new Date(job.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {job.requirements.slice(0, 5).map((req, i) => (
                        <span key={i} className="text-xs px-2.5 py-1 bg-black/50 text-zinc-300 rounded-md border border-zinc-800">
                          {req.skill}
                        </span>
                      ))}
                      {job.requirements.length > 5 && (
                        <span className="text-xs px-2.5 py-1 text-zinc-500">
                          +{job.requirements.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="w-full md:w-auto flex flex-row md:flex-col items-center md:items-end justify-between gap-4 mt-4 md:mt-0 border-t md:border-t-0 md:border-l border-zinc-800 pt-4 md:pt-0 md:pl-6">
                    <div className="text-center md:text-right">
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">Status</p>
                      <span className="text-sm font-medium text-emerald-400 flex items-center justify-center md:justify-end gap-1.5">
                        <ShieldCheck className="w-4 h-4" /> Recruiting
                      </span>
                    </div>
                    
                    <button className="flex items-center gap-2 px-5 py-2.5 bg-white text-black rounded-full font-medium hover:bg-zinc-200 transition-colors shadow-lg shadow-white/5">
                      <span>View Role</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
