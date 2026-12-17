package com.gymai.modules.common;

import java.lang.reflect.Method;
import java.util.Collection;

/**
 * Normalizes role, status, and email values from User entities regardless of
 * whether the backing fields are Strings, Enums, or nested Role objects.
 */
public final class UserDirectoryMapper {

    private UserDirectoryMapper() {}

    public static String extractEmail(Object user) {
        Object val = invokeFirstAvailable(user, "getEmail", "getUsername");
        return val == null ? "" : String.valueOf(val).trim();
    }

    public static String extractRole(Object user) {
        Object raw = invokeFirstAvailable(user, "getRole", "getRoleCode", "getRoleName", "getRoles");
        if (raw == null) {
            return "MEMBER";
        }
        if (raw instanceof Collection<?> col) {
            for (Object item : col) {
                String normalized = normalizeRoleValue(item);
                if (!normalized.isBlank()) {
                    return normalized;
                }
            }
            return "MEMBER";
        }
        String normalized = normalizeRoleValue(raw);
        return normalized.isBlank() ? "MEMBER" : normalized;
    }

    public static String extractStatus(Object user) {
        Object raw = invokeFirstAvailable(user, "getStatus", "getAccountStatus");
        if (raw != null) {
            String s = extractEnumOrString(raw).toUpperCase();
            if (!s.isBlank()) {
                return s;
            }
        }
        Object active = invokeFirstAvailable(user, "isActive", "getActive", "isEnabled");
        if (active instanceof Boolean b) {
            return b ? "ACTIVE" : "INACTIVE";
        }
        return "ACTIVE";
    }

    public static String normalizeRoleCode(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return "";
        }
        String upper = rawRole.trim().toUpperCase();
        if (upper.startsWith("ROLE_")) {
            upper = upper.substring(5);
        }
        if ("PT".equals(upper) || "COACH".equals(upper)) {
            return "TRAINER";
        }
        return upper;
    }

    private static String normalizeRoleValue(Object raw) {
        if (raw == null) return "";
        if (raw instanceof CharSequence || raw instanceof Enum<?>) {
            return normalizeRoleCode(extractEnumOrString(raw));
        }
        Object nested = invokeFirstAvailable(raw, "getCode", "getName", "getAuthority", "getRole");
        if (nested != null) {
            return normalizeRoleCode(extractEnumOrString(nested));
        }
        return normalizeRoleCode(String.valueOf(raw));
    }

    private static String extractEnumOrString(Object raw) {
        if (raw instanceof Enum<?> e) {
            return e.name();
        }
        return String.valueOf(raw).trim();
    }

    private static Object invokeFirstAvailable(Object target, String... methodNames) {
        if (target == null) return null;
        Class<?> clazz = target.getClass();
        for (String name : methodNames) {
            try {
                Method m = clazz.getMethod(name);
                return m.invoke(target);
            } catch (Exception ignored) {
                // Try next candidate getter
            }
        }
        return null;
    }
}
