package com.gymai.modules.body;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class BodyMeasurementService {

    private final BodyMeasurementRepository repository;

    public BodyMeasurementService(BodyMeasurementRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public BodyMeasurementDtos.MeasurementHistoryResponse getHistory(Long memberId) {
        List<BodyMeasurementDtos.MeasurementItem> items = repository
                .findTop30ByMemberIdOrderByMeasuredDateDescIdDesc(memberId)
                .stream()
                .map(this::toItem)
                .toList();

        if (items.isEmpty()) {
            return new BodyMeasurementDtos.MeasurementHistoryResponse(
                    new BodyMeasurementDtos.MeasurementSummary(0, null, null, null, null, null, null, null),
                    items
            );
        }

        BodyMeasurementDtos.MeasurementItem latest = items.get(0);
        Double delta = items.size() >= 2
                ? round1(latest.weightKg() - items.get(1).weightKg())
                : null;

        BodyMeasurementDtos.MeasurementSummary summary = new BodyMeasurementDtos.MeasurementSummary(
                items.size(),
                latest.weightKg(),
                delta,
                latest.asianBmi(),
                latest.bmiCategoryVi(),
                latest.bmiCategoryEn(),
                latest.waistCm(),
                latest.bodyFatPct()
        );
        return new BodyMeasurementDtos.MeasurementHistoryResponse(summary, items);
    }

    @Transactional
    public BodyMeasurementDtos.MeasurementItem create(
            Long memberId,
            BodyMeasurementDtos.CreateMeasurementRequest req
    ) {
        if (req == null || req.weightKg() == null || req.heightCm() == null) {
            throw new IllegalArgumentException("weightKg and heightCm are required");
        }
        double w = req.weightKg();
        double h = req.heightCm();
        if (w < 20.0 || w > 300.0) {
            throw new IllegalArgumentException("weightKg must be between 20 and 300");
        }
        if (h < 100.0 || h > 250.0) {
            throw new IllegalArgumentException("heightCm must be between 100 and 250");
        }

        BigDecimal waist = null;
        if (req.waistCm() != null) {
            if (req.waistCm() < 35.0 || req.waistCm() > 200.0) {
                throw new IllegalArgumentException("waistCm must be between 35 and 200");
            }
            waist = scale2(req.waistCm());
        }

        BigDecimal bodyFat = null;
        if (req.bodyFatPct() != null) {
            if (req.bodyFatPct() < 3.0 || req.bodyFatPct() > 65.0) {
                throw new IllegalArgumentException("bodyFatPct must be between 3 and 65");
            }
            bodyFat = BigDecimal.valueOf(req.bodyFatPct()).setScale(1, RoundingMode.HALF_UP);
        }

        LocalDate date = req.measuredDate() != null ? req.measuredDate() : LocalDate.now();
        String cleanNote = req.note() == null || req.note().isBlank()
                ? null
                : req.note().trim().substring(0, Math.min(255, req.note().trim().length()));

        BodyMeasurement saved = repository.save(new BodyMeasurement(
                memberId,
                date,
                scale2(w),
                scale2(h),
                waist,
                bodyFat,
                cleanNote
        ));
        return toItem(saved);
    }

    @Transactional
    public boolean deleteOwned(Long memberId, Long id) {
        return repository.findByIdAndMemberId(id, memberId)
                .map(found -> {
                    repository.delete(found);
                    return true;
                })
                .orElse(false);
    }

    public static double computeBmi(double weightKg, double heightCm) {
        double hm = heightCm / 100.0;
        return round1(weightKg / (hm * hm));
    }

    public static String[] classifyAsianBmi(double bmi) {
        if (bmi < 18.5) return new String[]{"Thiếu cân", "Underweight"};
        if (bmi < 23.0) return new String[]{"Bình thường", "Normal"};
        if (bmi < 25.0) return new String[]{"Thừa cân", "Overweight"};
        if (bmi < 30.0) return new String[]{"Béo phì độ I", "Obese Class I"};
        return new String[]{"Béo phì độ II", "Obese Class II"};
    }

    private BodyMeasurementDtos.MeasurementItem toItem(BodyMeasurement e) {
        double w = e.getWeightKg().doubleValue();
        double h = e.getHeightCm().doubleValue();
        double bmi = computeBmi(w, h);
        String[] cat = classifyAsianBmi(bmi);
        return new BodyMeasurementDtos.MeasurementItem(
                e.getId(),
                e.getMeasuredDate(),
                w,
                h,
                e.getWaistCm() != null ? e.getWaistCm().doubleValue() : null,
                e.getBodyFatPct() != null ? e.getBodyFatPct().doubleValue() : null,
                bmi,
                cat[0],
                cat[1],
                e.getNote(),
                e.getCreatedAt()
        );
    }

    private static BigDecimal scale2(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP);
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
