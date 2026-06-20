import express from 'express'
import {
  getPointages,
  addPointage,
  getTodayPointages,
  generatePointageQr,
  verifyScannedPointageQr,
} from '../controllers/pointageController.js'
import { protect, adminOnly } from '../middleware/auth.js'

const router = express.Router()
router.use(protect)
router.get('/today', getTodayPointages)
router.get('/qr-token', adminOnly, generatePointageQr)
router.post('/verify-qr', verifyScannedPointageQr)
router.route('/').get(getPointages).post(addPointage)

export default router
