import { Router } from 'express';
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth';
import { evaluateRules, verifyProof } from '../services/zkp';
import { addNotification } from '../services/notifications';
import { decodeQrToken } from '../services/qr';
import { setRequirementsOnChain, logVerificationOnChain } from '../services/blockchain';
import {
  createVerificationLog,
  findLatestVerificationByCompany,
  findUserByQrToken,
  getCompanyRequirement,
  upsertCompanyRequirement,
} from '../store/demoStore';

const router = Router();

router.get('/requirements', requireAuth, requireRole('company'), async (req: AuthRequest, res) => {
  const companyId = req.user?.id;
  if (!companyId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const requirements = getCompanyRequirement(companyId);
  return res.json({ rules: requirements?.rules || {} });
});

router.post('/set-requirements', requireAuth, requireRole('company'), async (req: AuthRequest, res) => {
  const companyId = req.user?.id;
  const { minAge, degree } = req.body as { minAge?: number; degree?: string };
  if (!companyId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const rules = {
    minAge: typeof minAge === 'number' && !Number.isNaN(minAge) ? Number(minAge) : undefined,
    degree: degree?.trim() || undefined,
  };

  upsertCompanyRequirement(companyId, rules);
  const txHash = await setRequirementsOnChain(companyId, JSON.stringify(rules));

  return res.json({ message: 'Requirements saved', rules, chainReference: txHash });
});

router.post('/verify-qr', requireAuth, requireRole('company'), async (req: AuthRequest, res) => {
  const companyId = req.user?.id;
  const { token } = req.body as { token?: string };
  if (!companyId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (!token) {
    return res.status(400).json({ message: 'Token is required' });
  }

  const decoded = decodeQrToken(token);
  if (!decoded.valid) {
    return res.status(400).json({ message: 'QR token is invalid or has been tampered with' });
  }

  const user = findUserByQrToken(token);
  if (!user || !user.proof || !user.profile) {
    return res.status(404).json({ message: 'User record or proof not found' });
  }

  const requirements = getCompanyRequirement(companyId);
  const proofOk = await verifyProof(user.proof.publicSignals, user.proof.proofData);
  const evaluation = evaluateRules(user.proof.publicSignals, requirements?.rules || {});
  const result = proofOk && evaluation.verified;

  const verificationLog = createVerificationLog({ userId: String(user.id), companyId, result, timestamp: new Date() });
  const chainReference = await logVerificationOnChain(String(user.id), companyId, result);
  addNotification({
    userId: String(user.id),
    type: result ? 'verified' : 'rejected',
    message: result ? 'Company verified your profile.' : 'A company rejected your proof against its requirements.',
    timestamp: new Date().toISOString(),
  });

  return res.json({
    verified: result,
    ageVerified: evaluation.ageVerified,
    degreeVerified: evaluation.degreeVerified,
    status: result ? 'VERIFIED' : 'NOT VERIFIED',
    companyRules: requirements?.rules || {},
    verificationId: String(verificationLog.id),
    chainReference,
  });
});

router.get('/verification-result', requireAuth, requireRole('company'), async (req: AuthRequest, res) => {
  const companyId = req.user?.id;
  if (!companyId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const latest = findLatestVerificationByCompany(companyId);
  return res.json({
    result: latest
      ? {
          userId: latest.userId,
          companyId: latest.companyId,
          verified: latest.result,
          timestamp: latest.timestamp,
        }
      : null,
  });
});

export default router;
