import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  _id: String,
  salt: Buffer, iv: Buffer, data: Buffer, tag: Buffer,
  hasPassphrase: Boolean,
  viewsLeft: { type: Number, min: 0 },
  // TTL index: MongoDB deletes the document once this time passes.
  expiresAt: { type: Date, index: { expires: 0 } },
});

export default mongoose.model('Secret', schema);
