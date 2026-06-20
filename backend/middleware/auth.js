import jwt from 'jsonwebtoken'
import asyncHandler from 'express-async-handler'
import User from '../models/User.js'

export const protect = asyncHandler(async (req, res, next) => {
  let token
  const header = req.headers.authorization
  if (header?.startsWith('Bearer ')) token = header.split(' ')[1]

  if (!token) {
    res.status(401)
    throw new Error('Accès refusé : token manquant')
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.user = await User.findById(decoded.id).select('-password')
    if (!req.user) {
      res.status(401)
      throw new Error('Utilisateur introuvable')
    }
    next()
  } catch (err) {
    res.status(401)
    throw new Error('Token invalide ou expiré')
  }
})

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    res.status(403)
    throw new Error('Accès réservé aux administrateurs')
  }
  next()
}

export function generateToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  )
}
