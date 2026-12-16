const DAY_MS = 86400000;

// ERPNext stores calendar dates and may return timestamps. Do not shift the
// displayed calendar day according to the browser's timezone or DST rules.
export function calendarDay(value) {
	const match = typeof value === "string" && value.match(/^(\d{4}-\d{2}-\d{2})(?:$|[ T])/);
	if (!match) return null;
	const date = new Date(`${match[1]}T00:00:00Z`);
	if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) return null;
	return date.getTime() / DAY_MS;
}

export function ganttOrder(tasks, hierarchy, mode) {
	if (mode === "hierarchical") {
		const visited = new Set(hierarchy.map(({ task }) => task.name));
		return [...hierarchy, ...tasks.filter((task) => !visited.has(task.name)).map((task) => ({ task, level: 0 }))];
	}
	const dateKey = (value) => calendarDay(value) ?? Infinity;
	return tasks.slice().sort((a, b) =>
		dateKey(a.exp_start_date) - dateKey(b.exp_start_date)
		|| dateKey(a.exp_end_date) - dateKey(b.exp_end_date)
		|| a.name.localeCompare(b.name)
	).map((task) => ({ task, level: 0 }));
}

export function ganttRange(project, tasks) {
	let first = Infinity;
	let last = -Infinity;
	function include(value) {
		const day = calendarDay(value);
		if (day === null) return;
		first = Math.min(first, day);
		last = Math.max(last, day);
	}
	include(project?.expected_start_date);
	include(project?.expected_end_date);
	for (const task of tasks) {
		include(task.exp_start_date);
		include(task.exp_end_date);
	}
	if (!Number.isFinite(first)) return null;

	const start = new Date(first * DAY_MS);
	start.setUTCDate(1);
	const end = new Date(last * DAY_MS);
	end.setUTCDate(1);
	end.setUTCMonth(end.getUTCMonth() + 1);
	const startDay = start.getTime() / DAY_MS;
	const days = (end.getTime() - start.getTime()) / DAY_MS;
	const months = [];
	const cursor = new Date(start);
	const format = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric", timeZone: "UTC" });
	while (cursor < end) {
		const monthStart = cursor.getTime() / DAY_MS;
		const label = format.format(cursor);
		const key = cursor.toISOString().slice(0, 7);
		cursor.setUTCMonth(cursor.getUTCMonth() + 1);
		months.push({ key, label, days: cursor.getTime() / DAY_MS - monthStart, offset: monthStart - startDay });
	}
	return { startDay, days, months };
}

export function ganttBar(task, range) {
	const start = calendarDay(task.exp_start_date);
	const finish = calendarDay(task.exp_end_date);
	const explicitMilestone = [1, "1", true].includes(task.is_milestone);
	if (start === null) return { message: task.exp_start_date ? "Invalid start date" : "No start date" };
	if (finish === null && (task.exp_end_date || !explicitMilestone)) {
		return { message: task.exp_end_date ? "Invalid finish date" : "No finish date" };
	}
	if (finish !== null && finish < start) return { message: "Finish before start" };
	if (!range) return { message: "No planned dates" };
	const milestone = explicitMilestone || start === finish;
	return {
		milestone,
		left: (start - range.startDay + (milestone ? 0.5 : 0)) / range.days * 100,
		width: milestone ? 0 : (finish - start + 1) / range.days * 100,
	};
}
