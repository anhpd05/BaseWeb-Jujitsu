"use client";

import { Fragment, useState } from "react";
import { Badge, Icon, IconButton, type BadgeTone } from "@/components/ui";
import { EventPickerModal, EventStatusBadge, useCurrentEvent } from "@/features/events";

/** Breadcrumbs + current event picker + notifications. */
export function Topbar({ crumbs, showEvent, forClub, note }: { crumbs: string[]; showEvent: boolean; forClub?: boolean; note?: { label: string; tone: BadgeTone } }) {
  const { event } = useCurrentEvent({ forClub });
  const [picking, setPicking] = useState(false);

  return (
    <div className="topbar">
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {i > 0 && <span className="sep" />}
              <span className={i === crumbs.length - 1 ? "c last" : "c"}>{c}</span>
            </span>
          </Fragment>
        ))}
      </div>
      <div className="row" style={{ gap: 10 }}>
        {showEvent && event && (
          <button type="button" className="evpick" onClick={() => setPicking(true)} title="Đổi giải đang làm việc">
            <span style={{ color: "var(--gold)", display: "flex" }}>
              <Icon name="trophySm" />
            </span>
            <span className="nm">{event.name}</span>
            <EventStatusBadge status={event.status} />
            <span className="sw">Đổi giải</span>
          </button>
        )}
        {note && <Badge tone={note.tone} style={{ padding: "6px 10px" }}>{note.label}</Badge>}
        <IconButton icon="bell" label="Thông báo (chưa có trung tâm thông báo)" size={36} style={{ position: "relative" }} />
      </div>
      <EventPickerModal open={picking} onClose={() => setPicking(false)} forClub={forClub} />
    </div>
  );
}
