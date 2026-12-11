# Security Specification (`security_spec.md`)

## 1. Data Invariants
- `/users/{userId}` holds PII (`email`) and is readable/writable strictly by `request.auth.uid == userId`. Collection `list` is denied.
- `/directory/{elijahId}` stores non-PII routing handles (`elijahId`, `uid`, `displayName`) for P2P transfers; `list` is denied so callers must resolve exact IDs via `get`.
- `/wallets/{userId}` belongs to `userId`. Cross-user credits are permitted ONLY via atomic `existsAfter` / `getAfter` verification against a matching `/transfers/{transferId}` record created by `request.auth.uid`.
- `/transfers/{transferId}` is append-only (`update` and `delete` denied), readable only by `senderUid` or `recipientUid` (`request.auth.uid in resource.data.participants`).
- `/reels/{reelId}` list queries enforce `resource.data.visibility == 'public' || resource.data.authorUid == request.auth.uid`. Counter updates (`likesCount`, `commentsCount`, `sharesCount`) are isolated to single-field action branches and validated with `existsAfter` for likes.
- `/reels/{reelId}/likes/{likeUserId}` and `/reels/{reelId}/comments/{commentId}` enforce Master Gate parent `exists()` checks and `authorUid == request.auth.uid`.
- `/labWorkspaces/{workspaceId}` is private to `ownerUid == request.auth.uid` on `get`, `list`, `create`, `update`, and `delete`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read of `/users/alice` or `/reels/r1` -> `PERMISSION_DENIED`
2. Authenticated `alice` reading `/users/bob` -> `PERMISSION_DENIED`
3. Authenticated `alice` listing `/directory` to scrape handles -> `PERMISSION_DENIED`
4. Authenticated `alice` updating `/wallets/bob` directly without a `/transfers` record -> `PERMISSION_DENIED`
5. Authenticated `alice` creating `/wallets/bob` or inflating initial balance > 5000 -> `PERMISSION_DENIED`
6. Authenticated `alice` updating `/wallets/bob` with mismatched `amount` vs `/transfers/{id}` -> `PERMISSION_DENIED`
7. Authenticated `alice` mutating or deleting `/transfers/tx1` -> `PERMISSION_DENIED`
8. Authenticated `alice` creating `/reels/r1` with `authorUid: "bob"` or `likesCount: 999` -> `PERMISSION_DENIED`
9. Authenticated `alice` creating `/reels/r1` with shadow field `isFeatured: true` -> `PERMISSION_DENIED`
10. Authenticated `alice` updating `/reels/r1` `likesCount` by `+50` in one write -> `PERMISSION_DENIED`
11. Authenticated `alice` creating `/reels/nonexistent/comments/c1` -> `PERMISSION_DENIED`
12. Authenticated `alice` reading or listing `bob`'s `/labWorkspaces` -> `PERMISSION_DENIED`
