package com.gymai.modules.eval;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.eval.EvalDtos.BlindEvalTaskDto;
import com.gymai.modules.eval.EvalDtos.ErrorAccuracyMetric;
import com.gymai.modules.eval.EvalDtos.LabelDecisionInput;
import com.gymai.modules.eval.EvalDtos.MyLabelEntry;
import com.gymai.modules.eval.EvalDtos.SubmitVideoLabelsRequest;
import com.gymai.modules.video.RepResult;
import com.gymai.modules.video.RepResultRepository;
import com.gymai.modules.video.VideoAnalysis;
import com.gymai.modules.video.VideoAnalysisRepository;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EvalService {

    private final VideoAnalysisRepository videoAnalysisRepository;
    private final RepResultRepository repResultRepository;
    private final VideoLabelRepository videoLabelRepository;
    private final ObjectMapper objectMapper;

    public EvalService(
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            VideoLabelRepository videoLabelRepository,
            ObjectMapper objectMapper
    ) {
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.videoLabelRepository = videoLabelRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<BlindEvalTaskDto> listBlindEvalTasks(Long trainerId) {
        List<VideoAnalysis> evalVideos = videoAnalysisRepository.findByInEvalSetTrueOrderByCreatedAtDesc();
        if (evalVideos.isEmpty()) return List.of();

        List<Long> videoIds = evalVideos.stream().map(VideoAnalysis::getId).toList();
        List<VideoLabel> allLabels = videoLabelRepository.findByVideoAnalysisIdIn(videoIds);

        Map<Long, List<VideoLabel>> allLabelsByVideo = allLabels.stream()
                .collect(Collectors.groupingBy(VideoLabel::getVideoAnalysisId));

        return evalVideos.stream()
                .map(v -> {
                    List<VideoLabel> videoLabels = allLabelsByVideo.getOrDefault(v.getId(), List.of());
                    List<MyLabelEntry> myLabels = videoLabels.stream()
                            .filter(l -> trainerId.equals(l.getTrainerId()))
                            .map(l -> new MyLabelEntry(l.getRepIndex(), l.getErrorType(), l.isError()))
                            .toList();

                    if (myLabels.isEmpty()) {
                        return new BlindEvalTaskDto(
                                v.getId(),
                                v.getExercise(),
                                v.getFps(),
                                v.getFrameCount(),
                                v.getRepCount(),
                                parseFrames(v.getKeypointsJson()),
                                myLabels,
                                v.getCreatedAt(),
                                null,
                                0,
                                false
                        );
                    }

                    Set<Long> raterIds = new LinkedHashSet<>();
                    for (VideoLabel l : videoLabels) {
                        if (l.getTrainerId() != null) {
                            raterIds.add(l.getTrainerId());
                        }
                    }
                    int raterCount = raterIds.size();
                    Double agreementPct = computeInterRaterAgreement(videoLabels, raterCount);

                    return new BlindEvalTaskDto(
                            v.getId(),
                            v.getExercise(),
                            v.getFps(),
                            v.getFrameCount(),
                            v.getRepCount(),
                            parseFrames(v.getKeypointsJson()),
                            myLabels,
                            v.getCreatedAt(),
                            agreementPct,
                            raterCount,
                            true
                    );
                })
                .toList();
    }

    private Double computeInterRaterAgreement(List<VideoLabel> videoLabels, int raterCount) {
        if (raterCount < 2 || videoLabels.isEmpty()) {
            return null;
        }
        record Bucket(int repIndex, VideoErrorType errorType) {}
        Map<Bucket, List<VideoLabel>> buckets = videoLabels.stream()
                .collect(Collectors.groupingBy(l -> new Bucket(l.getRepIndex(), l.getErrorType())));

        double sum = 0.0;
        int count = 0;
        for (List<VideoLabel> bucketVotes : buckets.values()) {
            if (bucketVotes.size() < 2) continue;
            long pos = bucketVotes.stream().filter(VideoLabel::isError).count();
            long neg = bucketVotes.size() - pos;
            sum += (Math.max(pos, neg) * 100.0) / bucketVotes.size();
            count++;
        }
        return count > 0 ? round1(sum / count) : null;
    }

    @Transactional
    public List<MyLabelEntry> submitLabels(Long trainerId, SubmitVideoLabelsRequest request) {
        VideoAnalysis video = videoAnalysisRepository.findById(request.videoAnalysisId())
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Không tìm thấy video đánh giá."));
        if (!video.isInEvalSet()) {
            throw new GymAiException(ErrorCode.BAD_REQUEST, "Video này chưa được đưa vào tập đánh giá (in_eval_set).");
        }

        List<MyLabelEntry> savedEntries = new ArrayList<>(request.labels().size());
        for (LabelDecisionInput item : request.labels()) {
            if (item.repIndex() > Math.max(1, video.getRepCount())) {
                throw new GymAiException(ErrorCode.BAD_REQUEST, "repIndex vượt quá số rep của video.");
            }
            VideoLabel entity = videoLabelRepository
                    .findByVideoAnalysisIdAndTrainerIdAndRepIndexAndErrorType(
                            video.getId(), trainerId, item.repIndex(), item.errorType()
                    )
                    .orElseGet(() -> {
                        VideoLabel created = new VideoLabel();
                        created.setVideoAnalysisId(video.getId());
                        created.setTrainerId(trainerId);
                        created.setRepIndex(item.repIndex());
                        created.setErrorType(item.errorType());
                        return created;
                    });
            entity.setError(Boolean.TRUE.equals(item.isError()));
            VideoLabel saved = videoLabelRepository.save(entity);
            savedEntries.add(new MyLabelEntry(saved.getRepIndex(), saved.getErrorType(), saved.isError()));
        }
        return List.copyOf(savedEntries);
    }

    @Transactional(readOnly = true)
    public List<ErrorAccuracyMetric> computeAiAccuracyMetrics() {
        List<VideoAnalysis> evalVideos = videoAnalysisRepository.findByInEvalSetTrueOrderByCreatedAtDesc();
        if (evalVideos.isEmpty()) return defaultZeroMetrics();

        List<Long> videoIds = evalVideos.stream().map(VideoAnalysis::getId).toList();
        List<VideoLabel> allLabels = videoLabelRepository.findByVideoAnalysisIdIn(videoIds);
        List<RepResult> allReps = repResultRepository
                .findByVideoAnalysisIdInOrderByVideoAnalysisIdAscRepIndexAsc(videoIds);

        Map<String, RepResult> repMap = new LinkedHashMap<>();
        for (RepResult rep : allReps) {
            repMap.put(rep.getVideoAnalysisId() + ":" + rep.getRepIndex(), rep);
        }

        record BucketKey(Long videoId, int repIndex, VideoErrorType errorType) {}
        Map<BucketKey, List<VideoLabel>> grouped = allLabels.stream()
                .collect(Collectors.groupingBy(
                        l -> new BucketKey(l.getVideoAnalysisId(), l.getRepIndex(), l.getErrorType())
                ));

        List<ErrorAccuracyMetric> metrics = new ArrayList<>();
        for (VideoErrorType type : VideoErrorType.values()) {
            int tp = 0, fp = 0, fn = 0, samples = 0;

            for (Map.Entry<BucketKey, List<VideoLabel>> entry : grouped.entrySet()) {
                if (entry.getKey().errorType() != type) continue;
                List<VideoLabel> votes = entry.getValue();
                if (votes.size() < 2) continue;

                long positiveVotes = votes.stream().filter(VideoLabel::isError).count();
                long negativeVotes = votes.size() - positiveVotes;
                // BR-13: chỉ xác lập ground truth khi có đa số rõ ràng từ >= 2 PT (bỏ qua mẫu hòa)
                if (positiveVotes == negativeVotes) continue;
                boolean groundTruthError = positiveVotes > negativeVotes;

                RepResult rep = repMap.get(entry.getKey().videoId() + ":" + entry.getKey().repIndex());
                if (rep == null) continue;

                samples++;
                boolean aiPredictedError = switch (type) {
                    case SHALLOW_DEPTH -> !rep.isDepthOk();
                    case KNEE_VALGUS -> rep.isKneeValgus();
                    case BACK_ROUNDING -> rep.isBackRounding();
                    case ASYMMETRY -> rep.isAsymmetry();
                };

                if (aiPredictedError && groundTruthError) tp++;
                else if (aiPredictedError) fp++;
                else if (groundTruthError) fn++;
            }

            double precision = (tp + fp) > 0 ? round1((tp * 100.0) / (tp + fp)) : 0.0;
            double recall = (tp + fn) > 0 ? round1((tp * 100.0) / (tp + fn)) : 0.0;
            double f1 = (precision + recall) > 0 ? round1((2.0 * precision * recall) / (precision + recall)) : 0.0;

            metrics.add(new ErrorAccuracyMetric(type, labelVi(type), samples, tp, fp, fn, precision, recall, f1));
        }
        return List.copyOf(metrics);
    }

    @Transactional(readOnly = true)
    public Set<Long> findBlindEvalDisagreedVideoIds(Collection<Long> videoIds) {
        if (videoIds == null || videoIds.isEmpty()) return Set.of();

        List<VideoLabel> allLabels = videoLabelRepository.findByVideoAnalysisIdIn(videoIds);
        if (allLabels.isEmpty()) return Set.of();

        List<RepResult> allReps = repResultRepository
                .findByVideoAnalysisIdInOrderByVideoAnalysisIdAscRepIndexAsc(videoIds);
        Map<String, RepResult> repMap = new LinkedHashMap<>();
        for (RepResult rep : allReps) {
            repMap.put(rep.getVideoAnalysisId() + ":" + rep.getRepIndex(), rep);
        }

        record BucketKey(Long videoId, int repIndex, VideoErrorType errorType) {}
        Map<BucketKey, List<VideoLabel>> grouped = allLabels.stream()
                .collect(Collectors.groupingBy(
                        l -> new BucketKey(l.getVideoAnalysisId(), l.getRepIndex(), l.getErrorType())
                ));

        Set<Long> disagreedVideoIds = new LinkedHashSet<>();
        for (Map.Entry<BucketKey, List<VideoLabel>> entry : grouped.entrySet()) {
            List<VideoLabel> votes = entry.getValue();
            if (votes.size() < 2) continue;

            long positiveVotes = votes.stream().filter(VideoLabel::isError).count();
            long negativeVotes = votes.size() - positiveVotes;
            if (positiveVotes == negativeVotes) continue;

            boolean groundTruthError = positiveVotes > negativeVotes;
            RepResult rep = repMap.get(entry.getKey().videoId() + ":" + entry.getKey().repIndex());
            if (rep == null) continue;

            boolean aiPredictedError = switch (entry.getKey().errorType()) {
                case SHALLOW_DEPTH -> !rep.isDepthOk();
                case KNEE_VALGUS -> rep.isKneeValgus();
                case BACK_ROUNDING -> rep.isBackRounding();
                case ASYMMETRY -> rep.isAsymmetry();
            };

            if (aiPredictedError != groundTruthError) {
                disagreedVideoIds.add(entry.getKey().videoId());
            }
        }
        return disagreedVideoIds;
    }

    private List<ErrorAccuracyMetric> defaultZeroMetrics() {
        List<ErrorAccuracyMetric> list = new ArrayList<>();
        for (VideoErrorType type : VideoErrorType.values()) {
            list.add(new ErrorAccuracyMetric(type, labelVi(type), 0, 0, 0, 0, 0.0, 0.0, 0.0));
        }
        return list;
    }

    private String labelVi(VideoErrorType type) {
        return switch (type) {
            case SHALLOW_DEPTH -> "Chưa đủ độ sâu (Shallow Depth)";
            case KNEE_VALGUS -> "Chụm gối vào trong (Knee Valgus)";
            case BACK_ROUNDING -> "Cong lưng dưới (Back Rounding)";
            case ASYMMETRY -> "Lệch hai bên (Asymmetry)";
        };
    }

    private List<FrameKeypointsDto> parseFrames(String keypointsJson) {
        if (keypointsJson == null || keypointsJson.isBlank()) return List.of();
        try {
            return objectMapper.readValue(keypointsJson, new TypeReference<List<FrameKeypointsDto>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
