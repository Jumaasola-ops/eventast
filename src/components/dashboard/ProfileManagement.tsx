'use client';

import { PersonRounded, SaveRounded } from '@mui/icons-material';
import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';

export default function ProfileManagement() {
  const { user } = useUser();
  const [profile, setProfile] = useState({ name: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || '';
    const name = user?.fullName || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || '';
    const phone = '';
    setProfile({ name, email, phone });
  }, [user?.primaryEmailAddress?.emailAddress, user?.emailAddresses, user?.fullName, user?.firstName, user?.lastName]);

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const body = { externalId: user?.id, email: profile.email, name: profile.name, phone: profile.phone };
      const res = await fetch('/api/users/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to save');
      setMessage('Profile saved');
    } catch (e: unknown) {
      setMessage(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-lg text-emerald-700"><PersonRounded /></div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
            <p className="text-sm text-gray-600">Update your personal information</p>
          </div>
        </div>
      </div>

      <form className="bg-white rounded-lg shadow p-6 space-y-4 max-w-xl" onSubmit={(e)=>{e.preventDefault(); save();}}>
        <div>
          <label className="block text-sm font-medium">Name</label>
          <input value={profile.name} onChange={(e)=>setProfile(p=>({...p,name:e.target.value}))} className="mt-1 w-full px-3 py-2 rounded-md border" />
        </div>
        <div>
          <label className="block text-sm font-medium">Email</label>
          <input value={profile.email} onChange={(e)=>setProfile(p=>({...p,email:e.target.value}))} className="mt-1 w-full px-3 py-2 rounded-md border" />
        </div>
        <div>
          <label className="block text-sm font-medium">Phone</label>
          <input value={profile.phone} onChange={(e)=>setProfile(p=>({...p,phone:e.target.value}))} className="mt-1 w-full px-3 py-2 rounded-md border" />
        </div>
        <button type="submit" disabled={saving} className="inline-flex items-center px-4 py-2 rounded-md bg-emerald-600 text-white font-semibold disabled:opacity-60">
          <SaveRounded fontSize="small" className="mr-1" /> {saving ? 'Saving…' : 'Save changes'}
        </button>
        {message && <div className={`text-sm ${message === 'Profile saved' ? 'text-emerald-700' : 'text-red-600'}`}>{message}</div>}
      </form>
    </div>
  );
}
