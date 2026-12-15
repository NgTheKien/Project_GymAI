import { describe, expect, it } from "vitest";
import {
  ATLAS_EXERCISES,
  countExercisesForEquipment,
  countExercisesForMuscle,
  EQUIPMENT_LIST,
  MUSCLE_GROUPS,
  TRAINING_GUIDES,
} from "./trainingAtlasData";

describe("GymATLAS complete dataset parity", () => {
  it("contains exact 57 exercises, 22 muscle groups, and 13 equipment categories", () => {
    expect(ATLAS_EXERCISES).toHaveLength(57);
    expect(MUSCLE_GROUPS).toHaveLength(22);
    expect(EQUIPMENT_LIST).toHaveLength(13);
    expect(TRAINING_GUIDES).toHaveLength(3);
  });

  it("matches exact exercise counts across all 22 muscle groups", () => {
    const totalByPrimaryMuscle = MUSCLE_GROUPS.reduce(
      (sum, mg) => sum + countExercisesForMuscle(mg.id),
      0
    );
    expect(totalByPrimaryMuscle).toBe(57);
    expect(countExercisesForMuscle("CHEST")).toBe(4);
    expect(countExercisesForMuscle("QUADS")).toBe(4);
    expect(countExercisesForMuscle("HAMSTRINGS")).toBe(4);
    expect(countExercisesForMuscle("LOWER_BACK")).toBe(1);
    expect(countExercisesForMuscle("ABDUCTORS")).toBe(1);
  });

  it("matches exact exercise counts across all 13 equipment categories", () => {
    expect(countExercisesForEquipment("BARBELL_RACK")).toBe(12);
    expect(countExercisesForEquipment("DUMBBELL")).toBe(6);
    expect(countExercisesForEquipment("BENCH")).toBe(8);
    expect(countExercisesForEquipment("CABLE")).toBe(8);
    expect(countExercisesForEquipment("MACHINE")).toBe(9);
    expect(countExercisesForEquipment("PULLUP_BAR")).toBe(1);
    expect(countExercisesForEquipment("DIP_BARS")).toBe(2);
    expect(countExercisesForEquipment("EZ_BAR")).toBe(2);
    expect(countExercisesForEquipment("WEIGHT_PLATE")).toBe(2);
    expect(countExercisesForEquipment("STABILITY_BALL")).toBe(3);
    expect(countExercisesForEquipment("FOAM_ROLLER")).toBe(2);
    expect(countExercisesForEquipment("MASSAGE_BALL")).toBe(2);
    expect(countExercisesForEquipment("BODYWEIGHT")).toBe(9);
  });
});
