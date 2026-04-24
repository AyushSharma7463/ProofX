import crypto from 'crypto';

export type Role = 'user' | 'company';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  profile?: {
    name?: string;
    dob?: string;
    degree?: string;
    documentHash?: string;
    sourceSummary?: string[];
  };
  qrToken?: string;
  proof?: {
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
  };
}

export interface CompanyRequirementRecord {
  companyId: string;
  rules: {
    minAge?: number;
    degree?: string;
  };
}

export interface VerificationLogRecord {
  id: string;
  userId: string;
  companyId: string;
  result: boolean;
  timestamp: Date;
}

const users = new Map<string, StoredUser>();
const usersByEmail = new Map<string, string>();
const companyRequirements = new Map<string, CompanyRequirementRecord>();
const verificationLogs: VerificationLogRecord[] = [];

function createId(prefix: string) {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function createUser(input: { email: string; passwordHash: string; role: Role }) {
  const id = createId('usr');
  const user: StoredUser = { id, ...input };
  users.set(id, user);
  usersByEmail.set(user.email, id);
  return user;
}

export function findUserByEmail(email: string) {
  const id = usersByEmail.get(email);
  return id ? users.get(id) || null : null;
}

export function findUserById(id: string) {
  return users.get(id) || null;
}

export function findUserByQrToken(token: string) {
  for (const user of users.values()) {
    if (user.qrToken === token) {
      return user;
    }
  }
  return null;
}

export function updateUser(id: string, updates: Partial<StoredUser>) {
  const current = users.get(id);
  if (!current) {
    return null;
  }

  const next = { ...current, ...updates };
  users.set(id, next);
  return next;
}

export function upsertCompanyRequirement(companyId: string, rules: CompanyRequirementRecord['rules']) {
  const record = { companyId, rules };
  companyRequirements.set(companyId, record);
  return record;
}

export function getCompanyRequirement(companyId: string) {
  return companyRequirements.get(companyId) || null;
}

export function createVerificationLog(input: Omit<VerificationLogRecord, 'id'>) {
  const log = { id: createId('ver'), ...input };
  verificationLogs.unshift(log);
  return log;
}

export function findLatestVerificationByUser(userId: string) {
  return verificationLogs.find((log) => log.userId === userId) || null;
}

export function findLatestVerificationByCompany(companyId: string) {
  return verificationLogs.find((log) => log.companyId === companyId) || null;
}
