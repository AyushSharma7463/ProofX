export interface ProfileData {
  name?: string;
  dob?: string;
  degree?: string;
  documentHash?: string;
  sourceSummary?: string[];
}

export interface ProofData {
  publicSignals: {
    age: number;
    degree: string;
    documentCommitment: string;
  };
  proofData: {
    scheme: string;
    proof: string;
    commitment: string;
    generatedAt: string;
  };
}

export interface NotificationItem {
  userId: string;
  message: string;
  type: 'verified' | 'rejected' | 'pending';
  timestamp: string;
}

export interface VerificationResult {
  verified: boolean;
  ageVerified: boolean;
  degreeVerified: boolean;
  status: string;
  companyRules?: {
    minAge?: number;
    degree?: string;
  };
  verificationId?: string;
  chainReference?: string;
  photoData?: string; // base64 encoded photo from QR
}
