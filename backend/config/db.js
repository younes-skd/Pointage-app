import mongoose from 'mongoose'

export async function connectDB() {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI)
    console.log(`✓ MongoDB connecté : ${conn.connection.host}/${conn.connection.name}`)
  } catch (err) {
    console.error(`✗ Erreur MongoDB : ${err.message}`)
    process.exit(1)
  }
}
