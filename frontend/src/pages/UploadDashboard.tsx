import { useState } from 'react';
import { apiFetch } from '../api';
import { ProfileData } from '../types';

interface UploadResponse {
  profile: ProfileData;
  storage: {
    chainReference: string;
    visibility: string;
  };
}

export default function UploadDashboard() {
  const [photo, setPhoto] = useState<File | null>(null);
  const [certificate, setCertificate] = useState<File | null>(null);
  const [name, setName] = useState('Rahul Sharma');
  const [dob, setDob] = useState('2000-05-10');
  const [degree, setDegree] = useState('B.Tech');
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [chainReference, setChainReference] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const upload = async () => {
    if (!photo || !certificate) {
      setStatus('Please select both a profile photo and a certificate.');
      return;
    }

    setLoading(true);
    setStatus('');
    const form = new FormData();
    form.append('photo', photo);
    form.append('certificate', certificate);
    form.append('name', name);
    form.append('dob', dob);
    form.append('degree', degree);

    try {
      const result = await apiFetch<UploadResponse>('/user/upload-documents', {
        method: 'POST',
        body: form,
      });
      setProfile(result.profile);
      setChainReference(result.storage.chainReference);
      setStatus('Identity generated. Your extracted profile is ready for proof creation.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 rounded-[2.2rem] border border-white/70 bg-white/78 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.08)] xl:min-h-[calc(100vh-14rem)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-teal-700">User side</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold">Upload Dashboard</h2>
          <p className="mt-2 max-w-2xl text-slate-600">Upload your photo and certificate, then generate an identity record from OCR-style extraction.</p>
        </div>
        <div className="rounded-[1.5rem] bg-stone-100 px-4 py-3 text-sm text-slate-600">Button goal: “Generate Identity”</div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Photo</span>
              <input type="file" accept="image/*" onChange={(event) => setPhoto(event.target.files?.[0] || null)} />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Certificate</span>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={(event) => setCertificate(event.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">DOB</span>
              <input type="date" value={dob} onChange={(event) => setDob(event.target.value)} />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">Degree</span>
              <input value={degree} onChange={(event) => setDegree(event.target.value)} />
            </label>
          </div>

          <button onClick={upload} disabled={loading} className="rounded-full px-6">
            {loading ? 'Generating identity...' : 'Generate Identity'}
          </button>

          {status && <div className="rounded-[1.5rem] bg-stone-100 p-4 text-sm text-slate-700">{status}</div>}
        </div>

        <div className="rounded-[1.75rem] bg-slate-950 p-6 text-slate-100">
          <h3 className="text-xl font-semibold">Extracted data preview</h3>
          {profile ? (
            <div className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Metric label="Name" value={profile.name || '-'} />
                <Metric label="Date of birth" value={profile.dob || '-'} />
                <Metric label="Degree" value={profile.degree || '-'} />
                <Metric label="Source files" value={(profile.sourceSummary || []).join(', ') || '-'} />
              </div>
              <div className="rounded-[1.5rem] bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-teal-300">Blockchain anchor</p>
                <p className="mt-2 break-all text-sm text-slate-300">{chainReference}</p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-300">Your extracted profile will appear here after upload.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[1.25rem] bg-white/5 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-2 text-sm text-white">{value}</p>
    </div>
  );
}
