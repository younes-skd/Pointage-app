import express from 'express'
import { getConges, addConge, updateCongeStatut, deleteConge } from '../controllers/congeController.js'
import { protect, adminOnly } from '../middleware/auth.js'

const router = express.Router()
router.use(protect)
router.route('/').get(getConges).post(addConge)
router.put('/:id', adminOnly, updateCongeStatut)
router.delete('/:id', deleteConge)

export default router
