import { describe, expect, it } from "vitest";
import { calendarDay, ganttBar, ganttOrder, ganttRange } from "../src/gantt";

const task = (name, start, end, extra = {}) => ({ name, exp_start_date: start, exp_end_date: end, ...extra });

describe("Project Gantt schedule", () => {
	it("sorts oldest start first, ties by end and ID, and invalid/undated starts last without mutating the grid", () => {
		const tasks = Object.freeze([
			task("U", null, null), task("L", "2026-03-01", "2026-03-10"),
			task("B", "2026-01-02", "2026-01-08"), task("C", "2026-01-02", "2026-01-12"),
			task("A", "2026-01-02 09:00:00", "2026-01-08"), task("E", "2026-01-01", "2026-01-02"),
			task("I", "2026-02-30", null),
		]);
		const hierarchy = Object.freeze(tasks.map((task, level) => ({ task, level })));
		expect(ganttOrder(tasks, hierarchy, "chronological").map(({ task }) => task.name)).toEqual(["E", "A", "B", "C", "L", "I", "U"]);
		expect(ganttOrder(tasks, hierarchy, "chronological").every(({ level }) => level === 0)).toBe(true);
		expect(ganttOrder(tasks, hierarchy, "hierarchical")).toEqual(hierarchy);
		expect(tasks.map(({ name }) => name)).toEqual(["U", "L", "B", "C", "A", "E", "I"]);
	});

	it("retains tasks outside the project dates and uses actual calendar-month lengths across leap February", () => {
		const row = task("A", "2024-01-31", "2024-03-01");
		const range = ganttRange({ expected_start_date: "2024-02-04", expected_end_date: "2024-02-10" }, [row]);
		expect(range.days).toBe(91);
		expect(range.months.map(({ offset, days }) => [offset, days])).toEqual([[0, 31], [31, 29], [60, 31]]);
		expect(ganttBar(row, range)).toEqual({ milestone: false, left: 30 / 91 * 100, width: 31 / 91 * 100 });
	});

	it("uses project dates even when tasks are undated and handles missing project dates", () => {
		const undated = task("U", null, null);
		expect(ganttRange({ expected_start_date: "2026-12-31", expected_end_date: "2027-01-01" }, [undated]).months.map(({ key }) => key)).toEqual(["2026-12", "2027-01"]);
		expect(ganttRange(null, [undated])).toBeNull();
	});

	it("renders milestone and same-day task markers, but no misleading bar for invalid or incomplete dates", () => {
		const range = ganttRange(null, [task("A", "2026-04-01", "2026-04-30")]);
		expect(ganttBar(task("M", "2026-04-10", null, { is_milestone: 1 }), range)).toEqual({ milestone: true, left: 9.5 / 30 * 100, width: 0 });
		expect(ganttBar(task("S", "2026-04-30", "2026-04-30"), range).milestone).toBe(true);
		expect(ganttBar(task("U", null, null), range)).toEqual({ message: "No start date" });
		expect(ganttBar(task("O", "2026-04-01", null), range)).toEqual({ message: "No finish date" });
		expect(ganttBar(task("R", "2026-04-10", "2026-04-09"), range)).toEqual({ message: "Finish before start" });
		expect(ganttBar(task("I", "2026-04-10", "2026-04-31"), range)).toEqual({ message: "Invalid finish date" });
	});

	it("does not shift dates across DST/timezone boundaries", () => {
		expect(calendarDay("2026-03-08T23:30:00-05:00")).toBe(calendarDay("2026-03-08"));
		expect(calendarDay("2026-03-09") - calendarDay("2026-03-08")).toBe(1);
		expect(calendarDay("2026-02-30")).toBeNull();
	});
});
