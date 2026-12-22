package com.gymai.modules.ai;

import java.text.Normalizer;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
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

    // Matches explicit Vietnamese street/ward/district/city addresses while avoiding gym log numbers.
    private static final Pattern VN_ADDRESS_PATTERN = Pattern.compile(
            "(?iu)(?:\\b(?:số|so|nhà|nha)?\\s*\\d+[a-z0-9/\\-]*\\s+(?:đường|duong|phố|pho|ngõ|ngo|hẻm|hem|ngách|ngach)\\s+[^,;\\n]+"
                    + "(?:,\\s*(?:(?:phường|phuong|p\\.|xã|xa|quận|quan|q\\.|huyện|huyen|tỉnh|tinh)\\s*[\\p{L}0-9]+(?:\\s+[\\p{L}0-9]+){0,2}|tp\\.?\\s*hcm|hà nội|ha noi|đà nẵng|da nang))*"
                    + "|\\b(?:phường|phuong|p\\.|quận|quan|q\\.)\\s*[\\p{L}0-9]+(?:\\s+[\\p{L}0-9]+){0,2}"
                    + "(?:,\\s*(?:(?:quận|quan|q\\.|tỉnh|tinh)\\s*[\\p{L}0-9]+(?:\\s+[\\p{L}0-9]+){0,2}|tp\\.?\\s*hcm|hà nội|ha noi|đà nẵng|da nang))*)"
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
        masked = VN_ADDRESS_PATTERN.matcher(masked).replaceAll("[ADDRESS]");

        if (explicitNames != null && !explicitNames.isEmpty()) {
            Set<String> expanded = new LinkedHashSet<>();
            for (String rawName : explicitNames) {
                if (rawName == null || rawName.isBlank()) {
                    continue;
                }
                String trimmed = rawName.trim();
                expanded.add(trimmed);
                String stripped = stripVietnameseAccents(trimmed);
                if (!stripped.isBlank()) {
                    expanded.add(stripped);
                }
            }

            List<String> sortedNames = expanded.stream()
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

    private static String stripVietnameseAccents(String value) {
        String replaced = value.replace('đ', 'd').replace('Đ', 'D');
        return Normalizer.normalize(replaced, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
    }
}
