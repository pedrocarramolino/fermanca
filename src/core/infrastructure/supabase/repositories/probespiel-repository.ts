import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ProbespielEventId,
  SessionBlockId,
  SessionId,
  SoloId,
  StudySessionId,
  UserId,
} from "@/core/domain/ids";
import {
  isSoloStatus,
  type ProbespielEvent,
  type Solo,
  type SoloStatus,
  type StudyEntry,
} from "@/core/domain/probespiel";
import type { Database } from "@/core/infrastructure/supabase/database.types";

export type SoloInput = Omit<Solo, "id" | "updatedAt">;
export type EventInput = Omit<ProbespielEvent, "id" | "updatedAt" | "finished" | "soloIds">;
export interface StudyInput {
  soloId: SoloId;
  at: Date;
  minutes: number | null;
  notes: string | null;
}

type EventRow = Database["public"]["Tables"]["probespiel_events"]["Row"] & {
  probespiel_event_solos: { solo_id: string; position: number }[];
};

function eventToDomain(row: EventRow): ProbespielEvent {
  return {
    id: row.id as ProbespielEventId,
    name: row.name,
    type: row.type,
    date: row.event_date,
    time: row.event_time?.slice(0, 5) ?? null,
    place: row.place,
    notes: row.notes,
    finished: row.finished,
    notify: row.notify,
    soloIds: [...row.probespiel_event_solos]
      .sort((a, b) => a.position - b.position)
      .map((link) => link.solo_id as SoloId),
    updatedAt: new Date(row.updated_at),
  };
}

function eventColumns(input: EventInput) {
  return {
    name: input.name,
    type: input.type,
    event_date: input.date,
    event_time: input.time,
    place: input.place,
    notes: input.notes,
    notify: input.notify,
  };
}

/** Todo filtra por dueño además de lo que ya impone la RLS. */
export class SupabaseProbespielRepository {
  constructor(private readonly client: SupabaseClient<Database>) {}

  async listSolos(ownerId: UserId): Promise<Solo[]> {
    const { data, error } = await this.client
      .from("probespiel_solos")
      .select("*")
      .eq("owner_id", ownerId)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    return data.map((row) => ({
      id: row.id as SoloId,
      title: row.title,
      composer: row.composer,
      section: row.section,
      notes: row.notes,
      status: isSoloStatus(row.status) ? row.status : "pending",
      updatedAt: new Date(row.updated_at),
    }));
  }

  async getSoloStatus(id: SoloId, ownerId: UserId): Promise<SoloStatus | null> {
    const { data, error } = await this.client
      .from("probespiel_solos")
      .select("status")
      .eq("id", id)
      .eq("owner_id", ownerId)
      .maybeSingle();
    if (error) throw error;
    return data && isSoloStatus(data.status) ? data.status : null;
  }

  /** Quita el enlace a solos que ya no existen o no son de esta persona: un
   * borrador, una plantilla abierta o una invitación pueden llevar uno
   * borrado hace un momento, y guardar la fase fallaría. */
  async keepOwnSolos<T extends { soloId?: string | null }>(
    ownerId: UserId,
    blocks: T[],
  ): Promise<T[]> {
    const ids = [...new Set(blocks.flatMap((block) => block.soloId ?? []))];
    if (ids.length === 0) return blocks;
    const { data, error } = await this.client
      .from("probespiel_solos")
      .select("id")
      .eq("owner_id", ownerId)
      .in("id", ids);
    if (error) throw error;
    const own = new Set(data.map((row) => row.id));
    return blocks.map((block) =>
      block.soloId && !own.has(block.soloId) ? { ...block, soloId: null } : block,
    );
  }

  async listEvents(ownerId: UserId): Promise<ProbespielEvent[]> {
    const { data, error } = await this.client
      .from("probespiel_events")
      .select("*, probespiel_event_solos(solo_id, position)")
      .eq("owner_id", ownerId);
    if (error) throw error;
    return (data as EventRow[]).map(eventToDomain);
  }

  /** Lo practicado en Fermança y lo apuntado a mano, de más nuevo a más viejo. */
  async listStudy(ownerId: UserId, soloId?: SoloId): Promise<StudyEntry[]> {
    let blocks = this.client
      .from("session_blocks")
      .select(
        "id, session_id, solo_id, actual_duration_seconds, note, started_at, sessions!inner(owner_id, started_at)",
      )
      .eq("sessions.owner_id", ownerId)
      .not("solo_id", "is", null)
      .gt("actual_duration_seconds", 0)
      .order("started_at", { ascending: false });
    let manual = this.client
      .from("probespiel_study_sessions")
      .select("*")
      .eq("owner_id", ownerId)
      .order("studied_at", { ascending: false });
    if (soloId) {
      blocks = blocks.eq("solo_id", soloId);
      manual = manual.eq("solo_id", soloId);
    }
    const [blocksResult, manualResult] = await Promise.all([blocks, manual]);
    if (blocksResult.error) throw blocksResult.error;
    if (manualResult.error) throw manualResult.error;

    const entries: StudyEntry[] = [
      ...blocksResult.data.map((row) => ({
        source: "session" as const,
        id: row.id as SessionBlockId,
        sessionId: row.session_id as SessionId,
        soloId: row.solo_id as SoloId,
        at: new Date(row.started_at ?? row.sessions.started_at),
        minutes: Math.max(1, Math.round(row.actual_duration_seconds / 60)),
        notes: row.note,
      })),
      ...manualResult.data.map((row) => ({
        source: "manual" as const,
        id: row.id as StudySessionId,
        soloId: row.solo_id as SoloId,
        at: new Date(row.studied_at),
        minutes: row.minutes,
        notes: row.notes,
        mockOk: row.mock_ok,
      })),
    ];
    return entries.sort((a, b) => b.at.getTime() - a.at.getTime());
  }

  async createSolo(ownerId: UserId, input: SoloInput): Promise<SoloId> {
    const { data, error } = await this.client
      .from("probespiel_solos")
      .insert({ owner_id: ownerId, ...input })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as SoloId;
  }

  async updateSolo(id: SoloId, ownerId: UserId, changes: Partial<SoloInput>): Promise<void> {
    const { error } = await this.client
      .from("probespiel_solos")
      .update({ ...changes, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", ownerId);
    if (error) throw error;
  }

  async deleteSolo(id: SoloId, ownerId: UserId): Promise<void> {
    const { error } = await this.client
      .from("probespiel_solos")
      .delete()
      .eq("id", id)
      .eq("owner_id", ownerId);
    if (error) throw error;
  }

  async createEvent(ownerId: UserId, input: EventInput): Promise<ProbespielEventId> {
    const { data, error } = await this.client
      .from("probespiel_events")
      .insert({ owner_id: ownerId, ...eventColumns(input) })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as ProbespielEventId;
  }

  async updateEvent(id: ProbespielEventId, ownerId: UserId, input: EventInput): Promise<void> {
    const { error } = await this.client
      .from("probespiel_events")
      .update({ ...eventColumns(input), updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", ownerId);
    if (error) throw error;
  }

  async setEventFinished(id: ProbespielEventId, ownerId: UserId, finished: boolean): Promise<void> {
    const { error } = await this.client
      .from("probespiel_events")
      .update({ finished, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("owner_id", ownerId);
    if (error) throw error;
  }

  async deleteEvent(id: ProbespielEventId, ownerId: UserId): Promise<void> {
    const { error } = await this.client
      .from("probespiel_events")
      .delete()
      .eq("id", id)
      .eq("owner_id", ownerId);
    if (error) throw error;
  }

  /** Los añade al final del programa; los que ya estaban se quedan donde estaban. */
  async addSolosToEvent(eventId: ProbespielEventId, soloIds: SoloId[]): Promise<void> {
    const { data, error: readError } = await this.client
      .from("probespiel_event_solos")
      .select("position")
      .eq("event_id", eventId)
      .order("position", { ascending: false })
      .limit(1);
    if (readError) throw readError;
    const first = (data[0]?.position ?? -1) + 1;
    const { error } = await this.client.from("probespiel_event_solos").upsert(
      soloIds.map((soloId, index) => ({
        event_id: eventId,
        solo_id: soloId,
        position: first + index,
      })),
      { onConflict: "event_id,solo_id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }

  async removeSoloFromEvent(eventId: ProbespielEventId, soloId: SoloId): Promise<void> {
    const { error } = await this.client
      .from("probespiel_event_solos")
      .delete()
      .eq("event_id", eventId)
      .eq("solo_id", soloId);
    if (error) throw error;
  }

  async reorderEventSolos(eventId: ProbespielEventId, soloIds: SoloId[]): Promise<void> {
    if (soloIds.length === 0) return;
    const { error } = await this.client.from("probespiel_event_solos").upsert(
      soloIds.map((soloId, position) => ({ event_id: eventId, solo_id: soloId, position })),
      { onConflict: "event_id,solo_id" },
    );
    if (error) throw error;
  }

  async saveStudy(ownerId: UserId, input: StudyInput, id?: StudySessionId): Promise<void> {
    const columns = {
      solo_id: input.soloId,
      studied_at: input.at.toISOString(),
      minutes: input.minutes,
      notes: input.notes,
    };
    const table = this.client.from("probespiel_study_sessions");
    const { error } = id
      ? await table.update(columns).eq("id", id).eq("owner_id", ownerId)
      : await table.insert({ owner_id: ownerId, ...columns });
    if (error) throw error;
  }

  /** Apunta lo tocado en un simulacro y pasa a "repasar" lo que no salió. */
  async saveMock(
    ownerId: UserId,
    results: { soloId: SoloId; minutes: number; ok: boolean }[],
  ): Promise<void> {
    const toReview = results.filter((result) => !result.ok).map((result) => result.soloId);
    // Primero los estados: si lo siguiente falla y se reintenta, repetirlo
    // no cambia nada, y el historial no queda por duplicado.
    if (toReview.length > 0) {
      const { error } = await this.client
        .from("probespiel_solos")
        .update({ status: "review", updated_at: new Date().toISOString() })
        .in("id", toReview)
        .eq("owner_id", ownerId);
      if (error) throw error;
    }
    const { error } = await this.client.from("probespiel_study_sessions").insert(
      results.map((result) => ({
        owner_id: ownerId,
        solo_id: result.soloId,
        minutes: result.minutes,
        mock_ok: result.ok,
      })),
    );
    if (error) throw error;
  }

  async deleteStudy(id: StudySessionId, ownerId: UserId): Promise<void> {
    const { error } = await this.client
      .from("probespiel_study_sessions")
      .delete()
      .eq("id", id)
      .eq("owner_id", ownerId);
    if (error) throw error;
  }
}
