# NotifyMe!

A [Vencord](https://vencord.dev) plugin that notifies you when a friend you monitor changes status or activity, and keeps a history of those changes.

**Version:** 1.1.0 · **Author:** scynthe · **License:** GPL-3.0

## Features

- Notifications when a monitored friend goes online, goes offline, or changes status.
- Notifications when they start, stop, or change an activity (game, stream, Spotify, etc.).
- Optional notifications for custom statuses.
- Ignore list for activities you don't care about.
- Add or remove a friend from the user context menu.
- Activity history in the user profile, grouped by day and filterable.

## Installation

NotifyMe! is a standalone plugin that you add to Vencord as a [custom plugin](https://docs.vencord.dev/installing/custom-plugins/). This requires [building Vencord from source](https://docs.vencord.dev/installing/).

1. Go to your Vencord folder and create `src/userplugins` if it doesn't exist.
2. Put this project in it, so the files end up in `src/userplugins/notifyMe/`:

    ```sh
    cd src/userplugins
    git clone https://github.com/sc7nthe/NotifyMe.git notifyMe
    ```

3. Build and inject:

    ```sh
    pnpm build
    pnpm inject
    ```

4. Restart Discord and enable **NotifyMe!** in _Settings → Vencord → Plugins_.

## Usage

**Choose who to monitor**

- Right-click a user and select **Add to NotifyMe!** (or **Remove from NotifyMe!**).
- Or paste Discord user IDs into the `targets` setting, separated by commas or spaces.

**View history**

Open a monitored user's profile and click **View Activities History**. The button appears once at least one change has been recorded. Events are shown newest first, with **All**, **Status** and **Activities** filters.

## Settings

| Setting                | Description                                                                              | Default |
| ---------------------- | ---------------------------------------------------------------------------------------- | ------- |
| `targets`              | User IDs to monitor                                                                      | empty   |
| `ignoredActivities`    | Activity names to ignore (case-insensitive, full name), separated by commas or new lines | empty   |
| `notifyOnOnline`       | Notify when a friend comes online                                                        | on      |
| `notifyOnOffline`      | Notify when a friend goes offline                                                        | on      |
| `notifyOnStatusChange` | Notify when a friend changes status                                                      | off     |
| `notifyOnActivity`     | Notify when a friend starts, stops or changes an activity                                | off     |
| `notifyOnCustomStatus` | Also notify for custom statuses (requires `notifyOnActivity`)                            | off     |

## Known limitations

- History is kept in memory only: it is cleared when Discord restarts or the plugin is disabled.
- History records every change, regardless of notification settings or the ignore list.
- Activities are compared by type, name and state only, so changing Spotify track within the same artist is not detected.
- Users that Discord hasn't loaded yet are skipped (a warning is logged in the console).

## Project structure

| File         | Role                                                    |
| ------------ | ------------------------------------------------------- |
| `index.tsx`  | Settings, change detection, notifications, context menu |
| `ui.tsx`     | Profile button and history modal                        |
| `types.ts`   | Types and status/activity labels                        |
| `styles.css` | History modal styles                                    |

## Roadmap

- Timeline view

## Disclaimer

Client mods such as Vencord go against Discord's Terms of Service; use this plugin at your own risk. It records other people's activity, so please respect their privacy.
