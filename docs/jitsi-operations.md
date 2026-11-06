# Jitsi Live Training Operations

## Service Model

The Academy owns the training record and participant authorization. Jitsi provides the real-time audio/video room. The Academy does not create a Jitsi cloud meeting through a provider API; it assigns a random room name on the configured Jitsi domain and opens the room through the supported Jitsi Meet IFrame API.

The Academy session moves through `SCHEDULED`, `LIVE`, and `COMPLETED` states. Starting a session records its actual start time and dispatches start notifications once. Completing it records the actual completion time. Recording links are attached separately after the provider finishes processing the file.

## Hosted Public Service: meet.jit.si

The hosted `meet.jit.si` service is not an Academy-managed Jitsi deployment. Set `JITSI_DOMAIN=meet.jit.si` and leave `JITSI_JWT_APP_ID` and `JITSI_JWT_APP_SECRET` empty. The Academy can embed public sessions and checks Academy access before showing the room, but it cannot issue tokens that `meet.jit.si` validates. Treat a room link as shareable if a participant obtains it. Private Jitsi sessions are intentionally blocked without a Jitsi JWT integration; use Teams for restricted sessions. Jitsi may require the first person creating a room to authenticate with a supported account, and other participants may wait for a moderator. [Hosted service authentication](https://jitsi.org/blog/authentication-on-meet-jit-si/), [joining a meeting](https://jitsi.github.io/handbook/docs/user-guide/user-guide-join-jitsi-meeting/).

The hosted service is provided as-is and does not promise availability or uptime. Confirm it is acceptable for the course's operational and privacy requirements before using it for official training. [meet.jit.si terms](https://jitsi.org/meet-jit-si-terms-of-service/).

## Self-Hosted Jitsi Configuration

For private or restricted training, use a Jitsi deployment with JWT authentication enabled. Configure the web application with:

- `JITSI_DOMAIN`: the public HTTPS hostname serving `external_api.js`
- `JITSI_JWT_APP_ID`: the issuer/application identifier configured in Prosody
- `JITSI_JWT_APP_SECRET`: the shared signing secret configured in Prosody
- `JITSI_JWT_SUB`: the Jitsi XMPP domain from Prosody, usually `meet.jitsi` for the standard Docker deployment. This is often different from the public `JITSI_DOMAIN` hostname.

Configure the Jitsi deployment with `ENABLE_AUTH=1`, `AUTH_TYPE=jwt`, matching app ID and secret, and `JWT_ALLOW_EMPTY=0`. The token is restricted to one room and one Academy user, expires after four hours, and marks authorized staff as room moderators. Keep the signing secret in the hosting provider's secret store; never use a `NEXT_PUBLIC_` variable for it.

The integration currently signs HS256 tokens for a self-hosted Jitsi deployment. JaaS uses a different key setup and must not be configured with these HS256 settings.

If no JWT is configured, public sessions can use the room in open-room mode. Anyone who obtains that room link may be able to enter. Private Jitsi sessions are rejected at scheduling time until JWT authentication is configured. For restricted sessions on hosted `meet.jit.si`, choose Teams instead.

## Session Procedure

1. Create or open the course, then schedule the session with trainer, local start/end time, provider, access policy, and capacity.
2. Review the audience list and invitees before sending notices. Private session invites are tied to Academy accounts.
3. Before delivery, verify the room opens on the configured Jitsi domain, camera/microphone permissions work, and the trainer can share the screen. Check the published service's available capacity and TURN/network configuration for the expected audience.
4. At session time, the organizer uses **Start session** in Course Studio. This opens the Jitsi room, changes the Academy status to `LIVE`, and sends the start notice. A second click does not dispatch duplicate notices.
5. Participants join through the Academy session page. Do not distribute the underlying Jitsi room URL as an access-control mechanism.
6. The trainer announces the separate Academy attendance code. The attendance code is evidence entered in the LMS; it is not Jitsi's participant attendance report.
7. When delivery ends, the organizer uses **Complete session**. This closes the live workflow in the Academy and records its completion time.
8. After any recording is processed and approved for retention, attach the replay URL in Course Studio and notify the training audience through the established recording workflow.

## Operating Checks

- Confirm app and Jitsi server clocks are synchronized; meeting start and JWT expiry depend on correct time.
- Monitor Jitsi web, Prosody, Jicofo, JVB, and TURN health independently from the Academy health endpoint.
- Test join tokens with an ordinary learner, an invited private-session learner, and an unauthorized learner before production rollout.
- Confirm the Jitsi authentication policy rejects missing and expired tokens. A working Academy login alone does not secure a Jitsi room.
- Define the maximum audience and expected concurrent rooms with the Jitsi operator before large mandatory training events.
- Define recording consent, storage location, retention period, and who may view replays before enabling recording.
- If Jitsi is unavailable, the organizer should reschedule or use a Teams session. Do not paste an open meeting URL into a private session to bypass provider authentication.
