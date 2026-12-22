package com.gymai.modules.common;

import com.gymai.modules.user.User;

public final class UserDirectoryMapper {

    private UserDirectoryMapper() {}

    public static String extractEmail(User user) {
        if (user == null || user.getEmail() == null) {
            return "";
        }
        return user.getEmail().trim();
    }

    public static String extractRole(User user) {
        if (user == null || user.getRole() == null) {
            return "MEMBER";
        }
        return user.getRole().name();
    }

    public static String extractStatus(User user) {
        if (user == null || user.getStatus() == null) {
            return "ACTIVE";
        }
        return user.getStatus().name();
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
}
