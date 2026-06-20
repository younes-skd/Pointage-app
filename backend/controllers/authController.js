import asyncHandler from 'express-async-handler'
import User from '../models/User.js'
import { generateToken } from '../middleware/auth.js'

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    res.status(400)
    throw new Error('Email et mot de passe requis')
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password')

  if (!user || !(await user.matchPassword(password))) {
    res.status(401)
    throw new Error('Email ou mot de passe incorrect')
  }

  res.json({
    user: {
      _id: user._id,
      nom: user.nom,
      email: user.email,
      role: user.role,
      poste: user.poste,
      departement: user.departement,
    },
    token: generateToken(user),
  })
})

// @desc    Register a new user (admin only via /api/users — kept here for completeness)
// @route   POST /api/auth/register
// @access  Public (initial admin) — production should restrict to admin
export const register = asyncHandler(async (req, res) => {
  const { nom, email, password, role, poste, departement } = req.body

  if (!nom || !email || !password) {
    res.status(400)
    throw new Error('Nom, email et mot de passe sont requis')
  }

  const exists = await User.findOne({ email: email.toLowerCase() })
  if (exists) {
    res.status(400)
    throw new Error('Cet email est déjà utilisé')
  }

  const user = await User.create({
    nom, email: email.toLowerCase(), password,
    role: role || 'employe', poste: poste || '', departement: departement || '',
  })

  res.status(201).json({
    user: {
      _id: user._id, nom: user.nom, email: user.email,
      role: user.role, poste: user.poste, departement: user.departement,
    },
    token: generateToken(user),
  })
})

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.json(req.user)
})
