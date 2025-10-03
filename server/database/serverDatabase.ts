// server/database/serverDatabase.ts
import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(__dirname, '../data/server.db');
export const serverDb = new Database(dbPath);

export function initServerDatabase() {
  try {
    console.log('🔄 Inicializando base de datos del servidor...');

    // Tabla de usuarios
    serverDb.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_deleted INTEGER DEFAULT 0
      )
    `);

    // Tabla de operaciones de sincronización
    serverDb.exec(`
      CREATE TABLE IF NOT EXISTS sync_operations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        data TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        client_id TEXT
      )
    `);

    // Índices para mejor rendimiento
    serverDb.exec(`
      CREATE INDEX IF NOT EXISTS idx_users_updated_at ON users(updated_at);
      CREATE INDEX IF NOT EXISTS idx_sync_operations_timestamp ON sync_operations(timestamp);
      CREATE INDEX IF NOT EXISTS idx_sync_operations_client_id ON sync_operations(client_id);
    `);

    console.log('✅ Base de datos del servidor inicializada');
  } catch (error) {
    console.error('❌ Error inicializando base de datos del servidor:', error);
    throw error;
  }
}