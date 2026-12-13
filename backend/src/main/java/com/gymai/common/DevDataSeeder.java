package com.gymai.common;

import com.gymai.modules.user.Gender;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.TrainerProfile;
import com.gymai.modules.user.TrainerProfileRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import java.math.BigDecimal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("!test & !prod")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);
    private static final String DEFAULT_PASSWORD = "Password123";

    private final UserRepository userRepository;
    private final TrainerProfileRepository trainerProfileRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            UserRepository userRepository,
            TrainerProfileRepository trainerProfileRepository,
            MemberProfileRepository memberProfileRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.trainerProfileRepository = trainerProfileRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUser("admin@gymai.vn", "Nguyễn Thế Kiên", Role.ADMIN);

        User pt = seedUser("pt.quan@gymai.vn", "Trần Minh Quân", Role.TRAINER);
        if (!trainerProfileRepository.existsById(pt.getId())) {
            TrainerProfile trainerProfile = new TrainerProfile(pt.getId());
            trainerProfile.setSpecialty("Sửa kỹ thuật Squat, Bench Press & Deadlift");
            trainerProfile.setBio("Huấn luyện viên sức mạnh 5 năm kinh nghiệm.");
            trainerProfileRepository.save(trainerProfile);
        }

        User member = seedUser("khang@gymai.vn", "Nguyễn Minh Khang", Role.MEMBER);
        if (!memberProfileRepository.existsById(member.getId())) {
            MemberProfile memberProfile = new MemberProfile(member.getId());
            memberProfile.setHeightCm(174);
            memberProfile.setWeightKg(new BigDecimal("72.50"));
            memberProfile.setBodyFatPct(new BigDecimal("16.50"));
            memberProfile.setGender(Gender.MALE);
            memberProfile.setBirthYear(2003);
            memberProfile.setTrainerId(pt.getId());
            memberProfileRepository.save(memberProfile);
        }
    }

    private User seedUser(String email, String fullName, Role role) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(DEFAULT_PASSWORD));
            user.setFullName(fullName);
            user.setRole(role);
            user.setStatus(UserStatus.ACTIVE);
            User saved = userRepository.save(user);
            log.info("Seeded dev {} account: {}", role, email);
            return saved;
        });
    }
}
