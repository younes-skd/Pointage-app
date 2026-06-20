import express from 'express'
import { getDashboardStats, getEmployeeStats } from '../controllers/statsController.js'
import { protect, adminOnly } from '../middleware/auth.js'

const router = express.Router()
router.get('/', protect, adminOnly, getDashboardStats)
router.get('/me', protect, getEmployeeStats)

export default router
