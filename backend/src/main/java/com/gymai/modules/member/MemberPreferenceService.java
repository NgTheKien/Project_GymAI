package com.gymai.modules.member;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;

@Service
public class MemberPreferenceService {

    public static final int MAX_SLOTS_PER_DAY = 3;
    private static final List<String> VALID_DAYS = List.of("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN");
    private static final Pattern SLOT_PATTERN = Pattern.compile("^(0[5-9]|1[0-9]|2[0-2]):(00|30)$");

    private final MemberPreferredSlotRepository slotRepository;
    private final WorkoutPlanHistoryRepository historyRepository;

    public MemberPreferenceService(
            MemberPreferredSlotRepository slotRepository,
            WorkoutPlanHistoryRepository historyRepository
    ) {
        this.slotRepository = slotRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, List<String>> getWeeklySlots(Long memberId) {
        Map<String, List<String>> result = initEmptyWeek();
        List<MemberPreferredSlot> rows = slotRepository.findByMemberIdOrderByDayOfWeekAscSlotTimeAsc(memberId);
        for (MemberPreferredSlot row : rows) {
            List<String> list = result.get(row.getDayOfWeek());
            if (list != null && list.size() < MAX_SLOTS_PER_DAY) {
                list.add(row.getSlotTime());
            }
        }
        return result;
    }

    @Transactional
    public Map<String, List<String>> replaceWeeklySlots(Long memberId, Map<String, List<String>> incoming) {
        Map<String, List<String>> normalized = initEmptyWeek();
        if (incoming != null) {
            for (String day : VALID_DAYS) {
                List<String> raw = incoming.get(day);
                if (raw == null) continue;
                TreeSet<String> clean = new TreeSet<>();
                for (String s : raw) {
                    if (s == null) continue;
                    String trimmed = s.trim();
                    if (SLOT_PATTERN.matcher(trimmed).matches() && !"22:30".equals(trimmed)) {
                        clean.add(trimmed);
                    }
                    if (clean.size() >= MAX_SLOTS_PER_DAY) break;
                }
                normalized.put(day, new ArrayList<>(clean));
            }
        }

        slotRepository.deleteByMemberId(memberId);
        List<MemberPreferredSlot> toSave = new ArrayList<>();
        for (String day : VALID_DAYS) {
            for (String slot : normalized.get(day)) {
                toSave.add(new MemberPreferredSlot(memberId, day, slot));
            }
        }
        if (!toSave.isEmpty()) {
            slotRepository.saveAll(toSave);
        }
        return normalized;
    }

    @Transactional(readOnly = true)
    public List<MemberPreferenceDtos.PlanSwitchItem> listPlanHistory(Long memberId) {
        return historyRepository.findTop20ByMemberIdOrderByAppliedAtDesc(memberId)
                .stream()
                .map(this::toItem)
                .toList();
    }

    @Transactional
    public MemberPreferenceDtos.PlanSwitchItem recordPlanSwitch(
            Long memberId,
            MemberPreferenceDtos.CreatePlanSwitchRequest req
    ) {
        String newName = req.newPlanName() == null ? "" : req.newPlanName().trim();
        if (newName.isEmpty()) {
            throw new IllegalArgumentException("newPlanName must not be blank");
        }
        String oldName = req.oldPlanName() == null || req.oldPlanName().isBlank()
                ? null
                : req.oldPlanName().trim();
        String note = req.note() == null || req.note().isBlank() ? null : req.note().trim();

        WorkoutPlanHistory saved = historyRepository.save(
                new WorkoutPlanHistory(memberId, oldName, newName, Math.max(0, req.cancelledFutureCount()), note)
        );
        return toItem(saved);
    }

    private MemberPreferenceDtos.PlanSwitchItem toItem(WorkoutPlanHistory e) {
        return new MemberPreferenceDtos.PlanSwitchItem(
                "switch-" + e.getId(),
                e.getOldPlanName(),
                e.getNewPlanName(),
                e.getCancelledFutureSessions(),
                e.getNote(),
                e.getAppliedAt()
        );
    }

    private Map<String, List<String>> initEmptyWeek() {
        Map<String, List<String>> map = new LinkedHashMap<>();
        for (String day : VALID_DAYS) {
            map.put(day, new ArrayList<>());
        }
        return map;
    }
}
