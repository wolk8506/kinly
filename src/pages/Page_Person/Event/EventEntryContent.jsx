import React from "react";
import { Typography, Box, Stack } from "@mui/material";
import { Link } from "react-router-dom";

import { alpha } from "@mui/material/styles";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";

import { ageAtEvent } from "../function/Function_ageAtEvent";
import PersonAvatar from "../../../components/PersonAvatar";
import ExternalEntityAvatar from "../../../components/ExternalEntityAvatar";
import {
  findPersonById,
  findExternalById,
  getExternalEntityLabel,
} from "../../../utils/externalEntities";

const labelOf = (p) =>
  [p.firstName, p.patronymic, p.lastName].filter(Boolean).join(" ") ||
  `ID ${p.id}`;

// Тело события без обёртки: используется и в списке-карточках,
// и в таймлайне правой панели страницы человека.
export default function EventEntryContent({
  ev,
  birthday,
  allPeople,
  allExternal,
  showParticipants = true,
}) {
  return (
    <Box sx={{ flex: 1 }}>
      {/* Заголовок: Тип и Дата в стиле "чипа" */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 0.5,
        }}
      >
        <Stack direction="row" spacing={1} sx={{
          alignItems: "center"
        }}>
          <Typography
            variant="body2"
            sx={{ fontWeight: 800, color: "text.primary" }}
          >
            {ev.type}
          </Typography>

          {ev.date && (
            <Typography
              variant="caption"
              sx={{
                bgcolor: (theme) =>
                  theme.palette.mode === "dark"
                    ? "rgba(255,255,255,0.08)"
                    : "rgba(0,0,0,0.05)",
                px: 1,
                py: 0.2,
                borderRadius: "6px",
                fontWeight: 700,
                color: "text.secondary",
                fontSize: "0.7rem",
                letterSpacing: "0.5px",
              }}
            >
              {ev.date}
            </Typography>
          )}
        </Stack>

        {/* Возраст (справа) */}
        {birthday && ev.date && (
          <Typography
            variant="caption"
            color="primary"
            sx={{
              fontWeight: 800,
              bgcolor: (theme) =>
                alpha(theme.palette.primary.main, 0.1),
              px: 0.8,
              borderRadius: "4px",
            }}
          >
            {ageAtEvent(birthday, ev.date)}
          </Typography>
        )}
      </Box>

      {/* Описание и доп. поля */}
      <Stack spacing={0.3}>
        {ev.description && (
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <Typography
              variant="body2"
              component="div"
              sx={{
                color: "text.primary",
                fontSize: "0.85rem",
              }}>
              {ev.description}
            </Typography>
          </Box>
        )}

        {(ev.place || ev.notes) && (
          <Typography
            variant="caption"
            component="div"
            sx={{
              color: "text.secondary",
              display: "flex",
              gap: 1.5,
            }}>
            {ev.place && (
              <Box
                component="span"
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.4,
                }}
              >
                <PlaceOutlinedIcon sx={{ fontSize: 14 }} />
                {ev.place}
              </Box>
            )}
            {ev.notes && (
              <Box
                component="span"
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.4,
                }}
              >
                <StickyNote2OutlinedIcon sx={{ fontSize: 14 }} />
                {ev.notes}
              </Box>
            )}
          </Typography>
        )}

        {showParticipants &&
          (ev.participants?.length > 0 ||
            ev.externalParticipants?.length > 0) && (
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 0.5,
              mt: 0.5,
            }}
          >
            {ev.participants?.map((pid) => {
              const p = findPersonById(allPeople, pid);
              return p ? (
                <Box
                  key={`p-${pid}`}
                  component={Link}
                  to={`/person/${p.id}`}
                  title={labelOf(p)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mt: 0.25,

                    bgcolor: (theme) =>
                      theme.palette.mode === "dark"
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(0,0,0,0.05)",

                    px: 1,
                    py: 0.2,
                    borderRadius: "999px",
                    fontWeight: 700,
                    color: "text.secondary",
                    fontSize: "0.7rem",
                    letterSpacing: "0.5px",
                    textDecoration: "none",
                  }}>
                  <PersonAvatar personId={p.id} size={22} />
                  <Typography
                    component="span"
                    variant="body2"
                    sx={{
                      ml: "12px",
                      color: "text.secondary",
                    }}>
                    {labelOf(p)}
                  </Typography>
                </Box>
              ) : null;
            })}
            {ev.externalParticipants?.map((eid) => {
              const entity = findExternalById(allExternal, eid);
              return entity ? (
                <Box
                  key={`e-${eid}`}
                  component={Link}
                  to={`/external?selected=${encodeURIComponent(entity.id)}`}
                  title={getExternalEntityLabel(entity)}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    mt: 0.25,

                    bgcolor: (theme) =>
                      alpha(theme.palette.secondary.main, 0.12),

                    px: 1,
                    py: 0.2,
                    borderRadius: "999px",
                    fontWeight: 700,
                    color: "text.secondary",
                    fontSize: "0.7rem",
                    letterSpacing: "0.5px",
                    textDecoration: "none",
                  }}>
                  <ExternalEntityAvatar
                    entityId={entity.id}
                    entity={entity}
                    size={22}
                  />
                  <Typography
                    component="span"
                    variant="body2"
                    sx={{
                      ml: "12px",
                      color: "text.secondary",
                    }}>
                    {getExternalEntityLabel(entity)}
                  </Typography>
                </Box>
              ) : (
                <Box
                  key={`e-${eid}`}
                  sx={{
                    px: 1,
                    py: 0.2,
                    borderRadius: "999px",
                    fontSize: "0.7rem",
                    color: "text.secondary",
                  }}
                >
                  {eid}
                </Box>
              );
            })}
          </Box>
        )}
      </Stack>
    </Box>
  );
}
