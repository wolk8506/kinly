import React, { useEffect, useState } from "react";
import {
  Avatar,
  Button,
  IconButton,
  Stack,
  Typography,
  CircularProgress,
  Box,
  Tabs,
  Tab,
} from "@mui/material";
import { useTheme, alpha } from "@mui/material/styles";
import { useNavigate, useSearchParams } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import PeopleAltRoundedIcon from "@mui/icons-material/PeopleAltRounded";
import TrashFillIcon from "../../components/svg/TrashFillIcon";
import { RowIcon } from "../Page_Settings/settingsUi";
import { PersonCard } from "./PersonCard";
import { ExternalEntityCard } from "../Page_External/ExternalEntityCard";
import { useNotificationStore } from "../../store/useNotificationStore";
import { usePeopleListStore } from "../../store/usePeopleListStore";
import { getExternalEntityLabel } from "../../utils/externalEntities";

export default function DeletedPeoplePage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab = ["external", "photos"].includes(tabParam) ? tabParam : "people";

  const refreshArchiveStatus = usePeopleListStore(
    (state) => state.refreshArchiveStatus,
  );
  const [archivedPeople, setArchivedPeople] = useState([]);
  const [archivedExternal, setArchivedExternal] = useState([]);
  const [archivedPhotos, setArchivedPhotos] = useState([]);
  const [allPeople, setAllPeople] = useState([]);
  const [allExternal, setAllExternal] = useState([]);
  const [loading, setLoading] = useState(true);
  const addNotification = useNotificationStore(
    (state) => state.addNotification,
  );

  const loadData = async () => {
    setLoading(true);
    const [people, external, trashedPhotos] = await Promise.all([
      window.peopleAPI.getAll(),
      window.externalAPI.getAll(),
      window.photoAPI.getTrashed(),
    ]);
    setAllPeople(people || []);
    setAllExternal(external || []);
    setArchivedPeople((people || []).filter((p) => p.archived));
    setArchivedExternal((external || []).filter((e) => e.archived));
    setArchivedPhotos(trashedPhotos || []);
    await refreshArchiveStatus();
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTabChange = (_, value) => {
    setSearchParams(value === "people" ? {} : { tab: value });
  };

  const handleRestorePerson = async (id) => {
    await window.peopleAPI.update(id, {
      archived: false,
      editedAt: new Date().toISOString(),
    });

    const restoredPerson = archivedPeople.find((p) => p.id === id);
    setArchivedPeople((prev) => prev.filter((p) => p.id !== id));
    await refreshArchiveStatus();

    const name =
      [restoredPerson?.firstName, restoredPerson?.lastName]
        .filter(Boolean)
        .join(" ") || `ID ${id}`;

    addNotification({
      timestamp: new Date().toISOString(),
      title: "Восстановление",
      message: `${name} успешно восстановлен в основное древо`,
      type: "success",
      category: "trash",
    });
  };

  const handleDeletePersonForever = async (id) => {
    if (!window.confirm("Удалить человека навсегда? Это действие необратимо."))
      return;

    const now = new Date().toISOString();
    let all = await window.peopleAPI.getAll();
    const person = all.find((p) => p.id === id);
    if (!person) return;

    if (person.father) {
      const father = all.find((p) => p.id === person.father);
      if (father) {
        father.children = (father.children || []).filter((cid) => cid !== id);
        father.editedAt = now;
      }
    }
    if (person.mother) {
      const mother = all.find((p) => p.id === person.mother);
      if (mother) {
        mother.children = (mother.children || []).filter((cid) => cid !== id);
        mother.editedAt = now;
      }
    }
    (person.children || []).forEach((cid) => {
      const child = all.find((p) => p.id === cid);
      if (child) {
        if (child.father === id) child.father = null;
        if (child.mother === id) child.mother = null;
        child.editedAt = now;
      }
    });
    (person.spouse || []).forEach((sid) => {
      const sp = all.find((p) => p.id === sid);
      if (sp) {
        sp.spouse = (sp.spouse || []).filter((s) => s !== id);
        sp.editedAt = now;
      }
    });
    (person.siblings || []).forEach((sid) => {
      const sib = all.find((p) => p.id === sid);
      if (sib) {
        sib.siblings = (sib.siblings || []).filter((s) => s !== id);
        sib.editedAt = now;
      }
    });

    await window.peopleAPI.saveAll(all);
    await window.peopleAPI.delete(id);

    setArchivedPeople((prev) => prev.filter((p) => p.id !== id));
    await refreshArchiveStatus();

    addNotification({
      timestamp: new Date().toISOString(),
      title: "Полное удаление",
      message: `Запись полностью удалена из базы`,
      type: "error",
      category: "trash",
    });
  };

  const handleRestoreExternal = async (id) => {
    await window.externalAPI.update(id, {
      archived: false,
      editedAt: new Date().toISOString(),
    });

    const restored = archivedExternal.find((e) => e.id === id);
    setArchivedExternal((prev) => prev.filter((e) => e.id !== id));
    await refreshArchiveStatus();

    addNotification({
      timestamp: new Date().toISOString(),
      title: "Восстановление",
      message: `«${getExternalEntityLabel(restored) || id}» возвращена в справочник`,
      type: "success",
      category: "trash",
      link: `/external?selected=${encodeURIComponent(id)}`,
    });
  };

  const handleDeleteExternalForever = async (id) => {
    if (
      !window.confirm(
        "Удалить запись справочника навсегда? Это действие необратимо.",
      )
    ) {
      return;
    }

    await window.externalAPI.delete(id);
    setArchivedExternal((prev) => prev.filter((e) => e.id !== id));
    await refreshArchiveStatus();

    addNotification({
      timestamp: new Date().toISOString(),
      title: "Полное удаление",
      message: "Запись справочника полностью удалена",
      type: "error",
      category: "trash",
    });
  };

  const handleRestorePhoto = async (photo) => {
    await window.photoAPI.restore(photo.owner, photo.id);
    setArchivedPhotos((prev) =>
      prev.filter((p) => String(p.id) !== String(photo.id)),
    );
    await refreshArchiveStatus();

    addNotification({
      timestamp: new Date().toISOString(),
      title: "Восстановление",
      message: `Фото «${photo.filename}» возвращено в галерею`,
      type: "success",
      category: "trash",
    });
  };

  const handleDeletePhotoForever = async (photo) => {
    if (
      !window.confirm(
        `Удалить фото «${photo.filename}» навсегда? Это действие необратимо.`,
      )
    ) {
      return;
    }

    await window.photoAPI.delete(photo.owner, photo.id);
    setArchivedPhotos((prev) =>
      prev.filter((p) => String(p.id) !== String(photo.id)),
    );
    await refreshArchiveStatus();

    addNotification({
      timestamp: new Date().toISOString(),
      title: "Полное удаление",
      message: "Фото полностью удалено",
      type: "error",
      category: "trash",
    });
  };

  const getPhotoOwnerLabel = (ownerId) => {
    const person = allPeople.find((p) => String(p.id) === String(ownerId));
    const name = person
      ? `${person.lastName || person.maidenName || ""} ${
          person.firstName || ""
        }`.trim()
      : "";
    return `${ownerId} :: ${name || "Неизвестно"}`;
  };

  const totalCount =
    archivedPeople.length + archivedExternal.length + archivedPhotos.length;

  if (loading) {
    return (
      <Stack
        sx={{
          alignItems: "center",
          justifyContent: "center",
          height: "60vh"
        }}>
        <CircularProgress />
      </Stack>
    );
  }

  if (totalCount === 0) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "calc(100vh - 80px)",
          px: 3,
          textAlign: "center",
          animation: "fadeIn 0.8s ease-out",
          "@keyframes fadeIn": {
            from: { opacity: 0, transform: "translateY(20px)" },
            to: { opacity: 1, transform: "translateY(0)" },
          },
        }}
      >
        <Box
          sx={{
            p: { xs: 4, md: 6 },
            maxWidth: 500,
            borderRadius: "24px",
            bgcolor: alpha(theme.palette.background.paper, 0.4),
            border: "1px solid",
            borderColor: "divider",
            backdropFilter: "blur(10px) saturate(150%)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          }}
        >
          <Stack spacing={3} sx={{
            alignItems: "center"
          }}>
            <Box sx={{ position: "relative" }}>
              <Box
                sx={{
                  position: "absolute",
                  inset: 0,
                  bgcolor: theme.palette.success.main,
                  filter: "blur(25px)",
                  opacity: 0.15,
                  borderRadius: "50%",
                }}
              />
              <Avatar
                sx={{
                  width: 100,
                  height: 100,
                  border: "4px solid",
                  borderColor: "background.paper",
                  boxShadow: theme.shadows[4],
                  bgcolor: alpha(theme.palette.success.main, 0.12),
                  color: "success.main",
                }}
              >
                <TrashFillIcon sx={{ fontSize: 48 }} />
              </Avatar>
            </Box>

            <Box>
              <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
                Корзина пуста
              </Typography>
              <Typography
                variant="body1"
                sx={{ color: "text.secondary", maxWidth: 360, mx: "auto" }}
              >
                Здесь временно хранятся люди, записи справочника и фото,
                которые вы переместили из основных списков.
              </Typography>
            </Box>

            <Button
              onClick={() => navigate("/")}
              variant="contained"
              size="large"
              startIcon={<PeopleAltRoundedIcon />}
              sx={{
                height: 32,
                borderRadius: "999px",
                px: 2,
                py: 0,
                textTransform: "none",
                fontSize: "0.8125rem",
                lineHeight: 1.2,
                fontWeight: 700,
                boxShadow: "0 4px 14px 0 rgba(0,118,255,0.39)",
                "& .MuiButton-startIcon": {
                  mr: 0.5,
                  ml: 0,
                  "& > *:nth-of-type(1)": { fontSize: 16 },
                },
              }}
            >
              К людям
            </Button>
          </Stack>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 1, md: 3 } }}>
      <Box
        sx={{
          px: 2,
          pt: 2,
          pb: 1.5,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
        }}
      >
        <IconButton
          size="small"
          onClick={() => navigate("/")}
          aria-label="Назад"
          sx={{ ml: -0.75, mr: -0.5, color: "text.secondary" }}
        >
          <ArrowBackIcon sx={{ fontSize: 20 }} />
        </IconButton>
        <RowIcon bg="red">
          <TrashFillIcon sx={{ fontSize: 18 }} />
        </RowIcon>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" noWrap sx={{
            fontWeight: 700
          }}>
            Корзина ({totalCount})
          </Typography>
          <Typography
            variant="caption"
            noWrap
            sx={{
              color: "text.secondary",
              display: "block"
            }}>
            Удалённые люди, записи справочника и фото
          </Typography>
        </Box>
      </Box>

      <Tabs
        value={tab}
        onChange={handleTabChange}
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="people" label={`Люди (${archivedPeople.length})`} />
        <Tab
          value="external"
          label={`Справочник (${archivedExternal.length})`}
        />
        <Tab value="photos" label={`Фото (${archivedPhotos.length})`} />
      </Tabs>

      {tab === "people" && (
        <>
          {archivedPeople.length === 0 ? (
            <EmptyTabMessage text="В корзине нет удалённых людей." />
          ) : (
            <Stack spacing={2}>
              {archivedPeople.map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  isArchived
                  onRestore={handleRestorePerson}
                  onDeleteForever={handleDeletePersonForever}
                />
              ))}
            </Stack>
          )}
        </>
      )}

      {tab === "external" && (
        <>
          {archivedExternal.length === 0 ? (
            <EmptyTabMessage text="В корзине нет записей справочника." />
          ) : (
            <Stack spacing={2}>
              {archivedExternal.map((entity) => (
                <ExternalEntityCard
                  key={entity.id}
                  entity={entity}
                  allPeople={allPeople}
                  allExternal={allExternal}
                  isArchived
                  onRestore={handleRestoreExternal}
                  onDeleteForever={handleDeleteExternalForever}
                />
              ))}
            </Stack>
          )}
        </>
      )}

      {tab === "photos" && (
        <>
          {archivedPhotos.length === 0 ? (
            <EmptyTabMessage text="В корзине нет удалённых фото." />
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fill, minmax(180px, 1fr))",
                gap: 2,
              }}
            >
              {archivedPhotos.map((photo) => (
                <TrashPhotoCard
                  key={`${photo.owner}-${photo.id}`}
                  photo={photo}
                  ownerLabel={getPhotoOwnerLabel(photo.owner)}
                  onRestore={handleRestorePhoto}
                  onDeleteForever={handleDeletePhotoForever}
                />
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

function TrashPhotoCard({ photo, ownerLabel, onRestore, onDeleteForever }) {
  const theme = useTheme();
  const [thumb, setThumb] = useState(null);

  useEffect(() => {
    let alive = true;
    window.photoAPI
      .getPath(photo.owner, photo.filename, "thumbs")
      .then((p) => {
        if (alive && p) setThumb(p);
      });
    return () => {
      alive = false;
    };
  }, [photo.owner, photo.filename]);

  return (
    <Box
      sx={{
        borderRadius: "16px",
        overflow: "hidden",
        border: "1px solid",
        borderColor: "divider",
        bgcolor: alpha(theme.palette.background.paper, 0.4),
        backdropFilter: "blur(10px) saturate(150%)",
      }}
    >
      <Box
        sx={{
          aspectRatio: "4 / 3",
          bgcolor: "action.hover",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {thumb ? (
          <Box
            component="img"
            src={thumb}
            alt={photo.filename}
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <CircularProgress size={20} />
        )}
      </Box>
      <Box sx={{ p: 1.5 }}>
        <Typography
          variant="body2"
          noWrap
          title={photo.filename}
          sx={{ fontWeight: 700 }}
        >
          {photo.filename}
        </Typography>
        <Typography
          variant="caption"
          noWrap
          title={ownerLabel}
          sx={{ color: "text.secondary", display: "block" }}
        >
          {ownerLabel}
        </Typography>
        {photo.datePhoto && (
          <Typography
            variant="caption"
            sx={{ color: "text.secondary", display: "block" }}
          >
            {photo.datePhoto}
          </Typography>
        )}
        <Stack spacing={1} sx={{ mt: 1 }}>
          <Button
            size="small"
            color="success"
            onClick={() => onRestore(photo)}
            sx={{
              width: "100%",
              borderRadius: "10px",
              fontWeight: 700,
              textTransform: "none",
              fontSize: "0.75rem",
            }}
          >
            Восстановить
          </Button>
          <Button
            size="small"
            color="error"
            onClick={() => onDeleteForever(photo)}
            sx={{
              width: "100%",
              borderRadius: "10px",
              fontWeight: 700,
              textTransform: "none",
              fontSize: "0.75rem",
            }}
          >
            Удалить
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}

function EmptyTabMessage({ text }) {
  return (
    <Box
      sx={{
        py: 6,
        textAlign: "center",
        color: "text.secondary",
        border: "1px dashed",
        borderColor: "divider",
        borderRadius: 3,
      }}
    >
      <DeleteOutlineOutlinedIcon sx={{ fontSize: 40, opacity: 0.35, mb: 1 }} />
      <Typography variant="body2">{text}</Typography>
    </Box>
  );
}
