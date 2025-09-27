// 욕설 필터링 유틸리티
const PROFANITY_WORDS = [
  // 일반적인 욕설
  '시발', '씨발', '병신', '개새끼', '새끼', '좆', '꺼져', '죽어',
  '바보', '멍청이', '등신', '니미', '니엄마', '엄마', '아빠',
  '이자식', '자식', '놈', '년', '개년', '썅', '개썅',

  // 변형된 욕설 (자음, 모음 분리)
  'ㅅㅂ', 'ㅂㅅ', 'ㅆㅂ', 'ㄱㅅㄲ', 'ㅈㄱ', 'ㅅㄲ', 'ㅇㅈㅅ',

  // 영어 욕설
  'fuck', 'shit', 'bitch', 'damn', 'hell', 'ass',

  // 숫자/특수문자로 변형된 욕설
  '5ㅣ발', '씨8', 'ㅅ1발', '개5ㅐ끼',

  // 비즈니스 관계에서 부적절한 표현
  '야 이자식아', '이자식아', '자식아', '놈아', '년아',
  '개돼지', '돼지', '쓰레기', '인간쓰레기',
];

/**
 * 텍스트에서 욕설을 감지하는 함수
 * @param text 검사할 텍스트
 * @returns 욕설이 포함되어 있으면 true, 없으면 false
 */
export const containsProfanity = (text: string): boolean => {
  if (!text || typeof text !== 'string') {
    return false;
  }

  // 텍스트를 소문자로 변환하고 공백 제거
  const normalizedText = text.toLowerCase().replace(/\s+/g, '');

  // 각 욕설 단어가 포함되어 있는지 확인
  return PROFANITY_WORDS.some(word => {
    const normalizedWord = word.toLowerCase();
    return normalizedText.includes(normalizedWord);
  });
};

/**
 * 욕설을 마스킹하는 함수 (선택적 사용)
 * @param text 마스킹할 텍스트
 * @returns 욕설이 *로 마스킹된 텍스트
 */
export const maskProfanity = (text: string): string => {
  if (!text || typeof text !== 'string') {
    return text;
  }

  let maskedText = text;

  PROFANITY_WORDS.forEach(word => {
    const regex = new RegExp(word, 'gi');
    const mask = '*'.repeat(word.length);
    maskedText = maskedText.replace(regex, mask);
  });

  return maskedText;
};

/**
 * 감지된 욕설 목록을 반환하는 함수 (디버깅용)
 * @param text 검사할 텍스트
 * @returns 감지된 욕설 배열
 */
export const getDetectedProfanity = (text: string): string[] => {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const normalizedText = text.toLowerCase().replace(/\s+/g, '');
  const detected: string[] = [];

  PROFANITY_WORDS.forEach(word => {
    const normalizedWord = word.toLowerCase();
    if (normalizedText.includes(normalizedWord)) {
      detected.push(word);
    }
  });

  return detected;
};