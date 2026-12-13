package com.gymai.modules.auth;

import com.gymai.modules.user.Role;

public record AuthenticatedUser(Long id, String email, Role role) {
}
