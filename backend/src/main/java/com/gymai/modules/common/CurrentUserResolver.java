package com.gymai.modules.common;

import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

@Component
public class CurrentUserResolver {

    private final UserRepository userRepository;

    public CurrentUserResolver(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public boolean isAuthenticated(Authentication auth) {
        return auth != null
                && auth.isAuthenticated()
                && auth.getName() != null
                && !auth.getName().isBlank()
                && !"anonymousUser".equalsIgnoreCase(auth.getName().trim());
    }

    public Optional<Long> resolveUserId(Authentication auth) {
        if (!isAuthenticated(auth)) {
            return Optional.empty();
        }
        if (auth.getPrincipal() instanceof AuthenticatedUser au && au.id() != null) {
            return Optional.of(au.id());
        }
        String name = auth.getName().trim();
        try {
            return Optional.of(Long.parseLong(name));
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmailIgnoreCase(name).map(User::getId);
        }
    }

    public Optional<User> resolveUser(Authentication auth) {
        if (!isAuthenticated(auth)) {
            return Optional.empty();
        }
        if (auth.getPrincipal() instanceof AuthenticatedUser au && au.id() != null) {
            return userRepository.findById(au.id());
        }
        String name = auth.getName().trim();
        try {
            Long id = Long.parseLong(name);
            return userRepository.findById(id);
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmailIgnoreCase(name);
        }
    }

    public boolean hasAnyRole(Authentication auth, String... allowedRoles) {
        if (!isAuthenticated(auth) || allowedRoles == null || allowedRoles.length == 0) {
            return false;
        }
        Set<String> normalizedAllowed = new HashSet<>();
        for (String role : allowedRoles) {
            String norm = UserDirectoryMapper.normalizeRoleCode(role);
            if (!norm.isBlank()) {
                normalizedAllowed.add(norm);
            }
        }

        boolean foundExplicitAuthority = false;
        if (auth.getAuthorities() != null) {
            for (GrantedAuthority authority : auth.getAuthorities()) {
                if (authority == null || authority.getAuthority() == null) continue;
                String norm = UserDirectoryMapper.normalizeRoleCode(authority.getAuthority());
                if (norm.isBlank() || "ANONYMOUS".equals(norm) || "USER".equals(norm)) continue;
                foundExplicitAuthority = true;
                if (normalizedAllowed.contains(norm)) {
                    return true;
                }
            }
        }

        if (foundExplicitAuthority) {
            return false;
        }

        // Fallback to database role if security context did not populate explicit role authorities
        return resolveUser(auth)
                .map(UserDirectoryMapper::extractRole)
                .map(normalizedAllowed::contains)
                .orElse(false);
    }

    public boolean isTrainerOrAdmin(Authentication auth) {
        return hasAnyRole(auth, "TRAINER", "ADMIN");
    }

    public boolean isAdmin(Authentication auth) {
        return hasAnyRole(auth, "ADMIN");
    }
}
