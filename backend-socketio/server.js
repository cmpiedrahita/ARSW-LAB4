import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'

const app = express()
const server = createServer(app)
const io = new Server(server, { cors: { origin: '*' } })

app.use(cors())
app.use(express.json())

const store = new Map()
store.set('juan:plano-1', { author: 'juan', name: 'plano-1', points: [{x:10,y:10},{x:40,y:50}] })
store.set('maria:casa', { author: 'maria', name: 'casa', points: [{x:20,y:20},{x:60,y:80}] })

app.get('/api/blueprints', (req, res) => {
  const { author } = req.query
  const bps = Array.from(store.values()).filter(bp => bp.author === author)
  const total = bps.reduce((sum, bp) => sum + bp.points.length, 0)
  res.json({ blueprints: bps, totalPoints: total })
})

app.get('/api/blueprints/:author/:name', (req, res) => {
  const bp = store.get(`${req.params.author}:${req.params.name}`)
  bp ? res.json(bp) : res.status(404).json({ error: 'Not found' })
})

app.post('/api/blueprints', (req, res) => {
  const bp = req.body
  store.set(`${bp.author}:${bp.name}`, bp)
  res.json(bp)
})

app.put('/api/blueprints/:author/:name', (req, res) => {
  const key = `${req.params.author}:${req.params.name}`
  store.set(key, req.body)
  res.json(req.body)
})

app.delete('/api/blueprints/:author/:name', (req, res) => {
  store.delete(`${req.params.author}:${req.params.name}`)
  res.json({ ok: true })
})

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('join-room', (room) => {
    socket.join(room)
    console.log(`${socket.id} joined ${room}`)
  })

  socket.on('draw-event', ({ room, author, name, point }) => {
    const key = `${author}:${name}`
    const bp = store.get(key)
    if (bp) {
      bp.points.push(point)
      socket.to(room).emit('blueprint-update', bp)
    }
  })

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

const PORT = process.env.PORT || 3001
server.listen(PORT, () => console.log(`Socket.IO server on http://localhost:${PORT}`))
