// src/infrastructure/repositories/userRepositorySQLite.ts (actualizada con sincronización)
import { db } from "../db/database";
import { User } from "../../domain/user";

export const userRepositorySQLite = {
  async create(user: User): Promise<void> {
    try {
      await db.runAsync(
        'INSERT INTO users (id, name, email) VALUES (?, ?, ?)',
        [user.id, user.name, user.email]
      );
      console.log('✅ Usuario creado:', user.name);
    } catch (error) {
      console.error('❌ Error creando usuario:', error);
      throw error;
    }
  },

  async getAll(): Promise<User[]> {
    try {
      const result = await db.getAllAsync(
        'SELECT * FROM users ORDER BY name'
      );
      console.log('📋 Usuarios obtenidos:', result.length);
      return result as User[];
    } catch (error) {
      console.error('❌ Error obteniendo usuarios:', error);
      throw error;
    }
  },

  async update(user: User): Promise<void> {
    try {
      await db.runAsync(
        'UPDATE users SET name = ?, email = ?, updated_at = CURRENT_TIMESTAMP, sync_status = ? WHERE id = ?',
        [user.name, user.email, 'pending', user.id]
      );

      // Registrar operación pendiente
      await db.runAsync(
        'INSERT INTO pending_sync (entity_type, entity_id, operation, data) VALUES (?, ?, ?, ?)',
        ['user', user.id, 'UPDATE', JSON.stringify(user)]
      );

      console.log('✅ Usuario actualizado:', user.name);
    } catch (error) {
      console.error('❌ Error actualizando usuario:', error);
      throw error;
    }
  },

  async delete(id: string): Promise<void> {
    try {
      await db.runAsync(
        'UPDATE users SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP, sync_status = ? WHERE id = ?',
        ['pending', id]
      );

      // Registrar operación pendiente
      await db.runAsync(
        'INSERT INTO pending_sync (entity_type, entity_id, operation, data) VALUES (?, ?, ?, ?)',
        ['user', id, 'DELETE', JSON.stringify({ id })]
      );

      console.log('✅ Usuario eliminado:', id);
    } catch (error) {
      console.error('❌ Error eliminando usuario:', error);
      throw error;
    }
  },

  // Métodos para sincronización
  async getPendingOperations(): Promise<any[]> {
    try {
      const result = await db.getAllAsync(
        'SELECT * FROM pending_sync WHERE synced = 0 ORDER BY timestamp ASC'
      );
      return result;
    } catch (error) {
      console.error('❌ Error obteniendo operaciones pendientes:', error);
      throw error;
    }
  },

  async markAsSynced(operationIds: number[]): Promise<void> {
    try {
      const placeholders = operationIds.map(() => '?').join(',');
      await db.runAsync(
        `UPDATE pending_sync SET synced = 1 WHERE id IN (${placeholders})`,
        operationIds
      );
      console.log('✅ Operaciones marcadas como sincronizadas:', operationIds.length);
    } catch (error) {
      console.error('❌ Error marcando operaciones como sincronizadas:', error);
      throw error;
    }
  },
/*
  async updateSyncStatus(userId: string, status: 'pending' | 'synced'): Promise<void> {
    try {
      await db.runAsync(
        'UPDATE users SET sync_status = ? WHERE id = ?',
        [status, userId]
      );
    } catch (error) {
      console.error('❌ Error actualizando estado de sincronización:', error);
      throw error;
    }
  }*/


  async syncFromServer(serverUsers: User[]): Promise<void> {
    try {
      console.log(`🔄 Fusionando ${serverUsers.length} usuarios del servidor...`);

      // Obtenemos todos los usuarios locales para compararlos
      const localUsers = await this.getAll();

      // Usamos Maps para una búsqueda mucho más rápida (O(1)) en lugar de buscar en arrays (O(n))
      const serverUsersMap = new Map(serverUsers.map(u => [u.id, u]));
      const localUsersMap = new Map(localUsers.map(u => [u.id, u]));

      // Transacción: Realizamos todas las operaciones juntas. Si una falla, se deshacen todas.
      await db.withTransactionAsync(async () => {

        // 1. Identificar usuarios para AÑADIR o ACTUALIZAR en el local
        for (const serverUser of serverUsers) { // serverUsers viene del servidor y NO tiene sync_status
          const localUser = localUsersMap.get(serverUser.id);

          if (!localUser) {
            // El usuario existe en el servidor pero no localmente -> AÑADIR
            console.log(`[Sync] Añadiendo usuario: ${serverUser.name}`);
            await db.runAsync(
              // 👇👇👇 ¡AQUÍ ESTÁ EL PROBLEMA! 👇👇👇
              'INSERT INTO users (id, name, email, sync_status) VALUES (?, ?, ?, ?)',
              [serverUser.id, serverUser.name, serverUser.email, 'synced']
            );
          } else if (JSON.stringify(serverUser) !== JSON.stringify(localUser)) { 
            // ...
            await db.runAsync(
              // 👇👇👇 ¡Y AQUÍ TAMBIÉN! 👇👇👇
              'UPDATE users SET name = ?, email = ?, sync_status = ? WHERE id = ?',
              [serverUser.name, serverUser.email, 'synced', serverUser.id]
            );
          }
        }

        // 2. Identificar usuarios para BORRAR del local
        for (const localUser of localUsers) {
          if (!serverUsersMap.has(localUser.id)) {
            // ...
            const localRecord = await db.getFirstAsync(
              'SELECT sync_status FROM users WHERE id = ?', 
              [localUser.id]
            ) as { sync_status: 'pending' | 'synced' } | null; // <-- ¡AQUÍ ESTÁ LA MAGIA!

            // Comprobamos que localRecord no sea null (si el usuario fue borrado justo en ese momento)
            // y luego accedemos a la propiedad de forma segura.
            if (localRecord && localRecord.sync_status !== 'pending') {
              console.log(`[Sync] Borrando usuario: ${localUser.name}`);
              await db.runAsync('DELETE FROM users WHERE id = ?', [localUser.id]);
            } else {
              // Esto se ejecutará si el usuario no fue encontrado (localRecord es null)
              // o si su estado es 'pending'.
              console.log(`[Sync] Omitiendo borrado de ${localUser.name}, tiene cambios pendientes o no fue encontrado.`);
            }
          }
        }
      });

      console.log('✅ Fusión con datos del servidor completada.');

    } catch (error) {
      console.error('❌ Error durante la fusión desde el servidor:', error);
      throw error;
    }
  },
};