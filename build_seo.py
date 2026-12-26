"""검색엔진·AI 비서가 읽을 수 있게 원문을 만든다. works.json이나 아래 질문을 고친 뒤  python build_seo.py  실행.
만드는 것: index.html의 원문 글, shop-marketing/index.html, robots.txt, sitemap.xml, llms.txt
규칙: 화면에 보이는 사실만 적는다. 후기·별점·순위·AI에게 하는 지시문은 넣지 않는다. 이메일은 넣지 않고 전화만 쓴다.
"""
import json, re, html, datetime
SITE = 'https://jeju-ai.kr/'
PAGE = SITE + 'shop-marketing/'
e = html.escape
data = json.load(open('works.json', encoding='utf-8'))
P = data['profile']; W = {w['title']: w for w in data['works']}
TEL = '010-9561-9590'

HOME_T = '제주 AI 튜터 김지한 | 가게 홍보 쇼츠·홈페이지 제작 JEJU-AI'
HOME_D = '제주의 가게와 업체를 돕는 AI 튜터 김지한의 포트폴리오입니다. 식당 홍보 AI 쇼츠, 업체 홈페이지, SNS 콘텐츠, 업무 자동화 작업물을 볼 수 있습니다.'
T = '제주 가게 홍보 | AI 쇼츠·홈페이지·SNS 콘텐츠 제작 JEJU-AI'
D = '제주 식당·체험장·상점의 홍보 쇼츠와 홈페이지를 제작합니다. 음식과 매장은 실사로 보여주고, 나레이션·자막·길 안내 영상에 AI를 씁니다. 문의 010-9561-9590.'
LEAD = 'JEJU-AI는 제주에서 일하는 AI 튜터 김지한이 운영하는 1인 제작 서비스입니다. 제주의 식당, 체험장, 상점을 위해 홍보 쇼츠와 홈페이지를 만들고, 업체가 AI를 직접 활용하도록 돕습니다.'

SERVICES = [
 ('가게 홍보 쇼츠', '인스타그램 릴스, 유튜브 쇼츠, 틱톡에 올리는 세로 영상입니다. 기획, 컷 편집, 자막, AI 나레이션까지 맡습니다.'),
 ('외국인 손님용 영상', '같은 영상을 중국어 자막판으로 만들고, 공항에서 가게까지 오는 길을 한국어·중국어·영어 3D 지도 영상으로 안내합니다.'),
 ('가게 홈페이지', '요금, 이용 방법, 자주 묻는 질문, 오시는 길을 한 페이지에 정리합니다. 검색엔진과 AI가 읽을 수 있는 업체 정보도 함께 넣습니다.'),
 ('AI 활용 월 지원', '업체를 맡아 매달 AI 활용을 지원합니다. SNS 콘텐츠 만들기, 반복 업무 자동화, 쿠팡 입점 준비가 대상입니다.'),
]
CASES = [
 ('홍열이네 크리스마스 산타 쇼츠 4부작', '제주 매운요리 전문점', '소리 없는 촬영본 약 3분을 받아 약 30초짜리 코믹 쇼츠 4편으로 만들었습니다.', '../hongyeol.html', '제작 과정 보기'),
 ('산지물식당 홈페이지', '제주 서부두 식당', '메뉴와 가격, 예약 전화, 공항과 주차장에서 오는 길을 한 페이지에 정리하고 한국어·영어·중국어·일본어로 만들었습니다.', 'https://sanjimul.com', '홈페이지 보기', 'files/thumb/sanjimul-site-tall.jpg'),
 ('산지물식당 · 두 메뉴를 한 번에', '제주 서부두 식당', '묵은지 고등어조림과 오분자기 뚝배기를 21초 안에 소개합니다. 음식은 전부 실사입니다.', '../files/video/sanjimul-fast.mp4', '영상 보기'),
 ('산지물식당 · 3D 길 안내', '제주 서부두 식당', '제주공항에서 식당까지 버스로 가는 길을 한국어·중국어·영어로 안내합니다.', '../files/video/sanjimul-route-ko.mp4', '영상 보기'),
 ('제주 짚라인 체험장 홈페이지', '제주 체험장 (제작 중)', '탑승 방식, 요금, 자주 묻는 질문, 오시는 길을 한 페이지에 정리한 시안입니다.', None, ''),
]
STEPS = [
 ('문의', '가게 이름, 알리고 싶은 메뉴나 상품, 필요한 날짜를 문의 창이나 전화로 받습니다.'),
 ('자료 확인', '촬영본과 사진을 살펴보고 쓸 수 있는 장면을 고릅니다.'),
 ('구성안 합의', '장면 순서와 대사를 먼저 보여드리고 합의한 뒤 제작합니다.'),
 ('제작과 수정', '완성본을 확인받고 수정 의견을 반영합니다.'),
]
FAQ = [
 ('제주에서 가게 홍보 쇼츠를 만들어 주는 곳인가요?', '네. JEJU-AI는 제주에서 식당과 상점의 홍보 쇼츠를 제작합니다. 홍열이네 쇼츠 4편과 산지물식당 메뉴 쇼츠를 만들었습니다.'),
 ('AI로 만들면 음식이 가짜처럼 보이지 않나요?', '음식과 매장은 실제로 찍은 영상과 사진을 씁니다. AI는 주로 나레이션과 자막, 편집에 씁니다.'),
 ('찍어 둔 영상만 있어도 되나요?', '됩니다. 홍열이네 쇼츠는 소리 없는 촬영본 약 3분으로 4편을 만들었습니다.'),
 ('외국인 관광객용 영상도 되나요?', '산지물식당 메뉴 영상은 중국어 자막판을, 길 안내 영상은 한국어·중국어·영어판을 만들었습니다.'),
 ('홈페이지와 AI 검색 노출 준비도 하나요?', '홈페이지를 만들고, 검색엔진과 AI가 업체 정보를 정확히 읽도록 주소·요금·질문 답변을 정리합니다. 특정 순위나 AI 추천은 보장하지 않습니다.'),
 ('비용은 얼마인가요?', '영상 길이와 편수, 받은 자료에 따라 달라집니다. 010-9561-9590으로 문의하면 견적을 안내합니다.'),
]


def ld(graph):
    s = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, indent=1).replace('</', '<\\/')
    return '<script type="application/ld+json">\n' + s + '\n</script>'


PERSON = {'@type': 'Person', '@id': SITE + '#person', 'name': P['name'], 'jobTitle': 'AI 튜터', 'url': SITE, 'image': SITE + P['photo'], 'worksFor': {'@id': SITE + '#business'}}
BIZ = {'@type': 'ProfessionalService', '@id': SITE + '#business', 'name': 'JEJU-AI', 'alternateName': '제주 AI 튜터 김지한', 'description': LEAD, 'url': SITE,
 'image': SITE + 'files/share.jpg', 'telephone': '+82-10-9561-9590', 'founder': {'@id': SITE + '#person'},
 'address': {'@type': 'PostalAddress', 'addressCountry': 'KR', 'addressRegion': '제주특별자치도'},
 'areaServed': {'@type': 'AdministrativeArea', 'name': '제주특별자치도'},
 'makesOffer': [{'@type': 'Offer', 'itemOffered': {'@type': 'Service', 'name': n, 'description': d}} for n, d in SERVICES]}


def meta(t, d, url):
    return '\n  '.join([f'<title>{e(t)}</title>', f'<meta name="description" content="{e(d)}">', f'<link rel="canonical" href="{url}">',
     '<meta property="og:type" content="website">', '<meta property="og:locale" content="ko_KR">', '<meta property="og:site_name" content="JEJU-AI">',
     f'<meta property="og:title" content="{e(t)}">', f'<meta property="og:description" content="{e(d)}">', f'<meta property="og:url" content="{url}">',
     f'<meta property="og:image" content="{SITE}files/share.jpg">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
     '<meta name="twitter:card" content="summary_large_image">'])


# ── 첫 화면: 화면에 그려지는 글과 같은 내용을 원문에도 적음(이메일만 제외)
def work(w):
    links = [(l['label'], l['url']) for l in w.get('links', []) if l.get('url')]
    if w.get('youtube'): links.insert(0, ('유튜브에서 보기', w['youtube']))
    if w.get('video'): links.insert(0, ('영상 보기', w['video']))
    img = f'<div class="media"><img src="{e(w["thumb"])}" alt="{e(w["title"])}" loading="lazy"></div>' if w.get('thumb') else ''
    art = ''.join(f'<p class="desc">{e(t)}</p>' for s in w.get('article', []) for t in s['p'])
    a = ''.join(f'<a href="{e(u)}">{e(l)}</a>' for l, u in links)
    return f'<article class="card">{img}<div class="body"><span class="cat">{e(w["category"])}</span><h2>{e(w["title"])}</h2><p class="desc">{e(w["desc"])}</p>{art}<div class="links">{a}</div></div></article>'


s = open('index.html', encoding='utf-8').read()
head = '<!-- 검색정보 시작 -->\n  ' + meta(HOME_T, HOME_D, SITE) + '\n' + ld([{'@type': 'WebSite', '@id': SITE + '#website', 'name': 'JEJU-AI', 'url': SITE, 'inLanguage': 'ko'}, BIZ, PERSON]) + '\n  <!-- 검색정보 끝 -->'
s, n = re.subn(r'<!-- 검색정보 시작 -->.*?<!-- 검색정보 끝 -->', lambda m: head, s, flags=re.S); assert n == 1
parts = {
 'name': e(P['name']), 'tagline': e(P['tagline']), 'intro': e(P['intro']),
 'contacts': ''.join(f'<a href="{e(c["url"])}"><img src="{c["icon"]}" alt="" width="24" height="24"><u>{e(c["label"])}</u></a>' for c in P['contacts'] if c['url'].startswith(('/', 'tel:', 'http'))),
 'works': '\n'.join(map(work, data['works'])),
}
for k, v in parts.items():
    s, n = re.subn(rf'<!--s:{k}-->.*?<!--e:{k}-->', lambda m: f'<!--s:{k}-->{v}<!--e:{k}-->', s, flags=re.S); assert n == 1, k
open('index.html', 'w', encoding='utf-8', newline='\n').write(s)


# ── 가게 홍보 안내 페이지
def case(c):
    t, who, d, url, label, *thumb = c  # 마지막 칸은 세로 그림(없으면 작업물 그림)
    a = f'<a href="{url}">{label} →</a>' if url else ''
    return f'<article><img src="../{thumb[0] if thumb else W[t]["thumb"]}" alt="{e(t)}" loading="lazy"><div><p class="who">{e(who)}</p><h3>{e(t)}</h3><p>{e(d)}</p>{a}</div></article>'


faq_ld = {'@type': 'FAQPage', '@id': PAGE + '#faq', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]}
page = f'''<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  {meta(T, D, PAGE)}
{ld([BIZ, PERSON, faq_ld])}
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link rel="stylesheet" href="../style.css?v=22">
  <link rel="stylesheet" href="../case.css?v=9">
  <link rel="stylesheet" href="page.css?v=1">
</head>
<body class="case shop">
  <header class="wrap case-top">
    <a class="back" href="../">← 포트폴리오</a>
    <h1>제주 가게 홍보,<br>쇼츠부터 홈페이지까지</h1>
    <p class="lead">{e(LEAD)}</p>
    <nav class="contacts" aria-label="문의"><a class="main" href="../#inquiry">업체 문의하기</a><a href="tel:{TEL}">전화 {TEL}</a></nav>
  </header>
  <main class="wrap">
    <section><h2>제주 가게와 만든 작업</h2><div class="cases">{''.join(map(case, CASES))}</div></section>
    <section><h2>맡는 일</h2><dl class="svc">{''.join(f'<div><dt>{e(n)}</dt><dd>{e(d)}</dd></div>' for n, d in SERVICES)}</dl></section>
    <section><h2>진행 순서</h2><ol>{''.join(f'<li><b>{e(n)}</b> {e(d)}</li>' for n, d in STEPS)}</ol></section>
    <section><h2>자주 묻는 질문</h2><div class="faq">{''.join(f'<h3>{e(q)}</h3><p>{e(a)}</p>' for q, a in FAQ)}</div></section>
    <section><h2>업체 정보</h2><dl class="svc"><div><dt>이름</dt><dd>JEJU-AI (대표 김지한)</dd></div><div><dt>지역</dt><dd>제주특별자치도</dd></div><div><dt>전화</dt><dd><a href="tel:{TEL}">{TEL}</a></dd></div></dl></section>
  </main>
  <footer class="wrap"><a class="back" href="../#works">전체 작업물 보기 →</a></footer>
</body>
</html>
'''
open('shop-marketing/index.html', 'w', encoding='utf-8', newline='\n').write(page)

today = datetime.date.today().isoformat()
open('robots.txt', 'w', newline='\n').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n')
urls = ''.join(f'  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>\n' for u in (SITE, PAGE, SITE + 'menupan/', SITE + 'hongyeol.html'))
open('sitemap.xml', 'w', newline='\n').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '</urlset>\n')
llms = f'# JEJU-AI\n\n> {LEAD}\n\n## 맡는 일\n' + ''.join(f'- {n}: {d}\n' for n, d in SERVICES)
llms += '\n## 제주 작업 사례\n' + ''.join(f'- {t} ({who}): {d}\n' for t, who, d, *_ in CASES)
llms += '\n## 자주 묻는 질문\n' + ''.join(f'### {q}\n{a}\n\n' for q, a in FAQ)
llms += f'## 문의\n- 대표: 김지한\n- 지역: 제주특별자치도\n- 전화: {TEL}\n\n## 주요 페이지\n- [가게 홍보 안내]({PAGE})\n- [전체 작업물]({SITE})\n- [홍열이네 쇼츠 제작 과정]({SITE}hongyeol.html)\n'
open('llms.txt', 'w', encoding='utf-8', newline='\n').write(llms)
print('완료')
