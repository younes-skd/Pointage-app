import { useState, useEffect } from 'react'
import { getEmployees, getPointages } from '../../services/api'
import { FileBarChart2, Download, Filter, AlertTriangle, CheckCircle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

function parseMinutes(heure) {
  const [h, m] = heure.split(':').map(Number)
  return h * 60 + m
}

function calcHours(entries, exits, date) {
  const e = entries.find(p => p.date === date)
  const x = exits.find(p => p.date === date)
  if (!e || !x) return 0
  return parseFloat(((parseMinutes(x.heure) - parseMinutes(e.heure)) / 60).toFixed(2))
}

function getWorkDaysInRange(start, end) {
  const days = []
  const cur = new Date(start)
  const endD = new Date(end)
  while (cur <= endD) {
    const dow = cur.getDay()
    if (dow !== 0 && dow !== 6) days.push(cur.toISOString().split('T')[0])
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

export default function Rapport() {
  const [employees, setEmployees] = useState([])
  const [pointages, setPointages] = useState([])
  const [selectedEmp, setSelectedEmp] = useState('all')
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7))
  const [report, setReport] = useState([])
  const [hourlyChart, setHourlyChart] = useState([])

  useEffect(() => {
    getEmployees().then(setEmployees)
  }, [])

  useEffect(() => {
    getPointages({ month }).then(setPointages)
  }, [month])

  useEffect(() => {
    if (!employees.length || !pointages.length) return

    const [y, m] = month.split('-').map(Number)
    const start = `${month}-01`
    const lastDay = new Date(y, m, 0).getDate()
    const end = `${month}-${lastDay.toString().padStart(2, '0')}`
    const workDays = getWorkDaysInRange(start, end)

    const empsToProcess = selectedEmp === 'all' ? employees : employees.filter(e => e._id === selectedEmp)

    const rows = empsToProcess.map(emp => {
      const empPts = pointages.filter(p => p.user_id === emp._id)
      const entries = empPts.filter(p => p.type === 'entree')
      const exits = empPts.filter(p => p.type === 'sortie')
      const presentDates = new Set(entries.map(p => p.date))

      let totalHours = 0, lateCount = 0, earlyOut = 0
      workDays.forEach(d => {
        if (presentDates.has(d)) {
          totalHours += calcHours(entries, exits, d)
          const en = entries.find(p => p.date === d)
          if (en && en.heure > '08:30') lateCount++
          const ex = exits.find(p => p.date === d)
          if (ex && ex.heure < '17:00') earlyOut++
        }
      })

      const presentDays = presentDates.size
      const absentDays = workDays.length - presentDays
      const avgHours = presentDays > 0 ? (totalHours / presentDays).toFixed(1) : '0.0'
      const insufficientDays = empPts.length > 0
        ? workDays.filter(d => {
            const h = calcHours(entries, exits, d)
            return presentDates.has(d) && h > 0 && h < 7
          }).length
        : 0

      return { emp, presentDays, absentDays, lateCount, earlyOut, totalHours: totalHours.toFixed(1), avgHours, insufficientDays, workDays: workDays.length }
    })

    setReport(rows)

    if (selectedEmp !== 'all') {
      const emp = employees.find(e => e._id === selectedEmp)
      if (emp) {
        const empPts = pointages.filter(p => p.user_id === selectedEmp)
        const entries = empPts.filter(p => p.type === 'entree')
        const exits = empPts.filter(p => p.type === 'sortie')
        const last14 = workDays.slice(-14)
        const chart = last14.map(d => {
          const h = calcHours(entries, exits, d)
          return { jour: new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }), heures: h }
        })
        setHourlyChart(chart)
      }
    } else {
      setHourlyChart([])
    }
  }, [employees, pointages, selectedEmp, month])

  const handleExport = () => {
    const headers = ['Employé', 'Jours travaillés', 'Absences', 'Retards', 'Sorties anticipées', 'Total heures', 'Moy. heures/jour', 'Jours insuffisants']
    const rows = report.map(r => [
      r.emp.nom, r.presentDays, r.absentDays, r.lateCount,
      r.earlyOut, r.totalHours, r.avgHours, r.insufficientDays
    ])
    const csv = [headers, ...rows].map(r => r.join(';')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `rapport_${month}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Rapports de présence</h1>
          <p className="page-sub">Analyse détaillée du temps de travail</p>
        </div>
        <button className="btn btn-ghost" onClick={handleExport}>
          <Download size={15} /> Exporter CSV
        </button>
      </div>

      <div className="filters-bar">
        <Filter size={15} color="var(--text-muted)" />
        <select className="form-select" value={month} onChange={e => setMonth(e.target.value)}>
          {Array.from({ length: 6 }, (_, i) => {
            const d = new Date()
            d.setMonth(d.getMonth() - i)
            const val = d.toISOString().slice(0, 7)
            return <option key={val} value={val}>{d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</option>
          })}
        </select>
        <select className="form-select" value={selectedEmp} onChange={e => setSelectedEmp(e.target.value)}>
          <option value="all">Tous les employés</option>
          {employees.map(e => <option key={e._id} value={e._id}>{e.nom}</option>)}
        </select>
      </div>

      {hourlyChart.length > 0 && (
        <div className="card mb-5">
          <div className="card-title">Heures travaillées — 14 derniers jours</div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyChart} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="jour" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[0, 10]} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} formatter={v => [`${v}h`, 'Heures']} />
                <Bar dataKey="heures" name="Heures" fill="var(--primary)" radius={[4, 4, 0, 0]}
                  label={{ position: 'top', fontSize: 9, fill: 'var(--text-muted)' }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-title">
          Récapitulatif mensuel — {new Date(month + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
          <small>{report[0]?.workDays || 0} jours ouvrables</small>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Employé</th>
                <th>Présences</th>
                <th>Absences</th>
                <th className="hide-sm">Retards</th>
                <th className="hide-tablet">Sorties anticipées</th>
                <th className="hide-sm">Total heures</th>
                <th>Moy. / jour</th>
                <th className="hide-tablet">Anomalies</th>
              </tr>
            </thead>
            <tbody>
              {report.map(({ emp, presentDays, absentDays, lateCount, earlyOut, totalHours, avgHours, insufficientDays }) => (
                <tr key={emp._id}>
                  <td>
                    <div className="emp-cell">
                      <div className="emp-av" style={{ background: 'var(--primary)' }}>
                        {emp.nom.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="emp-name">{emp.nom}</div>
                        <div className="emp-email">{emp.poste}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className="badge badge-success">{presentDays}j</span></td>
                  <td><span className={`badge ${absentDays > 0 ? 'badge-danger' : 'badge-gray'}`}>{absentDays}j</span></td>
                  <td className="hide-sm"><span className={`badge ${lateCount > 0 ? 'badge-warning' : 'badge-gray'}`}>{lateCount}</span></td>
                  <td className="hide-tablet"><span className={`badge ${earlyOut > 0 ? 'badge-warning' : 'badge-gray'}`}>{earlyOut}</span></td>
                  <td className="fw-600 hide-sm">{totalHours}h</td>
                  <td>
                    <span className={`badge ${parseFloat(avgHours) >= 7 ? 'badge-success' : 'badge-danger'}`}>
                      {avgHours}h
                    </span>
                  </td>
                  <td className="hide-tablet">
                    {(lateCount > 0 || absentDays > 0 || insufficientDays > 0) ? (
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <AlertTriangle size={13} color="var(--warning)" />
                        <span className="text-sm text-muted">{insufficientDays} insuf.</span>
                      </div>
                    ) : (
                      <CheckCircle size={15} color="var(--success)" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.length === 0 && (
            <div className="empty-state">
              <FileBarChart2 size={40} />
              <p>Aucune donnée pour cette période</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
