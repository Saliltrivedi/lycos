'use client';

import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import {
  BsTypeBold, BsTypeItalic, BsTypeUnderline, BsTypeStrikethrough, BsTypeH2, BsTypeH3, BsListUl, BsListOl, BsQuote,
  BsLink45Deg, BsImage, BsTextLeft, BsTextCenter, BsTextRight, BsArrowCounterclockwise, BsArrowClockwise, BsEraser,
} from 'react-icons/bs';
import MediaPicker from './MediaPicker';

export default function RichTextEditor({ value, onChange, placeholder, id }: { value?: string | null; onChange: (html: string) => void; placeholder?: string; id?: string }) {
  const [picker, setPicker] = useState(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, autolink: true } }),
      Image,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: placeholder ?? 'Start writing…' }),
    ],
    content: value || '',
    editorProps: { attributes: { 'aria-label': 'Rich text editor', ...(id ? { id } : {}) } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  // Sync external resets (e.g. form reset after load)
  useEffect(() => {
    if (editor && (value ?? '') !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(value || '', { emitUpdate: false });
  }, [value, editor]);

  if (!editor) return <div className="tiptap-editor"><div className="ProseMirror text-muted">Loading editor…</div></div>;

  const btn = (label: string, icon: React.ReactNode, action: () => void, active?: boolean) => (
    <button type="button" title={label} aria-label={label} className={active ? 'is-active' : ''} onClick={action}>
      {icon}
    </button>
  );

  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL', prev ?? 'https://');
    if (url === null) return;
    if (url === '') return void editor.chain().focus().extendMarkRange('link').unsetLink().run();
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="tiptap-editor">
      <div className="toolbar" role="toolbar" aria-label="Formatting">
        {btn('Bold', <BsTypeBold />, () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
        {btn('Italic', <BsTypeItalic />, () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
        {btn('Underline', <BsTypeUnderline />, () => editor.chain().focus().toggleUnderline().run(), editor.isActive('underline'))}
        {btn('Strikethrough', <BsTypeStrikethrough />, () => editor.chain().focus().toggleStrike().run(), editor.isActive('strike'))}
        <span className="sep" />
        {btn('Heading', <BsTypeH2 />, () => editor.chain().focus().toggleHeading({ level: 2 }).run(), editor.isActive('heading', { level: 2 }))}
        {btn('Subheading', <BsTypeH3 />, () => editor.chain().focus().toggleHeading({ level: 3 }).run(), editor.isActive('heading', { level: 3 }))}
        {btn('Bullet list', <BsListUl />, () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
        {btn('Numbered list', <BsListOl />, () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
        {btn('Quote', <BsQuote />, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote'))}
        <span className="sep" />
        {btn('Align left', <BsTextLeft />, () => editor.chain().focus().setTextAlign('left').run(), editor.isActive({ textAlign: 'left' }))}
        {btn('Align centre', <BsTextCenter />, () => editor.chain().focus().setTextAlign('center').run(), editor.isActive({ textAlign: 'center' }))}
        {btn('Align right', <BsTextRight />, () => editor.chain().focus().setTextAlign('right').run(), editor.isActive({ textAlign: 'right' }))}
        <span className="sep" />
        {btn('Link', <BsLink45Deg />, setLink, editor.isActive('link'))}
        {btn('Image', <BsImage />, () => setPicker(true))}
        {btn('Clear formatting', <BsEraser />, () => editor.chain().focus().clearNodes().unsetAllMarks().run())}
        <span className="sep" />
        {btn('Undo', <BsArrowCounterclockwise />, () => editor.chain().focus().undo().run())}
        {btn('Redo', <BsArrowClockwise />, () => editor.chain().focus().redo().run())}
      </div>
      <EditorContent editor={editor} />
      <MediaPicker show={picker} onHide={() => setPicker(false)} onSelect={(m) => editor.chain().focus().setImage({ src: m.url, alt: m.alt ?? '' }).run()} />
    </div>
  );
}
