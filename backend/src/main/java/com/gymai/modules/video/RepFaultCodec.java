package com.gymai.modules.video;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.modules.video.VideoDtos.RepFaultDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.util.List;

/**
 * Lưu và đọc chi tiết lỗi của từng lần lặp trong cột rep_results.faults_json.
 * Bản ghi cũ (faults_json NULL) vẫn đọc được: dựng lại tóm tắt từ các cột boolean như trước.
 */
public final class RepFaultCodec {

    private static final ObjectMapper MAPPER = new ObjectMapper()
            .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);

    public record StoredRep(String summaryVi, Integer peakFrameIndex, List<RepFaultDto> faults) {
    }

    private RepFaultCodec() {
    }

    public static String encode(RepResultDto dto) {
        if (dto == null) {
            return null;
        }
        try {
            List<RepFaultDto> faults = dto.faults() == null ? List.of() : dto.faults();
            return MAPPER.writeValueAsString(new StoredRep(dto.summaryVi(), dto.peakFrameIndex(), faults));
        } catch (Exception ex) {
            return null;
        }
    }

    public static StoredRep decode(String json) {
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return MAPPER.readValue(json, StoredRep.class);
        } catch (Exception ex) {
            return null;
        }
    }

    public static RepResultDto toDto(RepResult rep) {
        StoredRep stored = decode(rep.getFaultsJson());
        String summary = stored != null && stored.summaryVi() != null && !stored.summaryVi().isBlank()
                ? stored.summaryVi()
                : VideoRuleEngine.buildRepSummaryVi(
                        rep.getRepIndex(),
                        rep.isDepthOk(),
                        rep.isKneeValgus(),
                        rep.isBackRounding(),
                        rep.isAsymmetry(),
                        rep.getDurationMs(),
                        rep.isSlow()
                );
        int peak = stored != null && stored.peakFrameIndex() != null ? stored.peakFrameIndex() : 0;
        List<RepFaultDto> faults = stored != null && stored.faults() != null ? List.copyOf(stored.faults()) : List.of();
        return new RepResultDto(
                rep.getRepIndex(),
                rep.isDepthOk(),
                rep.isKneeValgus(),
                rep.isBackRounding(),
                rep.isAsymmetry(),
                rep.getDurationMs(),
                rep.isSlow(),
                rep.isAiFlagged(),
                peak,
                summary,
                faults
        );
    }
}
