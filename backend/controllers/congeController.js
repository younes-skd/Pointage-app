import asyncHandler from 'express-async-handler'
import Conge from '../models/Conge.js'

// @desc    Get congés
// @route   GET /api/conges?user_id=...&statut=...
// @access  Private — admins see all, employees see their own
export const getConges = asyncHandler(async (req, res) => {
  const { user_id, statut } = req.query
  const filter = {}

  if (req.user.role !== 'admin') {
    filter.user_id = req.user._id
  } else if (user_id) {
    filter.user_id = user_id
  }

  if (statut) filter.statut = statut

  const conges = await Conge.find(filter).sort({ createdAt: -1 })
  res.json(conges)
})

// @desc    Create new conge request
// @route   POST /api/conges
// @access  Private (employee or admin for self)
export const addConge = asyncHandler(async (req, res) => {
  const { date_debut, date_fin, type, motif } = req.body

  if (!date_debut || !date_fin || !type) {
    res.status(400)
    throw new Error('date_debut, date_fin et type sont requis')
  }
  if (date_fin < date_debut) {
    res.status(400)
    throw new Error('La date de fin doit être après la date de début')
  }
  if (!['annuel', 'maladie', 'exceptionnel'].includes(type)) {
    res.status(400)
    throw new Error('Type invalide')
  }

  const conge = await Conge.create({
    user_id: req.user._id,
    date_debut, date_fin, type,
    motif: motif || '',
    statut: 'en_attente',
  })

  res.status(201).json(conge)
})

// @desc    Update conge status
// @route   PUT /api/conges/:id
// @access  Admin only
export const updateCongeStatut = asyncHandler(async (req, res) => {
  const { statut } = req.body
  if (!['en_attente', 'valide', 'refuse'].includes(statut)) {
    res.status(400)
    throw new Error('Statut invalide')
  }

  const conge = await Conge.findById(req.params.id)
  if (!conge) {
    res.status(404)
    throw new Error('Demande introuvable')
  }

  conge.statut = statut
  await conge.save()
  res.json(conge)
})

// @desc    Delete conge (own request only)
// @route   DELETE /api/conges/:id
// @access  Private
export const deleteConge = asyncHandler(async (req, res) => {
  const conge = await Conge.findById(req.params.id)
  if (!conge) {
    res.status(404)
    throw new Error('Demande introuvable')
  }
  if (req.user.role !== 'admin' && conge.user_id.toString() !== req.user._id.toString()) {
    res.status(403)
    throw new Error('Action non autorisée')
  }
  await conge.deleteOne()
  res.json({ message: 'Demande supprimée', _id: req.params.id })
})
