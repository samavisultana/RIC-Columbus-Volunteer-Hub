# Security Specification — Riverview International Center Columbus

## Data Invariants
1. Volunteer PII (`email`, `phone`, `emergencyContact`) lives strictly in `/volunteers_private/{volunteerId}` and is readable only by the owning user (`ownerUid == request.auth.uid`) or verified Coordinator/Admin roles.
2. Standard users signing up can only create their own `/users/{uid}` document with `role == 'volunteer'` and cannot escalate their own role or `managedCategories`.
3. Every `attendance_entries` creation enforces `ownerUid == request.auth.uid`, valid `hours` (`0 < hours <= 24`), `YYYY-MM-DD` date format, and server timestamp equality (`createdAt == request.time`, `updatedAt == request.time`).
4. Volunteers can only submit attendance entries with `status == 'Pending Review'` and cannot self-verify entries or read other volunteers' logs.
5. `grants`, `surveys`, and `settings` mutations require Coordinator/Admin (or strictly Admin for `settings` and `/users/{uid}` role edits).
6. Shift RSVPs are stored in `/shifts/{shiftId}/rsvps/{uid}` subcollection (no unbounded arrays) and require the parent `/shifts/{shiftId}` document to exist.
7. All document IDs obey `^[a-zA-Z0-9_\-]+$` with `size() <= 128`.
8. Verified admin bootstrap email (`samavisultana@gmail.com`) checks `request.auth.token.email_verified == true`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-assigned Admin**: `POST /users/{uid}` with `{ "role": "admin" }` by a non-admin user.
2. **Role escalation update**: `PATCH /users/{uid}` modifying `role` from `"volunteer"` to `"coordinator"`.
3. **Unverified email admin spoof**: Request matching admin email with `email_verified: false`.
4. **Shadow field injection**: `POST /attendance_entries/{id}` with extra field `{ "isVerified": true }`.
5. **Cross-user PII scrape**: `GET /volunteers_private/{otherVolId}` as a `volunteer` or `program_lead`.
6. **Volunteer self-verification**: `POST /attendance_entries/{id}` with `{ "status": "Verified" }` as a `volunteer`.
7. **Blanket attendance list**: `LIST /attendance_entries` as an unauthenticated user.
8. **Poisoned ID**: `PUT /volunteers/{1500_char_invalid_id}` with spaces and slashes.
9. **Foraged timestamp**: `POST /attendance_entries/{id}` with client-picked `createdAt` not matching `request.time`.
10. **Out-of-range hours**: `POST /attendance_entries/{id}` with `{ "hours": 500 }`.
11. **Orphan RSVP**: `PUT /shifts/nonexistent-shift/rsvps/{uid}` where parent shift does not exist.
12. **Grant overwrite by volunteer**: `PATCH /grants/gr-01` by a user with `role: "volunteer"`.
