// src/domain/inspection.ts
export interface Inspection {
  id: string;
  title: string;
  date: string;
  userId: string; // relación con User
}
