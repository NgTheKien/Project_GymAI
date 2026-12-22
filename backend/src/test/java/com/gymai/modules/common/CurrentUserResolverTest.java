package com.gymai.modules.common;

import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CurrentUserResolverTest {

    @Test
    void resolvesNumericIdAndEmailPrincipalsCleanly() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        User mockUser = Mockito.mock(User.class);
        when(mockUser.getId()).thenReturn(42L);
        when(userRepo.findByEmailIgnoreCase("khang@gymai.vn")).thenReturn(Optional.of(mockUser));

        CurrentUserResolver resolver = new CurrentUserResolver(userRepo);

        Authentication byId = new UsernamePasswordAuthenticationToken(
                "15", null, List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        );
        Authentication byEmail = new UsernamePasswordAuthenticationToken(
                "khang@gymai.vn", null, List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        );

        assertEquals(Optional.of(15L), resolver.resolveUserId(byId));
        assertEquals(Optional.of(42L), resolver.resolveUserId(byEmail));
        assertTrue(resolver.resolveUserId(null).isEmpty());
    }

    @Test
    void resolvesAuthenticatedUserPrincipalCleanly() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        User mockUser = Mockito.mock(User.class);
        when(mockUser.getId()).thenReturn(7L);
        when(userRepo.findById(7L)).thenReturn(Optional.of(mockUser));

        CurrentUserResolver resolver = new CurrentUserResolver(userRepo);
        AuthenticatedUser principal = new AuthenticatedUser(7L, "khang@gymai.vn", Role.MEMBER);
        Authentication auth = new UsernamePasswordAuthenticationToken(
                principal, null, List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        );

        assertEquals(Optional.of(7L), resolver.resolveUserId(auth));
        assertTrue(resolver.resolveUser(auth).isPresent());
        verify(userRepo, never()).findByEmailIgnoreCase(any());
    }

    @Test
    void enforcesRoleHierarchyForMemberTrainerPtAndAdmin() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        CurrentUserResolver resolver = new CurrentUserResolver(userRepo);

        Authentication member = new UsernamePasswordAuthenticationToken(
                "1", null, List.of(new SimpleGrantedAuthority("ROLE_MEMBER"))
        );
        Authentication pt = new UsernamePasswordAuthenticationToken(
                "2", null, List.of(new SimpleGrantedAuthority("ROLE_PT"))
        );
        Authentication trainer = new UsernamePasswordAuthenticationToken(
                "3", null, List.of(new SimpleGrantedAuthority("TRAINER"))
        );
        Authentication admin = new UsernamePasswordAuthenticationToken(
                "4", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        );

        assertFalse(resolver.isTrainerOrAdmin(member));
        assertFalse(resolver.isAdmin(member));

        assertTrue(resolver.isTrainerOrAdmin(pt));
        assertFalse(resolver.isAdmin(pt));

        assertTrue(resolver.isTrainerOrAdmin(trainer));
        assertFalse(resolver.isAdmin(trainer));

        assertTrue(resolver.isTrainerOrAdmin(admin));
        assertTrue(resolver.isAdmin(admin));
    }
}
