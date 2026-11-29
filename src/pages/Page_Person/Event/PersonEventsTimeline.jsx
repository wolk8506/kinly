import React, { useEffect, useState } from "react";
import { IconButton, Box } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import StarIcon from "@mui/icons-material/Star";
import AddIcon from "@mui/icons-material/Add";
import EventIcon from "@mui/icons-material/Event";

import { alpha } from "@mui/material/styles";
import { EVENT_TYPES } from "./EventTypesList";
import EventEntryContent from "./EventEntryContent";

function parseDDMMYYYY(str) {
  if (!str) return null;
  const [day, month, year] = str.split(".");
  return new Date(Number(year), Number(month) - 1, Number(day));
}

// Левая «рельса» таймлайна: иконка типа события на вертикальной линии,
// контент справа. Сортировка как в списке — от старых к новым.
export default function PersonEventsTimeline({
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

  const sortedEvents = events
    .map((ev, i) => ({ ...ev, originalIndex: i }))
    .sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      const da = parseDDMMYYYY(a.date);
      const db = parseDDMMYYYY(b.date);
      return da - db;
    });

  const iconOf = (type) =>
    EVENT_TYPES.find((i) => i.name === type)?.icon || <EventIcon />;

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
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

      {/* ТАЙМЛАЙН */}
      <Box sx={{ flex: 1, overflowY: "auto", position: "relative" }}>
        <Box sx={{ px: 2, pt: 1.5, pb: 2 }}>
          {sortedEvents.map((ev, index) => (
              <Box
                key={index}
                sx={{
                  display: "flex",
                  position: "relative",
                  borderRadius: "8px",
                  "&:hover .edit-button, &:focus-within .edit-button": {
                    opacity: 1,
                    pointerEvents: "auto",
                  },
                }}
              >
                {/* Маркер: иконка типа события; под ней — сегмент линии
                    до следующего маркера (у последнего не рисуется). */}
                <Box
                  sx={{
                    width: 34,
                    flexShrink: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <Box
                    sx={{
                      height: 24,
                      mt: "-2px", // центр иконки по первой строке заголовка
                      display: "grid",
                      placeItems: "center",
                      color: "primary.main",
                      filter: (theme) =>
                        `drop-shadow(0 0 4px ${alpha(theme.palette.primary.main, 0.5)})`,
                      "& svg": { fontSize: 20 },
                    }}
                  >
                    {iconOf(ev.type)}
                  </Box>
                  {index < sortedEvents.length - 1 ? (
                    <Box
                      sx={{
                        flex: 1,
                        width: 2,
                        borderRadius: 1,
                        bgcolor: "divider",
                      }}
                    />
                  ) : (
                    onAdd && (
                      /* Пунктирный «хвост» от последнего события к «+» */
                      <Box
                        sx={{
                          flex: 1,
                          borderLeft: "2px dashed",
                          borderColor: "divider",
                        }}
                      />
                    )
                  )}
                </Box>

                {/* Контент: нижний паддинг — отступ до следующего события,
                    линия маркера дотягивается до низа строки. */}
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    position: "relative",
                    pb:
                      index === sortedEvents.length - 1 && !onAdd ? 0 : 3.5,
                    borderRadius: "8px",
                  }}
                >
                  <EventEntryContent
                    ev={ev}
                    birthday={birthday}
                    allPeople={allPeople}
                    allExternal={allExternal}
                  />
                </Box>

                {/* КНОПКА РЕДАКТИРОВАНИЯ (Появляется при наведении) */}
                <IconButton
                  className="edit-button"
                  size="small"
                  onClick={() => onEdit(ev.originalIndex)}
                  sx={{
                    position: "absolute",
                    right: 8,
                    bottom: 24,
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
            ))}

          {/* «+» в конце таймлайна: пунктир уже нарисован под последним
              событием, здесь только маркер и подпись. */}
          {onAdd && (
            <Box
              onClick={onAdd}
              sx={{
                display: "flex",
                position: "relative",
                borderRadius: "8px",
                cursor: "pointer",
                transition: "background-color 160ms ease-out",
                "&:hover .add-event-plus": {
                  borderColor: "primary.main",
                  color: "primary.main",
                },
                "&:hover .add-event-label": { color: "primary.main" },
              }}
            >
              <Box
                sx={{
                  width: 34,
                  flexShrink: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <Box
                  sx={{
                    height: 24,
                    mt: "-2px", // как у иконок событий — по первой строке текста
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Box
                    className="add-event-plus"
                    sx={{
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      border: "1.5px solid",
                      borderColor: "text.secondary",
                      color: "text.secondary",
                      display: "grid",
                      placeItems: "center",
                      transition:
                        "border-color 160ms ease-out, color 160ms ease-out",
                    }}
                  >
                    <AddIcon sx={{ fontSize: 13 }} />
                  </Box>
                </Box>
              </Box>

              <Box
                className="add-event-label"
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  alignItems: "center",
                  color: "text.secondary",
                  fontSize: "0.85rem",
                  fontWeight: 500,
                  transition: "color 160ms ease-out",
                }}
              >
                Добавить событие
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
