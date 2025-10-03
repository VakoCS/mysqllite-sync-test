// server.js (en la raíz del proyecto)
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Base de datos del servidor
const dbPath = path.join(path.resolve(process.cwd()), 'server.db');
const db = new sqlite3.Database(dbPath);

// Inicializar base de datos
db.serialize(() => {
  // Tabla de usuarios
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  console.log('✅ Base de datos del servidor inicializada');
});

// Rutas simples

// Obtener todos los usuarios
app.get('/users', (req, res) => {
  db.all('SELECT * FROM users ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: 'Error del servidor' });
    }
    res.json({ users: rows });
  });
});

// Crear usuario
app.post('/users', (req, res) => {
  const { id, name, email } = req.body;
  
  if (!id || !name || !email) {
    return res.status(400).json({ error: 'Faltan datos requeridos' });
  }

  db.run(
    'INSERT OR REPLACE INTO users (id, name, email) VALUES (?, ?, ?)',
    [id, name, email],
    function(err) {
      if (err) {
        console.error('Error creando usuario:', err);
        return res.status(500).json({ error: 'Error creando usuario' });
      }
      console.log('✅ Usuario creado/actualizado:', name);
      res.json({ message: 'Usuario guardado exitosamente' });
    }
  );
});

// Sincronizar múltiples usuarios de una vez
app.post('/sync', (req, res) => {
  const { users } = req.body;
  
  if (!Array.isArray(users)) {
    return res.status(400).json({ error: 'Se requiere un array de usuarios' });
  }

  let completed = 0;
  let errors = [];

  if (users.length === 0) {
    return res.json({ message: 'No hay usuarios para sincronizar' });
  }

  users.forEach((user, index) => {
    db.run(
      'INSERT OR REPLACE INTO users (id, name, email) VALUES (?, ?, ?)',
      [user.id, user.name, user.email],
      function(err) {
        completed++;
        
        if (err) {
          errors.push({ index, error: err.message });
        }
        
        // Cuando termine con todos
        if (completed === users.length) {
          if (errors.length === 0) {
            console.log(`✅ ${users.length} usuarios sincronizados`);
            res.json({ 
              message: `${users.length} usuarios sincronizados exitosamente` 
            });
          } else {
            console.log(`⚠️ Sincronización con errores:`, errors);
            res.status(207).json({ 
              message: 'Sincronización parcial', 
              errors 
            });
          }
        }
      }
    );
  });
});

// Ruta de salud
app.get('/health', (req, res) => {
  res.json({ status: 'OK', time: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('🚀 Servidor funcionando en:');
  console.log(`   Local: http://localhost:${PORT}`);
  console.log(`   Red: http://[tu-ip]:${PORT}`);
  console.log('📊 Rutas disponibles:');
  console.log(`   GET  /health - Estado del servidor`);
  console.log(`   GET  /users - Ver todos los usuarios`);
  console.log(`   POST /users - Crear/actualizar usuario`);
  console.log(`   POST /sync - Sincronizar múltiples usuarios`);
});