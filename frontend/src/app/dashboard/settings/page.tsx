'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { authApi, getErrorMessage } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings as SettingsIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [currentRole, setCurrentRole] = useState(user?.currentRole || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await authApi.updateProfile({ name, phone, currentRole, targetRole });
      await refreshUser();
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const userTypeLabel = user?.userType === 'recruiter' ? 'Recruiter'
    : user?.userType === 'placement_officer' ? 'Placement Officer'
    : 'Student';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account preferences"
        icon={SettingsIcon}
      />

      <div className="max-w-2xl space-y-6">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Profile Information</CardTitle>
            <CardDescription className="text-xs">Update your personal details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-xs">Full Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="max-w-md h-9 text-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-xs">Email Address</Label>
              <Input id="email" type="email" defaultValue={user?.email || ''} className="max-w-md h-9 text-xs bg-muted" disabled />
              <p className="text-2xs text-muted-foreground">Email cannot be changed.</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone" className="text-xs">Phone</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter phone number" className="max-w-md h-9 text-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="currentRole" className="text-xs">Current Role</Label>
              <Input id="currentRole" value={currentRole} onChange={(e) => setCurrentRole(e.target.value)} placeholder="e.g. Computer Science Student" className="max-w-md h-9 text-xs" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="targetRole" className="text-xs">Target Role</Label>
              <Input id="targetRole" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g. Software Engineer" className="max-w-md h-9 text-xs" />
            </div>
            <div className="grid gap-2">
              <Label className="text-xs">Account Type</Label>
              <Input defaultValue={userTypeLabel} className="max-w-md h-9 text-xs bg-muted" disabled />
            </div>
            <div className="pt-2">
              <Button size="sm" className="text-xs" onClick={handleSave} disabled={saving}>
                {saving && <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
