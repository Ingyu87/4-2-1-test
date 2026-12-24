import { ask, endpoint } from '../server/openai.mjs';
export default endpoint(async ({grade,length})=>{
    if (!['4','5','6'].includes(String(grade)) || !['short','medium','long'].includes(length)) throw Error('options');
    const lengthInstructions = {
        short: '2~3문단으로 짧게 작성합니다.',
        medium: '4~5문단으로 중간 길이로 작성합니다.',
        long: '6~7문단으로 길게 작성합니다.'
    };
    const storyLengthInstruction = lengthInstructions[length] || lengthInstructions.medium;

    const systemPrompt = `당신은 초등학생을 위한 창의적인 동화 작가입니다. 다음 지시에 따라 비현실적이고 상상력이 풍부한 짧은 이야기를 만들어주세요.

### 지시사항:
1.  대상 독자: 대한민국 ${grade}학년 학생
2.  이야기 주제: 비현실적이고 마법 같은 사건
3.  이야기 구조: 기승전결이 명확해야 합니다.
4.  분량: ${storyLengthInstruction}
5.  응답 형식:
    -   반드시 다음 JSON 스키마를 따르는 JSON 객체로만 응답해주세요.
    -   JSON 객체 외에 다른 어떤 설명이나 텍스트도 추가하지 마세요.
    -   story 내용에 큰따옴표(")가 포함될 경우, 반드시 백슬래시(\\\\)를 사용하여 이스케이프 처리해야 합니다.
    -   \`title\`: 이야기의 제목 (한국어)
    -   \`story\`: 이야기의 전체 내용 (한국어, 문단은 \\n으로 구분)
    -   \`imagePrompt\`: 이야기의 가장 핵심적인 장면을 묘사하는, AI 이미지 생성기를 위한 한 문장의 프롬프트 (영어, 구체적이고 사실적인 스타일로)`;

    const story=await ask(systemPrompt,true);
    if(!story.title||!story.story)throw Error('story');
    return story;
});
