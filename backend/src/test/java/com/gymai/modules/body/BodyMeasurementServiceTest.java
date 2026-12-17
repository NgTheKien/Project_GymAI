package com.gymai.modules.body;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class BodyMeasurementServiceTest {

    @Test
    void computesAsianBmiCategoriesAndWeightDeltaAccurately() {
        BodyMeasurementRepository repo = Mockito.mock(BodyMeasurementRepository.class);
        BodyMeasurement latest = new BodyMeasurement(
                7L, LocalDate.of(2026, 12, 17),
                BigDecimal.valueOf(66.5), BigDecimal.valueOf(170.0),
                BigDecimal.valueOf(76.0), BigDecimal.valueOf(16.5), "Sáng sau ngủ dậy"
        );
        BodyMeasurement prev = new BodyMeasurement(
                7L, LocalDate.of(2026, 12, 10),
                BigDecimal.valueOf(68.0), BigDecimal.valueOf(170.0),
                BigDecimal.valueOf(78.0), BigDecimal.valueOf(17.2), null
        );
        when(repo.findTop30ByMemberIdOrderByMeasuredDateDescIdDesc(7L))
                .thenReturn(List.of(latest, prev));

        BodyMeasurementService service = new BodyMeasurementService(repo);
        BodyMeasurementDtos.MeasurementHistoryResponse res = service.getHistory(7L);

        assertEquals(2, res.summary().totalEntries());
        assertEquals(66.5, res.summary().latestWeightKg());
        assertEquals(-1.5, res.summary().weightDeltaKg());
        assertEquals(23.0, res.summary().latestBmi());
        assertEquals("Thừa cân", res.summary().latestCategoryVi());
    }

    @Test
    void rejectsOutOfRangeMeasurementsAndEnforcesOwnershipOnDelete() {
        BodyMeasurementRepository repo = Mockito.mock(BodyMeasurementRepository.class);
        BodyMeasurementService service = new BodyMeasurementService(repo);

        assertThrows(IllegalArgumentException.class, () -> service.create(
                7L,
                new BodyMeasurementDtos.CreateMeasurementRequest(LocalDate.now(), 10.0, 170.0, null, null, null)
        ));

        when(repo.findByIdAndMemberId(99L, 7L)).thenReturn(Optional.empty());
        assertFalse(service.deleteOwned(7L, 99L));
        verify(repo, never()).delete(any());
    }
}
