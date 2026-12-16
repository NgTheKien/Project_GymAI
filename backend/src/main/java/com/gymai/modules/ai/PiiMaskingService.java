package com.gymai.modules.ai;

import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class PiiMaskingService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}"
    );

    // Matches Vietnamese mobile/landline numbers (+84 / 84 / 0) with optional spaces, dots, or hyphens.
    private static final Pattern VN_PHONE_PATTERN = Pattern.compile(
            "(?<!\\w)(?:\\+?84[\\s.-]?|0)(?:[35789]\\d|2\\d)(?:[\\s.-]?\\d){7,8}(?!\\d)"
    );

    public String mask(String input) {
        return mask(input, Collections.emptySet());
    }

    public String mask(String input, Collection<String> explicitNames) {
        if (input == null || input.isEmpty()) {
            return "";
        }

        String masked = EMAIL_PATTERN.matcher(input).replaceAll("[EMAIL]");
        masked = VN_PHONE_PATTERN.matcher(masked).replaceAll("[PHONE]");

        if (explicitNames != null && !explicitNames.isEmpty()) {
            List<String> sortedNames = explicitNames.stream()
                    .filter(name -> name != null && !name.isBlank())
                    .map(String::trim)
                    .distinct()
                    .sorted(Comparator.comparingInt(String::length).reversed())
                    .toList();

            for (String name : sortedNames) {
                Pattern namePattern = Pattern.compile(
                        Pattern.quote(name),
                        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
                );
                masked = namePattern.matcher(masked).replaceAll("[NAME]");
            }
        }

        return masked;
    }
}
