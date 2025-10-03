// src/application/user/getUsers.ts
import { userRepositorySQLite } from "../../infrastructure/repositories/userRepositorySQLite";

export async function getUsers() {
  return await userRepositorySQLite.getAll();
}
