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

import type { User } from "@vencord/discord-types";

export const statusNames: Record<string, string> = {
    online: "Online",
    idle: "Idle",
    dnd: "Do Not Disturb",
    offline: "Offline",
};

export const activityTypeNames: Record<number, string> = {
    0: "Playing",
    1: "Streaming",
    2: "Listening to",
    3: "Watching",
    4: "Custom Status:",
    5: "Competing in",
};

export type ActivityData = {
    type: number;
    name?: string;
    state?: string;
    details?: string;
    applicationId?: string;
};

export type ChangedActivity = {
    old: ActivityData;
    new: ActivityData;
};

export type ActivityChanges = {
    started: ActivityData[];
    stopped: ActivityData[];
    changed: ChangedActivity[];
};

export type PresenceHistoryEntry = {
    timestamp: number;
    kind: "status" | "activity";
    oldStatus?: string;
    newStatus?: string;
    activities?: ActivityChanges;
};

export interface HistoryProfileButtonProps {
    user: User;
    history: Map<string, PresenceHistoryEntry[]>;
}
