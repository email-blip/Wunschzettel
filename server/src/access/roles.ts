import type { Access, FieldAccess } from 'payload'
import type { SessionUser } from '../lib/scope'

const u = (user: unknown): Partial<SessionUser> => (user ?? {}) as Partial<SessionUser>

export const isLoggedIn: Access = ({ req }) => Boolean(req.user)
export const isAdmin: Access = ({ req }) => u(req.user).rolle === 'admin'
export const isAdminField: FieldAccess = ({ req }) => u(req.user).rolle === 'admin'
export const nobody: Access = () => false
