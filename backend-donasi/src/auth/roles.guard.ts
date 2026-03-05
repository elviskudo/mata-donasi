import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { Role } from '@prisma/client';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private reflector: Reflector) { }

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (!requiredRoles) {
            return true;
        }
        const { user } = context.switchToHttp().getRequest();

        // Check if user exists and has a role
        if (!user || !user.role) {
            return false;
        }

        // Owner always has access (except maybe if specific roles are denied, but usually Owner is super admin)
        if (user.role === Role.OWNER) {
            return true;
        }

        return requiredRoles.some((role) => user.role === role);
    }
}
