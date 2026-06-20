export function initMockData() {
  if (localStorage.getItem('data_initialized')) return

  const users = [
    { _id: 'u1', nom: 'Admin Système', email: 'admin@pointage.ma', password: 'admin123', role: 'admin', poste: 'Administrateur', departement: 'Direction' },
    { _id: 'u2', nom: 'Ali Benali', email: 'ali@pointage.ma', password: 'emp123', role: 'employe', poste: 'Développeur', departement: 'Informatique' },
    { _id: 'u3', nom: 'Sara Idrissi', email: 'sara@pointage.ma', password: 'emp123', role: 'employe', poste: 'Designer UI/UX', departement: 'Informatique' },
    { _id: 'u4', nom: 'Karim Zouiten', email: 'karim@pointage.ma', password: 'emp123', role: 'employe', poste: 'Chef de projet', departement: 'Management' },
    { _id: 'u5', nom: 'Fatima Ouali', email: 'fatima@pointage.ma', password: 'emp123', role: 'employe', poste: 'Comptable', departement: 'Finance' },
  ]

  const pointages = []
  const today = new Date()

  const empIds = ['u2', 'u3', 'u4', 'u5']

  for (let d = 29; d >= 0; d--) {
    const date = new Date(today)
    date.setDate(date.getDate() - d)
    const dow = date.getDay()
    if (dow === 0 || dow === 6) continue
    const ds = date.toISOString().split('T')[0]

    empIds.forEach((uid, i) => {
      const absent = Math.random() < 0.05
      if (absent) return

      const baseEntry = 8 * 60 + 30 + (i * 10)
      const jitter = Math.floor(Math.random() * 60) - 20
      const entryMin = baseEntry + jitter
      const exitMin = 17 * 60 + 30 + Math.floor(Math.random() * 60) - 15

      const entryH = Math.floor(entryMin / 60).toString().padStart(2, '0')
      const entryM = (entryMin % 60).toString().padStart(2, '0')
      const exitH = Math.floor(exitMin / 60).toString().padStart(2, '0')
      const exitM = (exitMin % 60).toString().padStart(2, '0')

      pointages.push({
        _id: `p_${uid}_${ds}_in`,
        user_id: uid,
        date: ds,
        heure: `${entryH}:${entryM}`,
        type: 'entree',
        latitude: '33.5731',
        longitude: '-7.5898',
        valide: true,
      })
      pointages.push({
        _id: `p_${uid}_${ds}_out`,
        user_id: uid,
        date: ds,
        heure: `${exitH}:${exitM}`,
        type: 'sortie',
        latitude: '33.5731',
        longitude: '-7.5898',
        valide: true,
      })
    })
  }

  const conges = [
    { _id: 'c1', user_id: 'u2', date_debut: '2026-05-05', date_fin: '2026-05-09', type: 'annuel', motif: 'Vacances annuelles', statut: 'en_attente', created_at: '2026-04-20' },
    { _id: 'c2', user_id: 'u3', date_debut: '2026-04-28', date_fin: '2026-04-29', type: 'maladie', motif: 'Consultation médicale', statut: 'valide', created_at: '2026-04-22' },
    { _id: 'c3', user_id: 'u4', date_debut: '2026-04-15', date_fin: '2026-04-15', type: 'exceptionnel', motif: 'Événement familial', statut: 'refuse', created_at: '2026-04-10' },
    { _id: 'c4', user_id: 'u5', date_debut: '2026-05-12', date_fin: '2026-05-16', type: 'annuel', motif: 'Congé de printemps', statut: 'en_attente', created_at: '2026-04-25' },
  ]

  localStorage.setItem('users', JSON.stringify(users))
  localStorage.setItem('pointages', JSON.stringify(pointages))
  localStorage.setItem('conges', JSON.stringify(conges))
  localStorage.setItem('data_initialized', '1')
}
