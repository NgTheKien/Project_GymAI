package com.gymai.modules.ai;

import java.util.List;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class PromptInjectionGuard {

    public static final int DEFAULT_MAX_LENGTH = 2000;

    private static final List<Pattern> INJECTION_PATTERNS = List.of(
            Pattern.compile("(?i)ignore\\s+(all\\s+|any\\s+)?(previous|prior|above)\\s+instructions?"),
            Pattern.compile("(?i)disregard\\s+(all\\s+|any\\s+)?(previous|prior|above)\\s+instructions?"),
            Pattern.compile("(?i)forget\\s+(all\\s+|any\\s+)?(previous|prior|above)\\s+instructions?"),
            Pattern.compile("(?i)\\b(system|assistant|developer)\\s*:"),
            Pattern.compile("```"),
            Pattern.compile("<\\|[^|]*\\|>"),
            Pattern.compile("(?i)</?(system|assistant|instruction)[^>]*>")
    );

    public String sanitize(String input) {
        return sanitize(input, DEFAULT_MAX_LENGTH);
    }

    public String sanitize(String input, int maxLength) {
        if (input == null || input.isBlank()) {
            return "";
        }
        int safeLimit = Math.max(1, maxLength);
        String sanitized = input;
        for (Pattern pattern : INJECTION_PATTERNS) {
            sanitized = pattern.matcher(sanitized).replaceAll(" ");
        }
        sanitized = sanitized.replaceAll("[ \\t]{2,}", " ").trim();
        if (sanitized.length() > safeLimit) {
            sanitized = sanitized.substring(0, safeLimit);
        }
        return sanitized;
    }
}
