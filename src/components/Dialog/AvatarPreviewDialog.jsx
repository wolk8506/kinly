import React from "react";
import { Dialog, Box, Stack, IconButton, Tooltip } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";

const glassIconButtonSx = {
  width: 34,
  height: 34,
  borderRadius: "50%",
  color: "#fff",
  border: "1px solid rgba(255,255,255,0.22)",
  bgcolor: "rgba(20,20,20,0.55)",
  backdropFilter: "blur(3px) saturate(150%)",
  "&:hover": {
    borderColor: "rgba(255,255,255,0.36)",
    bgcolor: "rgba(20,20,20,0.75)",
  },
};

export default function AvatarPreviewDialog({
  open,
  onClose,
  imageUrl,
  alt,
  onEdit,
  editLabel = "Изменить аватарку",
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            borderRadius: 3,
            overflow: "visible",
            bgcolor: "#000",
            width: 600,
            maxWidth: "calc(100vw - 32px)",
            height: 600,
            maxHeight: "calc(100vh - 48px)",
            m: 0,
            position: "relative",
          },
        }
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "#000",
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{
            position: "absolute",
            top: 12,
            left: 12,
            zIndex: 2,
          }}
        >
          <Tooltip title="Закрыть">
            <IconButton
              size="small"
              onClick={onClose}
              aria-label="Закрыть"
              sx={glassIconButtonSx}
            >
              <CloseIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Stack>

        {typeof onEdit === "function" && (
          <Tooltip title={editLabel}>
            <IconButton
              size="small"
              onClick={onEdit}
              aria-label={editLabel}
              sx={{
                ...glassIconButtonSx,
                position: "absolute",
                top: 12,
                right: 12,
                zIndex: 2,
              }}
            >
              <EditIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        )}

        <Box
          component="img"
          src={imageUrl || undefined}
          alt={alt || "Аватар"}
          onError={(e) => {
            e.target.style.display = "none";
          }}
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
            borderRadius: 3,
          }}
        />
      </Box>
    </Dialog>
  );
}
