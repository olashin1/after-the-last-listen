// Site-wide credits (PRD §8: album data and artwork need source attribution). MusicBrainz data is
// CC0, where attribution is recommended; the Cover Art Archive's terms are still to be confirmed
// (docs/decisions.md).
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-plum-200 dark:border-plum-800">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 text-xs text-plum-500">
        <p>
          Album data from{" "}
          <a href="https://musicbrainz.org/" className="underline">MusicBrainz</a>
          {" "}· cover art from the{" "}
          <a href="https://coverartarchive.org/" className="underline">Cover Art Archive</a>
        </p>
      </div>
    </footer>
  );
}
