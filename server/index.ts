// server/index.ts
import express from 'express';
import cors from 'cors';
import { initServerDatabase } from './database/serverDatabase';
import { userRoutes } from './routes/userRoutes';
import { syncRoutes } from './routes/syncRoutes';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Inicializar base de datos del servidor
initServerDatabase();

// Rutas
app.use('/api/users', userRoutes);
app.use('/api/sync', syncRoutes);

// Ruta de salud
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
});

