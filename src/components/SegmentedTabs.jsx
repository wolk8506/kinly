import React from "react";
import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { CountBadge } from "../pages/Page_Settings/settingsUi";

// Сегмент-переключатель вкладок в стиле правой панели главной страницы
// (InspectorPanel / FamilyInspector): пилюля с иконками и подписями.
export default function SegmentedTabs({ tabs, value, onChange }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  return (
    <Box
      sx={{
        flexGrow: 1,
        display: "flex",
        borderRadius: "12px",
        bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
        border: "1px solid",
        borderColor: isDark
          ? "rgba(255,255,255,0.08)"
          : "rgba(0,0,0,0.06)",
        p: "3px",
        gap: "4px",
      }}
    >
      {tabs.map((t) => {
        const Icon = t.icon;
        const selected = value === t.id;
        return (
          <Box
            key={t.id}
            onClick={() => onChange(t.id)}
            title={t.label}
            sx={{
              flexGrow: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.75,
              height: 24,
              minHeight: 24,
              py: 0,
              px: 1,
              borderRadius: "8px",
              cursor: "pointer",
              color: selected ? "text.primary" : "text.secondary",
              bgcolor: selected
                ? isDark
                  ? "rgba(255,255,255,0.14)"
                  : "background.paper"
                : "transparent",
              border: "1px solid",
              borderColor: selected
                ? isDark
                  ? "rgba(255,255,255,0.14)"
                  : "rgba(0,0,0,0.1)"
                : isDark
                  ? "rgba(255,255,255,0.08)"
                  : "rgba(0,0,0,0.06)",
              boxShadow: selected
                ? isDark
                  ? "0 1px 2px rgba(0,0,0,0.35)"
                  : "0 1px 2px rgba(0,0,0,0.12)"
                : "none",
              fontSize: "0.78rem",
              fontWeight: selected ? 700 : 500,
              "&:hover": selected
                ? undefined
                : {
                    bgcolor: isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(0,0,0,0.04)",
                  },
            }}
          >
            {Icon && <Icon sx={{ fontSize: 16 }} />}
            {t.label}
            {t.count != null && t.count > 0 && <CountBadge value={t.count} />}
          </Box>
        );
      })}
    </Box>
  );
}
