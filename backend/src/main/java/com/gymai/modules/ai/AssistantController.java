package com.gymai.modules.ai;

import com.gymai.common.ApiResponse;
import com.gymai.modules.ai.AiDataGroundingService.GroundedContext;
import com.gymai.modules.auth.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/assistant")
public class AssistantController {

    private final AiDataGroundingService groundingService;
    private final GymAiOrchestrator orchestrator;
    private final boolean hasGeminiKey;

    public AssistantController(
            AiDataGroundingService groundingService,
            GymAiOrchestrator orchestrator,
            @Value("${gymai.gemini.api-key:}") String apiKey
    ) {
        this.groundingService = groundingService;
        this.orchestrator = orchestrator;
        this.hasGeminiKey = apiKey != null && !apiKey.trim().isEmpty();
    }

    public record AskAssistantRequest(
            @NotBlank @Size(max = 600) String question
    ) {
    }

    public record AskAssistantResponse(
            String answer,
            String provider,
            boolean grounded
    ) {
    }

    @PostMapping("/ask")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<AskAssistantResponse>> ask(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody AskAssistantRequest request
    ) {
        GroundedContext ctx = groundingService.buildMemberContext(currentUser, request.question());
        String answer = orchestrator.answerGroundedCoach(
                request.question(),
                ctx.structuredFactBlock(),
                ctx.deterministicReplyVi(),
                ctx.piiTokensToMask()
        );
        String provider = hasGeminiKey ? "GEMINI_GROUNDED" : "RULE_GROUNDED";
        return ResponseEntity.ok(ApiResponse.ok(new AskAssistantResponse(answer, provider, true)));
    }
}
