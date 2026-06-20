import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import User from '../models/User.js'
import Pointage from '../models/Pointage.js'
import Conge from '../models/Conge.js'

async function seed() {
  await connectDB()

  console.log('→ Suppression des données existantes...')
  await Promise.all([User.deleteMany({}), Pointage.deleteMany({}), Conge.deleteMany({})])

  console.log('→ Création des utilisateurs...')
  const usersData = [
    { nom: 'Admin Système', email: 'admin@pointage.ma', password: 'admin123', role: 'admin', poste: 'Administrateur', departement: 'Direction' },
    { nom: 'Ali Benali', email: 'ali@pointage.ma', password: 'emp123', role: 'employe', poste: 'Développeur', departement: 'Informatique' },
    { nom: 'Sara Idrissi', email: 'sara@pointage.ma', password: 'emp123', role: 'employe', poste: 'Designer UI/UX', departement: 'Informatique' },
    { nom: 'Karim Zouiten', email: 'karim@pointage.ma', password: 'emp123', role: 'employe', poste: 'Chef de projet', departement: 'Management' },
    { nom: 'Fatima Ouali', email: 'fatima@pointage.ma', password: 'emp123', role: 'employe', poste: 'Comptable', departement: 'Finance' },
  ]
  const users = await User.create(usersData)
  console.log(`  ✓ ${users.length} utilisateurs créés`)

  const employees = users.filter(u => u.role === 'employe')

  console.log('→ Génération des pointages (30 derniers jours)...')
  const pointages = []
  const today = new Date()

  for (let d = 29; d >= 0; d--) {
    const date = new Date(today)
    date.setDate(date.getDate() - d)
    const dow = date.getDay()
    if (dow === 0 || dow === 6) continue
    const ds = date.toISOString().split('T')[0]

    employees.forEach((emp, i) => {
      if (Math.random() < 0.05) return

      const baseEntry = 8 * 60 + 30 + (i * 10)
      const jitter = Math.floor(Math.random() * 60) - 20
      const entryMin = Math.max(8 * 60, baseEntry + jitter)
      const exitMin = 17 * 60 + 30 + Math.floor(Math.random() * 60) - 15

      const fmt = (m) => `${Math.floor(m / 60).toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')}`

      pointages.push({
        user_id: emp._id, date: ds, heure: fmt(entryMin), type: 'entree',
        latitude: '33.5731', longitude: '-7.5898', valide: true,
      })
      pointages.push({
        user_id: emp._id, date: ds, heure: fmt(exitMin), type: 'sortie',
        latitude: '33.5731', longitude: '-7.5898', valide: true,
      })
    })
  }
  await Pointage.insertMany(pointages)
  console.log(`  ✓ ${pointages.length} pointages créés`)

  console.log('→ Création des demandes de congé...')
  const conges = await Conge.create([
    { user_id: employees[0]._id, date_debut: '2026-05-05', date_fin: '2026-05-09', type: 'annuel', motif: 'Vacances annuelles', statut: 'en_attente' },
    { user_id: employees[1]._id, date_debut: '2026-04-28', date_fin: '2026-04-29', type: 'maladie', motif: 'Consultation médicale', statut: 'valide' },
    { user_id: employees[2]._id, date_debut: '2026-04-15', date_fin: '2026-04-15', type: 'exceptionnel', motif: 'Événement familial', statut: 'refuse' },
    { user_id: employees[3]._id, date_debut: '2026-05-12', date_fin: '2026-05-16', type: 'annuel', motif: 'Congé de printemps', statut: 'en_attente' },
  ])
  console.log(`  ✓ ${conges.length} demandes de congé créées`)

  console.log('\n✓ Base de données initialisée avec succès\n')
  console.log('Comptes :')
  console.log('  Admin    : admin@pointage.ma / admin123')
  console.log('  Employé  : ali@pointage.ma / emp123 (aussi sara, karim, fatima)\n')

  await mongoose.connection.close()
  process.exit(0)
}

seed().catch(err => {
  console.error('✗ Erreur :', err)
  process.exit(1)
})
