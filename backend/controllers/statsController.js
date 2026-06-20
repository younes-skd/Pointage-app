import asyncHandler from 'express-async-handler'
import User from '../models/User.js'
import Pointage from '../models/Pointage.js'
import Conge from '../models/Conge.js'

function todayISO() {
  return new Date().toISOString().split('T')[0]
}

function getWorkDaysInRange(startDate, endDate) {
  const days = []
  const cur = new Date(startDate)
  const end = new Date(endDate)
  while (cur <= end) {
    const dow = cur.getDay()
    if (dow !== 0 && dow !== 6) days.push(cur.toISOString().split('T')[0])
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

// @desc    Dashboard stats (admin)
// @route   GET /api/stats
// @access  Admin
export const getDashboardStats = asyncHandler(async (req, res) => {
  const today = todayISO()
  const employees = await User.find({ role: 'employe' })
  const todayPointages = await Pointage.find({ date: today })

  const presentIds = new Set(todayPointages.filter(p => p.type === 'entree').map(p => p.user_id.toString()))
  const lateIds = new Set(
    todayPointages.filter(p => p.type === 'entree' && p.heure > '08:30').map(p => p.user_id.toString())
  )

  const pendingConges = await Conge.countDocuments({ statut: 'en_attente' })

  // Last 7 days
  const last7 = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const ds = d.toISOString().split('T')[0]
    const dow = d.getDay()
    const jour = d.toLocaleDateString('fr-FR', { weekday: 'short' })
    if (dow === 0 || dow === 6) {
      last7.push({ date: ds, present: 0, absent: 0, jour })
      continue
    }
    const pts = await Pointage.find({ date: ds, type: 'entree' })
    const presCount = new Set(pts.map(p => p.user_id.toString())).size
    last7.push({ date: ds, present: presCount, absent: employees.length - presCount, jour })
  }

  // Conges by type
  const congesAgg = await Conge.aggregate([
    { $group: { _id: '$type', count: { $sum: 1 } } },
  ])
  const congesByType = congesAgg.reduce((acc, c) => { acc[c._id] = c.count; return acc }, {})

  res.json({
    totalEmployees: employees.length,
    presentToday: presentIds.size,
    absentToday: employees.length - presentIds.size,
    lateToday: lateIds.size,
    pendingConges,
    attendanceRate: employees.length > 0 ? Math.round((presentIds.size / employees.length) * 100) : 0,
    last7Days: last7,
    congesByType,
  })
})

// @desc    Stats for current user (employee)
// @route   GET /api/stats/me
// @access  Private
export const getEmployeeStats = asyncHandler(async (req, res) => {
  const month = new Date().toISOString().slice(0, 7)
  const pointages = await Pointage.find({
    user_id: req.user._id,
    date: { $regex: `^${month}` },
  })

  // Work days from 1st to today
  const startMonth = `${month}-01`
  const today = todayISO()
  const workDays = getWorkDaysInRange(startMonth, today)

  const entries = pointages.filter(p => p.type === 'entree')
  const presenceDays = new Set(entries.map(p => p.date)).size
  const lateDays = entries.filter(p => p.heure > '08:30').length

  // Last 7 days hours
  const hoursData = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const ds = d.toISOString().split('T')[0]
    const dayPts = pointages.filter(p => p.date === ds)
    const entry = dayPts.find(p => p.type === 'entree')
    const exit = dayPts.find(p => p.type === 'sortie')
    let hours = 0
    if (entry && exit) {
      const [eh, em] = entry.heure.split(':').map(Number)
      const [xh, xm] = exit.heure.split(':').map(Number)
      hours = parseFloat(((xh * 60 + xm - (eh * 60 + em)) / 60).toFixed(1))
    }
    hoursData.push({ jour: d.toLocaleDateString('fr-FR', { weekday: 'short' }), heures: hours })
  }

  res.json({
    presenceDays,
    workDays: workDays.length,
    lateDays,
    absentDays: workDays.length - presenceDays,
    hoursData,
  })
})
