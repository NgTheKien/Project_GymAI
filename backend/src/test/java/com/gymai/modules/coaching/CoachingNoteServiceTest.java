package com.gymai.modules.coaching;

import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CoachingNoteServiceTest {

    @Test
    void createNoteValidatesCategoryOwnershipAndBlocksUnassignedTrainer() {
        CoachingNoteRepository noteRepo = Mockito.mock(CoachingNoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);

        User member = new User();
        member.setId(12L);
        member.setRole(Role.MEMBER);
        when(userRepo.findById(12L)).thenReturn(Optional.of(member));

        MemberProfile profile = new MemberProfile(12L);
        profile.setTrainerId(3L);
        when(profileRepo.findById(12L)).thenReturn(Optional.of(profile));
        when(noteRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        CoachingNoteService service = new CoachingNoteService(noteRepo, userRepo, profileRepo);
        CoachingNoteDtos.CoachingNoteItem item = service.createNote(
                3L,
                false,
                new CoachingNoteDtos.CreateCoachingNoteRequest(
                        12L, "  Barbell Squat  ", "technique", "high", "  Giữ ngực mở và kiểm soát nhịp hạ 3s  "
                )
        );

        assertEquals("Barbell Squat", item.exerciseName());
        assertEquals("TECHNIQUE", item.category());
        assertEquals("HIGH", item.priority());
        assertNull(item.acknowledgedAt());

        // Different trainer must be blocked (IDOR prevention)
        assertThrows(SecurityException.class, () -> service.createNote(
                99L,
                false,
                new CoachingNoteDtos.CreateCoachingNoteRequest(12L, "Squat", "TECHNIQUE", "NORMAL", "Note")
        ));
    }

    @Test
    void listForMemberUsesBatchUserLookupWithoutNPlusOne() {
        CoachingNoteRepository noteRepo = Mockito.mock(CoachingNoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);

        CoachingNote n1 = new CoachingNote(3L, 12L, "Deadlift", "POSTURE", "HIGH", "Khóa lưng dưới");
        CoachingNote n2 = new CoachingNote(3L, 12L, "Bench Press", "LOAD_ADJUSTMENT", "NORMAL", "Tăng 2.5kg");
        n2.acknowledge();

        when(noteRepo.findTop30ByMemberIdOrderByCreatedAtDescIdDesc(12L)).thenReturn(List.of(n1, n2));
        when(noteRepo.findByIdAndMemberId(50L, 12L)).thenReturn(Optional.of(n1));
        when(noteRepo.findByIdAndMemberId(50L, 99L)).thenReturn(Optional.empty());
        when(noteRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        CoachingNoteService service = new CoachingNoteService(noteRepo, userRepo, profileRepo);
        CoachingNoteDtos.CoachingNoteListResponse list = service.listForMember(12L);
        assertEquals(2, list.summary().total());
        assertEquals(1, list.summary().unacknowledged());
        assertEquals(1, list.summary().highPriority());

        verify(userRepo, times(1)).findAllById(any());
        verify(userRepo, never()).findById(any());

        CoachingNoteDtos.CoachingNoteItem acked = service.acknowledgeByMember(12L, 50L);
        assertNotNull(acked.acknowledgedAt());

        assertThrows(IllegalArgumentException.class, () -> service.acknowledgeByMember(99L, 50L));
    }
}
