import { expect, test } from "bun:test";
import { errorText } from "./errors";

test("rules refusals read in Macedonian, numbers and resources included", () => {
  expect(errorText("Not enough cards")).toBe("Немаш доволно карти.");
  expect(errorText("Discard exactly 4")).toBe("Врати точно 4 карти.");
  expect(errorText("Discard exactly 1")).toBe("Врати точно 1 карта.");
  expect(errorText("This Премин takes only wool")).toBe("Овој Премин зема само волна.");
});

test("room errors, already in Macedonian, pass through", () => {
  expect(errorText("Само Домаќинот ја почнува играта")).toBe("Само Домаќинот ја почнува играта");
});
