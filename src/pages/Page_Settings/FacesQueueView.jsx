import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Stack,
  Typography,
  Box,
  CircularProgress,
  IconButton,
  Tooltip,
  Alert,
  Chip,
} from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FastForwardIcon from "@mui/icons-material/FastForward";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import FaceRetouchingNaturalIcon from "@mui/icons-material/FaceRetouchingNatural";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
const CHEVRON_PATHS = {
  left: "M3.0056 16.7939C3.1486 17.167 3.48635 17.4071 3.83637 17.4071C4.41641 17.4071 4.84521 16.9887 4.84521 16.4169C4.84521 16.1186 4.68784 15.7416 4.59046 15.493L1.64908 8.01178L1.64908 9.39536L4.59046 1.91629C4.68784 1.66556 4.84521 1.28027 4.84521 0.990251C4.84521 0.41845 4.41641 1.77636e-15 3.83637 1.77636e-15C3.48635 1.77636e-15 3.1486 0.240177 3.0056 0.623555L0.385288 7.2803C0.213345 7.72367 0 8.27477 0 8.70357C0 9.13237 0.213345 9.67523 0.385288 10.1268Z",
  right: "M1.83961 16.7939L4.45992 10.1268C4.63397 9.67523 4.84521 9.13237 4.84521 8.70357C4.84521 8.27477 4.63397 7.72367 4.45992 7.2803L1.83961 0.623555C1.69661 0.240177 1.36097 1.77636e-15 1.00884 1.77636e-15C0.428801 1.77636e-15 0 0.41845 0 0.990251C0 1.28027 0.159481 1.66556 0.256858 1.91629L3.19613 9.39536L3.19613 8.01178L0.256858 15.493C0.159481 15.7416 0 16.1186 0 16.4169C0 16.9887 0.428801 17.4071 1.00884 17.4071C1.36097 17.4071 1.69661 17.167 1.83961 16.7939Z",
};
import PhotoFaceOverlay from "../../components/PhotoFaceOverlay";
import FaceFramesHelpPopover from "../../components/FaceFramesHelpPopover";
import { PhotoFaceFormSection } from "../../components/PhotoFaceMarkupBlocks";
import AppButton from "../../components/AppButton";
import ButtonConteiner from "../../components/ButtonConteiner";
import {
  buildReviewQueue,
  buildNoFacesQueue,
  getPendingFaceIds,
  normalizeFaces,
  syncPeopleFromFaces,
  syncExternalPeopleFromFaces,
  faceNeedsReview,
  createDefaultFace,
} from "../../utils/photoFaces";
import { detectFacesFromImageUrl } from "../../services/faceDetection";
import {
  suggestPersonsFromFaceIndex,
  syncReferencesAfterPhotoSave,
} from "../../utils/faceIndex";
import { useFaceReviewStore } from "../../store/useFaceReviewStore";
import { useNotificationStore } from "../../store/useNotificationStore";

// Шеврон SF Symbols — inline SVG, наследует currentColor кнопки
function NavChevron({ direction }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 4.84521 17.4775"
      sx={{ width: 12, height: 20, display: "block", color: "inherit" }}
    >
      <path d={CHEVRON_PATHS[direction]} fill="currentColor" />
    </Box>
  );
}

async function persistPhotoFaces(
  currentItem,
  nextFaces,
  allPhotos,
  { dismissFromQueue = false } = {},
) {
  const normalized = normalizeFaces(nextFaces);
  const existing = allPhotos.find(
    (p) => p.id === currentItem.photoId && p.owner === currentItem.owner,
  );

  const updatedEntry = {
    ...existing,
    id: currentItem.photoId,
    filename: currentItem.filename,
    title: currentItem.title,
    owner: currentItem.owner,
    imageSize: currentItem.imageSize,
    faces: normalized,
    people: syncPeopleFromFaces(normalized, existing?.people || []),
    externalPeople: syncExternalPeopleFromFaces(
      normalized,
      existing?.externalPeople || [],
    ),
    faceScanNoFaces: dismissFromQueue
      ? false
      : normalized.length === 0
        ? existing?.faceScanNoFaces
        : false,
  };

  await window.photoAPI.addOrUpdateOwnerJson(currentItem.owner, updatedEntry);
  if (normalized.length > 0) {
    await syncReferencesAfterPhotoSave(
      { owner: currentItem.owner, id: currentItem.photoId },
      normalized,
    );
  }

  return updatedEntry;
}

export default function FacesQueueView({
  mode = "review",
  allPeople: allPeopleProp = [],
  onExit,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const isNoFaces = mode === "noFaces";

  const setPendingCount = useFaceReviewStore((s) => s.setPendingCount);
  const setNoFacesCount = useFaceReviewStore((s) => s.setNoFacesCount);
  const addNotification = useNotificationStore((s) => s.addNotification);

  const [allPeople, setAllPeople] = useState(allPeopleProp);
  const [allExternal, setAllExternal] = useState([]);
  const [allPhotos, setAllPhotos] = useState([]);
  const [queue, setQueue] = useState([]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [faceIndex, setFaceIndex] = useState(0);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [autoNextPhoto, setAutoNextPhoto] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  const [faceHelpAnchor, setFaceHelpAnchor] = useState(null);
  const previewFrameRef = useRef(null);
  const queueRef = useRef([]);
  const photoIndexRef = useRef(0);
  const persistDebounceRef = useRef(null);

  queueRef.current = queue;
  photoIndexRef.current = photoIndex;

  const currentItem = queue[photoIndex] || null;
  const currentFaces = currentItem?.faces || [];
  const allFaceIds = useMemo(
    () => currentFaces.map((f) => f.id),
    [currentFaces],
  );
  const currentFaceId = allFaceIds[faceIndex] ?? null;

  const syncCount = useCallback(
    (nextQueue) => {
      if (isNoFaces) {
        setNoFacesCount(nextQueue.length);
      } else {
        setPendingCount(
          nextQueue.reduce(
            (sum, item) => sum + item.pendingFaceIds.length,
            0,
          ),
        );
      }
    },
    [isNoFaces, setNoFacesCount, setPendingCount],
  );

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const photos = await window.photoAPI.getAllGlobal();
      setAllPhotos(photos);
      const nextQueue = isNoFaces
        ? buildNoFacesQueue(photos)
        : buildReviewQueue(photos);
      setQueue(nextQueue);
      setPhotoIndex(0);
      setFaceIndex(0);
      setDrawMode(false);
      syncCount(nextQueue);
    } finally {
      setLoading(false);
    }
  }, [isNoFaces, syncCount]);

  useEffect(() => {
    if (allPeopleProp.length === 0) {
      window.peopleAPI
        ?.getAll?.()
        .then(setAllPeople)
        .catch(() => {});
    } else {
      setAllPeople(allPeopleProp);
    }
    window.externalAPI
      ?.getAll?.()
      .then(setAllExternal)
      .catch(() => {});
    loadQueue();
  }, [allPeopleProp, loadQueue]);

  useEffect(() => {
    if (!currentItem) {
      setPreviewUrl(null);
      return;
    }

    let cancelled = false;
    window.photoAPI
      .getPath(currentItem.owner, currentItem.filename, "webp")
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [currentItem?.owner, currentItem?.filename]);

  const totalPending = useMemo(
    () =>
      isNoFaces
        ? queue.length
        : queue.reduce((sum, item) => sum + item.pendingFaceIds.length, 0),
    [queue, isNoFaces],
  );

  const cancelLayoutPersist = () => {
    if (persistDebounceRef.current) {
      clearTimeout(persistDebounceRef.current);
      persistDebounceRef.current = null;
    }
  };

  const flushLayoutPersist = useCallback(async () => {
    cancelLayoutPersist();
    const item = queueRef.current[photoIndexRef.current];
    if (!item) return;
    try {
      const allPhotos = await window.photoAPI.getAllGlobal();
      await persistPhotoFaces(item, item.faces, allPhotos);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const scheduleLayoutPersist = () => {
    cancelLayoutPersist();
    persistDebounceRef.current = setTimeout(() => {
      persistDebounceRef.current = null;
      flushLayoutPersist();
    }, 600);
  };

  useEffect(
    () => () => {
      flushLayoutPersist();
    },
    [flushLayoutPersist],
  );

  const updateQueueFaces = (nextFaces, imageSize) => {
    const normalized = normalizeFaces(nextFaces);
    const nextQueue = [...queue];
    nextQueue[photoIndex] = {
      ...nextQueue[photoIndex],
      faces: normalized,
      ...(isNoFaces ? {} : { pendingFaceIds: getPendingFaceIds(normalized) }),
      imageSize: imageSize || nextQueue[photoIndex].imageSize,
    };
    return nextQueue;
  };

  const commitQueue = (nextQueue) => {
    setQueue(nextQueue);
    syncCount(nextQueue);
  };

  const removeCurrentFromQueue = (currentQueue = queue) => {
    const nextQueue = currentQueue.filter((_, i) => i !== photoIndex);
    commitQueue(nextQueue);

    if (nextQueue.length === 0) {
      setPhotoIndex(0);
      setFaceIndex(0);
      setDrawMode(false);
      return nextQueue;
    }

    setPhotoIndex(Math.min(photoIndex, nextQueue.length - 1));
    setFaceIndex(0);
    setDrawMode(false);
    return nextQueue;
  };

  const advanceFromCurrentPhoto = async ({ dismiss = false } = {}) => {
    if (!currentItem) return;

    cancelLayoutPersist();
    setSaving(true);
    try {
      const allPhotos = await window.photoAPI.getAllGlobal();
      await persistPhotoFaces(currentItem, currentItem.faces || [], allPhotos, {
        dismissFromQueue: dismiss,
      });
      removeCurrentFromQueue();
    } catch (e) {
      console.error(e);
      addNotification({
        title: "Фото без лиц",
        message: e.message || "Не удалось сохранить",
        type: "error",
        category: "faceReview",
      });
    } finally {
      setSaving(false);
    }
  };

  const goToNextPhoto = async () => {
    await flushLayoutPersist();
    if (queue.length === 0) return;
    if (photoIndex < queue.length - 1) {
      setPhotoIndex(photoIndex + 1);
      setFaceIndex(0);
    }
    setDrawMode(false);
  };

  const goToPrevPhoto = async () => {
    await flushLayoutPersist();
    if (photoIndex > 0) {
      setPhotoIndex(photoIndex - 1);
      setFaceIndex(0);
    }
    setDrawMode(false);
  };

  const afterSave = async (nextFaces, { goNextPhoto = false } = {}) => {
    cancelLayoutPersist();
    const allPhotos = await window.photoAPI.getAllGlobal();
    await persistPhotoFaces(currentItem, nextFaces, allPhotos);
    const nextQueue = updateQueueFaces(nextFaces);
    commitQueue(nextQueue);

    const normalized = normalizeFaces(nextFaces);

    if (isNoFaces) {
      const currentIdx = normalized.findIndex((f) => f.id === currentFaceId);
      let nextFaceIdx = -1;
      for (let i = currentIdx + 1; i < normalized.length; i += 1) {
        if (faceNeedsReview(normalized[i])) {
          nextFaceIdx = i;
          break;
        }
      }
      if (nextFaceIdx === -1) {
        for (let i = 0; i < currentIdx; i += 1) {
          if (faceNeedsReview(normalized[i])) {
            nextFaceIdx = i;
            break;
          }
        }
      }
      if (nextFaceIdx >= 0) {
        setFaceIndex(nextFaceIdx);
      } else if (currentIdx === -1 && normalized.length > 0) {
        setFaceIndex(normalized.length - 1);
      }
      return;
    }

    const pendingOnPhoto = getPendingFaceIds(normalized);

    if (goNextPhoto || (autoNextPhoto && pendingOnPhoto.length === 0)) {
      if (photoIndex < nextQueue.length - 1) {
        setPhotoIndex(photoIndex + 1);
        setFaceIndex(0);
      }
      setDrawMode(false);
      return;
    }

    if (faceIndex >= normalized.length) {
      setFaceIndex(Math.max(0, normalized.length - 1));
    }
  };

  const handleFacesChange = (nextFaces) => {
    commitQueue(updateQueueFaces(nextFaces));
    scheduleLayoutPersist();
  };

  const handlePreviewLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight || !currentItem) return;
    const imageSize = { width: naturalWidth, height: naturalHeight };
    if (
      currentItem.imageSize?.width === naturalWidth &&
      currentItem.imageSize?.height === naturalHeight
    ) {
      return;
    }
    const nextQueue = [...queue];
    nextQueue[photoIndex] = { ...nextQueue[photoIndex], imageSize };
    setQueue(nextQueue);
  };

  const handleDetectFaces = async () => {
    if (!previewUrl || !currentItem) return;
    setDetecting(true);
    setDrawMode(false);
    try {
      const { faces: detected } = await detectFacesFromImageUrl(previewUrl);
      if (detected.length === 0) {
        addNotification({
          title: "Лица",
          message: isNoFaces
            ? "На фото не найдено лиц"
            : "На фото не найдено новых лиц",
          type: "info",
          category: "faceReview",
        });
        return;
      }
      const suggestedDetected = await suggestPersonsFromFaceIndex(detected);
      const nextFaces = normalizeFaces(suggestedDetected);
      await afterSave(nextFaces);
      setFaceIndex(
        isNoFaces ? 0 : Math.max(0, nextFaces.length - suggestedDetected.length),
      );
      addNotification({
        title: "Лица",
        message: isNoFaces
          ? `Найдено лиц: ${detected.length}`
          : `Добавлено лиц: ${detected.length}`,
        type: "success",
        category: "faceReview",
      });
    } catch (e) {
      addNotification({
        title: "Лица",
        message: e.message || "Ошибка определения лиц",
        type: "error",
        category: "faceReview",
      });
    } finally {
      setDetecting(false);
    }
  };

  const handleDeleteFace = async (faceId) => {
    setSaving(true);
    try {
      const nextFaces = currentFaces.filter((f) => f.id !== faceId);
      await afterSave(nextFaces);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!currentFaceId) return undefined;

    const handleKeyDown = (event) => {
      const target = event.target;
      const tagName = target?.tagName;
      const isFormField =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        target?.isContentEditable;

      if (isFormField) return undefined;
      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        handleDeleteFace(currentFaceId);
      }
      return undefined;
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [currentFaceId, handleDeleteFace]);

  const handleAddFace = () => {
    if (!currentItem) return;
    const nextFaces = normalizeFaces([
      ...(currentItem.faces || []),
      createDefaultFace(),
    ]);
    handleFacesChange(nextFaces);
    setFaceIndex(Math.max(0, nextFaces.length - 1));
    setDrawMode(false);
  };

  const handleSkipPhoto = () => advanceFromCurrentPhoto({ dismiss: true });

  const handleExit = async () => {
    await flushLayoutPersist();
    if (!isNoFaces && totalPending === 0 && queue.length > 0) {
      addNotification({
        title: "Очередь проверки",
        message: "Все лица проверены",
        type: "success",
        category: "faceReview",
      });
    }
    onExit?.();
  };

  const cardSx = {
    borderRadius: "16px",
    border: `1px solid ${theme.palette.divider}`,
    bgcolor: isDark ? alpha(theme.palette.background.paper, 0.6) : "#fff",
    overflow: "hidden",
  };

  const mapControlSx = {
    width: 36,
    height: 36,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: theme.palette.text.primary,
    "&.MuiIconButton-root:hover:not(.Mui-disabled)": {
      bgcolor: `${theme.palette.glass.hover} !important`,
    },
    "&.Mui-disabled": { color: theme.palette.text.disabled },
  };

  const title = isNoFaces ? "Фото без лиц" : "Проверка лиц";
  const subtitle = isNoFaces
    ? "Снимки, на которых сканирование не нашло лиц"
    : "Отметьте и подпишите найденные лица";
  const emptyText = isNoFaces
    ? "Нет фото, где сканирование не нашло лиц."
    : "Нет лиц, ожидающих проверки.";

  return (
    <Box
      sx={{
        height: "calc(100vh - 60px)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: "center",
          px: 1,
          py: 1.5,
          flexShrink: 0
        }}>
        <Tooltip title="Назад в настройки">
          <IconButton
            onClick={handleExit}
            size="small"
            sx={{ borderRadius: "8px" }}
          >
            <ArrowBackIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Box
          sx={{
            width: 28,
            height: 28,
            borderRadius: "8px",
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            color: theme.palette.primary.main,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FaceRetouchingNaturalIcon sx={{ fontSize: 16 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontWeight: 600,
              fontSize: "0.8125rem",
              letterSpacing: "-0.01em",
              lineHeight: 1.2,
            }}
          >
            {title}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: "text.secondary",
              lineHeight: 1.2
            }}>
            {subtitle}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        {!loading && queue.length > 0 && (
          <Stack direction="row" spacing={0.75} sx={{
            alignItems: "center"
          }}>
            {(currentItem?.title || currentItem?.filename) && (
              <Chip
                size="small"
                label={currentItem?.title || currentItem?.filename}
                sx={{
                  height: 24,
                  maxWidth: 220,
                  borderRadius: "999px",
                  fontWeight: 600,
                  fontSize: "0.75rem",
                  bgcolor: alpha(theme.palette.text.primary, 0.06),
                  color: "text.secondary",
                  "& .MuiChip-label": {
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  },
                }}
              />
            )}
            <Chip
              size="small"
              label={`Фото ${photoIndex + 1} из ${queue.length}`}
              sx={{
                height: 24,
                borderRadius: "999px",
                fontWeight: 600,
                fontSize: "0.75rem",
                bgcolor: alpha(theme.palette.text.primary, 0.06),
                color: "text.secondary",
              }}
            />
            <Chip
              size="small"
              label={
                isNoFaces
                  ? `В очереди: ${queue.length}`
                  : `Без подписи: ${totalPending}`
              }
              sx={{
                height: 24,
                borderRadius: "999px",
                fontWeight: 600,
                fontSize: "0.75rem",
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                color: theme.palette.primary.main,
              }}
            />
          </Stack>
        )}
      </Stack>

      {loading ? (
        <Box
          sx={{
            flexGrow: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress size={32} />
        </Box>
      ) : queue.length === 0 ? (
        <Box
          sx={{
            ...cardSx,
            flexGrow: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
          }}
        >
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: "16px",
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: theme.palette.primary.main,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FaceRetouchingNaturalIcon sx={{ fontSize: 30 }} />
          </Box>
          <Typography
            sx={{
              color: "text.secondary",
              fontSize: "0.95rem"
            }}>
            {emptyText}
          </Typography>
          <AppButton preset="secondary" onClick={handleExit} sx={{ px: 3 }}>
            Назад в настройки
          </AppButton>
        </Box>
      ) : (
        <Box sx={{ flexGrow: 1, minHeight: 0, display: "flex", gap: 1.5 }}>
          <Box
            sx={{
              ...cardSx,
              width: 400,
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box
              sx={{
                flexGrow: 1,
                minHeight: 0,
                overflowY: "auto",
                px: 2,
                py: 1.5,
                display: "flex",
                flexDirection: "column",
                gap: 1.25,
              }}
            >
              {!isNoFaces && totalPending === 0 && (
                <Alert
                  severity="success"
                  sx={{ py: 0.2, fontSize: "0.8rem", borderRadius: "12px" }}
                >
                  Все лица подписаны.
                </Alert>
              )}

              <PhotoFaceFormSection
                theme={theme}
                faces={currentFaces}
                allPeople={allPeople}
                allExternal={allExternal}
                onSelectFace={(id) => {
                  const idx = allFaceIds.indexOf(id);
                  if (idx >= 0) setFaceIndex(idx);
                }}
                onFacesChange={(nextFaces) => {
                  afterSave(nextFaces).catch((e) => console.error(e));
                }}
                onAddFace={handleAddFace}
              />
              {currentFaces.length === 0 && (
                <Typography
                  variant="body2"
                  sx={{
                    color: "text.secondary",
                    fontSize: "0.85rem",
                    py: 2,
                    textAlign: "center"
                  }}>
                  {isNoFaces
                    ? "На снимке нет рамок. Нажмите «Найти» или «Пропустить»."
                    : "Нет рамок. Нажмите «Найти» или добавьте лицо вручную."}
                </Typography>
              )}
            </Box>
          </Box>

          <Box
            sx={{
              ...cardSx,
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <Box
              sx={{
                position: "relative",
                flexGrow: 1,
                minHeight: 0,
                width: "100%",
                bgcolor: isDark ? alpha("#000", 0.35) : alpha("#000", 0.03),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                p: 0.5,
              }}
            >
              {previewUrl && (
                <Box
                  ref={previewFrameRef}
                  sx={{
                    position: "relative",
                    maxWidth: "100%",
                    maxHeight: "100%",
                    display: "flex",
                  }}
                >
                  <Box
                    component="img"
                    src={previewUrl}
                    alt=""
                    onLoad={handlePreviewLoad}
                    sx={{
                      maxHeight: "calc(100vh - 160px)",
                      maxWidth: "100%",
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                  {currentItem?.imageSize?.width > 0 && (
                    <PhotoFaceOverlay
                      faces={currentFaces}
                      imageSize={currentItem.imageSize}
                      imageFrameRef={previewFrameRef}
                      allPeople={allPeople}
                      allExternal={allExternal}
                      editable
                      selectedFaceId={currentFaceId}
                      onSelectFace={(id) => {
                        const idx = allFaceIds.indexOf(id);
                        if (idx >= 0) setFaceIndex(idx);
                      }}
                      onFacesChange={handleFacesChange}
                      drawMode={drawMode}
                      highlightFaceId={currentFaceId}
                    />
                  )}

                </Box>
              )}

              {previewUrl && (
                <>
                  <ButtonConteiner
                    sx={{
                      position: "absolute",
                      top: 12,
                      right: 10,
                      zIndex: 3,
                    }}
                  >
                    <Tooltip title="Найти лица">
                      <span>
                        <IconButton
                          size="small"
                          aria-label="Найти лица на фото"
                          disabled={detecting || saving}
                          onClick={handleDetectFaces}
                        >
                          {detecting ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <FaceRetouchingNaturalIcon sx={{ fontSize: 18 }} />
                          )}
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Управление рамками">
                      <IconButton
                        size="small"
                        aria-label="Подсказка по разметке лиц"
                        onClick={(e) => setFaceHelpAnchor(e.currentTarget)}
                      >
                        <InfoOutlinedIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </Tooltip>
                    {isNoFaces ? (
                      <Tooltip title="Пропустить фото">
                        <span>
                          <IconButton
                            size="small"
                            aria-label="Пропустить фото"
                            disabled={saving || queue.length === 0}
                            onClick={handleSkipPhoto}
                          >
                            <SkipNextIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    ) : (
                      <Tooltip
                        title={
                          autoNextPhoto
                            ? "Автопереход включён"
                            : "Автопереход к следующему фото"
                        }
                      >
                        <IconButton
                          size="small"
                          aria-label="Автопереход к следующему фото"
                          aria-pressed={autoNextPhoto}
                          onClick={() => setAutoNextPhoto((v) => !v)}
                          sx={{
                            color: autoNextPhoto
                              ? "common.white"
                              : "inherit",
                            bgcolor: autoNextPhoto
                              ? "primary.main"
                              : "transparent",
                            transition:
                              "background-color 160ms ease-out, color 160ms ease-out",
                            ...(autoNextPhoto && {
                              "&.MuiIconButton-root:hover:not(.Mui-disabled)": {
                                bgcolor: "primary.dark",
                              },
                            }),
                          }}
                        >
                          <FastForwardIcon sx={{ fontSize: 18 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </ButtonConteiner>

                  {queue.length > 1 && (
                    <>
                      <IconButton
                        size="small"
                        aria-label="Предыдущее фото"
                        disabled={photoIndex === 0 || saving}
                        onClick={goToPrevPhoto}
                        sx={{
                          ...mapControlSx,
                          borderRadius: "8px",
                          position: "absolute",
                          left: 10,
                          top: "50%",
                          transform: "translateY(-50%)",
                          zIndex: 3,
                          "&:hover:not(.Mui-disabled)": {
                            backdropFilter: "blur(8px) saturate(150%)",
                            WebkitBackdropFilter: "blur(8px) saturate(150%)",
                          },
                        }}
                      >
                        <NavChevron direction="left" />
                      </IconButton>
                      <IconButton
                        size="small"
                        aria-label="Следующее фото"
                        disabled={
                          photoIndex >= queue.length - 1 || saving
                        }
                        onClick={goToNextPhoto}
                        sx={{
                          ...mapControlSx,
                          borderRadius: "8px",
                          position: "absolute",
                          right: 10,
                          top: "50%",
                          transform: "translateY(-50%)",
                          zIndex: 3,
                          "&:hover:not(.Mui-disabled)": {
                            backdropFilter: "blur(8px) saturate(150%)",
                            WebkitBackdropFilter: "blur(8px) saturate(150%)",
                          },
                        }}
                      >
                        <NavChevron direction="right" />
                      </IconButton>
                    </>
                  )}

                  <FaceFramesHelpPopover
                    anchorEl={faceHelpAnchor}
                    onClose={() => setFaceHelpAnchor(null)}
                    anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                    transformOrigin={{ vertical: "top", horizontal: "right" }}
                    arrowSide="right"
                  />
                </>
              )}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}
