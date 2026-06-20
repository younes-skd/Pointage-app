export const notFound = (req, res, next) => {
  res.status(404)
  next(new Error(`Route introuvable : ${req.originalUrl}`))
}

export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode
  let message = err.message

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400
    const field = Object.keys(err.keyValue)[0]
    message = `Cette valeur existe déjà : ${field}`
  }

  // Mongoose validation
  if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors).map(e => e.message).join(', ')
  }

  // Mongoose cast (invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400
    message = `ID invalide : ${err.value}`
  }

  res.status(statusCode).json({
    message,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  })
}
