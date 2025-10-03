// server/routes/userRoutes.ts
import { Router } from 'express';
import { serverDb } from '../database/serverDatabase';

export const userRoutes = Router();

// Obtener todos los usuarios
userRoutes.get('/', (req, res) => {
  try {
    const users = serverDb.prepare(`
      SELECT * FROM users 
      WHERE is_deleted = 0 
      ORDER BY created_at DESC
    `).all();
    
    res.json({ success: true, data: users });
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Crear usuario
userRoutes.post('/', (req, res) => {
  try {
    const { id, name, email } = req.body;
    
    if (!id || !name || !email) {
      return res.status(400).json({ 
        success: false, 
        error: 'ID, nombre y email son requeridos' 
      });
    }

    const stmt = serverDb.prepare(`
      INSERT INTO users (id, name, email, created_at, updated_at) 
      VALUES (?, ?, ?, datetime('now'), datetime('now'))
    `);
    
    stmt.run(id, name, email);
    
    // Registrar operación de sincronización
    const syncStmt = serverDb.prepare(`
      INSERT INTO sync_operations (entity_type, entity_id, operation, data) 
      VALUES (?, ?, ?, ?)
    `);
    syncStmt.run('user', id, 'CREATE', JSON.stringify({ id, name, email }));
    
    res.json({ success: true, message: 'Usuario creado exitosamente' });
  } catch (error) {
    console.error('Error creando usuario:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Actualizar usuario
userRoutes.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;
    
    const stmt = serverDb.prepare(`
      UPDATE users 
      SET name = ?, email = ?, updated_at = datetime('now') 
      WHERE id = ? AND is_deleted = 0
    `);
    
    const result = stmt.run(name, email, id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }
    
    // Registrar operación de sincronización
    const syncStmt = serverDb.prepare(`
      INSERT INTO sync_operations (entity_type, entity_id, operation, data) 
      VALUES (?, ?, ?, ?)
    `);
    syncStmt.run('user', id, 'UPDATE', JSON.stringify({ id, name, email }));
    
    res.json({ success: true, message: 'Usuario actualizado exitosamente' });
  } catch (error) {
    console.error('Error actualizando usuario:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Eliminar usuario (soft delete)
userRoutes.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    const stmt = serverDb.prepare(`
      UPDATE users 
      SET is_deleted = 1, updated_at = datetime('now') 
      WHERE id = ? AND is_deleted = 0
    `);
    
    const result = stmt.run(id);
    
    if (result.changes === 0) {
      return res.status(404).json({ success: false, error: 'Usuario no encontrado' });
    }
    
    // Registrar operación de sincronización
    const syncStmt = serverDb.prepare(`
      INSERT INTO sync_operations (entity_type, entity_id, operation, data) 
      VALUES (?, ?, ?, ?)
    `);
    syncStmt.run('user', id, 'DELETE', JSON.stringify({ id }));
    
    res.json({ success: true, message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});