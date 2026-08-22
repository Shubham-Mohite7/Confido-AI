'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { collegeApi, PlacementDrive } from '@/lib/api';
import { Briefcase, Calendar, ChevronRight, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CollegeDrivesPage() {
  const [drives, setDrives] = useState<PlacementDrive[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDrives = async () => {
      try {
        const response = await collegeApi.getDrives();
        setDrives(response.data.data.drives);
      } catch (error) {
        console.error('Failed to fetch drives', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDrives();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'CLOSED': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'DRAFT': return 'bg-zinc-800 text-zinc-400 border-zinc-700';
      case 'COMPLETED': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default: return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Placement Drives</h1>
          <p className="text-zinc-400 mt-2">Manage ongoing and upcoming campus recruitment drives.</p>
        </div>
        <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg transition-colors">
          Create Drive
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {drives.map((drive, idx) => (
            <Link href={`/dashboard/college/drives/${drive._id}`} key={drive._id}>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 hover:border-zinc-700 transition-colors group cursor-pointer h-full flex flex-col"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center border border-zinc-700 shrink-0">
                      {drive.company?.logo ? (
                        <img src={drive.company.logo} alt={drive.company.name} className="w-6 h-6 object-contain" />
                      ) : (
                        <Building2 className="w-5 h-5 text-zinc-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white line-clamp-1">{drive.name}</h3>
                      <p className="text-sm text-zinc-400">{drive.company?.name}</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-2 mb-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(drive.status)}`}>
                        {drive.status}
                    </span>
                </div>
                
                <div className="space-y-3 mt-auto pt-4 border-t border-zinc-800/50">
                  <div className="flex items-center text-sm text-zinc-400">
                    <Briefcase className="w-4 h-4 mr-2 text-zinc-500" />
                    <span>{drive.jobs?.length || 0} Jobs Available</span>
                  </div>
                  <div className="flex items-center text-sm text-zinc-400">
                    <Calendar className="w-4 h-4 mr-2 text-zinc-500" />
                    <span>Closes: {new Date(drive.dates?.registrationCloses).toLocaleDateString()}</span>
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
          
          {drives.length === 0 && (
            <div className="col-span-full py-12 text-center text-zinc-500 bg-zinc-900 border border-zinc-800 rounded-xl">
              No placement drives found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
