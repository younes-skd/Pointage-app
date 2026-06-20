import asyncHandler from 'express-async-handler'
import Pointage from '../models/Pointage.js'
import { createPointageQrToken, extractPointageQrToken, verifyPointageQrToken } from '../utils/pointageQr.js'

// @desc    Get pointages with optional filters
// @route   GET /api/pointages?date=...&user_id=...&month=YYYY-MM
// @access  Private — admins see all, employees see only their own
export const getPointages = asyncHandler(async (req, res) => {
  const { date, user_id, month } = req.query
  const filter = {}

  // Restrict employees to their own pointages
  if (req.user.role !== 'admin') {
    filter.user_id = req.user._id
  } else if (user_id) {
    filter.user_id = user_id
  }

  if (date) filter.date = date
  if (month) filter.date = { $regex: `^${month}` }

  const pointages = await Pointage.find(filter).sort({ date: -1, heure: -1 })
  res.json(pointages)
})

// @desc    Create pointage
// @route   POST /api/pointages
// @access  Private
export const addPointage = asyncHandler(async (req, res) => {
  const { date, heure, type, latitude, longitude, qrToken } = req.body

  if (!date || !heure || !type) {
    res.status(400)
    throw new Error('date, heure et type sont requis')
  }
  if (!qrToken) {
    res.status(400)
    throw new Error('La validation du QR code est requise')
  }
  if (!['entree', 'sortie'].includes(type)) {
    res.status(400)
    throw new Error('Type invalide (entree | sortie)')
  }

  try {
    verifyPointageQrToken(qrToken)
  } catch {
    res.status(400)
    throw new Error('QR code invalide ou expiré')
  }

  // Prevent duplicates (same user, date, type)
  const exists = await Pointage.findOne({ user_id: req.user._id, date, type })
  if (exists) {
    res.status(400)
    throw new Error(`Vous avez déjà enregistré une ${type} aujourd'hui`)
  }

  const pointage = await Pointage.create({
    user_id: req.user._id,
    date, heure, type,
    latitude: latitude || '', longitude: longitude || '',
    valide: true,
  })

  res.status(201).json(pointage)
})

// @desc    Generate a short-lived QR token for attendance
// @route   GET /api/pointages/qr-token
// @access  Private/Admin
export const generatePointageQr = asyncHandler(async (req, res) => {
  res.json(createPointageQrToken(req.user))
})

// @desc    Validate a scanned attendance QR token
// @route   POST /api/pointages/verify-qr
// @access  Private
export const verifyScannedPointageQr = asyncHandler(async (req, res) => {
  const rawValue = req.body.scannedCode || req.body.qrValue || req.body.qrToken
  const token = extractPointageQrToken(rawValue)

  if (!token) {
    res.status(400)
    throw new Error('QR code manquant')
  }

  try {
    const decoded = verifyPointageQrToken(token)
    res.json({
      valid: true,
      token,
      expiresAt: new Date(decoded.e * 1000).toISOString(),
    })
  } catch {
    res.status(400)
    throw new Error('QR code invalide ou expiré')
  }
})

// @desc    Get today's pointages for current user
// @route   GET /api/pointages/today
// @access  Private
export const getTodayPointages = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().split('T')[0]
  const pointages = await Pointage.find({ user_id: req.user._id, date: today }).sort({ heure: 1 })
  res.json(pointages)
})
