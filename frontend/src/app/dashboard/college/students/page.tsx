'use client';

import React, { useEffect, useState } from 'react';
import { collegeApi, StudentMembership } from '@/lib/api';
import { Users, GraduationCap, Building2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CollegeStudentsPage() {
  const [students, setStudents] = useState<StudentMembership[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const response = await collegeApi.getStudents();
        setStudents(response.data.data.students);
      } catch (error) {
        console.error('Failed to fetch students', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Students</h1>
          <p className="text-zinc-400 mt-2">Manage and view student readiness and placement eligibility.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-sm font-medium text-zinc-400">
                  <th className="p-4">Student</th>
                  <th className="p-4">Department</th>
                  <th className="p-4">Cohort / Year</th>
                  <th className="p-4">CGPA</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-zinc-800/50">
                {students.map((membership, idx) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={membership._id} 
                    className="hover:bg-zinc-800/50 transition-colors"
                  >
                    <td className="p-4">
                      <div className="font-medium text-zinc-200">{membership.student?.name || 'Unknown'}</div>
                      <div className="text-xs text-zinc-500">{membership.student?.email}</div>
                    </td>
                    <td className="p-4 text-zinc-300">
                      {membership.department || '-'}
                    </td>
                    <td className="p-4 text-zinc-300">
                      {membership.cohort?.name || '-'} <span className="text-zinc-500 ml-1">({membership.graduationYear})</span>
                    </td>
                    <td className="p-4 text-zinc-300">
                      {membership.cgpa || '-'}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        membership.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                        'bg-zinc-800 text-zinc-400 border border-zinc-700'
                      }`}>
                        {membership.status}
                      </span>
                    </td>
                  </motion.tr>
                ))}
                
                {students.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-zinc-500">
                      No students found in this college.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
