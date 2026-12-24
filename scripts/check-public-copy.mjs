import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { careerPlanningEligibilityAnswer, serviceCostAnswer } from '../src/data/serviceFacts.js';

for (const file of ['index.html', 'career-planning/index.html', 'faq/index.html']) {
  const html = await readFile(`dist/${file}`, 'utf8');
  assert(html.includes(careerPlanningEligibilityAnswer), `${file}: eligibility wording diverged`);
}
const faq = await readFile('dist/faq/index.html', 'utf8');
assert(faq.includes(serviceCostAnswer), 'FAQ cost answer missing');
const plainFaq = faq.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const jsonLd = JSON.parse(faq.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const faqNode = jsonLd.find(node => node['@type'] === 'FAQPage');
assert.equal(faqNode.mainEntity.length, (faq.match(/<details\b[^>]*data-faq-item/g) || []).length, 'FAQ schema and visible item counts diverged');
for (const question of faqNode.mainEntity) {
  assert(plainFaq.includes(question.name), `FAQ question missing: ${question.name}`);
  assert(plainFaq.includes(question.acceptedAnswer.text), `FAQ answer missing: ${question.name}`);
}
const business = await readFile('dist/business-consulting/index.html', 'utf8');
for (const stale of ['현재 5차 모집과 다음 6차', '현재 접수 중', '다음 차수 사전 안내', '2026. 8. 31.~9. 22.']) {
  assert(!business.includes(stale), `Stale recruitment copy: ${stale}`);
}
for (const file of ['index.html', 'business-consulting/index.html', 'business-consulting-guide/index.html', 'career-support/index.html', 'contact/index.html', 'llms.txt']) {
  const copy = await readFile(`dist/${file}`, 'utf8');
  assert(copy.includes('2026년 기업컨설팅 모집은 종료'), `${file}: recruitment closure missing`);
  assert(!copy.includes('6차까지'), `${file}: obsolete round limit`);
}
for (const stale of ['recruitment-history', '2026년 모집·선정 공고 보기', 'boardId=nosa05', '/board/fileMngr']) {
  assert(!business.includes(stale), `Retired recruitment notice: ${stale}`);
}
assert(business.includes('href="/contact/?preset=business-next-year#consultation-request"'));
assert(business.includes('사전상담은 공식 사업 신청이 아닙니다.'));
const portal = 'https://biz.nosa.or.kr/portal/biz/notice/senior/';
for (const [page, service] of [
  ['', 'reemployConsulting'], ['business-consulting-guide/', 'reemployConsulting'],
  ['employment-support/', 'seniorEmployer'], ['faq/', 'careerPlanning'], ['career-planning/', 'careerPlanning'],
  ['career-planning/guides/basic/', 'careerPlanning'], ['career-planning/guides/advanced/', 'careerPlanning'],
]) {
  const html = await readFile(`dist/${page}index.html`, 'utf8');
  assert(html.includes(`href="${portal}${service}.do"`), `${page}: missing official service link`);
}
const bookUrl = 'https://www.nosa.or.kr/portal/pr/data/bestCaseDetail.jsp?bltnNo=';
const bookIds = ['11764828906733', '11707210912826', '11675061344483', '11643004158183'];
for (const id of bookIds) assert(business.includes(`href="${bookUrl}${id}"`));
const books = JSON.parse(await readFile('dist/data/casebooks-public.json', 'utf8'));
assert.equal(books.length, 63);
for (const book of books) {
  const html = await readFile(`dist/casebooks/${book.id}/index.html`, 'utf8');
  assert(bookIds.some(id => html.includes(`href="${bookUrl}${id}"`) && JSON.stringify(book).includes(bookUrl + id)), `${book.id}: casebook source mismatch`);
}
for (const removed of ['노사발전재단의 2026. 9. 29. 선정공고에 따르면', '총 59개사', '9월 30일(수)부터 컨설팅 제공 예정', '02-6021-1135, 1157', '6차 지원사업장 선정 명단']) {
  assert(!business.includes(removed), `Removed selection copy returned: ${removed}`);
}
console.log(`Public copy passed: 3 eligibility pages, ${faqNode.mainEntity.length} FAQ pairs and recruitment notice`);
