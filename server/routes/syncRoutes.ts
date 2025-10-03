// server/routes/syncRoutes.ts
import { Router } from 'express';
import { serverDb } from '../database/serverDatabase';

export const syncRoutes = Router();

// Endpoint para sincronización desde cliente
syncRoutes.post('/push', (req, res) => {
  try {
    const { operations, clientId } = req.body;
    
    if (!Array.isArray(operations)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Se requiere un array de operaciones' 
      });
    }

    const results = [];
    
    // Procesar cada operación del cliente
    for (const operation of operations) {
      try {
        const { type, entityType, entityId, data, operation: op } = operation;
        
        if (entityType === 'user') {
          const result = processUserOperation(op, entityId, data);
          results.push({ success: true, entityId, operation: op });
        }
        
        // Registrar la operación de sincronización
        const syncStmt = serverDb.prepare(`
          INSERT INTO sync_operations (entity_type, entity_id, operation, data, client_id) 
          VALUES (?, ?, ?, ?, ?)
        `);
        syncStmt.run(entityType, entityId, op, JSON.stringify(data), clientId || 'unknown');
        
      } catch (opError) {
        console.error('Error procesando operación:', opError);
        results.push({ 
          success: false, 
          entityId: operation.entityId, 
          operation: operation.operation, 
          error: opError.message 
        });
      }
    }
    
    res.json({ success: true, results });
  } catch (error) {
    console.error('Error en sincronización push:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Endpoint para obtener cambios del servidor
syncRoutes.get('/pull/:timestamp', (req, res) => {
  try {
    const { timestamp } = req.params;
    const clientId = req.query.clientId as string;
    
    // Obtener operaciones desde el timestamp dado
    const operations = serverDb.prepare(`
      SELECT * FROM sync_operations 
      WHERE timestamp > ? AND (client_id != ? OR client_id IS NULL)
      ORDER BY timestamp ASC
    `).all(timestamp, clientId || '');
    
    res.json({ success: true, operations });
  } catch (error) {
    console.error('Error en sincronización pull:', error);
    res.status(500).json({ success: false, error: 'Error interno del servidor' });
  }
});

// Función auxiliar para procesar operaciones de usuario
function processUserOperation(operation: string, entityId: string, data: any) {
  switch (operation) {
    case 'CREATE':
      const insertStmt = serverDb.prepare(`
        INSERT OR REPLACE INTO users (id, name, email, created_at, updated_at) 
        VALUES (?, ?, ?, datetime('now'), datetime('now'))
      `);
      return insertStmt.run(data.id, data.name, data.email);
      
    case 'UPDATE':
      const updateStmt = serverDb.prepare(`
        UPDATE users 
        SET name = ?, email = ?, updated_at = datetime('now') 
        WHERE id = ?
      `);
      return updateStmt.run(data.name, data.email, entityId);
      
    case 'DELETE':
      const deleteStmt = serverDb.prepare(`
        UPDATE users 
        SET is_deleted = 1, updated_at = datetime('now') 
        WHERE id = ?
      `);
      return deleteStmt.run(entityId);
      
    default:
      throw new Error(`Operación no soportada: ${operation}`);
  }
}
