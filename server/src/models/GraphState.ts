import mongoose, { Schema, type ClientSession, type Document } from 'mongoose';

export interface IGraphState extends Document {
  key: string;
  graphVersion: number;
}

const graphStateSchema = new Schema<IGraphState>(
  {
    key: { type: String, required: true, unique: true, default: 'GLOBAL' },
    graphVersion: { type: Number, required: true, default: 1 },
  },
  { timestamps: true },
);

export const GraphStateModel = mongoose.model<IGraphState>(
  'GraphState',
  graphStateSchema,
);

export async function getCurrentGraphVersion(
  session?: ClientSession,
): Promise<number> {
  const doc = await GraphStateModel.findOneAndUpdate(
    { key: 'GLOBAL' },
    { $setOnInsert: { key: 'GLOBAL', graphVersion: 1 } },
    { upsert: true, new: true, session },
  );
  return doc.graphVersion;
}

export async function incrementGraphVersion(
  session?: ClientSession,
): Promise<number> {
  const doc = await GraphStateModel.findOneAndUpdate(
    { key: 'GLOBAL' },
    { $inc: { graphVersion: 1 } },
    { upsert: true, new: true, session },
  );
  return doc.graphVersion;
}
