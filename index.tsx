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

import { addContextMenuPatch, removeContextMenuPatch } from "@api/ContextMenu";
import { showNotification } from "@api/Notifications";
import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import definePlugin, { OptionType } from "@utils/types";
import type { User } from "@vencord/discord-types";
import { findStoreLazy } from "@webpack";
import { Menu, UserStore } from "@webpack/common";
import React from "react";

import * as types from "./types";
import { HistoryProfileButton } from "./ui";

const settings = definePluginSettings({
    targets: {
        description: "Friends' Discord IDs to monitor (separated by commas or spaces).",
        type: OptionType.STRING,
        default: "",
        multiline: true,
    },
    ignoredActivities: {
        description: "Activities to ignore (separated by commas / spaces or new lines).",
        type: OptionType.STRING,
        default: "",
        multiline: true,
    },
    notifyOnOnline: {
        description: "Notify when a monitored friend comes online.",
        type: OptionType.BOOLEAN,
        default: true,
    },
    notifyOnOffline: {
        description: "Notify when a monitored friend goes offline.",
        type: OptionType.BOOLEAN,
        default: true,
    },
    notifyOnStatusChange: {
        description: "Notify when a monitored friend changes status.",
        type: OptionType.BOOLEAN,
        default: false,
    },
    notifyOnActivity: {
        description: "Notify when monitored friends start, stop, or change activities.",
        type: OptionType.BOOLEAN,
        default: false,
    },
    notifyOnCustomStatus: {
        description: "Notify when monitored friends start, stop or change a custom status (notifyOnActivity needed!) .",
        type: OptionType.BOOLEAN,
        default: false,
    }
});

const PresenceStore = findStoreLazy("PresenceStore");
const oldStatuses = new Map<string, string>();
const oldActivities = new Map<string, types.ActivityData[]>();
const history = new Map<string, types.PresenceHistoryEntry[]>();

let listener: (() => void) | undefined;

function getTargets() {
    return settings.store.targets
        .split(/[,\s]+/)
        .map(id => id.trim())
        .filter(id => /^\d{17,20}$/.test(id));
}

function getIgnoredActivities() {
    return settings.store.ignoredActivities
        .split(/\s*,\s*|\n+/)
        .map(activity => activity.trim().toLowerCase())
        .filter(Boolean);
}

function getAvatar(user: any): string {
    return user.getAvatarURL(undefined, 128, true);
}

function getDisplayName(user: any): string {
    return user.globalName ?? user.username;
}

function getActivities(PresenceStore: any, userId: string): types.ActivityData[] {
    const activities = PresenceStore.getActivities(userId);

    if (!activities || activities.length === 0) {
        return [];
    }
    return activities.map((activity: any) => ({
        type: activity.type,
        name: activity.name,
        state: activity.state,
        details: activity.details,
        applicationId: activity.application_id,
    }));
}

function sendStatusNotification(user: any, oldStatus: string, newStatus: string) {
    const avatar = getAvatar(user);
    const displayName = getDisplayName(user);
    // Online
    if (settings.store.notifyOnOnline && (oldStatus === "offline" && newStatus !== "offline")) {
        showNotification({
            title: `${displayName} is online!`,
            body: `Status: ${types.statusNames[newStatus] ?? newStatus}`,
            icon: avatar,
        });
    }
    // Offline
    else if (settings.store.notifyOnOffline && (oldStatus !== "offline" && newStatus === "offline")) {
        showNotification({
            title: `${displayName} went offline!`,
            body: "The user disconnected.",
            icon: avatar,
        });
    }
    // Changed Status
    else if (settings.store.notifyOnStatusChange && oldStatus !== "offline" && newStatus !== "offline") {
        showNotification({
            title: `${displayName} changed status!`,
            body: `${types.statusNames[oldStatus] ?? oldStatus} → ${types.statusNames[newStatus] ?? newStatus}`,
            icon: avatar,
        });
    }
}

function sendActivityNotification(user: any, changes: types.ActivityChanges) {
    if (!settings.store.notifyOnActivity) return;
    const avatar = getAvatar(user);
    const displayName = getDisplayName(user);
    const ignoredActivities = getIgnoredActivities();
    // Started a new activity
    for (const activity of changes.started) {
        if (!settings.store.notifyOnCustomStatus && activity.type === 4) continue;
        if (ignoredActivities.includes((activity.name ?? "").toLowerCase())) continue;
        const TypeName = types.activityTypeNames[activity.type] ?? "Doing";
        // If Activity is a Custom Status or Spotify
        const activityName = activity.type === 4
            ? activity.state
            : activity.name?.toLowerCase() === "spotify"
                ? `${activity.details} - ${activity.state}`
                : activity.name;
        showNotification({
            title: `${displayName} started a new activity!`,
            body: `${TypeName} ${activityName}`,
            icon: avatar,
        });
    }
    // Stopped an activity
    for (const activity of changes.stopped) {
        if (!settings.store.notifyOnCustomStatus && activity.type === 4) continue;
        if (ignoredActivities.includes((activity.name ?? "").toLowerCase())) continue;
        const TypeName = types.activityTypeNames[activity.type] ?? "Doing";
        // If Activity is a Custom Status or Spotify
        const activityName = activity.type === 4
            ? activity.state
            : activity.name?.toLowerCase() === "spotify"
                ? `${activity.details} - ${activity.state}`
                : activity.name;
        showNotification({
            title: `${displayName} stopped an activity!`,
            body: `${TypeName} ${activityName}`,
            icon: avatar,
        });
    }
    // Changed activity
    for (const activity of changes.changed) {
        if (
            !settings.store.notifyOnCustomStatus &&
            (activity.old.type === 4 || activity.new.type === 4)
        ) continue;
        if (ignoredActivities.includes((activity.new.name ?? "").toLowerCase())) continue;
        const oldTypeName = types.activityTypeNames[activity.old.type] ?? "Doing";
        const newTypeName = types.activityTypeNames[activity.new.type] ?? "Doing";

        // If Activity is a Custom Status or Spotify
        const oldName = activity.old.type === 4
            ? activity.old.state
            : activity.old.name?.toLowerCase() === "spotify"
                ? `${activity.old.details} - ${activity.old.state}`
                : activity.old.name;
        const newName = activity.new.type === 4
            ? activity.new.state
            : activity.new.name?.toLowerCase() === "spotify"
                ? `${activity.new.details} - ${activity.new.state}`
                : activity.new.name;

        showNotification({
            title: `${displayName} changed activity!`,
            body: `${oldTypeName} ${oldName} → ${newTypeName} ${newName}`,
            icon: avatar,
        });
    }
}

function initializeStatuses(PresenceStore: any, oldStatuses: Map<string, string>) {
    for (const userId of getTargets()) {
        const user = UserStore.getUser(userId);
        if (!user) {
            console.warn(`User '${userId}' not found!`);
            continue;
        }

        const status = PresenceStore.getStatus(userId);
        if (!status) continue;

        oldStatuses.set(userId, status);
    }
}

function initializeActivities(PresenceStore: any, oldActivities: Map<string, types.ActivityData[]>) {
    for (const userId of getTargets()) {
        const user = UserStore.getUser(userId);
        if (!user) {
            console.warn(`User '${userId}' not found!`);
            continue;
        }

        oldActivities.set(userId, getActivities(PresenceStore, userId));
    }
}

function isSameActivity(a: types.ActivityData, b: types.ActivityData): boolean {
    return (
        a.type === b.type &&
        a.name === b.name &&
        a.state === b.state
    );
}

function compareActivities(oldActivities: types.ActivityData[], newActivities: types.ActivityData[]): types.ActivityChanges {
    const started: types.ActivityData[] = newActivities.filter(newActivity =>
        !oldActivities.some(oldActivity => isSameActivity(oldActivity, newActivity))
    );
    const stopped: types.ActivityData[] = oldActivities.filter(oldActivity =>
        !newActivities.some(newActivity => isSameActivity(oldActivity, newActivity))
    );
    const changed: types.ChangedActivity[] = [];

    for (const oldActivity of [...stopped]) {
        const newActivity = started.find(a => a.type === oldActivity.type);
        if (!newActivity) continue;

        changed.push({
            old: oldActivity,
            new: newActivity,
        });

        started.splice(started.indexOf(newActivity), 1);
        stopped.splice(stopped.indexOf(oldActivity), 1);
    }

    return { started, stopped, changed };
}

function addHistoryEntry(history: Map<string, types.PresenceHistoryEntry[]>, userId: string, entry: types.PresenceHistoryEntry) {
    const entries = history.get(userId) ?? [];
    entries.push(entry);
    history.set(userId, entries);
}

function handlePresenceChange(
    PresenceStore: any,
    oldStatuses: Map<string, string>,
    oldActivities: Map<string, types.ActivityData[]>,
    history: Map<string, types.PresenceHistoryEntry[]>
) {
    for (const userId of getTargets()) {
        const user = UserStore.getUser(userId);
        if (!user) {
            console.warn(`User '${userId}' not found!`);
            continue;
        }

        // Status Change
        const newStatus = PresenceStore.getStatus(userId);
        if (newStatus) {
            const oldStatus = oldStatuses.get(userId);
            if (!oldStatuses.has(userId)) {
                oldStatuses.set(userId, newStatus);
            }

            if (oldStatus !== undefined && newStatus !== oldStatus) {
                console.log(
                    `${user.username}: ${oldStatus} -> ${newStatus}`
                );
                sendStatusNotification(user, oldStatus, newStatus);
                addHistoryEntry(history, userId, {
                    timestamp: Date.now(),
                    kind: "status",
                    oldStatus,
                    newStatus,
                });
            }

            oldStatuses.set(userId, newStatus);
        }

        // Activity Change
        const newActivities = getActivities(PresenceStore, userId);
        const oldActivitiesList = oldActivities.get(userId);

        if (!oldActivitiesList) {
            oldActivities.set(userId, newActivities);
            continue;
        }

        const changes = compareActivities(oldActivitiesList, newActivities);
        if (
            changes.started.length > 0 ||
            changes.stopped.length > 0 ||
            changes.changed.length > 0
        ) {
            sendActivityNotification(user, changes);
            addHistoryEntry(history, userId, {
                timestamp: Date.now(),
                kind: "activity",
                activities: changes,
            });
        }

        oldActivities.set(userId, newActivities);
    }
}

function isTarget(userId: string): boolean {
    return getTargets().includes(userId);
}

function addTarget(userId: string) {
    if (isTarget(userId)) return;
    settings.store.targets = [...getTargets(), userId].join(", ");
}

function removeTarget(userId: string) {
    settings.store.targets = getTargets()
        .filter(id => id !== userId)
        .join(", ");
}

const userContextMenuPatch = (children: any[], props: any) => {
    const { user } = props;
    if (!user) return;

    const monitored = isTarget(user.id);

    children.push(
        <Menu.MenuItem
            id="notifyme-toggle"
            label={monitored ? "Remove from NotifyMe!" : "Add to NotifyMe!"}
            action={() => {
                if (monitored)
                    removeTarget(user.id);
                else
                    addTarget(user.id);

                showNotification({
                    title: "NotifyMe!",
                    body: monitored
                        ? `${getDisplayName(user)} removed from monitoring.`
                        : `${getDisplayName(user)} added to monitoring.`,
                    icon: getAvatar(user),
                });
            }}
        />
    );
};

export default definePlugin({
    name: "NotifyMe!",
    description: "Sends notifications for monitored friends' status and activities.",
    tags: ["Friends", "Notifications"],
    authors: [{ name: "scynthe", id: 1395105329317941382n }],
    settings,

    patches: [{
        find: ".profileBody,",
        replacement: {
            match: /(!(\i)\.isNonUserBot\(\)&&\(0,\i\.jsx\)\(\i,\{userId:\i\.id\}\))\]/,
            replace: "$1,$self.renderHistoryProfileButton($2)]"
        }
    }],

    renderHistoryProfileButton(user: User) {
        return (
            <ErrorBoundary noop key="notifyme">
                <HistoryProfileButton user={user} history={history} />
            </ErrorBoundary>
        );
    },

    start() {
        addContextMenuPatch("user-context", userContextMenuPatch);

        initializeStatuses(PresenceStore, oldStatuses);
        initializeActivities(PresenceStore, oldActivities);

        console.log(getTargets());
        console.log([...oldStatuses.entries()]);
        console.log([...oldActivities.entries()]);

        listener = () => handlePresenceChange(PresenceStore, oldStatuses, oldActivities, history);
        PresenceStore.addChangeListener(listener);
    },

    stop() {
        if (listener) PresenceStore.removeChangeListener(listener);
        listener = undefined;

        oldStatuses.clear();
        oldActivities.clear();
        history.clear();

        removeContextMenuPatch("user-context", userContextMenuPatch);
    }
});
