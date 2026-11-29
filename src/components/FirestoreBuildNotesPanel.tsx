import React, { useEffect, useState } from 'react';
import { Archive, NotebookPen, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  archiveBuildNote,
  createBuildNote,
  deleteBuildNote,
  subscribeBuildNotes,
  type FirestoreBuildNote,
} from '../services/firestoreService';

export function FirestoreBuildNotesPanel({ activeProjectTitle }: { activeProjectTitle: string }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [notes, setNotes] = useState<FirestoreBuildNote[]>([]);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  if (firestoreError) {
    throw firestoreError;
  }

  useEffect(() => {
    if (!user?.uid) {
      setNotes([]);
      return;
    }

    const unsubscribe = subscribeBuildNotes(
      user.uid,
      (items) => setNotes(items),
      (err) => setFirestoreError(err)
    );

    return () => unsubscribe();
  }, [user?.uid]);

  if (!user?.uid) return null;

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.uid || !content.trim()) return;
    setSubmitting(true);
    try {
      await createBuildNote({
        uid: user.uid,
        projectTitle: activeProjectTitle,
        content: content.trim(),
      });
      setContent('');
      showToast('Build note saved.', 'success');
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        setFirestoreError(err);
      } else {
        showToast(err instanceof Error ? err.message : 'Failed to save note.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleArchive(noteId: string) {
    if (!user?.uid) return;
    try {
      await archiveBuildNote(user.uid, noteId);
      showToast('Note archived.', 'info');
    } catch (err) {
      if (err instanceof Error) setFirestoreError(err);
    }
  }

  async function handleDelete(noteId: string) {
    if (!user?.uid) return;
    try {
      await deleteBuildNote(user.uid, noteId);
      showToast('Note deleted.', 'info');
    } catch (err) {
      if (err instanceof Error) setFirestoreError(err);
    }
  }

  return (
    <section
      aria-label="Engineering Build Notes"
      className="rounded-xl surface-card p-6 space-y-4"
    >
      <div className="flex items-center gap-2">
        <NotebookPen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
          Engineering Build Notes
        </h3>
      </div>

      <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="build-note-input" className="sr-only">
          Add build note
        </label>
        <input
          id="build-note-input"
          type="text"
          maxLength={2000}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`Document a decision or blocker for ${activeProjectTitle}...`}
          className="input-field flex-1 text-sm"
        />
        <button
          type="submit"
          disabled={submitting || !content.trim()}
          className="btn-primary !px-4 !py-2.5 !text-xs shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{submitting ? 'Saving...' : 'Save Note'}</span>
        </button>
      </form>

      {notes.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Capture architecture notes, setup gotchas, or demo checklist reminders as you build.
        </p>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => (
            <div
              key={note.id}
              className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                note.status === 'archived'
                  ? 'border-slate-200 dark:border-slate-800/60 bg-slate-100/60 dark:bg-[#090D16]/40 opacity-75'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16]'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {note.projectTitle}
                  {note.status === 'archived' ? ' · Archived' : ''}
                </p>
                <p className="text-sm text-slate-800 dark:text-slate-200 break-words">
                  {note.content}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {note.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => handleArchive(note.id)}
                    aria-label="Archive build note"
                    title="Archive note"
                    className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  >
                    <Archive className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(note.id)}
                  aria-label="Delete build note"
                  title="Delete note"
                  className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
