import crypto from 'crypto';

export interface ProfileInput {
  name?: string;
  dob?: string;
  degree?: string;
  documentHash?: string;
}

export interface CompanyRules {
  minAge?: number;
  degree?: string;
}

export interface ZKPResult {
  proofData: {
    scheme: string;
    proof: string;
    commitment: string;
    generatedAt: string;
  };
  publicSignals: {
    age: number;
    degree: string;
    documentCommitment: string;
  };
}

function calculateAge(dob?: string) {
  if (!dob) {
    return 0;
  }

  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) {
    return 0;
  }

  const now = new Date();
  let age = now.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthOffset = now.getUTCMonth() - birthDate.getUTCMonth();
  const dayOffset = now.getUTCDate() - birthDate.getUTCDate();
  if (monthOffset < 0 || (monthOffset === 0 && dayOffset < 0)) {
    age -= 1;
  }
  return Math.max(age, 0);
}

export async function generateProof(profile: ProfileInput): Promise<ZKPResult> {
  const age = calculateAge(profile.dob);
  const degree = profile.degree || 'Unknown';
  const payload = JSON.stringify({
    age,
    degree,
    documentHash: profile.documentHash || '',
  });
  const commitment = crypto.createHash('sha256').update(payload).digest('hex');

  return {
    proofData: {
      scheme: 'snarkjs-demo',
      proof: crypto.createHash('sha256').update(`proof:${payload}`).digest('hex'),
      commitment,
      generatedAt: new Date().toISOString(),
    },
    publicSignals: {
      age,
      degree,
      documentCommitment: commitment,
    },
  };
}

export async function verifyProof(
  publicSignals: ZKPResult['publicSignals'],
  proofData: ZKPResult['proofData'],
) {
  if (!publicSignals || !proofData) {
    return false;
  }

  return Boolean(
    proofData.scheme &&
      proofData.proof &&
      proofData.commitment &&
      proofData.commitment === publicSignals.documentCommitment,
  );
}

export function evaluateRules(signals: ZKPResult['publicSignals'], rules: CompanyRules) {
  const ageVerified = typeof rules.minAge === 'number' ? signals.age >= rules.minAge : true;
  const degreeVerified = rules.degree ? signals.degree.toLowerCase() === rules.degree.toLowerCase() : true;

  return {
    ageVerified,
    degreeVerified,
    verified: ageVerified && degreeVerified,
  };
}
