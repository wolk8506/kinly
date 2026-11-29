import React, { useEffect, useState } from "react";
import {
  Typography,
  IconButton,
  Box,
  List,
  ListItem,
  Stack,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import StarIcon from "@mui/icons-material/Star";
import EventIcon from "@mui/icons-material/Event";

import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";

import { EVENT_TYPES } from "./EventTypesList";
import EventEntryContent from "./EventEntryContent";
import { RowIcon, SettingsRow } from "../../../pages/Page_Settings/settingsUi";

export default function PersonEvents({
  birthday,
  events = [],
  onAdd,
  onEdit,
  allPeople,
}) {
  const [allExternal, setAllExternal] = useState([]);

  useEffect(() => {
    window.externalAPI?.getAll().then((data) => setAllExternal(data || []));
  }, []);

  function parseDDMMYYYY(str) {
    if (!str) return null;
    const [day, month, year] = str.split(".");
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const sortedEvents = events
    .map((ev, i) => ({ ...ev, originalIndex: i }))
    .sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      const da = parseDDMMYYYY(a.date);
      const db = parseDDMMYYYY(b.date);
      return da - db;
    });

  const visibleEvents = sortedEvents;

  return (
    <Box
      sx={{
        border: "solid 1px",
        borderColor: "divider",
        borderRadius: "12px",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
        bgcolor: "background.paper",
      }}
    >
      {/* ФОНОВАЯ ИКОНКА */}
      <StarIcon
        sx={{
          position: "absolute",
          bottom: -10,
          right: -10,
          fontSize: "150px",
          color: "primary.main",
          opacity: 0.03,
          pointerEvents: "none",
        }}
      />

      {/* ШАПКА */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: "12px 16px",
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: (theme) =>
            theme.palette.mode === "dark"
              ? "rgba(255,255,255,0.02)"
              : "rgba(0,0,0,0.01)",
        }}
      >
        <Stack direction="row" spacing={1} sx={{
          alignItems: "center"
        }}>
          <StarIcon sx={{ color: "primary.main", fontSize: 20 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            События ({sortedEvents.length})
          </Typography>
        </Stack>

        {onAdd && (
          <IconButton
            onClick={onAdd}
            size="small"
            sx={{ color: "primary.main" }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      {/* СПИСОК */}
      <Box sx={{ flex: 1, overflowY: "auto", position: "relative" }}>
        {visibleEvents.length === 0 ? (
          <Box sx={{ p: 1 }}>
            <SettingsRow
              icon={
                <RowIcon bg="gray">
                  <EventIcon sx={{ fontSize: 18 }} />
                </RowIcon>
              }
              title="Событий пока нет"
              subtitle="Добавьте первое событие в жизни человека."
              multiline
            />
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {visibleEvents.map((ev, index) => (
              <ListItem
                key={index}
                disablePadding
                divider={index !== visibleEvents.length - 1} // Разделитель между всеми, кроме последнего
                sx={{
                  // Стили для появления кнопки карандаша
                  "&:hover .edit-button": {
                    opacity: 1,
                    pointerEvents: "auto",
                  },
                  // Кнопка должна появляться и при переходе с клавиатуры.
                  "&:focus-within .edit-button": {
                    opacity: 1,
                    pointerEvents: "auto",
                  },
                  "&:hover": { bgcolor: "action.hover" },
                  transition: "background-color 160ms ease-out",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    width: "100%",
                    p: "10px 16px",
                    alignItems: "flex-start",
                    position: "relative",
                  }}
                >
                  {/* ИКОНКА ТИПА */}
                  <Box
                    sx={{
                      mr: 2,
                      display: "flex",
                      p: 0.8,
                      borderRadius: "8px",
                      bgcolor: (theme) =>
                        alpha(theme.palette.primary.main, 0.05),
                      color: "primary.main",
                      "& svg": { fontSize: 20 },
                    }}
                  >
                    {EVENT_TYPES.find((i) => i.name === ev.type)?.icon}
                  </Box>

                  {/* КОНТЕНТ */}
                  <EventEntryContent
                    ev={ev}
                    birthday={birthday}
                    allPeople={allPeople}
                    allExternal={allExternal}
                  />

                  {/* КНОПКА РЕДАКТИРОВАНИЯ (Появляется при наведении) */}
                  <IconButton
                    className="edit-button"
                    size="small"
                    onClick={() => onEdit(ev.originalIndex)}
                    sx={{
                      position: "absolute",
                      right: 8,
                      top: "50%",
                      transform: "translateY(-50%)",
                      opacity: 0,
                      pointerEvents: "none",
                      transition:
                        "opacity 160ms ease-out, background-color 160ms ease-out",
                      bgcolor: "background.paper",
                      boxShadow: 1,
                      "&:hover": { bgcolor: "primary.main", color: "white" },
                    }}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Box>
              </ListItem>
            ))}
          </List>
        )}
      </Box>
    </Box>
  );
}
