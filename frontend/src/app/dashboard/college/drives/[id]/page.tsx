'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { collegeApi, PlacementDrive } from '@/lib/api';
import { Building2, Calendar, CheckCircle2, ChevronLeft, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function CollegeDriveDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [drive, setDrive] = useState<PlacementDrive | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    const fetchDrive = async () => {
      try {
        const response = await collegeApi.getDrive(params.id as string);
        setDrive(response.data.data.drive);
      } catch (error) {
        console.error('Failed to fetch drive', error);
      } finally {
        setLoading(false);
      }
    };
    if (params.id) {
      fetchDrive();
    }
  }, [params.id]);

  const handlePublish = async () => {
    try {
      setPublishing(true);
      const response = await collegeApi.publishDrive(params.id as string);
      setDrive(response.data.data.drive);
    } catch (error) {
      console.error('Failed to publish drive', error);
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!drive) {
    return (
      <div className="text-center py-20 text-zinc-400">
        Placement drive not found.
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <Link href="/dashboard/college/drives" className="inline-flex items-center text-sm text-zinc-400 hover:text-white mb-6 transition-colors">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to Drives
        </Link>
        
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 p-2">
              {drive.company?.logo ? (
                <img src={drive.company.logo} alt={drive.company.name} className="w-full h-full object-contain" />
              ) : (
                <Building2 className="w-8 h-8 text-zinc-500" />
              )}
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">{drive.name}</h1>
              <p className="text-lg text-zinc-400 mt-1">{drive.company?.name}</p>
              
              <div className="mt-3 flex items-center gap-3">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                  drive.status === 'OPEN' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                  'bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}>
                  {drive.status}
                </span>
              </div>
            </div>
          </div>
          
          {drive.status === 'DRAFT' && (
            <button 
              onClick={handlePublish}
              disabled={publishing}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium rounded-lg transition-colors flex items-center justify-center"
            >
              {publishing ? 'Publishing...' : 'Publish Drive'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Eligibility Criteria</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50">
                  <div className="text-zinc-500 mb-1">Minimum CGPA</div>
                  <div className="text-zinc-200 font-medium">{drive.eligibilityRules?.cgpa || 'No minimum'}</div>
                </div>
                <div className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50">
                  <div className="text-zinc-500 mb-1">Max Active Arrears</div>
                  <div className="text-zinc-200 font-medium">{drive.eligibilityRules?.maxArrears !== undefined ? drive.eligibilityRules.maxArrears : 'No limit'}</div>
                </div>
              </div>
              <div className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50 text-sm">
                  <div className="text-zinc-500 mb-1">Allowed Departments</div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {drive.eligibilityRules?.allowedDepartments?.length ? (
                      drive.eligibilityRules.allowedDepartments.map(dept => (
                        <span key={dept} className="px-2 py-1 bg-zinc-800 text-zinc-300 rounded text-xs">{dept}</span>
                      ))
                    ) : (
                      <span className="text-zinc-400">All Departments</span>
                    )}
                  </div>
              </div>
              <div className="bg-zinc-950/50 p-4 rounded-lg border border-zinc-800/50 text-sm">
                  <div className="text-zinc-500 mb-1">Graduation Years</div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {drive.eligibilityRules?.graduationYears?.length ? (
                      drive.eligibilityRules.graduationYears.map(yr => (
                        <span key={yr} className="px-2 py-1 bg-zinc-800 text-zinc-300 rounded text-xs">{yr}</span>
                      ))
                    ) : (
                      <span className="text-zinc-400">All Years</span>
                    )}
                  </div>
              </div>
            </div>
          </div>
          
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4">Associated Jobs</h2>
            {drive.jobs?.length > 0 ? (
                <div className="space-y-3">
                    {drive.jobs.map(job => (
                        <div key={job._id} className="flex justify-between items-center p-3 border border-zinc-800/50 rounded-lg bg-zinc-950/50">
                            <div>
                                <div className="text-zinc-200 font-medium">{job.title}</div>
                            </div>
                            <Link href={`/dashboard/jobs/${job._id}`} className="text-emerald-500 text-sm hover:underline">
                                View Job
                            </Link>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-zinc-500 text-sm text-center py-4">No jobs linked yet.</div>
            )}
          </div>
        </div>
        
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-zinc-400" />
                Important Dates
            </h2>
            <div className="space-y-4 text-sm relative before:absolute before:inset-0 before:ml-2.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent">
               
               <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-5 h-5 rounded-full border border-white bg-zinc-900 text-emerald-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                    <CheckCircle2 className="w-3 h-3 fill-current" />
                  </div>
                  <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] p-3 rounded-lg border border-zinc-800 bg-zinc-950/50 shadow">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-bold text-zinc-200">Registration Opens</div>
                    </div>
                    <div className="text-zinc-400 text-xs">{drive.dates?.registrationOpens ? new Date(drive.dates.registrationOpens).toLocaleDateString() : 'TBD'}</div>
                  </div>
               </div>

               <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-5 h-5 rounded-full border border-white bg-zinc-900 text-emerald-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                    <CheckCircle2 className="w-3 h-3 fill-current" />
                  </div>
                  <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] p-3 rounded-lg border border-zinc-800 bg-zinc-950/50 shadow">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-bold text-zinc-200">Registration Closes</div>
                    </div>
                    <div className="text-zinc-400 text-xs">{drive.dates?.registrationCloses ? new Date(drive.dates.registrationCloses).toLocaleDateString() : 'TBD'}</div>
                  </div>
               </div>
               
               <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                  <div className="flex items-center justify-center w-5 h-5 rounded-full border border-zinc-700 bg-zinc-900 text-zinc-600 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                    <div className="w-1.5 h-1.5 bg-zinc-600 rounded-full"></div>
                  </div>
                  <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] p-3 rounded-lg border border-zinc-800/50 bg-zinc-900/50 shadow">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-bold text-zinc-400">Assessments</div>
                    </div>
                    <div className="text-zinc-500 text-xs">{drive.dates?.assessment ? new Date(drive.dates.assessment).toLocaleDateString() : 'TBD'}</div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
