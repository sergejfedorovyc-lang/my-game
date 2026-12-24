import { S } from './save.js';

export const T=(ru,uk=ru,en=ru)=>S.lang==='uk'?uk:S.lang==='en'?en:ru;
