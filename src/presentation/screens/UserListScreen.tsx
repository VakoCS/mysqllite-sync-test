// src/presentation/screens/UserListScreen.tsx
import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  Button, 
  FlatList, 
  StyleSheet, 
  Alert 
} from "react-native";
import { getUsers } from "../../application/user/getUsers";
import { createUser } from "../../application/user/createUser";
import { User } from "../../domain/user"; // ← Agregar esta línea
import { SimpleSyncService } from "../../infrastructure/services/syncService"; // ← Comentar por ahora

const syncService = new SimpleSyncService(); // ← Comentar por ahora

export default function UserListScreen() {
  const [users, setUsers] = useState<User[]>([]); // ← Cambiar de never[] a User[]
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(false);

  async function loadUsers() {
    try {
      const list = await getUsers();
      setUsers(list);
      console.log('📋 Usuarios cargados:', list.length);
    } catch (error) {
      console.error('❌ Error cargando usuarios:', error);
      Alert.alert('Error', 'No se pudieron cargar los usuarios');
    }
  }

  async function addDummyUser() {
    if (loading) return;
    
    setLoading(true);
    try {
      const timestamp = Date.now();
      const name = `Usuario ${timestamp}`;
      const email = `user${timestamp}@test.com`;
      
      await createUser(name, email);
      await loadUsers();
      
      Alert.alert('Éxito', 'Usuario agregado (guardado offline)');
    } catch (error) {
      console.error('❌ Error agregando usuario:', error);
      Alert.alert('Error', 'No se pudo agregar el usuario');
    } finally {
      setLoading(false);
    }
  }

  async function checkConnection() {
     const connected = await syncService.isOnline();
     setIsOnline(connected);
     return connected;
  }

  async function handleSync() {
    if (syncing) return;
    
    setSyncing(true);
    Alert.alert('Sincronizando...', 'Por favor, espera.');

    try {
      // 1. LLAMAR A LA FUNCIÓN CORRECTA (fullSync)
      const result = await syncService.fullSync(users);

      if (result.success) {
        Alert.alert('Sincronización Exitosa', result.message);
        
        // 2. RECARGAR LOS USUARIOS DESDE LA DB LOCAL PARA REFLEJAR LOS CAMBIOS
        console.log('🔄 Refrescando la lista de usuarios después del sync...');
        await loadUsers();

      } else {
        Alert.alert('Error de Sincronización', result.message);
      }
    } catch (error: any) {
      console.error('❌ Error fatal durante la sincronización:', error);
      Alert.alert('Error', error.message || 'Ocurrió un error inesperado durante la sincronización.');
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    loadUsers();
    checkConnection();
    
    // Verificar conexión cada 10 segundos
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Usuarios Offline</Text>
      
      {/* Estado de conexión */}
      <Text style={[styles.status, { color: isOnline ? 'green' : 'red' }]}>
        {isOnline ? '🟢 Conectado' : '🔴 Sin conexión'}
      </Text>
      
      <Button 
        title={loading ? "Agregando..." : "Agregar Usuario"} 
        onPress={addDummyUser}
        disabled={loading}
      />

      <Text style={styles.subtitle}>
        Usuarios guardados ({users.length}):
      </Text>

      {users.length === 0 ? (
        <Text style={styles.emptyText}>
          No hay usuarios. ¡Agrega el primero!
        </Text>
      ) : (
        <FlatList
          data={users}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => (
            <View style={styles.userItem}>
              <Text style={styles.userName}>
                {index + 1}. {item.name}
              </Text>
              <Text style={styles.userEmail}>{item.email}</Text>
            </View>
          )}
        />
      )}

      <View style={styles.buttonRow}>
        <Button title="🔄 Recargar" onPress={loadUsers} />
        <Button 
          title={syncing ? "Sincronizando..." : "⚡ Sincronizar"} 
          onPress={handleSync}
          disabled={!isOnline || syncing}
          color={isOnline ? "#007acc" : "#ccc"}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  status: {
    textAlign: 'center',
    fontSize: 16,
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 20,
    marginBottom: 10,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 30,
  },
  userItem: {
    backgroundColor: '#f0f8ff',
    padding: 15,
    marginBottom: 8,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007acc',
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
  },
});