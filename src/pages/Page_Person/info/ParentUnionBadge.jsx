import React, { useEffect, useMemo, useState } from "react";
import { Box } from "@mui/material";

import WeddingRingsIcon from "../../../components/svg/WeddingRingsIcon";
import DivorceIcon from "../../../components/svg/DivorceIcon";
import UnionEventsPopover from "./UnionEventsPopover";
import {
  MARRIAGE_TYPES,
  DIVORCE_TYPES,
  collectUnionEvents,
  sortUnionEvents,
} from "../function/Function_unionEvents";

// Бейдж на соединительной линии между карточками родителей:
// кольца — в браке, перечёркнутые кольца — в разводе.
export default function ParentUnionBadge({ father, mother, allPeople }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [allExternal, setAllExternal] = useState([]);

  useEffect(() => {
    window.externalAPI?.getAll().then((data) => setAllExternal(data || []));
  }, []);

  const sortedEvents = useMemo(
    () => sortUnionEvents(collectUnionEvents(father, mother)),
    [father, mother],
  );

  if (sortedEvents.length === 0) return null;

  const last = sortedEvents[sortedEvents.length - 1];
  const divorced = DIVORCE_TYPES.has(last.ev.type);
  const hasMarriage = sortedEvents.some(({ ev }) => MARRIAGE_TYPES.has(ev.type));
  const hasDivorce = sortedEvents.some(({ ev }) => DIVORCE_TYPES.has(ev.type));
  const UnionIcon = divorced ? DivorceIcon : WeddingRingsIcon;
  const title =
    hasMarriage && hasDivorce
      ? "Брак и развод"
      : hasDivorce
        ? "Развод"
        : "Брак";

  return (
    <>
      {/* Box вместо IconButton: у IconButton ховер-подложка
          полупрозрачная и сквозь неё видна линия связи */}
      <Box
        component="button"
        type="button"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        title={title}
        sx={{
          position: "absolute",
          top: 31,
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 30,
          height: 30,
          borderRadius: "50%",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 0,
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
          zIndex: 1,
          "&:hover": { borderColor: "primary.main" },
        }}
      >
        <UnionIcon
          sx={{
            fontSize: 18,
            color: divorced ? "error.main" : "primary.main",
          }}
        />
      </Box>

      <UnionEventsPopover
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        sortedEvents={sortedEvents}
        allPeople={allPeople}
        allExternal={allExternal}
      />
    </>
  );
}
