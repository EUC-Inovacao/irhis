/**
 * Keeps the raw sensor data of the last few recordings on the phone, so they
 * can be exported as a ZIP (same format as a Movella DOT export, readable by
 * app/io/zipReader.ts) and analysed again on a computer.
 *
 * Nothing leaves the phone unless someone exports it from the hidden
 * Recordings screen (long-press "About" in the profile). Only the last
 * MAX_RECORDINGS are kept; older ones are deleted automatically.
 */

import JSZip from "jszip";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import type { DeviceTag, FusionMeasurementData } from "./movellaBleService";
import { createCSVForSensor } from "./bleDataConverter";
import type { AnalysisResult } from "../types";

const MAX_RECORDINGS = 10;
const DIR = `${FileSystem.documentDirectory ?? ""}recordings/`;

export interface RecordingMeta {
  id: string;
  label: string;
  startTime: string;
  durationSec: number;
  sensors: number;
  samples: Record<string, number>;
  /** Repetitions counted live during the recording, per counting mode. */
  liveReps?: Record<string, number>;
  /** Short summary of the phone's analysis, for comparing later. */
  analysis?: {
    knee: { left?: { reps?: number; rom?: number }; right?: { reps?: number; rom?: number } };
    hip: { left?: { reps?: number; rom?: number }; right?: { reps?: number; rom?: number } };
    missingSensors?: string[];
  };
}

export interface SaveRecordingInput {
  label: string;
  startTime: Date;
  endTime?: Date | null;
  data: Map<string, FusionMeasurementData[]>;
  tags: Map<string, DeviceTag>;
  /** Per-sensor times (s) on the shared clock (clockSync.ts), when available. */
  alignedTimes?: Map<string, number[]>;
  liveReps?: Record<string, number>;
  result?: AnalysisResult | null;
}

function stamp(d: Date): string {
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function slug(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .toLowerCase()
      .slice(0, 30) || "recording"
  );
}

function summarise(result?: AnalysisResult | null): RecordingMeta["analysis"] {
  if (!result) return undefined;
  const side = (m?: { repetitions?: number; rom?: number }) =>
    m ? { reps: m.repetitions, rom: m.rom } : undefined;
  return {
    knee: { left: side(result.knee?.left), right: side(result.knee?.right) },
    hip: { left: side(result.hip?.left), right: side(result.hip?.right) },
    missingSensors: result.missingSensors,
  };
}

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
}

/** Save one recording as a ZIP plus a small JSON description. Never throws. */
export async function saveRecording(input: SaveRecordingInput): Promise<void> {
  try {
    if (!FileSystem.documentDirectory || input.data.size === 0) return;
    await ensureDir();

    const id = `${stamp(input.startTime)}_${slug(input.label)}`;
    const zip = new JSZip();
    const samples: Record<string, number> = {};

    for (const [sensorId, rows] of Array.from(input.data.entries())) {
      const tag = input.tags.get(sensorId);
      if (tag === undefined || rows.length === 0) continue;
      // Write times on the shared clock when available, so the files line up
      const shared = input.alignedTimes?.get(sensorId);
      const out =
        shared && shared.length === rows.length
          ? rows.map((r, i) => ({ ...r, SampleTimeFine: Math.round(shared[i] * 1e6) }))
          : rows;
      const tagNum = Number(tag);
      zip.file(`${tagNum}_${stamp(input.startTime)}.csv`, createCSVForSensor(tagNum, sensorId, out, input.startTime));
      samples[String(tagNum)] = rows.length;
    }
    if (Object.keys(samples).length === 0) return;

    // Length of the data itself when the shared clock is known, else start/stop times
    let seconds = 0;
    if (input.alignedTimes && input.alignedTimes.size > 0) {
      for (const times of Array.from(input.alignedTimes.values())) {
        if (times.length) seconds = Math.max(seconds, times[times.length - 1]);
      }
    } else {
      const end = input.endTime ?? new Date();
      seconds = (end.getTime() - input.startTime.getTime()) / 1000;
    }
    const meta: RecordingMeta = {
      id,
      label: input.label,
      startTime: input.startTime.toISOString(),
      durationSec: Math.max(0, Math.round(seconds * 10) / 10),
      sensors: Object.keys(samples).length,
      samples,
      liveReps: input.liveReps,
      analysis: summarise(input.result),
    };
    // meta.json is ignored by zipReader (it only reads .csv/.txt)
    zip.file("meta.json", JSON.stringify(meta, null, 2));

    const base64 = await zip.generateAsync({ type: "base64", compression: "DEFLATE" });
    await FileSystem.writeAsStringAsync(`${DIR}${id}.zip`, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    await FileSystem.writeAsStringAsync(`${DIR}${id}.json`, JSON.stringify(meta));
    await prune();
  } catch (error) {
    console.warn("[Recordings] Could not save recording:", error);
  }
}

/** Saved recordings, newest first. */
export async function listRecordings(): Promise<RecordingMeta[]> {
  try {
    if (!FileSystem.documentDirectory) return [];
    const info = await FileSystem.getInfoAsync(DIR);
    if (!info.exists) return [];
    const names = (await FileSystem.readDirectoryAsync(DIR)).filter((n) => n.endsWith(".json"));
    const metas: RecordingMeta[] = [];
    for (const name of names) {
      try {
        metas.push(JSON.parse(await FileSystem.readAsStringAsync(`${DIR}${name}`)));
      } catch {
        // skip unreadable entries
      }
    }
    return metas.sort((a, b) => b.id.localeCompare(a.id));
  } catch (error) {
    console.warn("[Recordings] Could not list recordings:", error);
    return [];
  }
}

/** Open the system share sheet for one recording's ZIP. */
export async function shareRecording(id: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this device");
  await Sharing.shareAsync(`${DIR}${id}.zip`, {
    mimeType: "application/zip",
    dialogTitle: id,
    UTI: "public.zip-archive",
  });
}

export async function deleteAllRecordings(): Promise<void> {
  await FileSystem.deleteAsync(DIR, { idempotent: true });
}

async function prune(): Promise<void> {
  const all = await listRecordings();
  for (const old of all.slice(MAX_RECORDINGS)) {
    await FileSystem.deleteAsync(`${DIR}${old.id}.zip`, { idempotent: true });
    await FileSystem.deleteAsync(`${DIR}${old.id}.json`, { idempotent: true });
  }
}
