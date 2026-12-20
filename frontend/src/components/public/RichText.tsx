/** Renders HTML that was sanitised by the API on save. */
export default function RichText({ html, className = '' }: { html?: string | null; className?: string }) {
  if (!html) return null;
  return <div className={`rich-text ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
