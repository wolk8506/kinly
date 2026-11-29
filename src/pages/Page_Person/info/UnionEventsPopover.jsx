import React, { useEffect } from "react";
import {
  Box,
  Popover,
  Stack,
  Divider,
  Typography,
} from "@mui/material";

import GlassBubbleLayers from "../../../components/GlassBubbleLayers";
import EventEntryContent from "../Event/EventEntryContent";

// Стеклянный поповер со списком событий союза (брак/развод).
// Размещение — под якорем; openUp переворачивает пузырь наверх.
export default function UnionEventsPopover({
  anchorEl,
  onClose,
  sortedEvents,
  allPeople,
  allExternal,
  openUp = false,
  align = "center", // "left" | "right" | "center" — горизонтальное выравнивание
  tipInset = 24, // отступ хвостика от ближнего края поповера
}) {
  const hasMarriage = sortedEvents.some(({ ev }) =>
    ["Брак", "Гражданский брак", "Религиозный брак"].includes(ev.type),
  );
  const hasDivorce = sortedEvents.some(({ ev }) => ev.type === "Развод");

  // Пока поповер открыт, клик «сквозь» него не должен проваливаться
  // в карточки людей (иначе закрытие окна ведёт на страницу человека).
  const open = Boolean(anchorEl);
  useEffect(() => {
    if (!open) return undefined;
    document.body.dataset.unionPopoverOpen = "1";
    return () => {
      // Удаляем с задержкой: клик, закрывший поповер, ещё в пути
      // до onClick карточки — флаг должен дожить до него.
      setTimeout(() => {
        delete document.body.dataset.unionPopoverOpen;
      }, 0);
    };
  }, [open]);
  const title =
    hasMarriage && hasDivorce
      ? "Брак и развод"
      : hasDivorce
        ? "Развод"
        : "Брак";

  return (
    <Popover
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: "top", horizontal: align }}
      transformOrigin={{
        vertical: openUp ? "bottom" : "top",
        horizontal: align,
      }}
      slotProps={{
        paper: {
          sx: {
            mt: 0,
            mb: 0,
            minWidth: 300,
            maxWidth: "calc(100vw - 24px)",
            borderRadius: 0,
            overflow: "visible",
            background: "none",
            backgroundImage: "none",
            boxShadow: "none",
            border: "none",
          },
        },
      }}
    >
      <GlassBubbleLayers
        tail={openUp ? "bottom" : "top"}
        tipX={align === "left" ? tipInset : undefined}
        tipFromRight={align === "right" ? tipInset : undefined}
      />
      <Box sx={{ position: "relative", zIndex: 1, px: 2, py: 1.5 }}>
        <Typography
          variant="overline"
          sx={{
            display: "block",
            color: "primary.main",
            fontWeight: 700,
            mb: 1,
          }}
        >
          {title}
        </Typography>
        {sortedEvents.length === 0 ? (
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Событий о браке пока нет
          </Typography>
        ) : (
        <Stack spacing={2}>
          {sortedEvents.map(({ ev, owner }, i) => (
            <Box key={i}>
              <EventEntryContent
                ev={ev}
                birthday={owner.birthday}
                allPeople={allPeople}
                allExternal={allExternal}
                showParticipants={false}
              />
              {i < sortedEvents.length - 1 && <Divider sx={{ mt: 2 }} />}
            </Box>
          ))}
        </Stack>
        )}
      </Box>
    </Popover>
  );
}
