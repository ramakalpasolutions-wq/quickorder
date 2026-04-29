/**
 * Role-Based Access Control (RBAC) Middleware
 * Defines permissions for each role and provides
 * helper functions to check access rights
 */

import { getAuthUser, unauthorizedResponse, forbiddenResponse } from './auth.js';

// ─── Role Hierarchy ───────────────────────────────────────────────────────────
// Higher number = more permissions
export const ROLE_HIERARCHY = {
  customer:         1,
  rider:            2,
  store_owner:      3,
  support_agent:    4,
  area_manager:     5,
  regional_manager: 6,
  zonal_head:       7,
  national_head:    8,
  super_admin:      9
};

// ─── Permission Definitions ───────────────────────────────────────────────────
// Each role has a list of permissions
// '*' means all permissions (super admin only)
export const ROLE_PERMISSIONS = {

  super_admin: ['*'],

  national_head: [
    'analytics:read',
    'users:read',
    'stores:read',
    'riders:read',
    'orders:read',
    'regions:read',
    'reports:read',
    'settlements:read'
  ],

  zonal_head: [
    'analytics:zone',
    'stores:all',
    'riders:all',
    'orders:all',
    'regions:read',
    'support:read',
    'settlements:read'
  ],

  regional_manager: [
    'stores:region',
    'riders:region',
    'orders:region',
    'support:read',
    'analytics:region',
    'regions:own'
  ],

  area_manager: [
    'stores:read',
    'riders:read',
    'orders:read',
    'support:read'
  ],

  support_agent: [
    'tickets:all',
    'orders:read',
    'refunds:create',
    'users:read',
    'stores:read'
  ],

  store_owner: [
    'store:own',
    'products:own',
    'orders:own',
    'earnings:own',
    'inventory:own',
    'analytics:own'
  ],

  rider: [
    'profile:own',
    'orders:assigned',
    'earnings:own',
    'location:update',
    'score:read'
  ],

  customer: [
    'orders:own',
    'profile:own',
    'cart:own',
    'reviews:own',
    'addresses:own',
    'wallet:own',
    'notifications:own'
  ]
};

// ─── Admin Roles (access to admin panel) ─────────────────────────────────────
export const ADMIN_ROLES = [
  'super_admin',
  'national_head',
  'zonal_head',
  'regional_manager',
  'area_manager'
];

// ─── Staff Roles (access to support panel) ───────────────────────────────────
export const STAFF_ROLES = [
  'super_admin',
  'support_agent',
  'national_head',
  'zonal_head',
  'regional_manager',
  'area_manager'
];

// ─── Permission Checker ───────────────────────────────────────────────────────

/**
 * Check if a role has a specific permission
 * Super admin always returns true
 */
export function hasPermission(role, permission) {
  const permissions = ROLE_PERMISSIONS[role];

  if (!permissions) return false;

  // Super admin has everything
  if (permissions.includes('*')) return true;

  // Check exact match
  if (permissions.includes(permission)) return true;

  // Check wildcard match (e.g., 'orders:*' matches 'orders:read')
  const [resource] = permission.split(':');
  if (permissions.includes(`${resource}:*`)) return true;

  return false;
}

/**
 * Check if user can access a resource they own
 * e.g., customer can only access their own orders
 */
export function canAccessResource(userRole, userId, resourceOwnerId) {
  // Admins can access everything
  if (ADMIN_ROLES.includes(userRole)) return true;

  // Support agents can read most things
  if (userRole === 'support_agent') return true;

  // Others can only access their own resources
  return userId.toString() === resourceOwnerId.toString();
}

/**
 * Check if role is at least as high as required role
 */
export function hasMinimumRole(userRole, requiredRole) {
  const userLevel     = ROLE_HIERARCHY[userRole]     || 0;
  const requiredLevel = ROLE_HIERARCHY[requiredRole] || 0;
  return userLevel >= requiredLevel;
}

// ─── Route Protection Middleware ──────────────────────────────────────────────

/**
 * requireAuth - Verifies JWT token
 * Use in any API route that needs authentication
 *
 * Returns: { user: { userId, role } } or Response (error)
 *
 * Usage in API route:
 *   const authResult = await requireAuth(request);
 *   if (authResult instanceof Response) return authResult;
 *   const { user } = authResult;
 */
export async function requireAuth(request) {
  try {
    const user = await getAuthUser(request);
    return { user };
  } catch (error) {
    return unauthorizedResponse(error.message);
  }
}

/**
 * requireRole - Verifies JWT + checks role
 * Use when route is restricted to specific roles
 *
 * Usage:
 *   const authResult = await requireRole(request, ['super_admin', 'national_head']);
 *   if (authResult instanceof Response) return authResult;
 *   const { user } = authResult;
 */
export async function requireRole(request, allowedRoles) {
  // First check authentication
  try {
    const user = await getAuthUser(request);

    // Then check if role is allowed
    if (!allowedRoles.includes(user.role)) {
      return forbiddenResponse(
        `Access denied. Required roles: ${allowedRoles.join(', ')}. Your role: ${user.role}`
      );
    }

    return { user };
  } catch (error) {
    return unauthorizedResponse(error.message);
  }
}

/**
 * requireAdmin - Shorthand for admin-only routes
 */
export async function requireAdmin(request) {
  return requireRole(request, ADMIN_ROLES);
}

/**
 * requireSuperAdmin - Shorthand for super admin only
 */
export async function requireSuperAdmin(request) {
  return requireRole(request, ['super_admin']);
}

/**
 * requireStoreOwner - For store management routes
 */
export async function requireStoreOwner(request) {
  return requireRole(request, ['store_owner', 'super_admin']);
}

/**
 * requireRider - For rider-only routes
 */
export async function requireRider(request) {
  return requireRole(request, ['rider', 'super_admin']);
}

/**
 * requireSupport - For support agent routes
 */
export async function requireSupport(request) {
  return requireRole(request, [...STAFF_ROLES, 'support_agent']);
}

/**
 * requireCustomer - For customer-only routes
 */
export async function requireCustomer(request) {
  return requireRole(request, ['customer', 'super_admin']);
}

// ─── Resource Ownership Validator ────────────────────────────────────────────

/**
 * Validate that the authenticated user owns or can access a resource
 * Returns error response if not allowed, null if allowed
 *
 * Usage:
 *   const ownershipError = validateOwnership(user, order.customerId);
 *   if (ownershipError) return ownershipError;
 */
export function validateOwnership(user, resourceOwnerId) {
  if (!canAccessResource(user.role, user.userId, resourceOwnerId)) {
    return forbiddenResponse('You can only access your own resources');
  }
  return null;
}

/**
 * Get what data a user can see based on role
 * Returns filter object for MongoDB queries
 */
export function getRoleBasedFilter(user) {
  switch (user.role) {
    case 'super_admin':
    case 'national_head':
      // Can see everything
      return {};

    case 'zonal_head':
    case 'regional_manager':
    case 'area_manager':
      // Filter by their region (regionId should be in user object)
      return user.regionId ? { regionId: user.regionId } : {};

    case 'store_owner':
      // Only their own stores
      return { ownerId: user.userId };

    case 'rider':
      // Only their own deliveries
      return { riderId: user.userId };

    case 'customer':
      // Only their own orders
      return { customerId: user.userId };

    case 'support_agent':
      // Can see all but limited to assigned tickets
      return {};

    default:
      return { _id: null }; // Returns nothing for unknown roles
  }
}