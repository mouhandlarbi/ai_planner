"use client";

import { Pencil } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { blockStyle } from "@/lib/block-colors";
import {
  blocksForDate,
  formatTimeFr,
  getZonedNow,
  minutesFromTime,
  timeFromMinutes,
  weekKeys,
  weekdayFromDateKey,
  type ClockParts,
} from "@/lib/time";
import { DAY_SHORT, type FixedBlock } from "@/lib/types";
import { cn } from "@/lib/utils";

const DAY_HOUR_HEIGHT = 48;
const WEEK_HEIGHT = 600;

function hourRange(starts: number[], ends: number[]) {
  const minStart = starts.length > 0 ? Math.min(...starts) : 6 * 60;
  const maxEnd = ends.length > 0 ? Math.max(...ends) : 23 * 60;
  const start = Math.max(0, Math.min(6 * 60, Math.floor(minStart / 60) * 60));
  const end = Math.min(24 * 60, Math.max(23 * 60, Math.ceil(maxEnd / 60) * 60));
  return { start, end, total: Math.max(60, end - start) };
}

function hoursOf(start: number, end: number) {
  const hours: number[] = [];
  for (let minute = start; minute <= end; minute += 60) hours.push(minute);
  return hours;
}

function BlockButton({
  block,
  top,
  height,
  left = 0,
  right = 0,
  compact = false,
  onEdit,
}: {
  block: FixedBlock;
  top: number;
  height: number;
  left?: number;
  right?: number;
  compact?: boolean;
  onEdit: (block: FixedBlock) => void;
}) {
  const style = blockStyle(block.color);
  const dense = height < (compact ? 40 : 46);
  return (
    <button
      type="button"
      title={`${block.title} · ${block.startTime}–${block.endTime}`}
      onClick={() => onEdit(block)}
      style={{ top, height, left, right }}
      className={cn(
        "group absolute z-[5] overflow-hidden rounded-sm border-l-[3px] text-left transition-shadow hover:z-20 hover:shadow-[0_12px_26px_-16px_rgba(27,37,35,0.55)]",
        style.soft,
        style.border,
        compact ? "px-1.5" : "px-2.5",
        dense
          ? "flex items-center gap-1.5 px-1.5"
          : compact
            ? "py-1"
            : "py-1.5",
      )}
    >
      {dense ? (
        <>
          <span
            className={cn(
              "min-w-0 truncate font-medium text-ink",
              compact ? "text-[10.5px] leading-none" : "text-[12.5px]",
            )}
          >
            {block.title}
          </span>
          {!compact ? (
            <span className="shrink-0 font-mono text-[10.5px] tabular text-ink-2">
              {block.startTime}–{block.endTime}
            </span>
          ) : null}
        </>
      ) : (
        <>
          <span
            className={cn(
              "block truncate font-semibold leading-snug text-ink",
              compact ? "text-[11.5px]" : "text-[13.5px]",
            )}
          >
            {block.title}
          </span>
          <span
            className={cn(
              "mt-0.5 block truncate font-mono tabular text-ink-2",
              compact ? "text-[10px]" : "text-[11px]",
            )}
          >
            {formatTimeFr(block.startTime)} – {formatTimeFr(block.endTime)}
            {compact ? "" : block.isRecurring ? "" : " · ponctuel"}
          </span>
          {!compact && height >= 76 ? (
            <span className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-ink-2/80 opacity-0 transition-opacity group-hover:opacity-100">
              <Pencil size={11} /> Modifier
            </span>
          ) : null}
        </>
      )}
    </button>
  );
}

export function Timeline({
  view,
  blocks,
  now,
  timezone,
  onEdit,
}: {
  view: "day" | "week";
  blocks: FixedBlock[];
  now: ClockParts;
  timezone: string;
  onEdit: (block: FixedBlock) => void;
}) {
  const [liveNow, setLiveNow] = useState<ClockParts>(now);

  useEffect(() => {
    const tick = () => setLiveNow(getZonedNow(timezone));
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  const nowMinutes = liveNow.hour * 60 + liveNow.minute;

  const day = useMemo(() => {
    const dayBlocks = blocksForDate(blocks, liveNow.dateKey);
    const starts = dayBlocks.map((block) => minutesFromTime(block.startTime));
    const ends = dayBlocks.map((block) => minutesFromTime(block.endTime));
    const range = hourRange(starts, ends);
    const totalHeight = (range.total / 60) * DAY_HOUR_HEIGHT;
    const position = (minutes: number) =>
      ((Math.min(Math.max(minutes, range.start), range.end) - range.start) / 60) *
      DAY_HOUR_HEIGHT;
    return { dayBlocks, range, totalHeight, position };
  }, [blocks, liveNow.dateKey]);

  const week = useMemo(() => {
    const keys = weekKeys(liveNow.dateKey);
    const all = keys.flatMap((key) => blocksForDate(blocks, key));
    const starts = all.map((block) => minutesFromTime(block.startTime));
    const ends = all.map((block) => minutesFromTime(block.endTime));
    const range = hourRange(starts, ends);
    const position = (minutes: number) =>
      ((Math.min(Math.max(minutes, range.start), range.end) - range.start) /
        range.total) *
      WEEK_HEIGHT;
    const height = (start: number, end: number) =>
      Math.max(20, ((end - start) / range.total) * WEEK_HEIGHT - 3);
    return { keys, all, range, position, height };
  }, [blocks, liveNow.dateKey]);

  if (view === "day") {
    const { dayBlocks, range, totalHeight, position } = day;
    const hours = hoursOf(range.start, range.end);
    const showNow = nowMinutes >= range.start && nowMinutes <= range.end;

    return (
      <div className="px-3 pb-4 pt-4 sm:px-5">
        <div className="relative" style={{ height: totalHeight + 12 }}>
          {hours.map((minute) => (
            <div key={minute}>
              <div
                className="pointer-events-none absolute left-[52px] right-0 border-t border-line/80"
                style={{ top: position(minute) + 6 }}
              />
              <div
                className="pointer-events-none absolute left-0 w-[42px] text-right font-mono text-[10.5px] tabular text-muted"
                style={{ top: position(minute) + 6, transform: "translateY(-50%)" }}
              >
                {formatTimeFr(timeFromMinutes(minute))}
              </div>
            </div>
          ))}

          {dayBlocks.map((block) => {
            const start = minutesFromTime(block.startTime);
            const end = minutesFromTime(block.endTime);
            const top = position(start) + 8;
            const height = Math.max(26, position(end) - position(start) - 4);
            return (
              <BlockButton
                key={block.id}
                block={block}
                top={top}
                height={height}
                left={58}
                right={4}
                onEdit={onEdit}
              />
            );
          })}

          {showNow ? (
            <div
              className="pointer-events-none absolute left-[52px] right-0 z-10"
              style={{ top: position(nowMinutes) + 6 }}
            >
              <div className="h-px w-full bg-signal" />
              <div className="absolute -left-[6px] top-1/2 size-[7px] -translate-y-1/2 rounded-full bg-signal ring-2 ring-surface" />
              <div className="absolute -left-[52px] -top-2 w-[42px] rounded-[4px] bg-signal px-1 py-0.5 text-center font-mono text-[10px] font-semibold leading-none text-white">
                {liveNow.timeKey}
              </div>
            </div>
          ) : null}

          {dayBlocks.length === 0 ? (
            <div className="absolute inset-x-0 top-[26%] z-10 mx-auto w-[min(300px,82%)] rounded-md border border-dashed border-line-strong bg-surface/95 px-4 py-3.5 text-center">
              <p className="text-[13px] font-medium text-ink">
                Aucun bloc fixe aujourd&apos;hui.
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                Toute la journée t&apos;appartient. Ajoute un engagement s&apos;il
                y en a un.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const { keys, all, range, position, height } = week;
  const hours = hoursOf(range.start, range.end);
  const showNow =
    keys.includes(liveNow.dateKey) &&
    nowMinutes >= range.start &&
    nowMinutes <= range.end;

  return (
    <div className="overflow-x-auto px-3 pb-4 pt-4 sm:px-5">
      <div className="min-w-[520px]">
        <div className="flex">
          <div className="w-[46px] shrink-0" />
          <div className="grid flex-1 grid-cols-7">
            {keys.map((key) => {
              const weekday = weekdayFromDateKey(key);
              const isToday = key === liveNow.dateKey;
              return (
                <div key={key} className="pb-2.5 text-center">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    {DAY_SHORT[weekday]}
                  </div>
                  <div
                    className={cn(
                      "mx-auto mt-1 grid size-7 place-items-center rounded-full font-display text-[15px] font-semibold",
                      isToday ? "bg-ink text-[#f4f6f0]" : "text-ink",
                    )}
                  >
                    {Number(key.slice(8, 10))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex" style={{ height: WEEK_HEIGHT }}>
          <div className="relative w-[46px] shrink-0">
            {hours.map((minute) => (
              <div
                key={minute}
                className="absolute right-2 -translate-y-1/2 font-mono text-[10px] tabular text-muted"
                style={{ top: position(minute) }}
              >
                {formatTimeFr(timeFromMinutes(minute))}
              </div>
            ))}
            {showNow ? (
              <div
                className="absolute right-1 z-10 -translate-y-1/2 rounded-[4px] bg-signal px-1 py-0.5 font-mono text-[9.5px] font-semibold leading-none text-white"
                style={{ top: position(nowMinutes) }}
              >
                {liveNow.timeKey}
              </div>
            ) : null}
          </div>

          <div className="relative grid flex-1 grid-cols-7 border-t border-line/80">
            <div className="pointer-events-none absolute inset-0">
              {hours.map((minute) => (
                <div
                  key={minute}
                  className="absolute inset-x-0 border-t border-line/70"
                  style={{ top: position(minute) }}
                />
              ))}
            </div>

            {keys.map((key) => {
              const dayBlocks = blocksForDate(blocks, key);
              const isToday = key === liveNow.dateKey;
              return (
                <div
                  key={key}
                  className={cn(
                    "relative border-l border-line/70 first:border-l-0",
                    isToday && "bg-ink/[0.025]",
                  )}
                >
                  {dayBlocks.map((block) => {
                    const start = minutesFromTime(block.startTime);
                    const end = minutesFromTime(block.endTime);
                    return (
                      <BlockButton
                        key={block.id}
                        block={block}
                        top={position(start) + 2}
                        height={height(start, end)}
                        left={3}
                        right={3}
                        compact
                        onEdit={onEdit}
                      />
                    );
                  })}
                </div>
              );
            })}

            {showNow ? (
              <div
                className="pointer-events-none absolute inset-x-0 z-10 h-px bg-signal"
                style={{ top: position(nowMinutes) }}
              >
                <div className="absolute -left-[3px] top-1/2 size-[7px] -translate-y-1/2 rounded-full bg-signal" />
              </div>
            ) : null}

            {all.length === 0 ? (
              <div className="pointer-events-none absolute inset-x-0 top-[36%] z-10 mx-auto w-[min(320px,80%)] rounded-md border border-dashed border-line-strong bg-surface/95 px-4 py-3.5 text-center">
                <p className="text-[13px] font-medium text-ink">
                  Semaine sans bloc fixe.
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">
                  Tes journées sont libres : le coach en tiendra compte.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
