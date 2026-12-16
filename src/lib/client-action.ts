export type ClientResult = { ok: true } | { ok: false; error: string };

export async function runAction<T extends { ok: boolean }>(
  action: () => Promise<T>,
): Promise<ClientResult> {
  try {
    const result = await action();
    if (result.ok) return { ok: true };
    return {
      ok: false,
      error:
        (result as { error?: string }).error ??
        "L'action n'a pas pu être réalisée.",
    };
  } catch (error) {
    console.error("[elan/action]", error);
    return {
      ok: false,
      error: "Le serveur n'a pas répondu. Vérifie ta connexion et réessaie.",
    };
  }
}
