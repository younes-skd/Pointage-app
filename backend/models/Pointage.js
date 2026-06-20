import mongoose from 'mongoose'

const pointageSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true },
  heure: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
  type: { type: String, enum: ['entree', 'sortie'], required: true },
  latitude: { type: String, default: '' },
  longitude: { type: String, default: '' },
  valide: { type: Boolean, default: true },
}, { timestamps: true })

pointageSchema.index({ user_id: 1, date: 1, type: 1 })

export default mongoose.model('Pointage', pointageSchema)
