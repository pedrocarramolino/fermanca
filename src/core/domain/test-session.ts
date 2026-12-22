import type { CategoryId, SessionBlockId, SessionId, UserId } from "@/core/domain/ids";
import type { Session, SessionBlock } from "@/core/domain/session";

/** Sesión de ejemplo para los tests: solo hace falta decir lo que importa. */
export function testSession(
  startedAt: string,
  minutes = 30,
  overrides: Partial<Session> = {},
): Session {
  return {
    id: `session-${startedAt}` as SessionId,
    ownerId: "owner" as UserId,
    templateId: null,
    status: "completed",
    plannedDurationSeconds: minutes * 60,
    actualDurationSeconds: minutes * 60,
    startedAt: new Date(startedAt),
    endedAt: null,
    finalNote: null,
    blocks: [],
    linkedSessionId: null,
    linkedSessionPeerUsername: null,
    ...overrides,
  };
}

export function testBlock(categoryId: string, minutes: number, name = categoryId): SessionBlock {
  return {
    id: `block-${categoryId}-${minutes}` as SessionBlockId,
    sessionId: "session" as SessionId,
    categoryId: categoryId as CategoryId,
    soloId: null,
    name,
    color: "#000000",
    position: 0,
    plannedDurationSeconds: minutes * 60,
    actualDurationSeconds: minutes * 60,
    status: "completed",
    startedAt: null,
    endedAt: null,
    note: null,
    pausedRemainingSeconds: null,
  };
}
