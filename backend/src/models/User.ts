import { Schema, model } from 'mongoose';

export interface IUserDocument {
  email: string;
  passwordHash: string;
  role: 'user' | 'company';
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

const UserSchema = new Schema<IUserDocument>({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, required: true, enum: ['user', 'company'] },
  profile: {
    name: String,
    dob: String,
    degree: String,
    documentHash: String,
    sourceSummary: [String],
  },
  qrToken: String,
  proof: {
    publicSignals: {
      age: Number,
      degree: String,
      documentCommitment: String,
    },
    proofData: {
      scheme: String,
      proof: String,
      commitment: String,
      generatedAt: String,
    },
  },
});

export default model<IUserDocument>('User', UserSchema);
