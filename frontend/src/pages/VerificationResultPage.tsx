import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { VerificationResult } from '../types';

interface LatestResultResponse {
  result: {
    verified: boolean;
    timestamp: string;
    userId?: string;
    companyId?: string;
  } | null;
}

export default function VerificationResultPage() {
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [timestamp, setTimestamp] = useState('');

  useEffect(() => {
    const raw = window.localStorage.getItem('proofx_verification_result');
    if (raw) {
      setResult(JSON.parse(raw) as VerificationResult);
    }

    const loadLatest = async () => {
      try {
        const latest = await apiFetch<LatestResultResponse>('/company/verification-result');
        if (latest.result?.timestamp) {
          setTimestamp(latest.result.timestamp);
        }
      } catch {
        // Keep the page usable even if the latest-result lookup fails.
      }
    };

    void loadLatest();
  }, []);

  if (!result) {
    return <div className="rounded-[2.2rem] border border-white/70 bg-white/78 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.08)] xl:min-h-[calc(100vh-14rem)]">No verification result available.</div>;
  }

  return (
    <div className="space-y-6 rounded-[2.2rem] border border-white/70 bg-white/78 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.08)] xl:min-h-[calc(100vh-14rem)]">
      <div>
        <p className="text-sm uppercase tracking-[0.25em] text-teal-700">Company side</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold">Verification Result Page</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <ResultTile label="Age Verified" value={result.ageVerified ? 'Yes' : 'No'} positive={result.ageVerified} />
        <ResultTile label="Degree Verified" value={result.degreeVerified ? 'Yes' : 'No'} positive={result.degreeVerified} />
        <ResultTile label="Status" value={result.status} positive={result.verified} />
      </div>

      {result.photoData && (
        <div className="rounded-[1.75rem] bg-slate-50 p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-teal-700">User Photo</p>
          <div className="mt-4 flex justify-center">
            <img
              src={result.photoData}
              alt="User photo from QR code"
              className="max-h-48 max-w-full rounded-lg object-contain shadow-md"
            />
          </div>
        </div>
      )}

      <div className="rounded-[1.75rem] bg-slate-950 p-6 text-slate-100">
        <p className="text-xs uppercase tracking-[0.2em] text-teal-300">Verification summary</p>
        <div className="mt-4 space-y-3 text-sm text-slate-300">
          <p>Age Verified: {result.ageVerified ? '✅' : '❌'}</p>
          <p>Degree Verified: {result.degreeVerified ? '✅' : '❌'}</p>
          <p>Status: {result.status}</p>
          {timestamp && <p>Timestamp: {new Date(timestamp).toLocaleString()}</p>}
          {result.chainReference && <p className="break-all">Chain reference: {result.chainReference}</p>}
        </div>
      </div>
    </div>
  );
}

function ResultTile({ label, value, positive }: { label: string; value: string; positive: boolean }) {
  return (
    <div className={`rounded-[1.75rem] p-5 ${positive ? 'bg-emerald-50' : 'bg-rose-50'}`}>
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className={`mt-3 text-2xl font-semibold ${positive ? 'text-emerald-700' : 'text-rose-700'}`}>{value}</p>
    </div>
  );
}
