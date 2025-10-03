import React, { useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { initDatabase } from "../../src/infrastructure/db/database";
import UserListScreen from "../../src/presentation/screens/UserListScreen";

export default function HomeScreen() {
  useEffect(() => {
    const initializeDatabase = async () => {
      try {
        await initDatabase();
        console.log('🎉 App inicializada correctamente');
      } catch (error) {
        console.error('💥 Error inicializando app:', error);
      }
    };
    
    initializeDatabase();
  }, []);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <UserListScreen />
    </SafeAreaView>
  );
}