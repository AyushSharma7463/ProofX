import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

interface RequirementsResponse {
  rules: {
    minAge?: number;
    degree?: string;
  };
}

interface SaveResponse {
  message: string;
  rules: {
    minAge?: number;
    degree?: string;
  };
  chainReference: string;
}

export default function CompanyRequirements() {
  const [minAge, setMinAge] = useState('18');
  const [degree, setDegree] = useState('B.Tech');
  const [status, setStatus] = useState('');
  const [chainReference, setChainReference] = useState('');

  useEffect(() => {
    const loadRequirements = async () => {
      try {
        const response = await apiFetch<RequirementsResponse>('/company/requirements');
        if (response.rules.minAge) {
          setMinAge(String(response.rules.minAge));
        }
        if (response.rules.degree) {
          setDegree(response.rules.degree);
        }
      } catch (err) {
        setStatus(err instanceof Error ? err.message : 'Failed to load requirements');
      }
    };

    void loadRequirements();
  }, []);

  const save = async () => {
    try {
      const result = await apiFetch<SaveResponse>('/company/set-requirements', {
        method: 'POST',
        body: JSON.stringify({ minAge: minAge ? Number(minAge) : undefined, degree }),
      });
      setChainReference(result.chainReference);
      setStatus('Requirements stored successfully and anchored for trust.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Save failed');
    }
  };

  return (
    <div className="space-y-6 rounded-[2.2rem] border border-white/70 bg-white/78 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.08)] xl:min-h-[calc(100vh-14rem)]">
      <div>
        <p className="text-sm uppercase tracking-[0.25em] text-teal-700">Company side</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold">Requirement Setup</h2>
        <p className="mt-2 max-w-2xl text-slate-600">Define the predicates you want to verify. These rules are stored off-chain for app logic and optionally anchored on-chain.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Age ≥ ?</span>
          <input type="number" min="0" value={minAge} onChange={(event) => setMinAge(event.target.value)} placeholder="18" />
        </label>
        <label className="space-y-2">
          <span className="text-sm font-medium text-slate-700">Degree = ?</span>
          <input value={degree} onChange={(event) => setDegree(event.target.value)} placeholder="B.Tech" />
        </label>
      </div>

      <button onClick={save} className="w-full rounded-full sm:w-auto">
        Submit Requirements
      </button>

      {status && <div className="rounded-[1.5rem] bg-stone-100 p-4 text-sm text-slate-700">{status}</div>}
      {chainReference && (
        <div className="rounded-[1.75rem] bg-slate-950 p-5 text-slate-100">
          <p className="text-xs uppercase tracking-[0.2em] text-teal-300">Blockchain reference</p>
          <p className="mt-2 break-all text-sm text-slate-300">{chainReference}</p>
        </div>
      )}
    </div>
  );
}
