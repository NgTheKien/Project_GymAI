package com.gymai.common;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class ApiResponseTest {

    @Test
    void okResponseUsesUtcPlus7AndSuccessTrue() {
        ApiResponse<String> response = ApiResponse.ok("ready", "MSG-01");

        assertThat(response.success()).isTrue();
        assertThat(response.code()).isEqualTo("OK");
        assertThat(response.data()).isEqualTo("ready");
        assertThat(response.timestamp().getOffset()).isEqualTo(ZoneOffset.ofHours(7));
    }

    @Test
    void errorResponseExposesStandardErrorCode() {
        ApiResponse<Void> response = ApiResponse.error(ErrorCode.CONFLICT, "MSG-08");

        assertThat(response.success()).isFalse();
        assertThat(response.code()).isEqualTo("CONFLICT");
        assertThat(response.data()).isNull();
    }
}
