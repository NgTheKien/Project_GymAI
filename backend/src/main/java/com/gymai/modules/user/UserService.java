package com.gymai.modules.user;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.user.UserDtos.MemberProfileView;
import com.gymai.modules.user.UserDtos.TrainerProfileView;
import com.gymai.modules.user.UserDtos.UpdateMemberProfileRequest;
import com.gymai.modules.user.UserDtos.UserMeResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final TrainerProfileRepository trainerProfileRepository;

    public UserService(
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            TrainerProfileRepository trainerProfileRepository
    ) {
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.trainerProfileRepository = trainerProfileRepository;
    }

    @Transactional(readOnly = true)
    public UserMeResponse getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "User not found"));
        return buildUserMeResponse(user);
    }

    @Transactional
    public UserMeResponse updateMemberProfile(Long userId, UpdateMemberProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "User not found"));

        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
            userRepository.save(user);
        }

        MemberProfile profile = memberProfileRepository.findById(userId)
                .orElseGet(() -> new MemberProfile(userId));

        if (request.heightCm() != null) {
            profile.setHeightCm(request.heightCm());
        }
        if (request.weightKg() != null) {
            profile.setWeightKg(request.weightKg());
        }
        if (request.bodyFatPct() != null) {
            profile.setBodyFatPct(request.bodyFatPct());
        }
        if (request.gender() != null) {
            profile.setGender(request.gender());
        }
        if (request.birthYear() != null) {
            profile.setBirthYear(request.birthYear());
        }
        if (request.phone() != null) {
            profile.setPhone(trimToNull(request.phone()));
        }
        if (request.goal() != null) {
            profile.setGoal(trimToNull(request.goal()));
        }
        if (request.address() != null) {
            profile.setAddress(trimToNull(request.address()));
        }
        memberProfileRepository.save(profile);

        return buildUserMeResponse(user);
    }

    private static String trimToNull(String value) {
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private UserMeResponse buildUserMeResponse(User user) {
        MemberProfileView memberView = null;
        TrainerProfileView trainerView = null;

        if (user.getRole() == Role.MEMBER) {
            MemberProfile profile = memberProfileRepository.findById(user.getId()).orElse(null);
            if (profile != null) {
                User trainer = profile.getTrainerId() != null
                        ? userRepository.findById(profile.getTrainerId()).orElse(null)
                        : null;
                memberView = new MemberProfileView(
                        profile.getHeightCm(),
                        profile.getWeightKg(),
                        profile.getBodyFatPct(),
                        profile.getGender(),
                        profile.getBirthYear(),
                        profile.getTrainerId(),
                        trainer != null ? trainer.getFullName() : null,
                        trainer != null ? trainer.getEmail() : null,
                        profile.getPhone(),
                        profile.getGoal(),
                        profile.getAddress()
                );
            }
        } else if (user.getRole() == Role.TRAINER) {
            TrainerProfile profile = trainerProfileRepository.findById(user.getId()).orElse(null);
            if (profile != null) {
                trainerView = new TrainerProfileView(profile.getSpecialty(), profile.getBio());
            }
        }

        return new UserMeResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                user.getStatus(),
                memberView,
                trainerView
        );
    }
}
