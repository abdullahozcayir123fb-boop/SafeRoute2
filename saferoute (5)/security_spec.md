# Firebase Security Specification (TDD SPEC)

## 1. Data Invariants
- An Emergency Contact or Trip Log cannot exist or be modified by anyone except the authenticated owning user (`request.auth.uid == userId`).
- Personally Identifiable Information (such as homeAddress, workAddress, email, emergencyPin) inside `UserSettings` MUST be strictly isolated and legible ONLY to the owner.
- Community reports can be upvoted by any registered user, but the primary description and type can be updated ONLY by the original reporter (`resource.data.ownerId`).
- Temporal integrity is strictly enforced: Creation and update events on the server MUST match the server's authoritative clock (`request.time`).

## 2. The "Dirty Dozen" Malicious Payloads (Failures Expected)
1. **Identity Spoofing on Create**: Attempting to upload another user's UID to another profile.
2. **PII Data Leak (Blanket Read)**: Attempting to query another user's private `UserSettings`.
3. **Ghost Field Update**: Injecting a custom permission field into our settings schema (e.g., `isAdmin: true`).
4. **ID Poisoning Attack**: Submitting a document with a massive size or malicious regex key.
5. **State Skipping**: Short-circuiting state checks.
6. **Denial of Wallet Recursion**: Forcing nested reads prior to basic authentication.
7. **Orphaned Writes**: Writing a report with a non-existent or spoofed owner ID.
8. **Temporal Deception**: Attempting to set an arbitrary past date as `createdAt`.
9. **Unauthenticated Upvote**: Altering safety upvotes without establishing authentication credentials.
10. **Malicious SafeSpot Injection**: Crafting a fake police node containing malware addresses or unvalidated characters.
11. **Negative Value Poisoning**: Updating the user's `safetyScoreRating` to a negative integer.
12. **System Overwrite**: Overwriting terminal trip log structures that have already been finalized.
