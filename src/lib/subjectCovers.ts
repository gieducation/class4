import englishCover from '../assets/images/cover_english_storybook_1798552819413.jpg';
import evsCover from '../assets/images/cover_evs_storybook_1798552676722.jpg';
import mathsCover from '../assets/images/cover_maths_storybook_1798552669284.jpg';
import teluguCover from '../assets/images/cover_telugu_storybook_1798552670488.jpg';
import type {SubjectId} from '../types/curriculum';

export const SUBJECT_COVERS: Record<SubjectId, string> = {
  telugu: teluguCover,
  english: englishCover,
  maths: mathsCover,
  evs: evsCover,
};
