"use server";

import { revalidatePath } from "next/cache";
import { UnauthorizedError } from "@/core/domain/errors";
import type { ProbespielEventId, SoloId, StudySessionId, UserId } from "@/core/domain/ids";
import { isSoloStatus, type SoloStatus } from "@/core/domain/probespiel";
import {
  SupabaseProbespielRepository,
  type EventInput,
  type SoloInput,
} from "@/core/infrastructure/supabase/repositories/probespiel-repository";
import { createClient } from "@/core/infrastructure/supabase/server";

async function requireRepo() {
  const client = await createClient();
  const { data } = await client.auth.getClaims();
  const sub = data?.claims.sub;
  if (!sub) throw new UnauthorizedError();
  return { userId: sub as UserId, repo: new SupabaseProbespielRepository(client) };
}

function refresh() {
  revalidatePath("/probespiel", "layout");
  revalidatePath("/");
}

/** Recorta espacios y al máximo que admite la columna; vacío es null. */
function optional(value: string | null, max: number): string | null {
  return value?.trim().slice(0, max) || null;
}

function required(value: string, max: number): string {
  const text = optional(value, max);
  if (!text) throw new Error("Falta el nombre.");
  return text;
}

function cleanSolo(input: SoloInput): SoloInput {
  if (!isSoloStatus(input.status)) throw new Error("Estado no válido.");
  return {
    title: required(input.title, 200),
    composer: optional(input.composer, 200),
    section: optional(input.section, 200),
    notes: optional(input.notes, 10_000),
    status: input.status,
  };
}

function cleanEvent(input: EventInput): EventInput {
  return {
    name: required(input.name, 120),
    type: optional(input.type, 60),
    date: input.date || null,
    time: input.time || null,
    place: optional(input.place, 200),
    notes: optional(input.notes, 5000),
    notify: input.notify === true,
  };
}

export async function saveSolo(
  input: SoloInput,
  target: { soloId?: string; eventId?: string } = {},
) {
  const { userId, repo } = await requireRepo();
  const solo = cleanSolo(input);
  if (target.soloId) {
    await repo.updateSolo(target.soloId as SoloId, userId, solo);
  } else {
    const id = await repo.createSolo(userId, solo);
    if (target.eventId) await repo.addSolosToEvent(target.eventId as ProbespielEventId, [id]);
  }
  refresh();
}

export async function setSoloStatus(
  soloId: string,
  status: SoloStatus,
  /** A mitad de una sesión no hay que volver a pintar la pantalla. */
  { quiet = false }: { quiet?: boolean } = {},
) {
  const { userId, repo } = await requireRepo();
  if (!isSoloStatus(status)) throw new Error("Estado no válido.");
  await repo.updateSolo(soloId as SoloId, userId, { status });
  if (!quiet) refresh();
}

export async function deleteSolo(soloId: string) {
  const { userId, repo } = await requireRepo();
  await repo.deleteSolo(soloId as SoloId, userId);
  refresh();
}

/** En qué estado está el solo de la fase que acaba de terminar. */
export async function getSoloStatus(soloId: string): Promise<SoloStatus | null> {
  const { userId, repo } = await requireRepo();
  return repo.getSoloStatus(soloId as SoloId, userId);
}

export async function saveEvent(input: EventInput, eventId?: string): Promise<string> {
  const { userId, repo } = await requireRepo();
  const event = cleanEvent(input);
  let id = eventId as ProbespielEventId | undefined;
  if (id) await repo.updateEvent(id, userId, event);
  else id = await repo.createEvent(userId, event);
  refresh();
  return id;
}

export async function setEventFinished(eventId: string, finished: boolean) {
  const { userId, repo } = await requireRepo();
  await repo.setEventFinished(eventId as ProbespielEventId, userId, finished);
  refresh();
}

export async function deleteEvent(eventId: string) {
  const { userId, repo } = await requireRepo();
  await repo.deleteEvent(eventId as ProbespielEventId, userId);
  refresh();
}

export async function addSolosToEvent(eventId: string, soloIds: string[]) {
  const { repo } = await requireRepo();
  if (soloIds.length > 0) {
    await repo.addSolosToEvent(eventId as ProbespielEventId, soloIds as SoloId[]);
  }
  refresh();
}

export async function removeSoloFromEvent(eventId: string, soloId: string) {
  const { repo } = await requireRepo();
  await repo.removeSoloFromEvent(eventId as ProbespielEventId, soloId as SoloId);
  refresh();
}

export async function reorderEventSolos(eventId: string, soloIds: string[]) {
  const { repo } = await requireRepo();
  await repo.reorderEventSolos(eventId as ProbespielEventId, soloIds as SoloId[]);
  refresh();
}

function clampMinutes(minutes: number): number {
  return Math.min(1440, Math.max(1, Math.round(minutes)));
}

export async function saveMockAudition(
  results: { soloId: string; seconds: number; ok: boolean }[],
) {
  const { userId, repo } = await requireRepo();
  // Un solo borrado a mitad del simulacro no puede tirar los demás.
  const own = (await repo.keepOwnSolos(userId, results)).flatMap(({ soloId, seconds, ok }) =>
    soloId ? [{ soloId: soloId as SoloId, minutes: clampMinutes(seconds / 60), ok }] : [],
  );
  if (own.length > 0) await repo.saveMock(userId, own);
  refresh();
}

export async function saveStudy(
  input: { soloId: string; at: string; minutes: number | null; notes: string | null },
  studyId?: string,
) {
  const { userId, repo } = await requireRepo();
  const at = new Date(input.at);
  if (Number.isNaN(at.getTime())) throw new Error("Fecha no válida.");
  const minutes = input.minutes ? clampMinutes(input.minutes) : null;
  await repo.saveStudy(
    userId,
    { soloId: input.soloId as SoloId, at, minutes, notes: optional(input.notes, 5000) },
    studyId as StudySessionId | undefined,
  );
  refresh();
}

export async function deleteStudy(studyId: string) {
  const { userId, repo } = await requireRepo();
  await repo.deleteStudy(studyId as StudySessionId, userId);
  refresh();
}
