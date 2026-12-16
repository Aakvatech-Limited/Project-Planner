<template>
	<div class="planner-gantt">
		<div class="planner-gantt-toolbar">
			<strong>Project Timeline</strong>
			<label class="planner-gantt-order">
				<span>Order</span>
				<select v-model="mode" class="form-control input-sm" aria-label="Gantt order">
					<option value="chronological">Chronological (earliest first)</option>
					<option value="hierarchical">Hierarchy</option>
				</select>
			</label>
			<div v-if="range && rows.length" class="planner-gantt-legend">
				<span><i class="planner-gantt-legend-bar" aria-hidden="true" /> Planned task</span>
				<span><i class="planner-gantt-legend-milestone" aria-hidden="true" /> Milestone</span>
			</div>
		</div>
		<div class="planner-gantt-scroll" role="region" aria-label="Project timeline" tabindex="0">
			<div v-if="loading" class="p-10 text-center text-ink-gray-5">Loading project plan…</div>
			<div v-else-if="!project" class="p-10 text-center text-ink-gray-5">Select a project to view its timeline.</div>
			<div v-else-if="!rows.length" class="p-10 text-center text-ink-gray-5">No tasks found for this project.</div>
			<table v-else class="planner-gantt-table" :style="tableStyle">
				<colgroup><col class="planner-gantt-label-col" /><col /></colgroup>
				<thead>
					<tr>
						<th scope="col" class="planner-gantt-label">Task / Planned dates</th>
						<th scope="col" class="planner-gantt-axis">
							<div v-if="range" class="planner-gantt-months">
								<span v-for="month in range.months" :key="month.key" :style="{ width: percent(month.days / range.days * 100) }">{{ month.label }}</span>
							</div>
							<span v-else class="planner-gantt-empty">No planned dates</span>
						</th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="row in rows" :key="row.task.name" :data-task-name="row.task.name" :class="{ 'is-selected': selected[row.task.name] }">
						<th scope="row" class="planner-gantt-label">
							<div :style="{ paddingLeft: Math.min(row.level, 8) * 18 + 'px' }">
								<a class="planner-task-link" :class="{ 'font-semibold': row.task.is_group }" :href="taskUrl(row.task.name)" target="_blank" rel="noopener noreferrer">{{ row.task.subject || row.task.name }}</a>
								<div class="planner-gantt-dates">{{ row.task.name }} · {{ displayDate(row.task.exp_start_date) || '—' }} → {{ displayDate(row.task.exp_end_date) || '—' }}</div>
							</div>
						</th>
						<td class="planner-gantt-track" :class="{ 'has-calendar': range }">
							<div v-if="row.bar.message" class="planner-gantt-empty">{{ row.bar.message }}</div>
							<div v-else class="planner-gantt-mark" :class="{ 'is-milestone': row.bar.milestone, 'is-group': row.task.is_group }"
								:style="{ left: percent(row.bar.left), width: row.bar.milestone ? undefined : percent(row.bar.width) }"
								:title="`${row.task.subject || row.task.name}: ${displayDate(row.task.exp_start_date)} → ${displayDate(row.task.exp_end_date) || displayDate(row.task.exp_start_date)}`"
								role="img" :aria-label="row.bar.milestone ? 'Milestone' : 'Planned duration'" />
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script setup>
import { computed, ref } from "vue";
import { calendarDay, ganttBar, ganttOrder, ganttRange } from "../gantt";

const props = defineProps({
	project: { type: Object, default: null },
	tasks: { type: Array, required: true },
	hierarchy: { type: Array, required: true },
	selected: { type: Object, required: true },
	loading: { type: Boolean, default: false },
	taskUrl: { type: Function, required: true },
	formatDate: { type: Function, required: true },
});

const mode = ref("chronological");
const range = computed(() => ganttRange(props.project, props.tasks));
const rows = computed(() => ganttOrder(props.tasks, props.hierarchy, mode.value)
	.map((entry) => ({ ...entry, bar: ganttBar(entry.task, range.value) })));
const percent = (value) => `${value}%`;
const displayDate = (value) => calendarDay(value) === null ? "" : props.formatDate(value);

const tableStyle = computed(() => {
	const months = range.value?.months || [];
	const stops = months.slice(1).map(({ offset }) => {
		const at = percent(offset / range.value.days * 100);
		return `transparent calc(${at} - 1px), var(--border-color) calc(${at} - 1px), var(--border-color) ${at}, transparent ${at}`;
	});
	return {
		"--gantt-axis-width": `${Math.max(210, months.length * 112)}px`,
		"--gantt-grid-lines": stops.length ? `linear-gradient(to right, transparent, ${stops.join(", ")}, transparent)` : "none",
	};
});
</script>
