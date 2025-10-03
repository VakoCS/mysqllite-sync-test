// src/application/user/createUser.ts
import cuid from "cuid";
import { userRepositorySQLite } from "../../infrastructure/repositories/userRepositorySQLite";
import { User } from "../../domain/user";

export async function createUser(name: string, email: string) {
  const id = cuid();
  const user: User = { id, name, email, sync_status: 'pending' };
  await userRepositorySQLite.create(user);
}
