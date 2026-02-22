import { useEffect, useRef, useState } from 'react'
import { createStompClient, subscribeBlueprint } from './lib/stompClient.js'
import { createSocket } from './lib/socketIoClient.js'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8080'
const IO_BASE  = import.meta.env.VITE_IO_BASE  ?? 'http://localhost:3001'

export default function App() {
  const [tech, setTech] = useState('none')
  const [author, setAuthor] = useState('juan')
  const [name, setName] = useState('plano-1')
  const [blueprints, setBlueprints] = useState([])
  const [totalPoints, setTotalPoints] = useState(0)
  const [currentPoints, setCurrentPoints] = useState([])
  const canvasRef = useRef(null)
  const stompRef = useRef(null)
  const unsubRef = useRef(null)
  const socketRef = useRef(null)

  useEffect(() => {
    if (!author) return
    loadAuthorBlueprints()
  }, [author])

  useEffect(() => {
    if (!author || !name) return
    loadBlueprint()
  }, [tech, author, name])

  function loadAuthorBlueprints() {
    return fetch(`${API_BASE}/api/blueprints?author=${author}`)
      .then(r=>r.json())
      .then(data => {
        setBlueprints(data.blueprints || [])
        setTotalPoints(data.totalPoints || 0)
      })
      .catch(e=>console.error(e))
  }

  function loadBlueprint() {
    const base = tech==='socketio' ? IO_BASE : API_BASE
    fetch(`${base}/api/blueprints/${author}/${name}`)
      .then(r=>{
        if (!r.ok) throw new Error('Not found')
        return r.json()
      })
      .then(bp => {
        setCurrentPoints(bp.points || [])
        drawAll(bp.points || [])
      })
      .catch(e=>{
        console.error(e)
        setCurrentPoints([])
        drawAll([])
      })
  }

  function drawAll(points) {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0,0,600,400)
    ctx.beginPath()
    points.forEach((p,i)=> {
      if (i===0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y)
    })
    ctx.stroke()
  }

  useEffect(() => {
    unsubRef.current?.(); unsubRef.current = null
    stompRef.current?.deactivate?.(); stompRef.current = null
    socketRef.current?.disconnect?.(); socketRef.current = null

    if (tech === 'stomp') {
      const client = createStompClient(API_BASE)
      stompRef.current = client
      client.onConnect = () => {
        unsubRef.current = subscribeBlueprint(client, author, name, (upd)=> {
          setCurrentPoints(upd.points)
          drawAll(upd.points)
        })
      }
      client.activate()
    } else if (tech === 'socketio') {
      const s = createSocket(IO_BASE)
      socketRef.current = s
      const room = `blueprints.${author}.${name}`
      s.emit('join-room', room)
      s.on('blueprint-update', (upd)=> {
        setCurrentPoints(upd.points)
        drawAll(upd.points)
      })
    }
    return () => {
      unsubRef.current?.(); unsubRef.current = null
      stompRef.current?.deactivate?.()
      socketRef.current?.disconnect?.()
    }
  }, [tech, author, name])

  function onClick(e) {
    const rect = e.target.getBoundingClientRect()
    const point = { x: Math.round(e.clientX - rect.left), y: Math.round(e.clientY - rect.top) }

    if (tech === 'stomp' && stompRef.current?.connected) {
      stompRef.current.publish({ destination: '/app/draw', body: JSON.stringify({ author, name, point }) })
    } else if (tech === 'socketio' && socketRef.current?.connected) {
      const room = `blueprints.${author}.${name}`
      socketRef.current.emit('draw-event', { room, author, name, point })
    } else {
      const newPoints = [...currentPoints, point]
      setCurrentPoints(newPoints)
      drawAll(newPoints)
    }
  }

  function handleCreate() {
    const newName = prompt('Nombre del nuevo plano:')
    if (!newName) return
    const newBp = { author, name: newName, points: [] }
    fetch(`${API_BASE}/api/blueprints`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(newBp)
    })
    .then(r=>r.json())
    .then(()=>{ 
      setCurrentPoints([])
      drawAll([])
      loadAuthorBlueprints().then(() => setName(newName))
    })
    .catch(e=>console.error(e))
  }

  function handleSave() {
    if (!name) return
    fetch(`${API_BASE}/api/blueprints/${author}/${name}`, {
      method: 'PUT',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ author, name, points: currentPoints })
    })
    .then(r=>r.json())
    .then(()=>{
      return loadAuthorBlueprints()
    })
    .then(()=>{
      alert('Guardado exitosamente')
    })
    .catch(e=>console.error(e))
  }

  function handleDelete() {
    if (!name || !confirm(`¿Eliminar ${name}?`)) return
    fetch(`${API_BASE}/api/blueprints/${author}/${name}`, { method: 'DELETE' })
    .then(()=>{ 
      setCurrentPoints([])
      drawAll([])
      return loadAuthorBlueprints()
    })
    .then(()=>{
      if (blueprints.length > 1) {
        const remaining = blueprints.filter(bp => bp.name !== name)
        setName(remaining[0]?.name || '')
      } else {
        setName('')
      }
    })
    .catch(e=>console.error(e))
  }

  return (
    <div style={{fontFamily:'Inter, system-ui', padding:16, maxWidth:1200}}>
      <h2>BluePrints RT – Lab P4</h2>
      <div style={{display:'flex', gap:16}}>
        <div style={{flex:1}}>
          <div style={{display:'flex', gap:8, marginBottom:8, flexWrap:'wrap'}}>
            <label>Tecnología RT:</label>
            <select value={tech} onChange={e=>setTech(e.target.value)}>
              <option value="none">None</option>
              <option value="stomp">STOMP</option>
              <option value="socketio">Socket.IO</option>
            </select>
            <input value={author} onChange={e=>setAuthor(e.target.value)} placeholder="autor"/>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="plano"/>
          </div>
          <div style={{display:'flex', gap:8, marginBottom:8}}>
            <button onClick={handleCreate}>Create</button>
            <button onClick={handleSave}>Save</button>
            <button onClick={handleDelete}>Delete</button>
          </div>
          <canvas
            ref={canvasRef}
            width={600}
            height={400}
            style={{border:'1px solid #ddd', borderRadius:8, cursor:'crosshair'}}
            onClick={onClick}
          />
          <p style={{opacity:.7, marginTop:8}}>Puntos actuales: {currentPoints.length}</p>
        </div>
        <div style={{width:300}}>
          <h3>{author}'s Blueprints</h3>
          <p>Total de puntos: <strong>{totalPoints}</strong></p>
          <table style={{width:'100%', borderCollapse:'collapse'}}>
            <thead>
              <tr style={{borderBottom:'2px solid #ddd'}}>
                <th style={{textAlign:'left', padding:8}}>Nombre</th>
                <th style={{textAlign:'right', padding:8}}>Puntos</th>
              </tr>
            </thead>
            <tbody>
              {blueprints.map(bp=>(
                <tr key={bp.name} style={{borderBottom:'1px solid #eee', cursor:'pointer'}} onClick={()=>setName(bp.name)}>
                  <td style={{padding:8}}>{bp.name}</td>
                  <td style={{textAlign:'right', padding:8}}>{bp.points.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
