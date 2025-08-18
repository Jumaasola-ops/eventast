'use client';

import { PersonRounded, SaveRounded } from '@mui/icons-material';
import { useState } from 'react';

export default function ProfileManagement() {
  const [profile, setProfile] = useState({ name: 'John Doe', email: 'john.doe@example.com', phone: '+155555501' });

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

      <form className="bg-white rounded-lg shadow p-6 space-y-4 max-w-xl">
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
        <button type="button" className="inline-flex items-center px-4 py-2 rounded-md bg-emerald-600 text-white font-semibold">
          <SaveRounded fontSize="small" className="mr-1" /> Save changes
        </button>
      </form>
    </div>
  );
}
