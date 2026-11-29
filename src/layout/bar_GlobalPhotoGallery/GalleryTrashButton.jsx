import React from "react";
import { useNavigate } from "react-router-dom";
import { IconButton, Tooltip, Badge } from "@mui/material";
import ButtonConteiner from "../../components/ButtonConteiner";
import TrashFillIcon from "../../components/svg/TrashFillIcon";
import { usePeopleListStore } from "../../store/usePeopleListStore";

// Кнопка корзины в хедере фотогалереи — та же, что на главной и в
// справочнике: ведёт на /trash и показывает точку, если есть что восстанавливать.
export default function GalleryTrashButton() {
  const navigate = useNavigate();
  const trashHasItems = usePeopleListStore(
    (s) => s.hasArchived || s.hasArchivedExternal || s.hasArchivedPhotos,
  );

  return (
    <ButtonConteiner>
      <Tooltip title="Корзина">
        <IconButton
          onClick={() => navigate("/trash")}
          aria-label="Корзина"
          size="small"
          sx={{ color: "inherit", p: 0 }}
        >
          <Badge
            badgeContent={4}
            invisible={!trashHasItems}
            variant="dot"
            color="warning"
          >
            <TrashFillIcon color="inherit" sx={{ fontSize: 16 }} />
          </Badge>
        </IconButton>
      </Tooltip>
    </ButtonConteiner>
  );
}
