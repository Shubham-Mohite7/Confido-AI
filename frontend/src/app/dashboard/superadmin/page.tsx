'use client';

/**
 * Super Admin Dashboard Page
 * 
 * Displays platform health, Redis cache management,
 * and advanced user management (role updates). Only accessible to superadmins.
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { superAdminApi, adminApi } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  Users,
  Server,
  Database,
  Activity,
  AlertTriangle,
  Loader2,
  Search,
  ShieldAlert,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function SuperAdminDashboardPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isHealthLoading, setIsHealthLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [cachePattern, setCachePattern] = useState('rl:auth:*');

  useEffect(() => {
    fetchHealth();
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchHealth = async () => {
    setIsHealthLoading(true);
    try {
      const response = await superAdminApi.getHealth();
      setHealth(response.data.data);
    } catch (error: any) {
      if (error.response?.status === 403) {
        toast.error('Access denied. Super Admin privileges required.');
      } else {
        toast.error('Failed to load system health');
      }
    } finally {
      setIsHealthLoading(false);
      setIsLoading(false);
    }
  };

  const fetchUsers = async (searchQuery?: string) => {
    setUsersLoading(true);
    try {
      // Re-use admin API to list users
      const response = await adminApi.getUsers({
        page: 1,
        limit: 50,
        search: searchQuery || search || undefined,
      });
      setUsers(response.data.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setUsersLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers(search);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await superAdminApi.updateUserRole(userId, newRole);
      toast.success(`User role updated to ${newRole}`);
      fetchUsers(); // Refresh the list
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to update role');
    }
  };

  const handleClearCache = async () => {
    try {
      const res = await superAdminApi.clearCache(cachePattern);
      toast.success(res.data.message || 'Cache cleared');
      fetchHealth(); // Refresh stats
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Failed to clear cache');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!health) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <ShieldAlert className="h-12 w-12 text-red-500" />
        <h2 className="text-xl font-semibold">Super Admin Access Denied</h2>
        <p className="text-muted-foreground">You need superadmin privileges to view this page.</p>
      </div>
    );
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
            <ShieldAlert className="h-5 w-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Super Admin Portal</h1>
            <p className="text-muted-foreground">System health, infrastructure, and access control</p>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* System Health */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Server className="h-5 w-5" />
                  Node.js Backend
                </CardTitle>
                <CardDescription>Server process health</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={fetchHealth} disabled={isHealthLoading}>
                <RefreshCw className={cn("h-4 w-4", isHealthLoading && "animate-spin")} />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 dark:bg-green-900/20">
                    Healthy
                  </Badge>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-muted-foreground">Uptime</span>
                  <span className="font-medium">{Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m</span>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-muted-foreground">Heap Used</span>
                  <span className="font-medium">{formatBytes(health.memoryUsage?.heapUsed)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">RSS Memory</span>
                  <span className="font-medium">{formatBytes(health.memoryUsage?.rss)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Redis Stats */}
        <motion.div variants={itemVariants}>
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-1">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Redis Cache
                </CardTitle>
                <CardDescription>Distributed caching \u0026 rate limiting</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 pt-4">
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-muted-foreground">Connection Status</span>
                  {health.redis?.status === 'connected' ? (
                    <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50 dark:bg-green-900/20">
                      Connected
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-red-600 border-red-200 bg-red-50 dark:bg-red-900/20">
                      Disconnected
                    </Badge>
                  )}
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-muted-foreground">Memory Used</span>
                  <span className="font-medium">{health.redis?.stats?.usedMemory || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center border-b pb-2">
                  <span className="text-muted-foreground">Connected Clients</span>
                  <span className="font-medium">{health.redis?.stats?.connectedClients || 'N/A'}</span>
                </div>
                
                <div className="pt-2">
                  <label className="text-sm font-medium mb-2 block">Clear Cache Pattern</label>
                  <div className="flex gap-2">
                    <Input 
                      value={cachePattern}
                      onChange={(e) => setCachePattern(e.target.value)}
                      placeholder="e.g. * or rl:auth:*"
                      className="font-mono text-sm"
                    />
                    <Button variant="destructive" onClick={handleClearCache}>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">Use <code className="bg-muted px-1 py-0.5 rounded">*</code> to clear all keys, or <code className="bg-muted px-1 py-0.5 rounded">rl:*</code> to clear rate limits.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Separator />

      {/* Advanced User Management */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle>Privilege Management</CardTitle>
                <CardDescription>Assign or revoke admin roles</CardDescription>
              </div>
              <form onSubmit={handleSearch} className="flex gap-2 max-w-sm">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Button type="submit" size="sm">
                  Find User
                </Button>
              </form>
            </div>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="pb-3 font-medium">User Info</th>
                      <th className="pb-3 font-medium">Joined</th>
                      <th className="pb-3 font-medium">Current Role</th>
                      <th className="pb-3 font-medium">Change Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {users.map((userItem) => (
                      <tr key={userItem._id} className="hover:bg-muted/30">
                        <td className="py-3">
                          <div>
                            <p className="font-medium">{userItem.name}</p>
                            <p className="text-xs text-muted-foreground">{userItem.email}</p>
                          </div>
                        </td>
                        <td className="py-3 text-xs text-muted-foreground">
                          {new Date(userItem.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3">
                           <Badge variant={
                              userItem.role === 'superadmin' ? 'default' :
                              userItem.role === 'admin' ? 'secondary' : 'outline'
                            }
                            className={userItem.role === 'superadmin' ? 'bg-purple-600' : ''}
                            >
                              {userItem.role || 'user'}
                            </Badge>
                        </td>
                        <td className="py-3 w-48">
                          <Select 
                            defaultValue={userItem.role} 
                            onValueChange={(val) => handleRoleChange(userItem._id, val)}
                            disabled={userItem._id === user?._id}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="superadmin">Super Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-muted-foreground">
                          No users found matching &quot;{search}&quot;
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
