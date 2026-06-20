import express from 'express'
import { getEmployees, addEmployee, deleteEmployee } from '../controllers/userController.js'
import { protect, adminOnly } from '../middleware/auth.js'

const router = express.Router()
router.use(protect, adminOnly)
router.route('/').get(getEmployees).post(addEmployee)
router.delete('/:id', deleteEmployee)

export default router
