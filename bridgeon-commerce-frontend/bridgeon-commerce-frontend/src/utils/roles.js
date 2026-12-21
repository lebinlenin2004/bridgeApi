export const ROLES = { ADMIN: "admin", USER: "user" };

export const homeForRole = (role) => (role === ROLES.ADMIN ? "/admin/dashboard" : "/dashboard");
