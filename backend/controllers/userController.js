import asyncHandler from 'express-async-handler'
import User from '../models/User.js'

// @desc    Get all employees
// @route   GET /api/users
// @access  Admin
export const getEmployees = asyncHandler(async (req, res) => {
  const employees = await User.find({ role: 'employe' }).sort({ createdAt: -1 })
  res.json(employees)
})

// @desc    Create employee
// @route   POST /api/users
// @access  Admin
export const addEmployee = asyncHandler(async (req, res) => {
  const { nom, email, password, poste, departement } = req.body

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
    role: 'employe', poste: poste || '', departement: departement || '',
  })

  res.status(201).json({
    _id: user._id, nom: user.nom, email: user.email,
    role: user.role, poste: user.poste, departement: user.departement,
  })
})

// @desc    Delete employee
// @route   DELETE /api/users/:id
// @access  Admin
export const deleteEmployee = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
  if (!user) {
    res.status(404)
    throw new Error('Employé introuvable')
  }
  if (user.role === 'admin') {
    res.status(400)
    throw new Error('Impossible de supprimer un administrateur')
  }
  await user.deleteOne()
  res.json({ message: 'Employé supprimé', _id: req.params.id })
})
