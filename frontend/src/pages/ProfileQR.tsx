import { useEffect, useState } from 'react';
import { apiFetch } from '../api';
import { ProfileData, ProofData } from '../types';

interface ProfileResponse {
  profile: ProfileData | null;
  proof: ProofData | null;
  qrIssued: boolean;
}

interface ProofResponse {
  proof: ProofData;
  summary: {
    claimsReady: string[];
    generatedAt: string;
  };
}

interface QrResponse {
  qrUrl: string;
  qrToken: string;
  qrImage: string;
}

export default function ProfileQR() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [proof, setProof] = useState<ProofData | null>(null);
  const [qr, setQr] = useState<QrResponse | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const loadProfile = async () => {
    try {
      const result = await apiFetch<ProfileResponse>('/user/profile');
      setProfile(result.profile);
      setProof(result.proof);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to load profile');
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const generateProof = async () => {
    setLoading(true);
    setMessage('');
    try {
      const result = await apiFetch<ProofResponse>('/user/generate-proof', {
        method: 'POST',
      });
      setProof(result.proof);
      setMessage('Proof generated successfully. Your QR can now be issued.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Proof generation failed');
    } finally {
      setLoading(false);
    }
  };

  const getQr = async () => {
    setLoading(true);
    setMessage('');
    try {
      const result = await apiFetch<QrResponse>('/user/get-qr');
      setQr(result);
      setMessage('Single QR code ready for company verification.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'QR generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1.15fr)_420px]">
      <section className="space-y-6 rounded-[2.2rem] border border-white/70 bg-white/78 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.08)] xl:min-h-[calc(100vh-14rem)]">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-teal-700">User side</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold">Profile + QR Page</h2>
          <p className="mt-2 max-w-2xl text-slate-600">Preview extracted fields, generate your proof, and publish a single verifier QR without exposing raw documents.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <InfoCard label="Name" value={profile?.name || 'Not available'} />
          <InfoCard label="DOB" value={profile?.dob || 'Not available'} />
          <InfoCard label="Degree" value={profile?.degree || 'Not available'} />
        </div>

        <div className="flex flex-wrap gap-3">
          <button onClick={generateProof} disabled={loading || !profile} className="rounded-full px-6">
            Generate Proof
          </button>
          <button onClick={getQr} disabled={loading || !proof} className="rounded-full bg-teal-500 px-6 text-slate-950 hover:bg-teal-400">
            Generate QR
          </button>
        </div>

        {message && <div className="rounded-[1.5rem] bg-stone-100 p-4 text-sm text-slate-700">{message}</div>}

        {proof && (
          <div className="rounded-[1.75rem] bg-slate-950 p-6 text-slate-100">
            <p className="text-sm uppercase tracking-[0.2em] text-teal-300">Proof summary</p>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <InfoCard label="Age signal" value={String(proof.publicSignals.age)} dark />
              <InfoCard label="Degree signal" value={proof.publicSignals.degree} dark />
              <InfoCard label="Scheme" value={proof.proofData.scheme} dark />
              <InfoCard label="Generated at" value={new Date(proof.proofData.generatedAt).toLocaleString()} dark />
            </div>
          </div>
        )}
      </section>

      <aside className="rounded-[2.2rem] border border-white/70 bg-slate-950 p-8 text-slate-100 shadow-[0_28px_80px_rgba(15,23,42,0.12)] 2xl:min-h-[calc(100vh-14rem)]">
        <h3 className="text-2xl font-semibold">Single QR Code</h3>
        <p className="mt-3 text-sm text-slate-300">This QR links to a verification token only. No raw data is embedded in the code.</p>
        {qr ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-[1.75rem] bg-white p-4">
              <img src={qr.qrImage} alt="ProofX verification QR code" className="w-full rounded-[1.25rem]" />
            </div>
            <div className="rounded-[1.5rem] bg-white/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Verifier URL</p>
              <p className="mt-2 break-all text-sm text-slate-200">{qr.qrUrl}</p>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-[1.5rem] bg-white/5 p-4 text-sm text-slate-300">Generate a proof first, then create your QR.</div>
        )}
      </aside>
    </div>
  );
}

function InfoCard({ label, value, dark = false }: { label: string; value: string; dark?: boolean }) {
  return (
    <div className={`rounded-[1.5rem] p-4 ${dark ? 'bg-white/5' : 'bg-stone-100'}`}>
      <p className={`text-xs uppercase tracking-[0.2em] ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</p>
      <p className={`mt-2 text-sm ${dark ? 'text-white' : 'text-slate-800'}`}>{value}</p>
    </div>
  );
}
