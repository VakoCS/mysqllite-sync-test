// src/services/syncService.ts
import { User } from '../../domain/user';
import { userRepositorySQLite } from '../repositories/userRepositorySQLite'; // ¡Importante!

interface SyncResult {
  success: boolean;
  message: string;
}

interface UsersResponse {
  success: boolean;
  users?: User[];
  message?: string;
}

export class SimpleSyncService {
  private serverUrl: string;

  constructor() {
    // Cambiar por tu IP local
    this.serverUrl = 'http://192.168.1.117:3000';
  }

  // Verificar si hay conexión
  async isOnline(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const response = await fetch(`${this.serverUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const isConnected = response.ok;
      
      if (isConnected) {
        console.log('✅ Conectado al servidor');
      } else {
        console.log('❌ Servidor no responde');
      }
      
      return isConnected;
    } catch (error) {
      console.log('📴 Sin conexión al servidor');
      return false;
    }
  }

  // Enviar todos los usuarios locales al servidor
  async syncUsers(users: User[]): Promise<SyncResult> {
    try {
      if (!(await this.isOnline())) {
        throw new Error('Sin conexión al servidor');
      }

      console.log(`📤 Sincronizando ${users.length} usuarios...`);

      const response = await fetch(`${this.serverUrl}/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ users }),
      });

      const result = await response.json();

      if (response.ok) {
        console.log('✅ Sincronización exitosa');
        return { success: true, message: result.message };
      } else {
        console.error('❌ Error en sincronización:', result.error);
        return { success: false, message: result.error || 'Error del servidor' };
      }
    } catch (error: any) {
      console.error('❌ Error de red:', error);
      return { 
        success: false, 
        message: error.message || 'Error de conexión' 
      };
    }
  }

  // Obtener usuarios del servidor
  async getUsersFromServer(): Promise<UsersResponse> {
    try {
      if (!(await this.isOnline())) {
        throw new Error('Sin conexión al servidor');
      }

      console.log('📥 Obteniendo usuarios del servidor...');

      const response = await fetch(`${this.serverUrl}/users`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (response.ok) {
        console.log(`✅ ${result.users.length} usuarios obtenidos del servidor`);
        return { 
          success: true, 
          users: result.users 
        };
      } else {
        console.error('❌ Error obteniendo usuarios:', result.error);
        return { 
          success: false, 
          message: result.error || 'Error obteniendo usuarios del servidor' 
        };
      }
    } catch (error: any) {
      console.error('❌ Error obteniendo usuarios:', error);
      return { 
        success: false, 
        message: error.message || 'Error de conexión' 
      };
    }
  }

  // Sincronización completa: enviar y recibir
  async fullSync(localUsers: User[]): Promise<SyncResult> {
    try {
      console.log('🔄 Iniciando sincronización completa...');
      
      if (!(await this.isOnline())) {
        return { success: false, message: 'Sin conexión para sincronizar' };
      }

      // Paso 1: Enviar usuarios locales al servidor (PUSH)
      // Idealmente, aquí enviarías solo los cambios pendientes,
      // pero enviar todo es un buen punto de partida.
      const pushResult = await this.syncUsers(localUsers);
      if (!pushResult.success) {
        // Si el PUSH falla, no continuamos para evitar inconsistencias.
        return pushResult;
      }

      // Paso 2: Obtener la lista autoritativa de usuarios del servidor (PULL)
      const serverResponse = await this.getUsersFromServer();
      if (!serverResponse.success || !serverResponse.users) {
        return { 
          success: false, 
          message: serverResponse.message || 'Error obteniendo datos del servidor' 
        };
      }

      // Paso 3: Fusionar los datos del servidor en la base de datos local (MERGE)
      // ¡ESTE ES EL PASO NUEVO Y CRÍTICO!
      await userRepositorySQLite.syncFromServer(serverResponse.users);
      
      console.log('✅ Sincronización completa exitosa');
      return { 
        success: true, 
        message: 'Sincronización completa exitosa' 
      };
      
    } catch (error: any) {
      console.error('❌ Error en sincronización completa:', error);
      return { 
        success: false, 
        message: error.message || 'Error en sincronización completa' 
      };
    }
  }

  // Método para cambiar la URL del servidor
  setServerUrl(url: string): void {
    this.serverUrl = url;
    console.log(`🔧 URL del servidor actualizada: ${url}`);
  }

  // Obtener la URL actual del servidor
  getServerUrl(): string {
    return this.serverUrl;
  }
}

export default SimpleSyncService;