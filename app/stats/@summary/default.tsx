// LEARN: `default.tsx` is what a slot renders when Next.js cannot work out which of
// its pages is active (for example after a full page reload on a URL that only
// another slot matches). Without it, such a reload would be a 404. Our slots only
// have one page each, so rendering nothing is the right fallback.
export default function Default() {
  return null;
}
