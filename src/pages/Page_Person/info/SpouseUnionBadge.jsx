import React, { useEffect, useMemo, useRef, useState } from "react";
import { Box, Chip } from "@mui/material";
import WeddingRingsIcon from "../../../components/svg/WeddingRingsIcon";

import UnionEventsPopover from "./UnionEventsPopover";
import {
  MARRIAGE_TYPES,
  DIVORCE_TYPES,
  collectUnionEvents,
  sortUnionEvents,
  dedupeKey,
  parseEventDate,
} from "../function/Function_unionEvents";

// Овал с информацией о союзе внутри карточки человека
// (перед аватаркой): иконка + «N-й брак/развод».
export default function SpouseUnionBadge({
  personA,
  personB,
  allPeople,
  ordinal: ordinalProp = null,
  popoverAlign = "center", // "left" | "right" | "center"
}) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [openUp, setOpenUp] = useState(false);
  const [allExternal, setAllExternal] = useState([]);
  const [tipInset, setTipInset] = useState(24);
  const markerRef = useRef(null);
  // Сдвиг окна от овала: левый брак — на 50px влево,
  // правый — на 50px вправо. Якорим к невидимому маркеру.
  const shiftX =
    popoverAlign === "left" ? -50 : popoverAlign === "right" ? 50 : 0;

  useEffect(() => {
    window.externalAPI?.getAll().then((data) => setAllExternal(data || []));
  }, []);

  const sortedEvents = useMemo(
    () => sortUnionEvents(collectUnionEvents(personA, personB)),
    [personA, personB],
  );

  // Овал показываем всегда — не зависимо от наличия событий.
  const last = sortedEvents[sortedEvents.length - 1];
  const divorced = last ? DIVORCE_TYPES.has(last.ev.type) : false;

  // Номер брака — индекс колонки супруга (передаётся снаружи);
  // фолбэк — по хронологии браков владельца страницы.
  let ordinal = ordinalProp;
  if (ordinal == null) {
    const coupleMarriages = sortedEvents.filter(({ ev }) =>
      MARRIAGE_TYPES.has(ev.type),
    );
    const typeNameOf = (ev) =>
      typeof ev.type === "object" ? ev.type?.name : ev.type;
    const ownerId = String(personB?.id);
    const marriageMap = new Map();
    const addMarriage = (ev) => {
      const type = typeNameOf(ev);
      if (!MARRIAGE_TYPES.has(type)) return;
      const normalized = { ...ev, type };
      marriageMap.set(dedupeKey(normalized), normalized);
    };
    (personB?.events || []).forEach(addMarriage);
    (allPeople || []).forEach((q) => {
      if (String(q.id) === ownerId) return;
      (q.events || []).forEach((ev) => {
        const parts = (ev.participants || []).map(String);
        if (parts.includes(ownerId)) addMarriage(ev);
      });
    });
    const marriageTimeline = [...marriageMap.values()].sort((a, b) => {
      const da = parseEventDate(a.date);
      const db = parseEventDate(b.date);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return da - db;
    });
    const coupleKeys = new Set(coupleMarriages.map((c) => dedupeKey(c.ev)));
    ordinal = Math.max(coupleMarriages.length, 1);
    for (let i = marriageTimeline.length - 1; i >= 0; i--) {
      if (coupleKeys.has(dedupeKey(marriageTimeline[i]))) {
        ordinal = i + 1;
        break;
      }
    }
  }

  const handleClick = (e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    // Поповер открываем вниз, если под иконкой хватает места,
    // иначе — вверх.
    setOpenUp(window.innerHeight - rect.bottom < 320);
    // Хвостик поповера — из центра чипа: 50px сдвиг окна + половина ширины чипа.
    setTipInset(shiftX !== 0 ? 50 + rect.width / 2 : rect.width / 2);
    setAnchorEl(
      shiftX !== 0 && markerRef.current ? markerRef.current : e.currentTarget,
    );
  };

  return (
    <>
      <Box
        sx={{
          position: "absolute",
          top: -14,
          right: 16,
          zIndex: 1,
        }}
      >
        {shiftX !== 0 && (
          <Box
            ref={markerRef}
            sx={{
              position: "absolute",
              top: -12,
              left:
                popoverAlign === "left"
                  ? -50
                  : "calc(100% + 50px)",
              width: 0,
              height: 0,
            }}
          />
        )}
        <Chip
          icon={<WeddingRingsIcon sx={{ fontSize: 13 }} />}
          label={`${ordinal}-й брак`}
          size="small"
          variant="filled"
          onClick={handleClick}
          title={divorced ? "Развод" : "Брак"}
          sx={{
            boxShadow: 2,
            fontWeight: "bold",
            height: 18,
            fontSize: "0.68rem",
            cursor: "pointer",
            bgcolor: "background.paper",
            border: "1px solid",
            borderColor: "divider",
            color: "text.primary",
            "& .MuiChip-icon": {
              color: "text.secondary",
            },
            "&:hover": {
              bgcolor: (theme) =>
                theme.palette.mode === "dark"
                  ? theme.palette.grey[800]
                  : theme.palette.grey[200],
            },
            "& .MuiChip-label": {
              px: 0.8,
              fontSize: "inherit",
            },
          }}
        />
      </Box>

      <UnionEventsPopover
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        sortedEvents={sortedEvents}
        allPeople={allPeople}
        allExternal={allExternal}
        openUp={openUp}
        align={popoverAlign}
        tipInset={tipInset}
      />
    </>
  );
}
