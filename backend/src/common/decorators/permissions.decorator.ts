import { SetMetadata } from '@nestjs/common';
export const PERMISSIONS_KEY = 'permissions';
export type ResourceAction = `${string}:${string}`;
export const Permissions = (...permissions: ResourceAction[]) => SetMetadata(PERMISSIONS_KEY, permissions);
