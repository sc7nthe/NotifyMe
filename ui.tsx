/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

/*
 * NotifyMe!, a Vencord plugin
 * Copyright (c) 2026 scynthe
 * Author: scynthe (Discord ID: 1395105329317941382)
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * Original work by scynthe. You may redistribute and modify it under the
 * terms of the GPL-3.0-or-later, provided you keep this notice and credit
 * the original author.
 */

import "./styles.css";

import { Button } from "@components/Button";
import ErrorBoundary from "@components/ErrorBoundary";
import { classNameFactory } from "@utils/css";
import type { RenderModalProps } from "@vencord/discord-types";
import { Modal, openModal, useState } from "@webpack/common";

import * as types from "./types";

const cl = classNameFactory("vc-history-");

const statusColors: Record<string, string> = {
    online: "#23a55a",
    idle: "#f0b232",
    dnd: "#f23f43",
    offline: "#80848e"
};

const filters = [
    { id: "all", label: "All" },
    { id: "status", label: "Status" },
    { id: "activity", label: "Activities" }
] as const;

type Filter = typeof filters[number]["id"];

function Status({ status = "offline" }: { status?: string; }) {
    return (
        <span className={cl("row")}>
            <span className={cl("dot")} style={{ background: statusColors[status] ?? statusColors.offline }} />
            {types.statusNames[status] ?? status}
        </span>
    );
}

function describe({ type, name, state }: types.ActivityData) {
    const prefix = types.activityTypeNames[type] ?? "Activity:";
    return `${prefix} ${(type === 4 ? state : name) ?? ""}`;
}

function Activity({ kind, activity, previous }: {
    kind: keyof types.ActivityChanges;
    activity: types.ActivityData;
    previous?: types.ActivityData;
}) {
    // For custom statuses, the state is already in the title
    const detailsOf = (a: types.ActivityData) =>
        [a.details, a.type === 4 ? undefined : a.state].filter(Boolean).join(" · ");

    const details = detailsOf(activity);
    const before = previous && [describe(previous), detailsOf(previous)].filter(Boolean).join(" · ");

    return (
        <div>
            <div>
                <span className={`${cl("badge")} ${cl(kind)}`}>{kind}</span>
                {describe(activity)}
            </div>
            {details && <div className={cl("sub")}>{details}</div>}
            {before && <div className={cl("sub")}>Before: {before}</div>}
        </div>
    );
}

function Entry({ entry }: { entry: types.PresenceHistoryEntry; }) {
    const { activities } = entry;

    return (
        <div className={cl("card")}>
            <span className={cl("time")}>
                {new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            <div className={cl("body")}>
                {entry.kind === "status" ? (
                    <div className={cl("row")}>
                        <Status status={entry.oldStatus} />
                        <span>→</span>
                        <Status status={entry.newStatus} />
                    </div>
                ) : (
                    <>
                        {activities?.started.map((a, i) => <Activity key={`start-${i}`} kind="started" activity={a} />)}
                        {activities?.changed.map((c, i) => <Activity key={`change-${i}`} kind="changed" activity={c.new} previous={c.old} />)}
                        {activities?.stopped.map((a, i) => <Activity key={`stop-${i}`} kind="stopped" activity={a} />)}
                    </>
                )}
            </div>
        </div>
    );
}

function HistoryProfileModal({ user, history, ...modalProps }: RenderModalProps & types.HistoryProfileButtonProps) {
    const [filter, setFilter] = useState<Filter>("all");

    const entries = (history.get(user.id) ?? [])
        .filter(e => filter === "all" || e.kind === filter)
        .sort((a, b) => b.timestamp - a.timestamp);

    // Newest first, so the Map keeps the days in that order
    const days = new Map<string, types.PresenceHistoryEntry[]>();
    for (const entry of entries) {
        const day = new Date(entry.timestamp).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
        if (!days.has(day)) days.set(day, []);
        days.get(day)!.push(entry);
    }

    return (
        <Modal
            {...modalProps}
            title={`Activity history of ${user.globalName}`}
            subtitle={`${entries.length} ${entries.length === 1 ? "event" : "events"}`}
            size="md"
        >
            <div className="vc-history">
                <div className={cl("filters")}>
                    {filters.map(f => (
                        <Button
                            key={f.id}
                            size="small"
                            variant={filter === f.id ? "primary" : "secondary"}
                            onClick={() => setFilter(f.id)}
                        >
                            {f.label}
                        </Button>
                    ))}
                </div>

                {entries.length === 0 && <div className={cl("empty")}>No history for this user yet.</div>}

                {Array.from(days, ([day, list]) => (
                    <div key={day} className="vc-history">
                        <div className={cl("day")}>{day}</div>
                        {list.map((entry, i) => <Entry key={`${entry.timestamp}-${entry.kind}-${i}`} entry={entry} />)}
                    </div>
                ))}
            </div>
        </Modal>
    );
}

export function HistoryProfileButton({ user, history }: types.HistoryProfileButtonProps) {
    if (!history.has(user.id)) return null;

    const onClick = () => {
        openModal(props => (
            <ErrorBoundary>
                <HistoryProfileModal {...props} user={user} history={history} />
            </ErrorBoundary>
        ));
    };

    return (
        <Button size="small" onClick={onClick}>
            View Activities History
        </Button>
    );
}
