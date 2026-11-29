import React, { useState, useEffect, useId } from "react";
import {
  Dialog,
  Stack,
  FormControlLabel,
  Checkbox,
  Box,
  Fade,
  Typography,
  alpha,
} from "@mui/material";
import { motion } from "framer-motion";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import HistoryIcon from "@mui/icons-material/History";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import { DatePicker, TimePicker } from "@mui/x-date-pickers";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import DialogActionButton, {
  DialogActionsBar,
} from "./Dialog/DialogActionButton";
import { glassPaperSx, glassBackdropSx } from "./Dialog/glassDialog";

dayjs.locale("ru");

const pickerFieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    bgcolor: "background.paper",
  },
};

export default function CustomDatePickerDialog({
  open,
  onClose,
  initialDate,
  onSave,
  format = "DD.MM.YYYY",
  showTime = false,
}) {
  // --- ТВОИ СОСТОЯНИЯ ---
  const [tab, setTab] = useState(0);
  const segThumbId = useId();
  const [fullDate, setFullDate] = useState(null);
  const [time, setTime] = useState(null);
  const [monthYear, setMonthYear] = useState(null);
  const [year, setYear] = useState(null);
  const [unknown, setUnknown] = useState(false);

  // --- ТВОЯ ЛОГИКА РАЗБОРА (useEffect) ---
  useEffect(() => {
    if (!initialDate) return;

    if (initialDate === "неизвестно") {
      setTab(3);
      setUnknown(true);
      return;
    }

    const [datePart, timePart] = initialDate.split(" ");

    if (
      /^\d{4}-\d{2}-\d{2}$/.test(datePart) ||
      /^\d{2}\.\d{2}\.\d{4}$/.test(datePart)
    ) {
      setTab(0);
      const parsed = dayjs(datePart, format);
      setFullDate(parsed);
      setMonthYear(parsed.startOf("month"));
      setYear(parsed.startOf("year"));
      if (showTime && timePart) {
        setTime(dayjs(timePart, "HH:mm"));
      }
    } else if (
      /^\d{4}-\d{2}$/.test(datePart) ||
      /^\d{2}\.\d{4}$/.test(datePart)
    ) {
      setTab(1);
      const parsed = dayjs(
        datePart,
        format === "YYYY-MM-DD" ? "YYYY-MM" : "MM.YYYY",
      );
      setMonthYear(parsed);
      setYear(parsed.startOf("year"));
    } else if (/^\d{4}$/.test(datePart)) {
      setTab(2);
      const parsed = dayjs(datePart, "YYYY");
      setYear(parsed);
      setMonthYear(parsed.startOf("year"));
      setFullDate(parsed.startOf("year"));
    }
  }, [initialDate, format, showTime]);

  // --- ТВОЯ ЛОГИКА ПЕРЕКЛЮЧЕНИЯ ТАБОВ ---
  const handleTabChange = (event, newTab) => {
    setTab(newTab);
    if (newTab !== 3) setUnknown(false);

    if (newTab === 0 && !fullDate) {
      if (monthYear) setFullDate(monthYear.startOf("month"));
      else if (year) setFullDate(year.startOf("year"));
    }
    if (newTab === 1 && !monthYear) {
      if (fullDate) setMonthYear(fullDate.startOf("month"));
      else if (year) setMonthYear(year.startOf("year"));
    }
    if (newTab === 2 && !year) {
      if (fullDate) setYear(fullDate.startOf("year"));
      else if (monthYear) setYear(monthYear.startOf("year"));
    }
  };

  // --- ТВОЯ ЛОГИКА СБОРКИ РЕЗУЛЬТАТА ---
  const handleSave = () => {
    let result = "";
    if (tab === 3 && unknown) {
      result = "неизвестно";
    } else if (tab === 0 && fullDate) {
      result = fullDate.format(format);
      if (showTime && time) {
        result += ` ${time.format("HH:mm")}`;
      }
    } else if (tab === 1 && monthYear) {
      result =
        format === "YYYY-MM-DD"
          ? monthYear.format("YYYY-MM")
          : monthYear.format("MM.YYYY");
    } else if (tab === 2 && year) {
      result = year.format("YYYY");
    }
    onSave?.(result);
    onClose?.();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      transitionDuration={{ enter: 180, exit: 140 }}
      slotProps={{
        backdrop: { sx: glassBackdropSx },
        paper: {
          sx: (t) => ({
            ...glassPaperSx(t),
            width: 440,
            maxWidth: "94vw",
            overflow: "hidden",
          }),
        }
      }}
    >
      <Box sx={{ p: 3, pb: 1.5 }}>
        <Typography
          variant="h6"
          sx={{ textAlign: "center", fontWeight: 700, mb: 2.5 }}
        >
          Указать дату
        </Typography>

        <Box
          sx={(t) => {
            const isDark = t.palette.mode === "dark";
            return {
              mb: 2.5,
              display: "flex",
              p: "4px",
              borderRadius: "999px",
              border: "1px solid",
              borderColor: isDark
                ? alpha(t.palette.common.white, 0.1)
                : alpha(t.palette.common.black, 0.08),
              // Трек как у lg-segmented: тинт на светлой, стекло на тёмной
              bgcolor: isDark
                ? alpha(t.palette.common.white, 0.08)
                : alpha(t.palette.common.black, 0.08),
            };
          }}
        >
          {[
            { icon: <EventAvailableIcon sx={{ fontSize: 18 }} />, label: "Полная" },
            { icon: <CalendarMonthIcon sx={{ fontSize: 18 }} />, label: "Месяц" },
            { icon: <HistoryIcon sx={{ fontSize: 18 }} />, label: "Год" },
            { icon: <HelpOutlineOutlinedIcon sx={{ fontSize: 18 }} />, label: "Прочее" },
          ].map((item, idx) => {
            const selected = tab === idx;
            return (
              <Box
                key={item.label}
                component="button"
                type="button"
                onClick={() => handleTabChange(null, idx)}
                sx={(t) => {
                  const isDark = t.palette.mode === "dark";
                  return {
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 0.25,
                    py: 0.75,
                    px: 0.5,
                    border: 0,
                    borderRadius: "999px",
                    bgcolor: "transparent",
                    cursor: "pointer",
                    font: "inherit",
                    fontSize: "0.75rem",
                    fontWeight: selected ? 600 : 500,
                    lineHeight: 1.2,
                    color: selected ? "text.primary" : "text.secondary",
                    position: "relative",
                    isolation: "isolate",
                    transition: "color 200ms ease",
                    "&:hover": {
                      color: "text.primary",
                    },
                    "& svg": { fontSize: 18 },
                  };
                }}
              >
                {selected && (
                  <Box
                    component={motion.span}
                    layoutId={segThumbId}
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    sx={(t) => {
                      const isDark = t.palette.mode === "dark";
                      return {
                        position: "absolute",
                        inset: 0,
                        borderRadius: "999px",
                        zIndex: -1,
                        bgcolor: isDark
                          ? "rgba(235,235,245,0.3)"
                          : t.palette.common.white,
                        boxShadow: isDark
                          ? "0 1px 3px rgba(0,0,0,0.3)"
                          : "0 1px 3px rgba(0,0,0,0.12), 0 0 0 0.5px rgba(0,0,0,0.04)",
                      };
                    }}
                  />
                )}
                {item.icon}
                {item.label}
              </Box>
            );
          })}
        </Box>

        <Box
          sx={{
            p: 2,
            borderRadius: "16px",
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "action.hover",
            minHeight: 140,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Stack spacing={2}>
          {tab === 0 && (
            <Fade in={tab === 0}>
              <Stack spacing={2}>
                <DatePicker
                  label="Число, месяц, год"
                  value={fullDate}
                  onChange={(newVal) => setFullDate(newVal)}
                  format={format}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: "small",
                      sx: pickerFieldSx,
                    },
                  }}
                />
                {showTime && (
                  <TimePicker
                    label="Точное время"
                    value={time}
                    onChange={(newVal) => setTime(newVal)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: "small",
                        sx: pickerFieldSx,
                      },
                    }}
                  />
                )}
              </Stack>
            </Fade>
          )}

          {tab === 1 && (
            <Fade in={tab === 1}>
              <Box>
                <DatePicker
                  views={["year", "month"]}
                  label="Месяц и год"
                  value={monthYear}
                  onChange={(newVal) => setMonthYear(newVal)}
                  format={format === "YYYY-MM-DD" ? "YYYY-MM" : "MM.YYYY"}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: "small",
                      sx: pickerFieldSx,
                    },
                  }}
                />
              </Box>
            </Fade>
          )}

          {tab === 2 && (
            <Fade in={tab === 2}>
              <Box>
                <DatePicker
                  views={["year"]}
                  label="Укажите год"
                  value={year}
                  onChange={(newVal) => setYear(newVal)}
                  format="YYYY"
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      size: "small",
                      sx: pickerFieldSx,
                    },
                  }}
                />
              </Box>
            </Fade>
          )}

          {tab === 3 && (
            <Fade in={tab === 3}>
              <FormControlLabel
                sx={{
                  ml: 0,
                  p: 1.5,
                  width: "100%",
                  borderRadius: "12px",
                  border: "1px solid",
                  borderColor: unknown ? "primary.main" : "transparent",
                  bgcolor: unknown ? "action.selected" : "transparent",
                  transition: "background-color .2s, border-color .2s",
                }}
                control={
                  <Checkbox
                    checked={unknown}
                    onChange={(e) => setUnknown(e.target.checked)}
                  />
                }
                label={
                  <Typography variant="body2" sx={{
                    fontWeight: 500
                  }}>
                    Дата полностью неизвестна
                  </Typography>
                }
              />
            </Fade>
          )}
          </Stack>
        </Box>
      </Box>

      <DialogActionsBar>
        <DialogActionButton onClick={onClose}>Отмена</DialogActionButton>
        <DialogActionButton tone="primary" onClick={handleSave}>
          Сохранить
        </DialogActionButton>
      </DialogActionsBar>
    </Dialog>
  );
}

/*
ПРИМЕР ИСПОЛЬЗОВАНИЯ

import CustomDatePickerDialog from "./CustomDatePickerDialog";

const [date, setDate] = useState("");
const [datePickerOpen, setDatePickerOpen] = useState(false);

<TextField
  label="Дата"
  value={date}
  onClick={() => setDatePickerOpen(true)}
  size="small"
  fullWidth
  placeholder="ДД.ММ.ГГГГ / ММ.ГГГГ / ГГГГ"
  slotProps={{ input: { readOnly: true } }}
/>

<CustomDatePickerDialog
  open={datePickerOpen}
  onClose={() => setDatePickerOpen(false)}
  initialDate={date}
  format="DD.MM.YYYY"   // или "YYYY-MM-DD"
  showTime={true}       // включить выбор времени
  onSave={(newDate) => {
    setDate(newDate);
    setDatePickerOpen(false);
  }}
/>

*/
