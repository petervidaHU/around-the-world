// Shared (client + server) tag types and helpers. No server-only code here.
export type Tag = { id: string; name: string; slug: string };
export type TagWithCount = Tag & { tripCount: number };
