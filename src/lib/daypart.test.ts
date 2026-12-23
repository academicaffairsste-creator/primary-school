import { describe, expect, it } from "vitest";
import { getDaypart, getGreeting, msUntilNextBoundary, nextDaypartBoundary, resolveDaypart } from "./daypart";

/** Tạo giờ địa phương ngày 02/12/2026 */
const at = (h: number, m = 0, s = 0) => new Date(2026, 11, 2, h, m, s);

describe("getDaypart — mốc 06:00 / 18:00", () => {
  it.each([
    [5, 59, "night"],
    [6, 0, "day"],
    [17, 59, "day"],
    [18, 0, "night"],
  ] as const)("%i:%i → %s (biên)", (h, m, expected) => {
    expect(getDaypart(at(h, m))).toBe(expected);
  });

  it("05:59:59 vẫn là đêm, 17:59:59 vẫn là ngày", () => {
    expect(getDaypart(at(5, 59, 59))).toBe("night");
    expect(getDaypart(at(17, 59, 59))).toBe("day");
  });

  it("nửa đêm và giữa trưa", () => {
    expect(getDaypart(at(0, 0))).toBe("night");
    expect(getDaypart(at(23, 59))).toBe("night");
    expect(getDaypart(at(12, 0))).toBe("day");
  });
});

describe("resolveDaypart — công tắc Tự động / Ngày / Đêm", () => {
  it("Tự động theo giờ", () => {
    expect(resolveDaypart("auto", at(7))).toBe("day");
    expect(resolveDaypart("auto", at(20))).toBe("night");
  });
  it("Ngày/Đêm cố định bỏ qua giờ", () => {
    expect(resolveDaypart("day", at(23))).toBe("day");
    expect(resolveDaypart("night", at(9))).toBe("night");
  });
});

describe("getGreeting — lời chào theo buổi", () => {
  it.each([
    [4, 59, "Chào buổi tối"],
    [5, 0, "Chào buổi sáng"],
    [10, 59, "Chào buổi sáng"],
    [11, 0, "Chào buổi trưa"],
    [12, 59, "Chào buổi trưa"],
    [13, 0, "Chào buổi chiều"],
    [17, 59, "Chào buổi chiều"],
    [18, 0, "Chào buổi tối"],
  ] as const)("%i:%i → %s", (h, m, expected) => {
    expect(getGreeting(at(h, m))).toBe(expected);
  });
});

describe("nextDaypartBoundary — hẹn giờ tự đổi cảnh", () => {
  it("05:59 → 06:00 cùng ngày (còn 60 giây)", () => {
    expect(nextDaypartBoundary(at(5, 59))).toEqual(at(6, 0));
    expect(msUntilNextBoundary(at(5, 59))).toBe(60_000);
  });
  it("06:00 → 18:00 cùng ngày", () => {
    expect(nextDaypartBoundary(at(6, 0))).toEqual(at(18, 0));
  });
  it("17:59 → 18:00", () => {
    expect(nextDaypartBoundary(at(17, 59))).toEqual(at(18, 0));
  });
  it("18:00 → 06:00 hôm sau", () => {
    expect(nextDaypartBoundary(at(18, 0))).toEqual(new Date(2026, 11, 3, 6, 0));
  });
  it("cuối tháng/cuối năm vẫn sang đúng ngày", () => {
    expect(nextDaypartBoundary(new Date(2026, 11, 31, 22, 0))).toEqual(new Date(2027, 0, 1, 6, 0));
  });
});
