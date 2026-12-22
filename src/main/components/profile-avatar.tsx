"use client";

import { useState } from "react";

/**
 * Round avatar: shows the stored photo, or the user's initials when there is
 * no photo or the stored object cannot be loaded (e.g. temp storage lost it).
 */
export function ProfileAvatar({
  userId,
  username,
  photoKey,
  className = "h-24 w-24",
}: {
  userId: number;
  username: string;
  photoKey: string | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(photoKey) && !failed;

  if (showPhoto) {
    return (
      <img
        src={`/profile/photo/${userId}?v=${encodeURIComponent(photoKey ?? "")}`}
        alt={`Foto profil ${username}`}
        onError={() => setFailed(true)}
        className={`${className} rounded-full border border-slate-200 object-cover`}
      />
    );
  }

  return (
    <div
      className={`${className} flex items-center justify-center rounded-full bg-slate-900 text-2xl font-semibold text-white`}
    >
      {username.slice(0, 2).toUpperCase()}
    </div>
  );
}
