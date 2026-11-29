import React from "react";
import { Typography, IconButton, Box, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import BloodtypeIcon from "@mui/icons-material/Bloodtype";
import VisibilityIcon from "@mui/icons-material/Visibility";
import InfoIcon from "@mui/icons-material/Info";
import FlagIcon from "@mui/icons-material/Flag";
import PublicIcon from "@mui/icons-material/Public";
import ColorLensIcon from "@mui/icons-material/ColorLens";
import PhoneIcon from "@mui/icons-material/Phone";
import EmailIcon from "@mui/icons-material/Email";
import FaceIcon from "@mui/icons-material/Face";

import BoyIcon from '@mui/icons-material/Boy';
import MonitorWeightIcon from '@mui/icons-material/MonitorWeight';
import HeightIcon from '@mui/icons-material/Height';
import nationalities from "./nationalities.json";

import {
  groupSx,
  RowIcon,
  RowDivider,
  SettingsRow,
  sectionLabelSx,
} from "../../Page_Settings/settingsUi";

// Категории фактов — как секции в PersonSummary на странице «Семьи».
const CATEGORIES = [
  {
    id: "appearance",
    title: "Внешность",
    types: ["Рост", "Вес", "Цвет волос", "Цвет глаз", "Цвет кожи", "Физическое описание"],
  },
  {
    id: "origin",
    title: "Происхождение",
    types: ["Национальность", "Народность"],
  },
  {
    id: "contacts",
    title: "Контакты",
    types: ["Email", "Номер телефона"],
  },
];

const KNOWN_TYPES = new Set(CATEGORIES.flatMap((c) => c.types));

function getIcon(type) {
  switch (type) {
    case "Рост":
      return <HeightIcon sx={{ fontSize: 18 }} />;
    case "Вес":
      return <MonitorWeightIcon sx={{ fontSize: 18 }} />;
    case "Группа крови":
      return <BloodtypeIcon sx={{ fontSize: 18 }} />;
    case "Народность":
      return <PublicIcon sx={{ fontSize: 18 }} />;
    case "Национальность":
      return <FlagIcon sx={{ fontSize: 18 }} />;
    case "Физическое описание":
      return <BoyIcon sx={{ fontSize: 18 }} />;
    case "Цвет волос":
      return <FaceIcon sx={{ fontSize: 18 }} />;
    case "Цвет глаз":
      return <VisibilityIcon sx={{ fontSize: 18 }} />;
    case "Цвет кожи":
      return <ColorLensIcon sx={{ fontSize: 18 }} />;
    case "Email":
      return <EmailIcon sx={{ fontSize: 18 }} />;
    case "Номер телефона":
      return <PhoneIcon sx={{ fontSize: 18 }} />;
    default:
      return <InfoIcon sx={{ fontSize: 18 }} />;
  }
}

function pluralFacts(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "факт";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "факта";
  return "фактов";
}

function getValue(type, value, person) {
  switch (type) {
    case "Рост":
      return value + " см";

    case "Национальность": {
      const entry = nationalities.find((n) => n.country === value);
      return entry?.[person.gender] ?? value ?? null;
    }

    default:
      return value;
  }
}

function Section({ title, children }) {
  return (
    <Box>
      <Typography sx={sectionLabelSx}>{title}</Typography>
      <Box sx={groupSx}>
        <Stack divider={<RowDivider />}>{children}</Stack>
      </Box>
    </Box>
  );
}

export default function PersonFacts({ person, facts = [], onAdd, onEdit }) {
  // Группируем с сохранением исходного индекса — он нужен для onEdit.
  const sections = CATEGORIES.map((cat) => ({
    ...cat,
    items: facts
      .map((fact, index) => ({ fact, index }))
      .filter(({ fact }) => cat.types.includes(fact.type)),
  })).filter((cat) => cat.items.length > 0);

  const otherItems = facts
    .map((fact, index) => ({ fact, index }))
    .filter(({ fact }) => !KNOWN_TYPES.has(fact.type));

  if (otherItems.length > 0) {
    sections.push({ id: "other", title: "Прочее", items: otherItems });
  }

  return (
    <Box
      sx={{
        position: "relative",
        height: "100%",
        overflowY: "auto",
        pb: 2,
      }}
    >
      {/* Фоновая иконка раздела */}
      <InfoOutlinedIcon
        sx={{
          position: "absolute",
          bottom: -10,
          right: -10,
          fontSize: "150px",
          color: "secondary.main",
          opacity: 0.03,
          pointerEvents: "none",
        }}
      />

      {/* Шапка раздела: иконка размером с аватар, название и количество */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", px: 0.5, pt: 0.5 }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            color: "secondary.main",
          }}
        >
          <InfoOutlinedIcon sx={{ fontSize: 56 }} />
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            sx={{
              fontSize: 16,
              fontWeight: 700,
              lineHeight: 1.25,
              letterSpacing: "-0.015em",
            }}
          >
            Факты
          </Typography>
          <Typography
            noWrap
            sx={{ fontSize: 11.5, color: "text.secondary", lineHeight: 1.4 }}
          >
            {facts.length} {pluralFacts(facts.length)}
          </Typography>
        </Box>
        {onAdd && (
          <IconButton
            onClick={onAdd}
            size="small"
            title="Добавить факт"
            sx={{ color: "secondary.main" }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>

      <Stack spacing={2} sx={{ mt: 2 }}>
        {sections.map(({ id, title, items }) => (
          <Section key={id} title={title}>
            {items.map(({ fact, index }) => (
              <SettingsRow
                key={index}
                icon={<RowIcon bg="indigo">{getIcon(fact.type)}</RowIcon>}
                title={fact.type}
                subtitle={getValue(fact.type, fact.value, person)}
                multiline
                subtitleLines={3}
                onClick={onEdit ? () => onEdit(index) : undefined}
                trailing={
                  onEdit ? (
                    <EditIcon sx={{ fontSize: 16, color: "text.disabled" }} />
                  ) : undefined
                }
              />
            ))}
          </Section>
        ))}

        {facts.length === 0 && (
          <Box sx={groupSx}>
            <SettingsRow
              icon={
                <RowIcon bg="gray">
                  <InfoOutlinedIcon sx={{ fontSize: 18 }} />
                </RowIcon>
              }
              title="Фактов пока нет"
              subtitle="Добавьте первый факт о человеке."
              multiline
            />
          </Box>
        )}
      </Stack>
    </Box>
  );
}
