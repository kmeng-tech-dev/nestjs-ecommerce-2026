import type { Role, User } from '../../../generated/prisma/client.js';

export class UserResponseDto {
  id!: number;
  email!: string;
  role!: Role;

  static fromEntity(user: User): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }
}
