'use client';

import React, { useEffect, useState } from 'react';
import { collegeApi, Cohort } from '@/lib/api';
import { Users } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CollegeCohortsPage() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCohorts = async () => {
      try {
        const response = await collegeApi.getCohorts();
        setCohorts(response.data.data.cohorts);
      } catch (error) {
        console.error('Failed to fetch cohorts', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCohorts();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Cohorts</h1>
          <p className="text-zinc-400 mt-2">Manage student groups by graduation year and department.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cohorts.map((cohort, idx) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              key={cohort._id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 hover:border-zinc-700 transition-colors"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-emerald-500/10 rounded-lg">
                  <Users className="w-5 h-5 text-emerald-400" />
                </div>
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                  cohort.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                  'bg-zinc-800 text-zinc-400 border border-zinc-700'
                }`}>
                  {cohort.status}
                </span>
              </div>
              
              <h3 className="text-lg font-semibold text-white mb-1">{cohort.name}</h3>
              
              <div className="space-y-2 mt-4 text-sm text-zinc-400">
                <div className="flex justify-between">
                  <span>Graduation Year</span>
                  <span className="text-zinc-200">{cohort.graduationYear}</span>
                </div>
                <div className="flex justify-between">
                  <span>Department</span>
                  <span className="text-zinc-200">{cohort.department}</span>
                </div>
                {cohort.program && (
                  <div className="flex justify-between">
                    <span>Program</span>
                    <span className="text-zinc-200">{cohort.program}</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          
          {cohorts.length === 0 && (
            <div className="col-span-full py-12 text-center text-zinc-500 bg-zinc-900 border border-zinc-800 rounded-xl">
              No cohorts found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
