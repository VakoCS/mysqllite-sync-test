// src/infrastructure/db/database.ts (actualizada con tablas de sincronización)
import * as SQLite from "expo-sqlite";

export const db = SQLite.openDatabaseSync("app_v2.db");

export async function initDatabase() {
  try {
    console.log('🔄 Inicializando base de datos...');
    
    // Tabla de usuarios (actualizada)
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_deleted INTEGER DEFAULT 0,
        sync_status TEXT DEFAULT 'pending'
      );
    `);

    // Tabla de operaciones pendientes de sincronización
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS pending_sync (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        data TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        synced INTEGER DEFAULT 0
      );
    `);

    // Tabla de configuración (actualizada)
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_config (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Tabla de inspecciones (si la necesitas)
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS inspections (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        date TEXT NOT NULL,
        userId TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        sync_status TEXT DEFAULT 'pending',
        FOREIGN KEY (userId) REFERENCES users(id)
      );
    `);

  try {
      console.log("🕵️  Inspeccionando esquema de la tabla 'users'...");
      const tableInfo = await db.getAllAsync(`PRAGMA table_info(users);`);
      console.log("🔍 Estructura actual de la tabla users:", JSON.stringify(tableInfo, null, 2));
    } catch (e) {
      console.error("⚠️ No se pudo inspeccionar la tabla 'users' (quizás no existe aún).", e);
  }

    console.log('✅ Base de datos inicializada correctamente');
  } catch (error) {
    console.error('❌ Error inicializando base de datos:', error);
    throw error;
  }
}