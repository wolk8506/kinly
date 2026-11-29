import { useCallback, useMemo, useState } from "react";
import { useNotificationStore } from "../../store/useNotificationStore";

/**
 * Подтверждение и само удаление файла — одни и те же в обеих галереях.
 * На странице человека удалять можно только собственные снимки (viewerId —
 * сам человек); в глобальной галерее allowAny разрешает удалять снимки
 * любого владельца, а getOwnerName называет его в окне подтверждения.
 */
export function useGalleryDelete({
  viewerId,
  allowAny = false,
  getOwnerName,
  setPhotos,
  dropPaths,
}) {
  const addNotification = useNotificationStore((s) => s.addNotification);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  const canDelete = useCallback(
    (photo) =>
      photo.owner != null &&
      (allowAny ||
        (viewerId != null && String(photo.owner) === String(viewerId))),
    [viewerId, allowAny],
  );

  const requestDelete = useCallback((photo) => setPendingPhoto(photo), []);

  const onConfirm = useCallback(
    async (accepted) => {
      const photo = pendingPhoto;
      if (!accepted || !photo) {
        setPendingPhoto(null);
        return;
      }
      // Окно держим открытым, пока идёт удаление: busy глушит кнопки и
      // закрытие по фону, поэтому двойное нажатие не удалит файл дважды.
      setBusy(true);
      try {
        const success = await window.photoAPI.archive(
          photo.owner,
          photo.id,
        );
        if (success) {
          setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
          dropPaths(photo.id);
        }
        addNotification({
          title: success ? "Фото в корзине" : "Не удалось удалить фото",
          message: `Файл «${photo.filename}» ${
            success ? "перемещён в корзину" : "остался на месте"
          }`,
          type: success ? "warning" : "error",
          category: "photo",
          link: success ? "/trash?tab=photos" : undefined,
        });
      } catch (e) {
        addNotification({
          title: "Ошибка удаления",
          message: String(e || "Не удалось удалить фото"),
          type: "error",
          category: "photo",
        });
      } finally {
        setBusy(false);
        setPendingPhoto(null);
      }
    },
    [pendingPhoto, setPhotos, dropPaths, addNotification],
  );

  const ownerName = pendingPhoto
    ? getOwnerName?.(pendingPhoto.owner)
    : null;

  return useMemo(
    () => ({
      canDelete,
      requestDelete,
      pendingPhoto,
      confirmProps: {
        open: Boolean(pendingPhoto),
        title: "Удалить это фото?",
        message: pendingPhoto
          ? ownerName
            ? `Фото «${pendingPhoto.filename}» у ${ownerName} будет перемещено в корзину.`
            : `Файл «${pendingPhoto.filename}» будет перемещён в корзину.`
          : "",
        confirmLabel: "Удалить",
        confirmColor: "error",
        busy,
        onClose: onConfirm,
      },
    }),
    [canDelete, requestDelete, pendingPhoto, ownerName, busy, onConfirm],
  );

}
