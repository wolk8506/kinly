import {
  computeDescriptorFromImageUrl,
  detectFacesFromImageUrl,
  suggestPersonsForFaces,
  DEFAULT_MATCH_THRESHOLD,
} from "../services/faceRecognition";
import { normalizeFaces } from "./photoFaces";

let externalReferenceRepairAttempted = false;

export function createEmptyFaceIndex() {
  return {
    version: 1,
    references: [],
    scanState: null,
    avatarStamps: {},
  };
}

export function normalizeFaceIndex(raw) {
  if (!raw || typeof raw !== "object") return createEmptyFaceIndex();

  return {
    version: raw.version || 1,
    references: Array.isArray(raw.references)
      ? raw.references.filter(
          (r) =>
            (r?.personId != null || r?.externalEntityId) &&
            r?.descriptor?.length,
        )
      : [],
    scanState: raw.scanState || null,
    avatarStamps:
      raw.avatarStamps && typeof raw.avatarStamps === "object"
        ? raw.avatarStamps
        : {},
  };
}

/** Ключи owner/photoId — в SQLite и JSON бывают числом и строкой. */
export function photoRefKeys(owner, photoId) {
  return {
    ownerKey: owner == null ? "" : String(owner).trim(),
    photoKey: photoId == null ? "" : String(photoId).trim(),
  };
}

export function taggedPhotoMatches(ref, ownerKey, photoKey) {
  if (ref?.source !== "tagged") return false;
  return (
    String(ref.owner ?? "").trim() === ownerKey &&
    String(ref.photoId ?? "").trim() === photoKey
  );
}

export function referenceKey(ref) {
  if (ref.source === "avatar") {
    return `avatar:${ref.externalEntityId ?? ref.personId}`;
  }
  return `face:${String(ref.owner ?? "")}:${String(ref.photoId ?? "")}:${String(ref.faceId ?? "")}`;
}

export function upsertReference(index, ref) {
  const next = normalizeFaceIndex(index);
  const key = referenceKey(ref);
  next.references = next.references.filter((r) => referenceKey(r) !== key);
  next.references.push(ref);
  return next;
}

export function removeReferencesForFace(index, { owner, photoId, faceId }) {
  const next = normalizeFaceIndex(index);
  const { ownerKey, photoKey } = photoRefKeys(owner, photoId);
  const faceKey = faceId == null ? "" : String(faceId).trim();
  next.references = next.references.filter(
    (r) =>
      !(
        taggedPhotoMatches(r, ownerKey, photoKey) &&
        String(r.faceId ?? "").trim() === faceKey
      ),
  );
  return next;
}

export async function updateReferencesFromTaggedFaces(index, photos = []) {
  let next = normalizeFaceIndex(index);

  for (const photo of photos) {
    const owner = photo.owner;
    const faces = normalizeFaces(photo.faces);

    for (const face of faces) {
      if (face.personId == null && !face.externalEntityId) continue;

      next = removeReferencesForFace(next, {
        owner,
        photoId: photo.id,
        faceId: face.id,
      });

      if (face.descriptor?.length) {
        next = upsertReference(next, {
          personId: face.personId,
          externalEntityId: face.externalEntityId,
          descriptor: face.descriptor,
          source: "tagged",
          owner,
          photoId: photo.id,
          faceId: face.id,
        });
      }
    }
  }

  return next;
}

function avatarReferenceEntity(id) {
  const key = String(id);
  return key.startsWith("E")
    ? { externalEntityId: key }
    : { personId: Number(key) };
}

function avatarRefEntityKey(ref) {
  return String(ref?.externalEntityId ?? ref?.personId ?? "");
}

async function detectAvatarDescriptor(imageUrl) {
  const { faces } = await detectFacesFromImageUrl(imageUrl, {
    withDescriptors: true,
    applyNmsFilter: true,
  });
  return faces.sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h)[0];
}

/**
 * Досканирует только отсутствующие или изменённые аватары.
 * Штампы (mtime+size) хранятся в index.avatarStamps и персистятся в kinly.sqlite.
 */
export async function syncAvatarReferences(index) {
  const base = normalizeFaceIndex(index);
  if (!window.faceAPI?.getAvatarStamps) {
    return { index: base, changed: false, scanned: 0 };
  }

  const current = (await window.faceAPI.getAvatarStamps()) || {};
  const next = { ...base, avatarStamps: { ...(base.avatarStamps || {}) } };
  let changed = false;
  let scanned = 0;

  // Эталоны аватаров, которых больше нет на диске
  next.references = next.references.filter((r) => {
    if (r?.source !== "avatar") return true;
    if (current[avatarRefEntityKey(r)]) return true;
    delete next.avatarStamps[avatarRefEntityKey(r)];
    changed = true;
    return false;
  });

  const liveAvatarKeys = new Set(
    next.references
      .filter((r) => r?.source === "avatar")
      .map(avatarRefEntityKey),
  );

  for (const [id, info] of Object.entries(current)) {
    const stampFresh = next.avatarStamps[id] === info?.stamp;
    const hasRef = liveAvatarKeys.has(id);
    if (stampFresh && hasRef) continue;

    try {
      const best = await detectAvatarDescriptor(info.url);
      if (best?.descriptor) {
        next.references = upsertReference(next, {
          ...avatarReferenceEntity(id),
          descriptor: best.descriptor,
          source: "avatar",
        }).references;
        liveAvatarKeys.add(id);
        next.avatarStamps[id] = info.stamp;
        scanned += 1;
        changed = true;
      } else if (!stampFresh) {
        // Аватар сменился, но лицо не найдено — старый эталон неактуален
        next.references = next.references.filter(
          (r) => !(r?.source === "avatar" && avatarRefEntityKey(r) === id),
        );
        liveAvatarKeys.delete(id);
        delete next.avatarStamps[id];
        changed = true;
      }
    } catch (e) {
      console.warn(`Не удалось обновить эталон аватара ${id}`, e);
    }
  }

  // Штампы сущностей без аватара больше не нужны
  for (const id of Object.keys(next.avatarStamps)) {
    if (!current[id]) {
      delete next.avatarStamps[id];
      changed = true;
    }
  }

  if (changed) {
    await window.faceAPI.saveIndex(next);
  }

  return { index: next, changed, scanned };
}

/** После полного rebuild проставляем штампы уже найденным эталонам. */
async function recordAvatarStamps(index) {
  if (!window.faceAPI?.getAvatarStamps) return index;
  const stamps = (await window.faceAPI.getAvatarStamps()) || {};
  const avatarStamps = {};
  for (const ref of index.references) {
    if (ref?.source !== "avatar") continue;
    const id = avatarRefEntityKey(ref);
    if (stamps[id]?.stamp) avatarStamps[id] = stamps[id].stamp;
  }
  return { ...index, avatarStamps };
}

export async function addAvatarReferences(index, peopleIds = []) {
  let next = normalizeFaceIndex(index);

  for (const personId of peopleIds) {
    const avatarUrl = await window.avatarAPI?.getPath?.(personId);
    if (!avatarUrl) continue;

    try {
      const best = await detectAvatarDescriptor(avatarUrl);
      if (!best?.descriptor) continue;

      next = upsertReference(next, {
        personId,
        descriptor: best.descriptor,
        source: "avatar",
      });
    } catch (e) {
      console.warn(`Не удалось построить эталон из аватара ${personId}`, e);
    }
  }

  return next;
}

export async function addExternalAvatarReferences(index, externalEntities = []) {
  let next = normalizeFaceIndex(index);

  for (const entity of externalEntities) {
    const externalEntityId = entity?.id;
    if (!externalEntityId) continue;

    const avatarUrl = await window.externalAPI?.avatar?.getPath?.(externalEntityId);
    if (!avatarUrl) continue;

    try {
      const best = await detectAvatarDescriptor(avatarUrl);
      if (!best?.descriptor) continue;

      next = upsertReference(next, {
        externalEntityId,
        descriptor: best.descriptor,
        source: "avatar",
      });
    } catch (e) {
      console.warn(
        `Не удалось построить эталон из аватара внешней сущности ${externalEntityId}`,
        e,
      );
    }
  }

  return next;
}

export async function rebuildFaceIndex(
  allPhotos = [],
  allPeople = [],
  allExternal = [],
) {
  let index = createEmptyFaceIndex();
  index = await updateReferencesFromTaggedFaces(index, allPhotos);

  const peopleIds = allPeople.map((p) => p.id).filter(Boolean);
  index = await addAvatarReferences(index, peopleIds);
  index = await addExternalAvatarReferences(index, allExternal);
  index = await recordAvatarStamps(index);

  return index;
}

export async function syncReferencesAfterPhotoSave(photo, faces) {
  if (!window.faceAPI?.loadIndex) return;

  const { ownerKey, photoKey } = photoRefKeys(photo.owner, photo.id);
  if (!ownerKey || !photoKey) return;

  if (window.faceAPI.deleteReferencesForPhoto) {
    await window.faceAPI.deleteReferencesForPhoto(photo.owner, photo.id);
  }

  let index = normalizeFaceIndex(await window.faceAPI.loadIndex());

  index.references = index.references.filter(
    (r) => !taggedPhotoMatches(r, ownerKey, photoKey),
  );

  for (const face of normalizeFaces(faces)) {
    if ((face.personId == null && !face.externalEntityId) || !face.descriptor?.length) {
      continue;
    }

    index = upsertReference(index, {
      personId: face.personId,
      externalEntityId: face.externalEntityId,
      descriptor: face.descriptor,
      source: "tagged",
      owner: ownerKey,
      photoId: photoKey,
      faceId: face.id,
    });
  }

  await window.faceAPI.saveIndex(index);
}

export async function enrichFacesWithDescriptors(imageUrl, faces, imageSize) {
  const normalized = normalizeFaces(faces);
  const enriched = [];

  for (const face of normalized) {
    if (face.descriptor?.length) {
      enriched.push(face);
      continue;
    }

    try {
      const descriptor = await computeDescriptorFromImageUrl(
        imageUrl,
        face.box,
        imageSize,
      );
      enriched.push({ ...face, descriptor });
    } catch {
      enriched.push(face);
    }
  }

  return enriched;
}

export async function suggestPersonsFromFaceIndex(
  faces = [],
  threshold = DEFAULT_MATCH_THRESHOLD,
) {
  const normalizedFaces = normalizeFaces(faces);
  if (normalizedFaces.length === 0) return normalizedFaces;

  if (!window.faceAPI?.loadIndex) return normalizedFaces;

  let index = normalizeFaceIndex(await window.faceAPI.loadIndex());
  if (!index.references?.length && window.photoAPI?.getAllGlobal) {
    const allPhotos = await window.photoAPI.getAllGlobal();
    const allPeople = (await window.peopleAPI?.getAll?.()) || [];
    const allExternal = (await window.externalAPI?.getAll?.()) || [];
    const rebuilt = await rebuildFaceIndex(allPhotos, allPeople, allExternal);
    await window.faceAPI.saveIndex(rebuilt);
    index = normalizeFaceIndex(rebuilt);
  }

  if (!index.references?.length) return normalizedFaces;

  // Self-heal old indexes created before external face references were supported.
  if (!externalReferenceRepairAttempted) {
    externalReferenceRepairAttempted = true;

    const hasExternalReferences = index.references.some(
      (r) => r?.externalEntityId,
    );

    if (!hasExternalReferences && window.photoAPI?.getAllGlobal) {
      const allPhotos = await window.photoAPI.getAllGlobal();
      const allExternal = (await window.externalAPI?.getAll?.()) || [];
      const hasExternalTaggedFaces = allPhotos.some((photo) =>
        normalizeFaces(photo.faces).some(
          (face) => face.externalEntityId && face.descriptor?.length,
        ),
      );
      const hasExternalEntities = allExternal.length > 0;

      if (hasExternalTaggedFaces || hasExternalEntities) {
        // Дешёвое лечение вместо полного rebuild: tagged-эталоны
        // пересобираем из photos.json (дескрипторы уже сохранены),
        // аватары досканируем только отсутствующие/протухшие по штампам.
        let healed = normalizeFaceIndex(index);
        healed.references = healed.references.filter(
          (r) => r?.source !== "tagged",
        );
        healed = await updateReferencesFromTaggedFaces(healed, allPhotos);
        healed = (await syncAvatarReferences(healed)).index;
        await window.faceAPI.saveIndex(healed);
        index = healed;
      }
    }
  }

  return suggestPersonsForFaces(normalizedFaces, index.references, threshold);
}
