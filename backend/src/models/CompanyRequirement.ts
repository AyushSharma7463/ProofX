import { Schema, model } from 'mongoose';

export interface ICompanyRequirementDocument {
  companyId: string;
  rules: {
    minAge?: number;
    degree?: string;
  };
}

const CompanyRequirementSchema = new Schema<ICompanyRequirementDocument>({
  companyId: { type: String, required: true, unique: true },
  rules: {
    minAge: Number,
    degree: String,
  },
});

export default model<ICompanyRequirementDocument>('CompanyRequirement', CompanyRequirementSchema);
