import { ask, endpoint } from '../server/openai.mjs';
export default endpoint(async ({grade,data})=>{
  if(!['4','5','6'].includes(String(grade))||!data)throw Error('input');
  const {similar,different,creative}=data;
  return ask(`초등 ${grade}학년의 이야기 비교 글과 새로 쓴 이야기입니다. 경험과의 연관성, 비교의 구체성, 창의성, 현실성별로 잘함·보통·노력 요함 중 하나와 이유를 설명해 주세요. 원문에서 실제 고칠 표현만 찾고 한 가지 쓰기 제안을 주세요. 마크업 없이 다음 JSON 형식으로 답하세요.
{"feedback":"잘 쓴 점과 기준별 조언","corrections":[{"original":"원문 구절","corrected":"추천 구절","reason":"이유"}]}
학생 글 ${JSON.stringify({similar,different,creative})}`,true);
});
