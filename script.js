// --- 전역 변수 및 요소 ---

let originalWriting = {}; // 원본 글 저장
let selectedGrade = null;
let selectedLength = null;

const pages = {
    userInfo: document.getElementById('userInfoPage'),
    storySelection: document.getElementById('storySelectionPage'),
    writing: document.getElementById('writingPage'),
    feedback: document.getElementById('feedbackPage'),
    loading: document.getElementById('loading')
};

const textareas = {
    similar: document.getElementById('activity1_similar'),
    different: document.getElementById('activity1_different'),
    creative: document.getElementById('activity2_creative')
};

const counters = {
    similar: document.getElementById('counter1_similar'),
    different: document.getElementById('counter1_different'),
    creative: document.getElementById('counter2_creative')
};

const minLengths = {
    similar: 100,
    different: 100,
    creative: 400
};

const startBtn = document.getElementById('startBtn');
const generateStoryBtn = document.getElementById('generateStoryBtn');
const submitBtn = document.getElementById('submitBtn');
const downloadBtn = document.getElementById('downloadBtn');
const gradeButtons = document.querySelectorAll('.grade-btn');
const lengthButtons = document.querySelectorAll('.length-btn');
const loadingText = document.getElementById('loadingText');

// --- 초기화 및 이벤트 리스너 ---
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('sampleStory').onclick=()=>{selectedGrade=selectedGrade||'4';presentStory({
        title:'하루를 빌려 주는 우체국',
        story:'우리 동네 우체국에서는 잃어버린 하루를 빌려 준다. 나는 창구에 서서 소풍을 가는 날 비가 내렸다고 말했다. 우체국장은 해가 쨍쨍한 토요일을 봉투에 넣어 주었다.\n\n그날 집에 돌아와 봉투를 열려고 하니 빗소리가 들렸다. 창가에 놓은 화분에 작은 싹이 솟아 있었다. 토요일을 바꾸면 저 싹은 어떻게 될까?\n\n나는 봉투를 다시 붙였다. 대신 친구에게 편지를 썼다. 다음 소풍에는 장화를 신고 물웅덩이를 찾으러 가자고.'
    });};
    document.getElementById('revise').onclick=()=>{pages.feedback.classList.add('hidden');pages.writing.classList.remove('hidden');};
    document.getElementById('saveWriting').onclick=()=>{
        const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['비슷한 점','다른 점','다시 쓴 이야기'].map((title,i)=>title+'\n'+Object.values(textareas)[i].value).join('\n\n')],{type:'text/plain;charset=utf-8'}));
        a.download='내가 쓴 이야기.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };
    generateStoryBtn.addEventListener('click', generateAndStartWriting);
    submitBtn.addEventListener('click', submitForFeedback);
    downloadBtn.addEventListener('click', downloadFeedback);

    gradeButtons.forEach(button => {
        button.addEventListener('click', () => {
            selectedGrade = button.dataset.grade;
            gradeButtons.forEach(btn => btn.classList.remove('ring-4', 'ring-amber-400'));
            button.classList.add('ring-4', 'ring-amber-400');
            updateGenerateButtonState();
        });
    });

    lengthButtons.forEach(button => {
        button.addEventListener('click', () => {
            selectedLength = button.dataset.length;
            lengthButtons.forEach(btn => {
                btn.classList.remove('ring-4', 'ring-amber-400', 'bg-sky-500', 'text-white');
                btn.classList.add('bg-gray-200', 'text-gray-700');
            });
            button.classList.add('ring-4', 'ring-amber-400', 'bg-sky-500', 'text-white');
            button.classList.remove('bg-gray-200', 'text-gray-700');
            updateGenerateButtonState();
        });
    });

    Object.keys(textareas).forEach(key => {
        textareas[key].addEventListener('input', () => updateCounterAndButton(key));
    });
    
    updateSubmitButtonState();
});

// --- 페이지 전환 및 사용자 정보 저장 ---
function updateGenerateButtonState() {
    if (selectedGrade && selectedLength) {
        generateStoryBtn.disabled = false;
        generateStoryBtn.textContent = `${selectedGrade}학년 ${selectedLength === 'short' ? '짧은' : selectedLength === 'medium' ? '중간' : '긴'} 이야기 만들기`;
    } else {
        generateStoryBtn.disabled = true;
    }
}


// --- AI 이야기 및 이미지 생성 ---
async function generateAndStartWriting() {
    if (!selectedGrade || !selectedLength) {
        alert("학년과 이야기 길이를 먼저 선택해주세요!");
        return;
    }
    
    loadingText.textContent = 'AI가 이야기를 만들고 있어요...';
    pages.loading.classList.remove('hidden');
    
    try {
        const storyData = await generateStoryFromAPI(selectedGrade, selectedLength);
        
        presentStory(storyData);
    } catch (error) {
        console.error("Story/Image generation error:", error);
        alert("이야기를 만드는 중 오류가 발생했어요. 잠시 후 다시 시도해주세요.");
    } finally {
        pages.loading.classList.add('hidden');
    }
}

function presentStory(story){
  document.getElementById('storyTitle').textContent=story.title;
  const text=document.getElementById('storyText');
  text.textContent=story.story;text.style.whiteSpace='pre-wrap';
  pages.storySelection.classList.add('hidden');
  pages.writing.classList.remove('hidden');
  const img=document.getElementById('storyImage');img.hidden=true;
  if(story.imagePrompt){
    const btn=document.createElement('button');
    btn.className='bg-teal-100 text-teal-900 rounded-lg py-2 px-3 my-3';
    btn.textContent='이야기 삽화 그리기';img.after(btn);
    btn.onclick=async()=>{
        btn.disabled=true;btn.textContent='삽화를 그리고 있어요…';
        try {
          const data=await post('generateImage',{prompt:story.imagePrompt});
          img.src=data.imageUrl;img.hidden=false;btn.remove();
        } catch {btn.textContent='삽화 다시 그리기';btn.disabled=false;}
    };
  }
}
async function post(path,data){
  const response=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok)throw Error(result.error);
  return result;
}
const generateStoryFromAPI=(grade,length)=>post('generateStory',{grade,length});

// --- 글자 수 계산 및 제출 버튼 활성화 ---
function updateCounterAndButton(key) {
    const currentLength = textareas[key].value.length;
    const minLength = minLengths[key];
    counters[key].textContent = `${currentLength}자 / 최소 ${minLength}자`;
    
    if (currentLength >= minLength) {
        counters[key].classList.remove('text-red-500');
        counters[key].classList.add('text-green-600');
    } else {
        counters[key].classList.add('text-red-500');
        counters[key].classList.remove('text-green-600');
    }
    updateSubmitButtonState();
}

function updateSubmitButtonState() {
    const isReady = Object.keys(textareas).every(key => textareas[key].value.length >= minLengths[key]);
    submitBtn.disabled = !isReady;
}

// --- 글 제출 및 AI 첨삭 요청 ---
async function submitForFeedback() {
    loadingText.textContent = 'AI 선생님이 글을 꼼꼼히 읽고 있어요...';
    pages.loading.classList.remove('hidden');

    originalWriting = {
        similar: textareas.similar.value,
        different: textareas.different.value,
        creative: textareas.creative.value
    };

    try {
        const feedbackObject = await getAIFeedback(originalWriting);
        displayFeedback(feedbackObject);
    } catch (error) {
        console.error("Error getting AI feedback:", error);
        alert("글을 보관했어요. 이름이나 연락처를 지우고 다시 요청하거나 내 글만 저장하세요.");
    } finally {
        pages.loading.classList.add('hidden');
    }
}

function getAIFeedback(data){return post('getFeedback',{grade:selectedGrade,data});}
function displayFeedback(result){
  const mine=document.getElementById('myWritingResult'),feedback=document.getElementById('aiFeedbackResult');
  mine.replaceChildren();feedback.replaceChildren();
  function add(host,tag,text){const el=document.createElement(tag);el.textContent=text;el.style.whiteSpace='pre-wrap';el.className=tag==='h3'?'text-teal-800 font-bold mb-2':'mb-5';host.append(el);}
  Object.values(originalWriting).forEach((value,i)=>{add(mine,'h3',['비슷한 점','다른 점','새로 쓴 이야기'][i]);add(mine,'p',value);});
  add(feedback,'h3','AI가 제안하는 고쳐 쓰기');add(feedback,'p',result.feedback);
  for(const item of result.corrections||[]){
      add(feedback,'h3',item.original+' → '+item.corrected);add(feedback,'p',item.reason);
  }
  pages.writing.classList.add('hidden');pages.feedback.classList.remove('hidden');
}

// --- PDF 결과 다운로드 (수정된 코드) ---
function downloadFeedback() {
    const { jsPDF } = window.jspdf;
    const feedbackContent = document.getElementById('feedbackContent'); // PDF로 만들 전체 컨테이너
    const studentIdentifier = selectedGrade+"학년";
    
    // 캡처할 두 개의 스크롤 컬럼 요소를 선택합니다.
    const captureTargets = feedbackContent.querySelectorAll('.overflow-y-auto');

    const originalButtonText = downloadBtn.innerHTML;
    downloadBtn.disabled = true;
    downloadBtn.innerHTML = 'PDF 만드는 중...';

    // 캡처 전에 스크롤을 없애고 콘텐츠를 모두 펼칩니다.
    // 각 컬럼의 고정 높이와 스크롤 관련 클래스를 임시로 제거합니다.
    captureTargets.forEach(el => {
        el.style.height = 'auto';
        el.style.overflowY = 'visible';
        el.classList.remove('overflow-y-auto'); // 클래스 제거
    });
    feedbackContent.style.height = 'auto'; // 부모 컨테이너 높이도 자동 조절

    html2canvas(feedbackContent, {
        scale: 2,
        useCORS: true,
        // 전체 페이지를 캡처하기 위해 window의 스크롤 높이를 사용하도록 설정
        windowWidth: document.documentElement.scrollWidth,
        windowHeight: document.documentElement.scrollHeight
    }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        
        const ratio = canvasWidth / canvasHeight;
        const imgWidth = pdfWidth - 20; // A4 용지 좌우 여백 10mm씩
        const imgHeight = imgWidth / ratio;
        
        let heightLeft = imgHeight;
        let position = 10; // A4 용지 상단 여백 10mm
        
        pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
        heightLeft -= (pdfHeight - 20);

        // 이미지가 페이지를 넘어갈 경우 새 페이지 추가
        while (heightLeft > 0) {
            position = - (imgHeight - heightLeft) + 10;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
            heightLeft -= pdfHeight;
        }
        
        pdf.save(`글쓰기_첨삭결과_${studentIdentifier}.pdf`);

    }).catch(err => {
        console.error("PDF 생성 오류:", err);
        alert("PDF를 만드는 데 문제가 발생했습니다.");
    }).finally(() => {
        // 캡처 성공/실패 여부와 상관없이 스타일을 원래대로 복원합니다.
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = originalButtonText;
        captureTargets.forEach(el => {
            el.style.height = ''; // 'auto' 스타일 제거
            el.style.overflowY = ''; // 'visible' 스타일 제거
            el.classList.add('overflow-y-auto'); // 클래스 다시 추가
        });
        feedbackContent.style.height = ''; // 부모 컨테이너 스타일 복원
    });
}
