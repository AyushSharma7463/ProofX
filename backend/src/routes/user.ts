import crypto from 'crypto';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireRole, AuthRequest } from '../middleware/auth';
import { extractProfileFromDocuments } from '../services/ocr';
import { generateProof } from '../services/zkp';
import { generateQrImage, generateQrToken } from '../services/qr';
import { addNotification, getNotifications } from '../services/notifications';
import { storeCredentialHash } from '../services/blockchain';
import {
  findLatestVerificationByUser,
  findUserById,
  updateUser,
} from '../store/demoStore';

const upload = multer();
const router = Router();

router.get('/profile', requireAuth, requireRole('user'), async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = findUserById(userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({
    profile: user.profile || null,
    proof: user.proof || null,
    qrIssued: Boolean(user.qrToken),
  });
});

router.post(
  '/upload-documents',
  requireAuth,
  requireRole('user'),
  upload.fields([{ name: 'photo' }, { name: 'certificate' }]),
  async (req: AuthRequest, res) => {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const files = Object.values(req.files || {}).flat() as Express.Multer.File[];
    const profile = await extractProfileFromDocuments({
      files,
      fallbackName: typeof req.body.name === 'string' ? req.body.name : undefined,
      fallbackDob: typeof req.body.dob === 'string' ? req.body.dob : undefined,
      fallbackDegree: typeof req.body.degree === 'string' ? req.body.degree : undefined,
    });

    const chainHash = await storeCredentialHash(userId, profile.documentHash);
    updateUser(userId, {
      profile,
      proof: undefined,
      qrToken: undefined,
    });

    addNotification({
      userId,
      type: 'pending',
      message: 'Identity data extracted and waiting for proof generation.',
      timestamp: new Date().toISOString(),
    });

    return res.json({
      profile,
      storage: {
        chainReference: chainHash,
        visibility: 'Raw documents remain off-chain. Only hashes are logged.',
      },
    });
  },
);

router.post('/generate-proof', requireAuth, requireRole('user'), async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = findUserById(userId);
  if (!user?.profile) {
    return res.status(404).json({ message: 'Profile not found' });
  }

  const proof = await generateProof(user.profile);
  updateUser(userId, { proof });

  return res.json({
    proof,
    summary: {
      claimsReady: ['age predicate', 'degree predicate'],
      generatedAt: proof.proofData.generatedAt,
    },
  });
});

router.get('/get-qr', requireAuth, requireRole('user'), async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const user = findUserById(userId);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  if (!user.proof) {
    return res.status(400).json({ message: 'Generate a proof before requesting a QR code' });
  }

  if (!user.qrToken) {
    const qrToken = await generateQrToken(userId);
    updateUser(userId, { qrToken });
    user.qrToken = qrToken;
  }

  const qrUrl = `${process.env.APP_BASE_URL || 'http://localhost:5173'}/verify?token=${encodeURIComponent(user.qrToken)}`;
  const qrImage = await generateQrImage(qrUrl);
  return res.json({ qrUrl, qrToken: user.qrToken, qrImage });
});

router.get('/notifications', requireAuth, requireRole('user'), async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  return res.json({ notifications: getNotifications(userId) });
});

router.get('/verification-result', requireAuth, requireRole('user'), async (req: AuthRequest, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  const latest = findLatestVerificationByUser(userId);
  if (!latest) {
    return res.json({ result: null });
  }

  return res.json({
    result: {
      companyId: latest.companyId,
      verified: latest.result,
      timestamp: latest.timestamp,
      reference: crypto.createHash('sha256').update(`${latest.userId}:${latest.companyId}:${latest.timestamp.toISOString()}`).digest('hex'),
    },
  });
});

export default router;
