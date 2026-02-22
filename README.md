# Lab P4 - BluePrints en Tiempo Real

Implementación de colaboración en tiempo real para BluePrints usando React + Vite en el frontend y dos opciones de backend: Spring Boot con STOMP/WebSocket y Node.js con Socket.IO.

## Tabla de Contenidos
- [Arquitectura](#arquitectura)
- [Requisitos](#requisitos)
- [Instalación y Ejecución](#instalación-y-ejecución)
- [Endpoints REST](#endpoints-rest)
- [Protocolos de Tiempo Real](#protocolos-de-tiempo-real)
- [Pruebas](#pruebas)
- [Decisiones Técnicas](#decisiones-técnicas)
- [Troubleshooting](#troubleshooting)

## Arquitectura

```
Frontend (React + Vite)
 ├─ HTTP REST ────────────────────────> Backend (CRUD)
 └─ Tiempo Real (seleccionable):
     ├─ STOMP/WebSocket ──────────────> Spring Boot (puerto 8080)
     └─ Socket.IO ────────────────────> Node.js (puerto 3001)
```

### Componentes

**Frontend:**
- Canvas interactivo para dibujo colaborativo
- Panel CRUD (Create, Save, Delete)
- Lista de blueprints por autor con total de puntos
- Selector de tecnología RT (None, STOMP, Socket.IO)

**Backend STOMP (Spring Boot):**
- API REST completa
- WebSocket/STOMP para tiempo real
- Almacenamiento en memoria (ConcurrentHashMap)

**Backend Socket.IO (Node.js):**
- API REST completa
- Socket.IO para tiempo real
- Almacenamiento en memoria (Map)

## Requisitos

- **Frontend:** Node.js 18+ y npm
- **Backend STOMP:** Java 21 y Maven
- **Backend Socket.IO:** Node.js 18+ y npm

## Instalación y Ejecución

### 1. Backend STOMP (Spring Boot)

```bash
cd backend-stomp
mvn spring-boot:run
```

Servidor corriendo en: **http://localhost:8080**

### 2. Backend Socket.IO (Node.js) - Opcional

```bash
cd backend-socketio
npm install
npm run dev
```

Servidor corriendo en: **http://localhost:3001**

### 3. Frontend (React + Vite)

```bash
# En la raíz del proyecto ARSW-LAB4
npm install
npm run dev
```

Aplicación disponible en: **http://localhost:5173**

## Endpoints REST

Ambos backends implementan la misma API REST:

### GET /api/blueprints?author={author}
Lista todos los planos de un autor con el total de puntos.

**Ejemplo:**
```bash
curl "http://localhost:8080/api/blueprints?author=juan"
```

**Respuesta:**
```json
{
  "blueprints": [
    {
      "author": "juan",
      "name": "plano-1",
      "points": [{"x": 10, "y": 10}, {"x": 40, "y": 50}]
    }
  ],
  "totalPoints": 2
}
```

### GET /api/blueprints/{author}/{name}
Obtiene un plano específico.

**Ejemplo:**
```bash
curl "http://localhost:8080/api/blueprints/juan/plano-1"
```

### POST /api/blueprints
Crea un nuevo plano.

**Body:**
```json
{
  "author": "juan",
  "name": "nuevo-plano",
  "points": []
}
```

### PUT /api/blueprints/{author}/{name}
Actualiza un plano existente.

### DELETE /api/blueprints/{author}/{name}
Elimina un plano.

## Protocolos de Tiempo Real

### STOMP (Spring Boot)

**Conexión WebSocket:**
```
ws://localhost:8080/ws-blueprints
```

**Publicar punto (Cliente → Servidor):**
- Destino: `/app/draw`
- Payload:
```json
{
  "author": "juan",
  "name": "plano-1",
  "point": {"x": 123, "y": 45}
}
```

**Suscripción (Servidor → Cliente):**
- Tópico: `/topic/blueprints.{author}.{name}`
- Mensaje:
```json
{
  "author": "juan",
  "name": "plano-1",
  "points": [{"x": 10, "y": 10}, {"x": 123, "y": 45}]
}
```

### Socket.IO (Node.js)

**Eventos Cliente → Servidor:**

```javascript
// Unirse a sala
socket.emit('join-room', 'blueprints.juan.plano-1')

// Enviar punto
socket.emit('draw-event', {
  room: 'blueprints.juan.plano-1',
  author: 'juan',
  name: 'plano-1',
  point: { x: 100, y: 200 }
})
```

**Eventos Servidor → Cliente:**

```javascript
socket.on('blueprint-update', (bp) => {
  console.log(bp.points) // Array de puntos actualizado
})
```

## Pruebas

### Caso 1: Estado Inicial
1. Abrir http://localhost:5173
2. Seleccionar autor "juan" y plano "plano-1"
3. El canvas debe cargar los puntos existentes

### Caso 2: Dibujo Local (sin tiempo real)
1. Seleccionar tecnología **"None"**
2. Hacer clic en el canvas para dibujar
3. Los puntos se dibujan localmente
4. Usar botón **"Save"** para persistir

### Caso 3: Colaboración en Tiempo Real
1. Abrir **dos pestañas** del navegador en http://localhost:5173
2. En ambas pestañas:
   - Seleccionar tecnología **"STOMP"** (o **"Socket.IO"**)
   - Seleccionar mismo autor y plano (ej: juan / plano-1)
3. Dibujar en una pestaña
4. **Los puntos deben aparecer en la otra pestaña en < 1 segundo**

### Caso 4: Operaciones CRUD
1. Click en **"Create"** → ingresar nombre de nuevo plano
2. Dibujar puntos en el canvas
3. Click en **"Save"** → verificar que aparece en la tabla lateral
4. Verificar que el **"Total de puntos"** se actualiza
5. Click en **"Delete"** → el plano se elimina de la lista

## Decisiones Técnicas

### ¿Por qué dos backends?

El laboratorio permite elegir entre dos tecnologías de tiempo real:

**STOMP (Spring Boot):**
- ✅ Protocolo estándar para mensajería
- ✅ Integración nativa con Spring
- ✅ Fácil escalado con brokers externos (RabbitMQ, ActiveMQ)
- ✅ Un solo servidor para REST y WebSocket
- ❌ Configuración más compleja

**Socket.IO (Node.js):**
- ✅ Más simple de configurar
- ✅ Reconexión automática robusta
- ✅ Fallback a polling si WebSocket falla
- ❌ Requiere servidor adicional
- ❌ Menos estándar que STOMP

### Aislamiento por Plano

Cada plano tiene su propio canal/sala:
- **STOMP:** `/topic/blueprints.{author}.{name}`
- **Socket.IO:** `blueprints.{author}.{name}`

Esto evita colisiones entre diferentes planos y permite suscripciones selectivas.

### Almacenamiento en Memoria

**Ventajas:**
- Simplicidad para el laboratorio
- Sin dependencias externas

**Desventajas:**
- Los datos se pierden al reiniciar
- No escalable a múltiples instancias

**Mejora futura:** Persistencia en base de datos (PostgreSQL, MongoDB)

## Troubleshooting

### El canvas no carga puntos
- Verificar que el backend esté corriendo
- Revisar consola del navegador (F12)
- Confirmar que el plano existe

### No hay broadcast entre pestañas
- Verificar que ambas usen la misma tecnología RT
- Confirmar que están en el mismo autor/plano
- Revisar conexión WebSocket en DevTools → Network → WS

### Error de CORS
- Verificar que el backend tenga CORS habilitado
- Confirmar URLs en `.env.local`

### Pantalla en blanco después de CRUD
- Recargar la página (Ctrl+R)
- Verificar logs en consola del navegador
- Asegurarse de que el backend responde correctamente

### Backend STOMP no compila
- Verificar Java 21 instalado: `java -version`
- Limpiar y recompilar: `mvn clean install`

## Estructura del Proyecto

```
ARSW-LAB4/
├── src/
│   ├── lib/
│   │   ├── socketIoClient.js    # Cliente Socket.IO
│   │   └── stompClient.js       # Cliente STOMP
│   ├── App.jsx                  # Componente principal
│   └── main.jsx                 # Entry point
├── backend-stomp/               # Backend Spring Boot
│   ├── src/main/java/com/eci/blueprints/rt/
│   │   ├── Application.java
│   │   ├── BlueprintController.java
│   │   ├── WebSocketConfig.java
│   │   ├── dto/
│   │   ├── model/
│   │   └── service/
│   └── pom.xml
├── backend-socketio/            # Backend Node.js
│   ├── server.js
│   └── package.json
├── .env.local                   # Variables de entorno
├── package.json
└── README.md                    # Este archivo
```

## Consideraciones de Seguridad

### Implementado
- CORS habilitado para desarrollo

### Recomendaciones para Producción
- Restringir orígenes CORS
- Implementar autenticación JWT
- Autorización por plano/sala
- Validación de payloads (zod/joi)
- Rate limiting
- HTTPS/WSS

## Variables de Entorno

Archivo `.env.local`:

```bash
# Backend REST (Spring Boot)
VITE_API_BASE=http://localhost:8080

# Backend Socket.IO (Node.js)
VITE_IO_BASE=http://localhost:3001
```

## Autores

Carlos Mario Piedrahita Arango
