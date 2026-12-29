import {getTextbookLesson} from '../data/textbookIndex';
import type {SubjectId} from '../types/curriculum';
import {assetUrl} from './assetUrl';
import {SUBJECT_COVERS} from './subjectCovers';

export const LESSON_COVER_PATHS: Record<string, string> = {
  // Telugu (Class 4 Sem 2 — Lessons 6–9)
  'te-c4-l06': '/images/textbook/telugu/l06/l06_festivals.jpg',
  'te-c4-l07': '/images/textbook/telugu/l07/l07_poetry_comp.jpg',
  'te-c4-l08': '/images/textbook/telugu/l08/l08_transport.jpg',
  'te-c4-l09': '/images/textbook/telugu/l09/l09_court.jpg',

  // English (Class 4 Blossoms – 4 — Units 5–8)
  'en-c4-u05': '/images/textbook/english/u05/u05_dog_panels.jpg',
  'en-c4-u06': '/images/textbook/english/u06/u06_king_court.jpg',
  'en-c4-u07': '/images/textbook/english/u07/u07_akbar_court.jpg',
  'en-c4-u08': '/images/textbook/english/u08/u08_go_green.jpg',

  // Maths (Class 4 Maths Magic — Units 5–9)
  'ma-c4-u05': '/images/textbook/maths/u05/u05_grandma_money.jpg',
  'ma-c4-u06': '/images/textbook/maths/u06/u06_painting_comp.jpg',
  'ma-c4-u07': '/images/textbook/maths/u07/u07_orchard_trees.jpg',
  'ma-c4-u08': '/images/textbook/maths/u08/u08_maths_day.jpg',
  'ma-c4-u09': '/images/textbook/maths/u09/u09_clocks.svg',

  // EVS (Class 4 Our Wonderful World — Lessons 7–11)
  'evs-c4-l07': '/images/textbook/evs/l07/l07_sameer_intro.jpg',
  'evs-c4-l08': '/images/textbook/evs/l08/l08_intro_travel.jpg',
  'evs-c4-l09': '/images/textbook/evs/l09/l09_kavya_invitation.jpg',
  'evs-c4-l10': '/images/textbook/evs/l10/l10_moon_phases.jpg',
  'evs-c4-l11': '/images/textbook/evs/l11/l11_directions.jpg',
};

export function getLessonCoverUrl(lessonId: string, subject: SubjectId): string {
  const mapped = LESSON_COVER_PATHS[lessonId];
  if (mapped) return assetUrl(mapped);

  const tb = getTextbookLesson(lessonId);
  if (tb?.steps) {
    for (const step of tb.steps) {
      const card = step.card as {image?: string};
      if (card.image) {
        return assetUrl(card.image);
      }
    }
  }

  return SUBJECT_COVERS[subject];
}
