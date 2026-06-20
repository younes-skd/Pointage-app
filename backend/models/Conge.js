import mongoose from 'mongoose'

const congeSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date_debut: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  date_fin: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  type: { type: String, enum: ['annuel', 'maladie', 'exceptionnel'], required: true },
  motif: { type: String, default: '' },
  statut: { type: String, enum: ['en_attente', 'valide', 'refuse'], default: 'en_attente' },
}, { timestamps: true })

congeSchema.virtual('created_at').get(function () {
  return this.createdAt?.toISOString().split('T')[0]
})

congeSchema.set('toJSON', { virtuals: true })
congeSchema.set('toObject', { virtuals: true })

export default mongoose.model('Conge', congeSchema)
