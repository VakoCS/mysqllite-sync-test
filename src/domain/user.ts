// src/domain/user.ts
export interface User {
  id: string;
  name: string;
  email: string;
  sync_status: 'pending' | 'synced';
}